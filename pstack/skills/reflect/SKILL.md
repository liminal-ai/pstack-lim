---
name: reflect
description: Spawn four parallel review subagents over the active transcript, record what happened with evidence and a classification, capture shift-left moments, and save it for the next retro round. Applies nothing. Use when the user says reflect.
---

# Reflect

Record what happened in the current conversation, with evidence, for the next retro round. Reflect applies nothing. A retro round reads several threads' reflects together before anything changes, so changes rest on a broader view than one thread.

Invoke when the user says "reflect" or "/reflect". Skip when the conversation is trivial or off-topic.

## 1. Locate the active transcript

Before fanning out, find this conversation's transcript. It is this T3 thread, whose ID `t3_thread_list` returns as `currentThreadId`. Reviewers and the synthesizer read it with `t3_thread_read` using `view: "activity"`, starting at `afterPosition: -1` and advancing with `afterPosition: nextPosition` while `hasMore` is true. Omitting `afterPosition` returns only the newest page with `hasMore: false`. For truncated items, read again with `itemId` and `textOffset: nextTextOffset`. Do not read threads outside this project. `t3_thread_read` accepts any thread ID, so that scope is yours to keep. If the thread cannot be read, pass a tight digest of the session instead.

## 2. Spawn four reviewers in parallel

One message, four `delegate_task` calls (`mode: "async"`), each in a read-only role (no file writes, no external mutation, as its template says). Reviewers keep their MCP tools to look up the tickets, chat threads, and observability traces the transcript references.

Each reviewer and the synthesizer name a role line in the role file (`~/lim-v2/AGENTS.md` or `~/lim-v2/CLAUDE.md`) and a default. Set `delegate_task`'s `target` to that line's entry, or to the default if the file or the line is missing. Omit `target` when the value is `auto` or `inherit-parent`. If `delegate_task` rejects an entry, use the default and say so. If it rejects the default, use the closest model of the same family that `orchestrator_capabilities` lists. Pick each subagent's effort for the job, per the Subagents section of the **poteto-mode** skill.

| Lens | Role line | Default `target` | Prompt template |
|---|---|---|---|
| Judgment | `reflect judgment, divergent, synthesizer` | `claudeAgent/claude-opus-5-5 effort=high` | `references/judgment-reviewer.md` |
| Tooling | `reflect tooling` | `codex/gpt-6.1-terra reasoningEffort=high` | `references/tooling-reviewer.md` |
| Divergent | `reflect judgment, divergent, synthesizer` | `claudeAgent/claude-opus-5-5 effort=high` | `references/divergent-reviewer.md` |
| Shift left | `reflect judgment, divergent, synthesizer` | `claudeAgent/claude-opus-5-5 effort=high` | `references/shift-left-reviewer.md` |

The judgment reviewer also reviews each written justification the lead made in the thread: each issue it let stand or deferred, each failed box it accepted, and each skip, shortcut or changed bar it accepted. It judges each choice against the whole thread, so later rounds can see where the lead's judgment holds and where it does not. The shift-left reviewer records an uncapped chronological list of late catches and manual interventions, including costly successes, before naming up to three candidates with pointers for retro. It does not use the instruction-failure categories. Pass each template verbatim, substituting the thread ID or digest where marked. Each reviewer's findings are its final message, which `task_status` returns.

## 3. Synthesize

One `delegate_task` call, `target` from the `reflect judgment, divergent, synthesizer` line (default `claudeAgent/claude-opus-5-5 effort=high`), in a read-only role like the reviewers. It keeps its MCP tools to spot-verify citations. Pass `references/synthesizer.md` verbatim, substituting the source thread ID or digest and inlining each reviewer's full output where marked. It returns the merged process observations with evidence and classifications, the `## Shift left` section, and any decision that cannot wait for the round. That `## Shift left` section links `shift-left.md` once and marks entries unverified unless explicitly confirmed. It records verification results, missing evidence, corrections, disputes, and the shift-left candidates. Its first line, `coveredThroughSeq: <n>`, is the last thread position all four reviewers read, so a reader of `synthesis.md` can tell which activity came after the reflect.

## 4. Save

Everything this reflect produced goes in this thread's home in the pstack store. `node ~/.agents/skills/reflect/scripts/retro.mjs reflect <thread-id> --title "<thread title>" --project <project>` creates a folder there for this reflect and prints its path. Write each reviewer's output in it as `judgment.md`, `tooling.md`, `divergent.md`, and `shift-left.md`, and the synthesizer's as `synthesis.md`. Confirm all five files exist before running `retro.mjs register`, because the registry script checks only `synthesis.md`. Then run `retro.mjs register <thread-id> --reflected <that folder>`, adding `--trail <path>` for each decision log or process record this thread kept, and `--model <provider>/<model>@run-<ordinal>` for each model the thread ran on, from the first run on that model in `t3_thread_read`'s `recentRuns` (raise `runLimit` to 50). When the thread has more runs than that, give the earlier changes by date (`@<YYYY-MM-DD>`). The script copies a trail that could vanish into the home and links one that is safe. The store's `retro/` folder is a git repo backed up to the private repo `liminal-ai/pstack-retros`. After each write the script saves it, syncs it with the other machines, scans it for secrets and pushes it. A thread export, the folder `retro-export-thread` writes with its `MANIFEST.json`, is never pushed. `retro.mjs close <round>` moves the round's exports to `/archive/retro/<round>/`, `retro.mjs archive <round>` does the same for a round closed earlier, and `open` deletes archived rounds more than a week old. Save and push only through the retro commands, and never run git in the retro folder. If the script reports a conflict it cannot settle, it names the files, and the next write retries once they are resolved.

## 5. Summarize for the user

In a few lines, say what the reflect found and where it is saved (`<reflect folder>`). List the gaps it found in the project's verify skill and merge brief. The thread's closing upkeep pass (poteto-mode's Playbooks section) fixes those in the project. Raise a decision only when it is a product or ops call that cannot wait for the next round, such as a running service to stop or data at risk. Everything else, shift-left candidates included, waits for the round. Propose no pstack skill edits, ask for no approvals, and file nothing.

## Retro rounds

A retro round reviews several threads' reflects together. Run it with the `retro` skill at `~/lim-v2/skills/retro/`. Reflect keeps the round's records: `retro.mjs status` writes `REGISTRY.md` in the store's `retro/` folder and says whether a round is due, `retro.mjs open` copies the homes of the threads with waiting reflects into a new round folder, and `retro.mjs close <round>` refuses until the round holds `synthesis.md`, `decisions.md` and `merge-gate.md`.
