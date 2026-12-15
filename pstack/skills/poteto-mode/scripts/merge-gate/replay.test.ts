import { beforeAll, describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { main } from "./cli.ts";
import type { IssueComment } from "./gate.ts";
import {
  type Repos,
  REPO,
  codexComment,
  comment,
  fakeGitHub,
  makeRepos,
  runtimeFor,
} from "./fakes.test-helper.ts";

let repos: Repos;
beforeAll(() => {
  repos = makeRepos();
});

const SOL = "gpt-6.1-sol";
const LEAD = "claude-opus-5-5";

const review = (head: string, base: string, lines: readonly string[]) =>
  comment([`pstack-review: head=${head} base=${base} by=${SOL}`, ...lines].join("\n"));
const acceptance = (head: string, of: IssueComment, lines: readonly string[]) =>
  comment([`pstack-accept: head=${head} review=${of.url} by=${LEAD}`, ...lines].join("\n"));

interface Fixture {
  readonly head: string;
  readonly base: string;
  readonly comments: readonly { readonly id: number; readonly body: string }[];
}

function loadReplay(name: string): IssueComment[] {
  const fixture = JSON.parse(
    readFileSync(join(import.meta.dir, "fixtures", "replays", `${name}.json`), "utf8")
  ) as Fixture;
  const fakes = fixture.comments.map(() => comment(""));
  const urls = new Map(fixture.comments.map(({ id }, i) => [String(id), fakes[i].url]));
  return fixture.comments.map(({ body }, i) => ({
    ...fakes[i],
    body: body
      .replaceAll(fixture.head, repos.head)
      .replaceAll(fixture.base, repos.main)
      .replace(
        /https:\/\/github\.com\/liminal-ai\/[\w.-]+\/pull\/\d+#issuecomment-(\d+)/g,
        (url, id: string) => urls.get(id) ?? url
      ),
  }));
}

async function replay(
  comments: readonly IssueComment[],
  flags: readonly string[] = [],
  head = repos.head
) {
  const github = fakeGitHub({
    pull: { headRefOid: head },
    comments: [...comments, codexComment(head)],
  });
  const runtime = runtimeFor(github, repos.gate);
  const exit = await main(["--repo", REPO, "--pr", "1", ...flags], runtime);
  const out = runtime.decision();
  return {
    exit,
    out,
    missing: out.split("\n").filter((line) => line.startsWith("missing: ")),
    calls: github.calls,
    merged: github.calls.some((call) => call.startsWith("merge ")),
    log: () => readFileSync(join(runtime.store, "merge-gate", "runs.tsv"), "utf8"),
  };
}

const round2Review = () =>
  review(repos.head, repos.main, [
    "box unit-1: done. The first suite passed. Receipt `unit-1.log`.",
    "box unit-2: done. The second suite passed. Receipt `unit-2.log`.",
    "box unit-3: done. The full verify run passed at a clean head with two existing skips.",
    "box live-1: done. Carried from round 1.",
    "shortcut live-1: the live-1 lane carries from round 1. The round-2 diff does not touch what that lane drives.",
    "box live-2: done. The upgrade path changed the same record as expected.",
    "box live-3: done. The cancel path kept access until the end date, then dropped it.",
    "box perf: done. Repeated deliveries were idempotent and fast.",
    "issue 1 high: a cancel path ends access early. Cancel through the second path. The stored end date moved earlier. The plan says a cancel keeps access to the end date.",
    "issue 2 low: a concurrent duplicate request fails once and converges on retry.",
    "issue 3 low: the docs name one accepted state where the code accepts two.",
  ]);

describe("replays of real reviews against the review and acceptance gate", () => {
  it("round 2: the lead lets a review's issue stand at unchanged code, and the gate merges with no new review", async () => {
    const r2 = round2Review();
    const accepted = acceptance(repos.head, r2, [
      "checked: read the cancel handler and the live-3 receipts",
      "issue 1: stands. The second path ends access at once only when an operator asks for that. The plan's line is amended to the rule the code follows.",
    ]);
    const result = await replay(
      [r2, accepted],
      ["--accept-shortcut", "live-1=the round-2 diff does not reach that lane"]
    );
    expect(result.exit).toBe(0);
    expect(result.merged).toBe(true);
    expect(result.out).toContain(
      `met: Lead's acceptance (by ${LEAD}: 1 stand, 0 deferred, 0 fixed)`
    );
    const row = result.log().split("\n")[1].split("\t");
    expect(JSON.parse(row[8])).toEqual({
      review: r2.url,
      accept: accepted.url,
      by: LEAD,
      issues: [
        {
          n: 1,
          severity: "high",
          disposition: "stands",
          detail: expect.stringMatching(/^The second path ends access at once only when an operator asks for that/),
        },
      ],
      bars: [],
    });
  });

  it("a failed box and its high issue, accepted with stands, merges", async () => {
    const failedBox = review(repos.head, repos.main, [
      "box unit-1: done. Typecheck and the unit suite passed.",
      "box unit-2: done. The full verify run passed.",
      "box live-1: done. The three main flows pass at trunk and head with zero page errors.",
      "box live-2: failed. issue 1",
      "box live-3: done. Both captures passed with zero failing accessibility screens.",
      "box perf: done. Head median is within the plan's threshold.",
      "issue 1 high: a card sits away from where the plan places it. Open the page at desktop width. The card is above the list, not beside the totals. The plan places it with the totals.",
      "issue 2 medium: a toggle stays enabled after a rare state change makes its action refused. Trigger the state change, then use the toggle. It fails. The toggle should match what the server accepts.",
    ]);
    const result = await replay([
      failedBox,
      acceptance(repos.head, failedBox, [
        "checked: opened the final desktop screenshot and the plan's build box",
        "issue 1: stands. The plan let the owner pick among prototyped layouts, and the operator reviews the choice at close-out.",
        "issue 2: stands. It needs a rare state change. Not blocking.",
      ]),
    ], []);
    expect(result.exit).toBe(0);
    expect(result.merged).toBe(true);
    expect(result.out).toContain(`met: Lead's acceptance (by ${LEAD}: 2 stand, 0 deferred, 0 fixed)`);
  });

  it("round 1: two high issues with no acceptance are refused for want of acceptance", async () => {
    const round1 = review(repos.head, repos.main, [
      "box live-2: done. The upgrade path changed the same record as expected.",
      "issue 1 high: two parallel requests can create two active records for one account. Send two requests with distinct ids, then complete both. Both records are active. One account holds at most one.",
      "issue 2 high: a late update relinks a canceled record and blocks the next request. Deliver a delayed update after cancel. The next request fails. A canceled record stays unlinked.",
    ]);
    const result = await replay([round1]);
    expect(result.exit).toBe(1);
    expect(result.merged).toBe(false);
    expect(result.missing).toEqual([
      `missing: Lead's acceptance. The lead has not accepted the review (${round1.url}). The lead judges each issue, then posts one comment at this head:`,
    ]);
    expect(result.out).toContain(
      `  pstack-accept: head=${repos.head} review=${round1.url} by=<your model>\n  checked: <what you ran or read yourself>\n  issue 1: fixed in <sha> | stands. <why it does not block> | deferred to <owner>. <why it can wait>\n  issue 2: `
    );
  });

  it("a doc-only fix gets a review at the new head, with shortcuts for unrelated lanes, and merges on their acceptance", async () => {
    const before = review(repos.head, repos.main, [
      "box docs: done. Read the docs against main.",
      "issue 1 low: a doc sentence overstates an exemption. A probe outside the exemption was still transformed. The code exempts a narrower case than the doc says.",
    ]);
    const atFix = review(repos.docHead, repos.main, [
      "box docs: done. The sentence now matches the code, and the probe still behaves the same.",
      "shortcut lane-a: not rerun; carries the earlier review. Only the doc changed, which the lane does not read.",
      "shortcut lane-b: not rerun; carries the earlier review. No code, config or verify step it runs changed.",
      "issues: none",
    ]);
    const result = await replay(
      [
        before,
        acceptance(repos.head, before, ["checked: read the doc sentence against the code"]),
        atFix,
        acceptance(repos.docHead, atFix, ["checked: read the changed sentence against the code"]),
      ],
      [
        "--accept-shortcut", "lane-a=only the doc changed",
        "--accept-shortcut", "lane-b=only the doc changed",
      ],
      repos.docHead
    );
    expect(result.exit).toBe(0);
    expect(result.merged).toBe(true);
    expect(result.out).toContain("met: Shortcuts (2 accepted by the lead)");
    expect(result.calls.find((call) => call.startsWith("comment "))).toContain(
      `the lead accepted these shortcuts the review ${atFix.url} lists`
    );
  });

  it("a PASS-shaped review, every box done and no issues, with no acceptance is refused", async () => {
    const clean = review(repos.head, repos.main, [
      "box unit-1: done",
      "box live-1: done. Fresh CLI and signup runs passed at base and head.",
      "issues: none",
    ]);
    const result = await replay([clean]);
    expect(result.exit).toBe(1);
    expect(result.merged).toBe(false);
    expect(result.missing).toEqual([
      `missing: Lead's acceptance. The lead has not accepted the review (${clean.url}). The lead judges each issue, then posts one comment at this head:`,
    ]);
  });

  it("a final pstack-verdict alone is refused, asking for it restated as a review", async () => {
    const old = comment(
      [
        `pstack-verdict: PASS head=${repos.head} base=${repos.main} by=${SOL}`,
        "box unit-1: done. Reran through the full verify run.",
      ].join("\n")
    );
    const result = await replay([old, comment(`pstack-ruling: head=${repos.head} by=${LEAD} APPROVE`)]);
    expect(result.exit).toBe(1);
    expect(result.missing[0]).toStartWith(
      `missing: Independent review. The PR has a pstack-verdict line (${old.url}) and no pstack-review line.`
    );
    expect(result.missing[0]).toContain("links the original comment and does not rerun unchanged code");
  });

  it("an acceptance of round 2's review does not accept round 3's newer review", async () => {
    const r2 = round2Review();
    const accepted = acceptance(repos.head, r2, [
      "checked: read the cancel handler",
      "issue 1: stands. The usual cancel keeps access to the end date.",
    ]);
    const r3 = review(repos.head, repos.main, [
      "issue 1 medium: an open page shows a stale state until reload. Let the state expire with the page open. It shows the old state. Every page shows the current state.",
    ]);
    const result = await replay([r2, accepted, r3]);
    expect(result.exit).toBe(1);
    expect(result.missing).toEqual([
      `missing: Lead's acceptance. The latest acceptance (${accepted.url}) names the review ${r2.url}, not the one the gate reads (${r3.url}). The lead judges that review and posts a new acceptance:`,
    ]);
  });
});

describe("replays of real review and acceptance shapes from fixtures/replays", () => {
  const receipt = (result: Awaited<ReturnType<typeof replay>>) =>
    JSON.parse(result.log().split("\n")[1].split("\t")[8]);

  it("findings written as bold prose, with no issue lines and no \"issues: none\", are refused", async () => {
    const comments = loadReplay("limbase-138");
    const result = await replay(comments);
    expect(result.exit).toBe(1);
    expect(result.merged).toBe(false);
    expect(result.missing).toEqual([
      `missing: Independent review. The review lists no "issue <n> <high|medium|low>: <what is wrong>" line and no "issues: none" line, so the gate cannot tell a clean review from findings written as prose. Have the verifier list each finding as a numbered issue line, or write "issues: none". (${comments[0].url})`,
    ]);
  });

  it("a medium finding inside a box note, with no issue lines, is refused", async () => {
    const comments = loadReplay("limbase-162");
    const result = await replay(comments, [
      "--accept-shortcut", "live-1=carried",
      "--accept-shortcut", "live-2=carried",
      "--accept-shortcut", "perf=carried",
    ]);
    expect(result.exit).toBe(1);
    expect(result.merged).toBe(false);
    expect(result.missing).toEqual([
      expect.stringMatching(/^missing: Independent review\. The review lists no "issue <n> .*" line and no "issues: none" line/),
    ]);
    expect(result.missing[0]).toEndWith(`(${comments[1].url})`);
  });

  it("\"**High:** None.\" headings are not read as \"issues: none\", and the gate refuses", async () => {
    const comments = loadReplay("limhealth-158");
    const result = await replay(comments);
    expect(result.exit).toBe(1);
    expect(result.missing).toEqual([
      expect.stringMatching(/^missing: Independent review\. The review lists no "issue <n> .*" line and no "issues: none" line/),
    ]);
    expect(result.missing[0]).toEndWith(`(${comments[1].url})`);
  });

  it("two models' reviews of one head are refused, naming both, so neither's issues drop", async () => {
    const [astra, fable, accepted] = loadReplay("t3code-v2-99");
    const result = await replay([astra, fable, accepted]);
    expect(result.exit).toBe(1);
    expect(result.merged).toBe(false);
    expect(result.missing).toEqual([
      `missing: Independent review. 2 reviews by different models cover ${repos.head.slice(0, 7)}, and the gate reads one review per head, so it would drop the other reviews' issues. Have one verifier post one review comment that carries every issue from all of these reviews, each numbered once. Only after that, edit each older review comment so no line starts with "pstack-review:".`,
    ]);
    expect(result.out).toContain(
      `  review by claude-fable-5-2: ${fable.url}\n  review by gpt-6.2-astra: ${astra.url}\n`
    );
  });

  it("once the other review is edited away, mixed issue and grouped lows lines record every low in the receipt", async () => {
    const [astra, fable, accepted] = loadReplay("t3code-v2-99");
    const edited = { ...astra, body: astra.body.replace("pstack-review:", "superseded review:") };
    const result = await replay([edited, fable, accepted]);
    expect(result.exit).toBe(0);
    expect(result.merged).toBe(true);
    expect(result.out).toContain(`met: Lead's acceptance (by gemini-4-neon: 5 stand, 0 deferred, 0 fixed)`);
    expect(
      receipt(result).issues.map(({ n, severity, disposition }: { n: number; severity: string; disposition: string }) => `${n} ${severity} ${disposition}`)
    ).toEqual(["1 low stands", "2 low stands", "3 low stands", "4 low stands", "5 low stands"]);
    expect(receipt(result).issues[4].detail).toStartWith("Stale FORK.md text, verify-skill drift");
  });

  it("a same-model repost of one head uses the latest review, as before", async () => {
    const [, fable, accepted] = loadReplay("t3code-v2-99");
    const repost = comment(fable.body);
    const result = await replay([fable, repost, comment(accepted.body.replace(fable.url, repost.url))]);
    expect(result.exit).toBe(0);
    expect(result.merged).toBe(true);
  });

  it("a single-id \"lows 3:\" deferral reaches the receipt with its owner and reason", async () => {
    const result = await replay(loadReplay("limference-25"), [
      "--accept-shortcut", "live-2=carried",
      "--accept-shortcut", "live-3=carried",
      "--accept-shortcut", "live-4=carried",
      "--accept-shortcut", "perf=carried",
    ]);
    expect(result.exit).toBe(0);
    expect(result.merged).toBe(true);
    expect(result.out).toContain("met: Lead's acceptance (by claude-fable-5-2: 0 stand, 3 deferred, 0 fixed, 1 bar changed)");
    expect(receipt(result).issues).toEqual([
      { n: 1, severity: "medium", disposition: "deferred", detail: "LH-376. reason one." },
      { n: 2, severity: "medium", disposition: "deferred", detail: "LH-376. reason two." },
      { n: 3, severity: "low", disposition: "deferred", detail: "LH-376. reason three." },
    ]);
  });
});
