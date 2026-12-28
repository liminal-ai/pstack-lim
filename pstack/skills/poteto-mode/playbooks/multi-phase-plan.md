### Multi-phase or multi-PR plan

**You own the plan, not the code. The plan is a checklist the lead runs box by box and the operator audits from the evidence.** The plan is the deliverable. Do not implement.

1. When the change is one or two files with an obvious approach, skip the plan. Say so and stop.
2. Settle open questions by prototype before you write. Run `playbooks/prototype.md` for each. Keep the branch, the SHA, and the screenshots for Appendix A. Ask the operator only about a product or preference call that no run can settle. Give options (the **never-block-on-the-human** principle skill).
3. Explore in `poteto-agent` delegates (`delegate_task` children) with an explicit `target` per the Subagents section (the **guard-the-context-window** principle skill). Pick each subagent's effort for the job, per the Subagents section. Each returns file pointers, conventions, test commands, and entry points. No inlined dumps.
4. Copy the skeleton below into the plan file and fill every placeholder. Unless the operator names a path, write the file under `docs/` in the pstack store (the `pstack store` line in the role file (`~/lim-v2/AGENTS.md` or `~/lim-v2/CLAUDE.md`)). Keep every heading and every sub-block in the order shown. One section per PR. One PR is one change with its own evidence (the **sequence-verifiable-units** principle skill). Name the execution playbook in **How to read this**. Default to `playbooks/autopilot-full.md`, where the lead merges each verified PR. Pick `playbooks/autopilot-stack.md` only when the operator asks to land the PRs. A standing program takes `playbooks/orchestrate.md`.
5. Write under `/technical-writing` in full, then `/unslop`. The body is one Diátaxis mode, how-to. Appendices hold explanation and reference. Each heading states the task or the finding. No long dashes. No mid-sentence colons.
6. Run `node ~/.agents/skills/poteto-mode/scripts/check-plan.mjs <plan.md>` and fix every line it prints (the **encode-lessons-in-structure** principle skill).
7. For a plan big enough to deserve it, converge it with reviewers before you hand it back, per `../references/converge-a-design.md`.
8. Hand back. Post the plan path and the script's output. When the request already gave the go to build, start execution under the execution playbook the plan names. When a plan hands off to an execution playbook, close-out, reflect and cleanup run once, at the end of execution. Otherwise ask for the go in chat and stop.

**Verification.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked (the **prove-it-works** principle skill). That sentence is the verification rule. Every verification block opens with it. The live block is mandatory. Its lanes run at the PR head and drive the real surface through the project's verify skill (poteto-mode's Playbooks section), per the **swarm** skill, on the `swarm workers` model (default `codex/gpt-6.2-sol reasoningEffort=high`). Size the lane count to the PR. A narrow PR may need one or two lanes, and a PR that changes several flows gets a lane for each. Each lane is one box with a concrete scenario, the evidence it saves, and its pass predicate. The evidence is what the project's verify skill names, such as a screenshot for a UI or, for a CLI, its output saved to the file the lane names. When a lane cannot get that evidence in full, such as when it skips a real-model call or runs a local stand-in, its scenario says what it ran instead. One lane is the **Regression lane against trunk.** It runs the same load-bearing scenario on trunk and head. If trunk does not have the feature, the lane records that fact and gates the behavior the diff adds plus the end state the user waits for instead of inventing a trunk result. The perf gate is dual-sided. Trunk and head must both produce the named metric. If trunk lacks the feature, also isolate the work the diff adds and set an absolute budget for that work plus the end-to-end state the user waits for. Do not claim a ratio between unlike scenarios. The perf block names the metric, the interleaved probe, the trunk baseline measured first, and the rule with the number that fails. UI review defaults to one narrated before-and-after video at the end of the slice unless the operator asks for something different. Each PR that changes something a user can see or use still carries visual proof per `playbooks/opening-a-pr.md` for the lead's own acceptance. Add a per-PR review gate only when the operator asks to review that PR before merge. Every other PR writes `**Review gate.** None. <PR id> is not review-gated.` and no boxes under it. A PR whose risk is the order of events (queues, Stop, retries, restarts) may add a **Verify, model.** block after the perf block. It runs the project's formal verification skill, or `/create-formal-verification-skill` when the project has none.

