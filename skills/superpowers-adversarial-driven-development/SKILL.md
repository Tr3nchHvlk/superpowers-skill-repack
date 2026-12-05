---
name: adversarial-driven-development
description: Use when the user selects adversarial development at implementation handoff or explicitly requests test-driven implementation with a dedicated evaluator per task and repeated independent verification of fixes.
---

# Adversarial-Driven Development

Start from the selected implementation plan or the approved brief for a bounded change. This is an opt-in execution method across all supported tools. It has the highest setup and token cost because each implementer has an independent evaluator throughout development and fixes.

Use [subagent-driven development](../superpowers-subagent-driven-development/SKILL.md) for task briefs, implementer ownership, progress tracking, and whole-branch review. Use [test-driven development](../superpowers-test-driven-development/SKILL.md) for behavior changes and bug fixes. The paired workflow below governs evaluator timing, independent checks, and acceptance. For a written plan, reuse its existing ledger and review-package helpers. For a bounded change, brief one pair directly from the approved design.

## Pair each implementation leaf with an evaluator

In a native harness, the parent uses its default subagent tool to dispatch the implementer and evaluator as siblings. Both report directly to that parent. For Orca-managed workers, the [Orca guide](../superpowers-using-superpowers/references/orca-tools.md) covers workspace placement and the root's per-role harness and model choices before dispatch. Reserve capacity for both roles when scheduling tasks.

Give both agents the same task boundary, acceptance criteria, and starting revision. Give the implementer ownership of edits and fixes. Give the evaluator independent access to the work and authority to inspect changes and run checks without editing the deliverable. Start both together where supported. While the implementer works, the evaluator derives its own checks from the requirements, including cases the implementation plan might overlook.

**Implementer brief.** For each new behavior, write a focused test and run it against the baseline. Record the command, expected failure, and observed output. Once it fails for the intended reason, write the minimal production change, rerun the test, and refactor while it and the relevant suite stay green. Send the parent the red and green evidence with the revision. Apply the same cycle to behavioral defects found in review.

**Evaluator brief.** Use the [evaluator prompt](evaluator-prompt.md) for the initial dispatch and follow-ups. Ask the evaluator to identify an observable failure for each material criterion, assess whether the implementer's tests could detect it, and run independent checks on a named revision. For test design, use [Writing Good Tests](../superpowers-test-driven-development/writing-good-tests.md).

## Review at checkpoints and after fixes

1. **Share a reviewable change.** At a meaningful checkpoint, the implementer sends the parent a commit, patch, or identifiable artifact and its test evidence. The parent passes the checkpoint to the evaluator. Review a stable snapshot when the implementer continues editing. An evaluator that finishes preparing checks early can be resumed when the artifact is ready.
2. **Challenge the outcome.** The evaluator inspects the actual change, exercises acceptance criteria and plausible failure cases, and reports the revision checked. For a finding, give the expected and observed behavior, a reproducible check or precise evidence, and the criterion affected. For example, if search results should be private, test the same query under two independent accounts.
3. **Drive the fix.** The parent sends actionable findings to the implementer, who returns the revised artifact and covering checks. The evaluator rechecks the original failure and behavior affected by the fix. Record the revision, remaining findings, and result each round. If the agents disagree, use the requirement and reproducible evidence to resolve it.
4. **Decide completion.** Accept the leaf when the evaluator verifies the final revision against the criteria and the parent confirms all blocking findings are resolved. Record the verdict and revision beside the task. If a required check is unavailable, five fix rounds elapse with blockers open, or the user's budget runs out before acceptance, record the open findings and report the task as unresolved. Continue independent tasks where possible. The coordinator verifies any acceptance criteria that span tasks.

The evaluator supplies the task's spec-compliance and quality review and its scoped re-reviews. Once all tasks pass, perform the final whole-branch review and verify the integrated result before [finishing the development branch](../superpowers-finishing-a-development-branch/SKILL.md).

## Dispatch with the selected tool

Use separate agent contexts for the pair. On tools with one-shot dispatch, the parent can carry the evaluator's check plan, checkpoint, and outstanding findings into a fresh evaluation call. If concurrency is unavailable, prepare checks in an independent evaluator session first, then alternate at checkpoints and disclose the sequential execution. If independent dispatch itself is unavailable, tell the user that adversarial mode requires it.

| Tool | Dispatch the pair |
| --- | --- |
| [Codex](../superpowers-using-superpowers/references/codex-tools.md) | Spawn separate implementer and evaluator agents. Use the available follow-up mechanism for checkpoints and fixes. |
| [Kilo Code](../superpowers-using-superpowers/references/kilo-tools.md) | Start two general tasks in parallel. Resume each role with its own task ID. |
| [Pi](../superpowers-using-superpowers/references/pi-tools.md) | Use the installed subagent extension's parallel or async dispatch when available. Check which resume operations it exposes. |
| [Antigravity](../superpowers-using-superpowers/references/antigravity-tools.md) | Use separate `invoke_subagent` calls. Choose `research` for inspection or `self` with a review-only brief when validation requires execution. |
| [Hermes](../superpowers-using-superpowers/references/hermes-tools.md) | Delegate separate leaf tasks and give the evaluator the toolsets needed to inspect and verify the artifact. |
| [Gemini CLI](../superpowers-using-superpowers/references/gemini-tools.md) | Invoke two generalists with separate briefs in the same response. Supply the checkpoint to the evaluator on re-review. |
| [Orca](../superpowers-using-superpowers/references/orca-tools.md) | Resolve the roles at the root, then start both supervised workers in the parent's current workspace. Address each by its dispatch ID. |

For a harness using the book's native general-purpose subagent templates, dispatch each brief through its available agent tool and apply the same review loop.
