---
name: no-prose
description: "Audit unstructured agent-facing prose, replace enforceable rules with code, types, lints, and tests, and prune remaining text by blinded ablation. AGENTS.md and CLAUDE.md changes go to Lee as exact text for approval. Use for /no-prose."
---

# No prose

Audit unstructured agent-facing text in scope, replace enforceable rules with executable code, types, lints, or tests, and keep only prose that proves its value under blinded ablation.

Scope defaults to the repository root, or to the directories and files the caller names.

## AGENTS.md and CLAUDE.md need Lee's approval

Any `AGENTS.md` or `CLAUDE.md`, at any level, changes only with Lee's approval of the exact text. That includes creating a new one, such as a nested file that scopes a rule to one folder. Propose each edit, removal or new file as the exact before and after text, with the reason and the evidence: the check that now enforces the rule, or the ablation result. Make no change to these files until Lee approves that text, and then apply only what he approved, word for word.

The ablation arms in step 3 may change these files only inside throwaway repos under `~/.cache/`, built as step 3 says. Those changes never reach a branch of the real repo.

## 1. Inventory and classify

List every unstructured agent-facing file in scope, including `AGENTS.md`, `CLAUDE.md`, `FORK.md`, `.agents/merge-brief.md`, `.agents/skills/**`, and architecture or spec docs. Audit each skill at its source in git, such as `pstack/skills/` in pstack-lim or `skills/` in `~/lim-v2`. Never edit the installed copies in `~/.agents/skills/`. For multi-file audits, record each file's byte size and total bytes before and after edits. Classify each individual claim, not just whole files, into restates code or types, mechanically enforceable, or irreducible judgment call.

## 2. Enforce first and delete dead prose

Apply the **principle-encode-lessons-in-structure** skill before ablating any prose.

1. Delete claims that restate code, types, package scripts, or rules an existing linter or compiler check already enforces.
2. Convert remaining mechanically enforceable claims in scope into types, typed APIs, lints whose error messages name the replacement, or tests. Verify each new check fails on a real violation, then delete the replaced prose completely. Never leave duplicate prose beside the check.
3. Never delete an operational, runtime, or security rule based on a speculative sketch for code you did not inspect or edit. Keep operational, risk, and policy guardrails until real enforcing code exists and passes verification.
4. Propose shrinking always-on root files such as `AGENTS.md` and `CLAUDE.md` to concise survivors that checks cannot catch, per the approval rule above. Keep task-specific judgment calls in on-demand skills instead of moving them into always-on root files.

In `AGENTS.md` and `CLAUDE.md`, points 1 and 2 also stop at a proposal: build and verify the check, then propose the removal of the prose it replaces. Text proposed for removal still counts as surviving until Lee approves the removal.

If zero prose survives Step 2, or if you are reviewing a single short file whose only survivors are concise unencodable operational or policy guardrails, stop here and reply concisely without adding an ablation section or byte-count ceremony. When the only survivors are proposals waiting on Lee, stop here too and give him the proposals. When the caller only asked for an audit and pruned files across multiple docs, close with a brief next-step pointer to Step 3 for the surviving prose instead of padding the reply with an unrun plan.

## 3. Run a blinded ablation eval on surviving prose

Follow the [Eval playbook](../poteto-mode/playbooks/eval.md) of the **poteto-mode** skill for blinding and grading hygiene whenever surviving prose remains to justify. Step 3 does not wait for Lee's answers on step 2's proposals.