**The plan is the record of done.** The verify boxes are what a review must cover, box by box. The Later work appendix holds the scope cuts and every piece of later work, split into decided no, each with its reason, and owed. Close-out files tickets only from owed and names every scope cut. The skeleton's "This plan is the record of done." line turns these checks on in `check-plan.mjs`, so a plan written before them keeps the checks it was written under.

**Verify skill.** Every live block names the project's verify skill, and its lanes drive the app through it. When the project has none, pick the control skill by surface. Browser, Electron, and web UIs use `control-ui`. CLIs and TUIs use `control-cli`. Native mobile uses whatever simulator-driving skill the repo has. A PR that touches two surfaces gets lanes on both. A surface with no verify or control skill is a risk in Appendix C, and its live block still names how each lane drives it.

````markdown
# <Program> plan

<Under ten lines. What changes, for whom, the rule the program enforces, and the PR ids in order.>

## How to read this

One box is one unit of work. Every box names the evidence that checks it. A nested box is a sub-step of the box above it. Check a box only when its evidence exists, a file, a log line, a screenshot, a test run, or a SHA. The body is a how-to. The appendices explain and record.

The program runs `pstack/skills/poteto-mode/playbooks/<execution playbook>.md`. <Which PR ids, if any, stop at merge-ready for operator review or landing. The lead merges the rest per `playbooks/shipping.md` step 4. For UI changes, deliver one narrated before-and-after video at the end of the slice unless the operator asks otherwise.>

Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

This plan is the record of done. A review covers each verify box by its `check-plan.mjs` id, and the Later work appendix holds the scope cuts and all later work.

## Program checklist

### Arm the program

- [ ] State the protocol and this plan to the operator. Start execution when the operator's request gave the go to build. Otherwise ask for the go in chat and wait for it.
- [ ] Read these from trunk at program start. Re-read them at every tick. pstack's trunk is `origin/lim` in the fork, so fetch it first with `git -C ~/lim-v2/code/liminal-plugins/pstack-lim fetch -q`.
  - [ ] `git -C ~/lim-v2/code/liminal-plugins/pstack-lim show origin/lim:pstack/skills/poteto-mode/playbooks/<execution playbook>.md`
  - [ ] `git -C ~/lim-v2/code/liminal-plugins/pstack-lim show origin/lim:pstack/skills/swarm/SKILL.md`
  - [ ] The project's verify skill, from its repo's trunk. When the project has none, `git -C ~/lim-v2/code/liminal-plugins/pstack-lim show origin/lim:<control skill path>`.
  - [ ] `git -C ~/lim-v2/code/liminal-plugins/pstack-lim show origin/lim:pstack/skills/poteto-mode/playbooks/opening-a-pr.md`
  - [ ] `git -C ~/lim-v2/code/liminal-plugins/pstack-lim show origin/lim:pstack/skills/<each other leaf skill the program uses>`
- [ ] On the operator's go, arm the audit tick with the tick prompt below, by the wake mechanism in the role file (`~/lim-v2/AGENTS.md` or `~/lim-v2/CLAUDE.md`). That is a 55-minute T3 `schedule_task`, which keeps a Claude root's one-hour prompt cache warm, in a Claude root too, whose `scheduledTaskId` you keep and delete when no delegated work is left. Never leave the cadence to memory.
- [ ] Use this tick prompt, verbatim. "Re-read the execution playbook from trunk. Audit the operation against it and fix drift in this tick. Probe every active lane and judge progress by side effects only. Stand down a stuck lane and dispatch its replacement now. Then post a short status message to the operator in chat only when the audit found a tracked change that no earlier status message reported, such as a PR opened, a code-ready head, a round launched or closed, a review, an acceptance, a merge, a stuck agent and the action taken, a blocker added or cleared, or a decision only the operator can make. Name every such change and nothing else. Do not repeat a table, the merged list, or an unchanged blocker. If the audit found none, end the turn with no reply text. Either way, log this tick's row in your decision trail. The row names the items reported, or none."
- [ ] On the operator's hold or stand-down, send every running child a zero-writes order at once.

### Brief implementers

- [ ] Brief one implementer per PR to build, check its own work, and return.
- [ ] Follow this dependency graph. Start dependent work after its parent merges, or base it on the parent branch when the execution playbook stacks. Behind an operator-gated PR, stacking on the parent branch and retargeting to trunk after it merges is a judgment call, not a rule either way. A stacked child still waits to merge until its parent lands.
  - [ ] <PR id> and <PR id> are independent and first. Both branch from `main`.
  - [ ] <PR id> after <PR id>.