1. Pick 1 or 2 representative real tasks from the repository, each with an objective rubric and automated stress or probe tests.
2. Pre-register the prune rule before running any arm. For example, drop the larger text set unless its median beats the smaller set by at least 2 points with no probe regressions.
3. Build each arm outside every folder that holds an `AGENTS.md` or `CLAUDE.md`, because Claude-family harnesses load those files from each parent folder of the workspace, and a candidate working in your checkout loads your full root files in every condition. Use a folder `~/.cache/<run name>/`, not the run folder (FORK.md's Scratch row names this exception). For each replicate:
   - Pick a project-shaped run name and arm names, such as `orchid-api` and `client-portal`, that name neither the skill, the experiment, the condition nor the replicate. Keep the name-to-condition map in your run folder.
   - Mirror the parent folders a real session loads. Copy each instruction file the repo's sessions get from a parent folder, such as `~/lim-v2/AGENTS.md` for a repo under `~/lim-v2/code/`, to `~/.cache/<run name>/<opaque name>/`, and put the repo one level down, in `<opaque name>/repo/`.
   - Build the repo as a throwaway repo with no history and no link to yours: `git archive HEAD | tar -x -C <opaque name>/repo`, then `git init` there. Step 2's proposals are never on disk, so every arm starts from the committed instructions.
   - Write the condition's text into the repo and the parent copies, commit the repo's changes, and tag that commit `start` with `git tag start`. The candidate's work diffs against it. Save a copy of the parent copies in your run folder, then make them read-only with `chmod a-w`.
   - Register `<opaque name>/repo` as a scratch T3 project with `t3_project_create`, and start the candidate in it with `t3_thread_launch` and that `projectId`. `delegate_task` can't do this: it refuses a local `target.projectId` other than your own, and its `isolation: "worktree"` checks out your own head. Wait on each arm with `t3_thread_wait`. Each scratch project shows in Lee's project list until step 7 deletes it.
   - Tell the candidate to commit nothing and push nothing. Don't tell it that other arms exist.
4. Run 3 fresh isolated replicates per condition:
   - Condition A has the full current instructions, as committed, with the parent-folder copies unchanged.
   - Condition B has domain-only instructions, in the repo and in the parent-folder copies.
   - Condition C has minimal root instructions only, with no parent-folder copies, none of the repo's own skills (`.agents/skills/**`), and no extra docs.

   User-level files load in every arm: the per-user skills in `~/.agents/skills/` and any user-level instruction file, such as `~/.claude/CLAUDE.md`. This eval cannot measure them. Leave them out of the prune rule, and don't read a null result as evidence against them.
5. Audit every run's transcript, and save the audit and the transcript excerpts it cites in your run folder's `proof/`, because step 7's cleanup deletes the threads. Audit each one per the Eval playbook's step 6, reading each arm's thread by the `threadId` that `t3_thread_launch` returned (these threads sit in the scratch projects, which the playbook's same-project rule allows here), for actual file opens and leaks. Distinguish files the agent actually opened from files merely sitting in the system prompt, and flag any cross-condition read of git history, sibling branches, or other runs.
6. Grade blinded diffs and built artifacts only. Take each candidate's diff with `git add -A && git diff --cached start` in its arm's repo, so new files are in it and the condition's own text is not. Check each arm's parent copies against your saved copy, and report any change as a leak. Strip branch names, commit SHAs, folder names, and agent notes before grading. Score with automated probe tests plus a separate judge model from another vendor, counterbalancing order for pairwise comparisons.
7. After grading, delete `~/.cache/<run name>/` with every arm in it and delete its scratch T3 project with `t3_project_delete` and `force: true`, since the project still holds the arm's thread. Then check your own checkout: `git status --porcelain -- '*AGENTS.md' '*CLAUDE.md'` prints nothing, and `git diff <merge base> HEAD -- '*AGENTS.md' '*CLAUDE.md'` shows only changes Lee approved.

## 4. Report, prune by the rule, and encode failures

1. Report the scorecard across Conditions A, B, and C with medians, replicate spreads, probe pass rates, and byte sizes before and after.
2. List every doc and skill that was never opened, every leak or blinding defect found in transcripts or artifacts, and every case where extra text helped or hurt.
3. Delete every doc, rule, or skill that fails the pre-registered prune rule. Never rationalize keeping prose that missed the bar. For `AGENTS.md` and `CLAUDE.md`, list what failed the rule as proposed removals for Lee, and don't delete them.
4. Convert every recurring failure mode seen across replicates into a test, type, or lint instead of adding new prose.