- [ ] Hold the file boundaries. <PR id or class> touches only `<glob>`.
- [ ] Hold any operator-requested review gate. <PR ids the operator asked to review before merge, or None.> For UI changes, deliver one narrated before-and-after video at the end of the slice unless the operator asks otherwise. Each UI PR still carries visual proof per `playbooks/opening-a-pr.md` for the lead's acceptance.

### PR mechanics, for every PR

- [ ] Resolve the forge once. Default to `gh`; if `command -v origin` succeeds and Origin can resolve the repository, use `origin pr` for every PR operation. Record any fallback to `gh`. Never require `gt`.
- [ ] Open the PR ready, never draft, per **Opening a PR**. Its body declares this plan on its own line, `pstack-plan: <this plan's path> pr=<PR id>`. Use the run's built-in PR tool when it has one, else `origin pr create --status open --base <base-branch>` or `gh pr create --base <base-branch>` according to the resolved forge. A stack child targets its parent branch.
- [ ] Run the repo's lint and typecheck once before the PR-facing push. Push with hooks on.
- [ ] Run `/deslop` before each commit and `/no-comments` before review.
- [ ] Triage every Bugbot and security-reviewer comment per `../references/bugbot-triage.md`.
- [ ] Rebase onto current trunk before the code-ready report and babysit. Keep that merge base in fix rounds. Rebase again only at merge prep, on a `git merge-tree` conflict with trunk, on a CI failure that comes from a change on trunk, or when a known concurrent change to the same files lands.

### Review, acceptance and merge, for every PR

- [ ] A full swarm runs once, at the code-ready head. Another full swarm runs only for new behavior, a redesign, or a large new diff. A rebase, a merge-conflict resolution, or a minor fix gets a single verifier at the new head, on the counterpart of the code author's family (the Counterparts list in the role file), and a wording-only change gets one too, which may shorten re-verification per `playbooks/shipping.md` step 3 and lists each shortcut. Run each full swarm per `pstack/skills/swarm/SKILL.md`. One gates lane. The live lanes from the PR's **Verify, live** block. The perf lane from its **Verify, perf** block. Two or more audit lanes, each with its own focus, that read the diff and the receipts and distrust the PR body. The root audits the receipts in the merge-ready report before it accepts.
- [ ] The verifier's review lists every verify box of the PR's section by its `check-plan.mjs` id, as done, failed with its issue, not applicable with a reason, or skipped, in `playbooks/shipping.md` step 1's format. A skip counts only when the root waives it with a reason on the gate run, `--accept-skip <id>=<reason>`, or defers its owed work to an owner, `--defer <id>=<owner>`, per `playbooks/shipping.md` step 4. A `shortcut` line the review lists counts only when the root accepts it, `--accept-shortcut <id>=<reason>`. Merge through the merge gate with `--plan <this plan> --plan-pr <PR id>`.
- [ ] Judge every issue by the execution playbook's blocking rule, and record the root's acceptance per `playbooks/shipping.md` step 1, with a written reason for each unfixed high, medium, or failed-box issue, and a brief reason or one grouped `lows <n>, <n>:` line for each low left standing or deferred. A failure on trunk behavior in a lane marked `Regression lane against trunk.` is recorded against trunk and does not block the PR. A finding the program will not fix goes into the Later work appendix when it is deferred, as decided no with its reason or as owed. A finding outside the verify boxes stays the root's call. A new head gets a review from the same verifier, except for results that stay valid under the diff rule in `playbooks/shipping.md` step 3.
- [ ] <The merge or handoff rule from the execution playbook, with the diff rule from `playbooks/shipping.md` step 3.>

### Boot recipe, for every live lane

Each live lane runs in its own worktree at the PR head. Drive through the project's verify skill, or `control-ui` or `control-cli` when it has none.

- [ ] `git fetch origin <head-branch> && git checkout <head SHA>`.
- [ ] <Start what the verify skill starts, if anything. Wait for ready.>
- [ ] <Deliver input only through the verify skill's commands. Name the read-only diagnostics.>
- [ ] Save every evidence file to `<run folder>/proof/<pr-id>/lane-<n>/` (per poteto-mode's Run folder section) and return the files with the report.

## <Task as a verb phrase> (<PR id>)

**Depends on.** <PR id, or None.>

**Files.**

- [ ] Edit `<path>`.
- [ ] Create `<path>`.
- [ ] Delete `<path>`.

**Build.**

- [ ] <One change. Name the symbol and the file.>

**You see.**

- [ ] <One observable result, with the exact log line or screen state.>

**Verify, unit.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked.

- [ ] <Test file and the case it gains.> Run `<command>`.

**Verify, live.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Lanes on `<swarm workers model>` at the PR head, driven through `<the project's verify skill>`. Keep as many lanes as the PR needs, numbered from 1, per the boot recipe.

- [ ] Lane 1. Regression lane against trunk. Run <the same load-bearing scenario> at trunk and head. If trunk lacks the feature, record that and gate <the behavior the diff adds plus the end state the user waits for>. Save `<evidence file>`. Pass when <predicate>.
- [ ] Lane 2. <Scenario.> Save `<evidence file>`. Pass when <predicate>.
- [ ] Lane <n>. <Scenario.> Save `<evidence file>`. Pass when <predicate>.

**Verify, perf.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. When the verify skill names a perf comparison and its pass condition, fill these boxes from it.

- [ ] Metric. <What is measured at both trunk and head. If trunk lacks the feature, also name the diff-added work and the end-to-end state the user waits for.>
- [ ] Probe. <The command or procedure, run at trunk and at the head, interleaved. Both sides must produce the metric.>
- [ ] Baseline. Record the trunk <value> first.
- [ ] Rule. <Head against trunk, with the number that fails. If the scenarios differ, add absolute budgets for the diff-added work and the user-visible end state instead of an invalid ratio.>

**Verify, model.** <Keep this block only when the PR's risk is the order of events, such as queues, Stop, retries or restarts. Delete it otherwise.> Run the project's formal verification skill, or `/create-formal-verification-skill` when the project has none.

- [ ] <The property, in the code's words, such as "a stopped envelope never starts".> Run `<the verify skill's command>`. Pass when it holds within <bounds> and fails on the broken variant the skill names.

**Review gate.** None. <PR id> is not review-gated. <When the operator asked to review this PR before merge, replace this line with `The operator reviews before merge.` and add boxes for the requested proof, posting in chat, and stopping at merge-ready until the operator answers.>

**Merge.**

- [ ] Root's acceptance at the exact head SHA, naming the verifier's review.
- [ ] Bugbot triage done.
- [ ] Rebased onto current trunk after the review, whole-PR diff unchanged per `playbooks/shipping.md` step 3.
- [ ] Land per `playbooks/shipping.md` step 4, or stop at verified under the execution playbook.

## Close the program

- [ ] Every box above is checked with its evidence.
- [ ] When the slice changed UI, deliver one narrated before-and-after video of the slice to the operator, unless the operator asked for something different. Delete this box when the slice changes no UI.
- [ ] File the Owed items in the Later work appendix per poteto-mode's close-out rule, as a few tickets grouped by body of work, never one per item, and none for a Decided no item. Add each ticket id to the items it covers.
- [ ] Reply to the operator with the report the execution playbook names. Name every scope cut in the Later work appendix.
- [ ] Delete the audit tick's `schedule_task`.

## Appendix A. Prototype evidence

<Each open question a prototype answered, with the branch, the SHA, and the artifact links. Each question that stays unproven.>

## Appendix B. Alternatives rejected

<Each approach weighed and why it lost.>

## Appendix C. Risks

<Each risk with the PR it lands in and what the lead watches.>

## Appendix D. Links and reading list

<Docs to read before editing. Which PRs get `pstack/skills/how/SKILL.md` and `pstack/skills/interrogate/SKILL.md`. The trail per `pstack/skills/show-me-your-work/SKILL.md`.>

## Appendix. Later work and scope cuts

Keep this appendix current during the run. Each thing the program does not do goes here once, when it is decided. Write `None.` after a heading with nothing under it.

**Scope cuts.** Surfaces and connection modes the program does not ship, such as mobile, desktop, a remote environment, or a command palette entry.

- <Surface or mode.> <What a user there gets instead.>

**Decided no.** Work the program will not do.

- <Item.> No, because <reason>.

**Owed.** Work still to do after the program closes. Close-out files these as a few grouped tickets per poteto-mode's close-out rule.

- <Item.> <Where it was found, and the PR or finding it came from.>
````

**Reply:** the plan path, the PR ids with their dependencies and the review-gated set, the scope cuts, what the prototypes proved and what stays unproven, and the check script's output.
