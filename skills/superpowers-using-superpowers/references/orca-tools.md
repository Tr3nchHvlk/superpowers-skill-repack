# Agent-driven development with Orca

Use Orca supervised workers when the coordinator owns the result and needs each worker to report back. Choose the layout by ownership. A small project can have several agents sharing one checkout. Independent services can each have a lead, a checkout, and their own implementation and review workers.

## Resolve the CLI and launch defaults

In the command templates, replace `ORCA` with the executable selected by the installed `orca-cli` skill. Prefer `ORCA_CLI_COMMAND` when set. Load the guides shipped with that executable so the commands match the running version.

```text
ORCA skills get orca-cli
ORCA skills get orchestration
ORCA agent installed --environment local --worktree current --json
```

For a fresh local worker, pass the `id` of the entry in `result.agents` with `default: true` as `--agent <agent-id>`. Orca requires the flag. If the user chose a harness, use its installed ID for the roles they specified. If the default cannot be resolved, report that and ask which installed agent to use. List order and the coordinator's own harness do not indicate the user's default.

Leave `--model` and `--effort` unset to use the configured defaults. Apply an explicit user override only to its intended roles and use the installed CLI's supported flags. This rule covers leads, implementers, reviewers, and fix rounds, including when a Superpowers prompt template contains a model placeholder.

## Ask the user for role choices before dispatch

The root session asks once per run, before starting workers. Show the installed harnesses and identify Orca's default. Ask for a harness and model for each applicable role in one message. Offer **Orca defaults for all roles** as a single answer. Carry forward choices the user already supplied and wait for answers to the remaining roles.

| Selected approach | Roles the root asks about |
| --- | --- |
| One-dimensional | In-workspace worker |
| Two-dimensional | Service lead (master), implementation leaf |
| Adversarial in one workspace | In-workspace implementation leaf, evaluator |
| Adversarial across subprojects | Service lead (master), implementation leaf, evaluator |

For example, ask “Which harness and model should the service leads, implementers, and evaluators use? You can choose Orca defaults for all three or specify each separately.” A harness-only answer uses that harness's configured model. Resolve each requested harness against the installed IDs. If a requested combination cannot launch, clarify that role with the user before substituting a different choice.

Record the choices in the run brief and include the applicable worker roles in every service lead's instructions. Reuse them for subsequent tasks and fix rounds. Service leads can then launch their own pairs without asking the user again.

## One dimension — one shared workspace

The coordinator starts each worker from its own workspace. Put the task, allowed files, acceptance criteria, and expected evidence into a self-contained brief. For example, one worker can implement a parser while another writes fixtures in a separate directory. Sequence overlapping edits and start the reviewer once the implementation is ready to inspect.

```text
ORCA orchestration worker-start --environment local --worktree current --agent <agent-id> --spec-file <task-brief> --json
```

Each start opens a fresh agent on the same files. For concurrent starts, use the installed orchestration guide's `references/parallel-start.md` recipe and keep the receipt for each dispatch.

## Two dimensions — one workspace and lead per subproject

1. **Root coordinator.** Identify the independent deliverables and agree on the contracts they share. For a backend split into database, search, and auth services, give each lead its service directory, interface contract, dependencies, and service-level acceptance checks. Assign ownership of shared schemas or root configuration explicitly.
2. **Select the Git checkout before launching.** When the root session is in an Orca Folder workspace, use the existing nested Git checkout that contains the service code. Check its local registration from the Folder workspace:

   ```text
   ORCA project setups --environment local --json
   ```

   In `result.setups`, match the checkout's absolute path and use the `repoId` from its ready local Git row (`kind: git`, `hostId: local`, `setupState: ready`). The parent Folder has its own row and ID. If the checkout is missing from a successful listing, confirm its Git root and register that existing directory:

   ```text
   git -C "<nested-checkout-path>" rev-parse --show-toplevel
   ORCA repo add --environment local --path "<absolute-git-root>" --kind git --json
   ORCA project setups --environment local --json
   ```

   Use the Git root printed by the first command for `--path`. If there is no existing checkout for the work, ask which Git repository to use. Never run `git init` in the user's Folder to satisfy this prerequisite.
3. **Start one lead per service.** From the root **Folder workspace**, pass the exact Git repo ID on every `new-child` start. Give each service its own name and brief. For parallel starts, use the orchestration guide's `references/parallel-start.md` recipe and keep every receipt.

   ```text
   ORCA orchestration worker-start --environment local --worktree new-child --repo id:<repoId> --name <service> --agent <agent-id> --spec-file <service-brief> --json
   ```

   Each child is a Git worktree owned by the selected repository and attached to the calling Folder workspace. For example, with the root in the `superpowers-skill` Folder's `master` workspace and the code in `superpowers-skill-repack`, leads named `simulation` and `canvas-client` get separate checkouts of `superpowers-skill-repack`. Orca lists attached worktrees on the Folder workspace. This command creates no sibling Folder workspaces alongside `master`.

   If the root session is already **in the intended Git project's workspace**, use the same `new-child` command with `--repo` omitted. Record each service, worktree, and dispatch ID from its receipt. For other placements, load `ORCA skills get orchestration --reference references/placement-and-remote.md`.
4. **Service lead.** Give each lead explicit authority to coordinate its own workers. For example, a search brief could say:

   > Own the search service through planning, implementation, review, fixes, and service tests. You may start Orca workers in your search workspace using the one-dimensional workflow. Keep edits within the search service. Ask the root coordinator about changes to the shared API. Return the branch and commit, contract changes, test results, and any blockers.

   The lead runs the shared-workspace command **from its service workspace**, where `current` resolves to that checkout. It coordinates its workers' reports and verifies the service before reporting upstream through its original dispatch. The root remains responsible for cross-service dependencies.
5. **Root integration.** Collect each lead's branch and commit, integrate the service changes within the user's authorized scope, and check the contracts together. For example, exercise an authenticated search against the database. Report service results, integration evidence, and any unresolved dependencies.

## Adversarial mode — paired workers in either layout

Follow the [adversarial-driven development](../../superpowers-adversarial-driven-development/SKILL.md). From the workspace that owns the implementation leaf, the root or service lead starts two supervised workers together using the parallel-start recipe above. Substitute the harness for each role and add its selected model flag when applicable.

```text
ORCA orchestration worker-start --environment local --worktree current --agent <implementer-id> --spec-file <implementation-brief> --json
ORCA orchestration worker-start --environment local --worktree current --agent <evaluator-id> --spec-file <evaluation-brief> --json
```

Keep both dispatch IDs with the leaf task. Send reviewable revisions to the evaluator and verified findings to the implementer. If the evaluator already reported its initial checks, send the revision to its dispatch as a follow-up task. Close the leaf when the final evaluation meets the acceptance criteria.

## Reporting at either level

Follow the start receipt's `next` action. When waiting on workers, end the turn so Orca can wake the coordinator with mail. A worker uses the `ask` and `worker_done` instructions in its dispatch preamble. The coordinator answers questions with `orchestration reply --id <message_id> --body "<answer>"` and sends fixes with `orchestration send --to dispatch:<dispatch_id> --subject "<topic>" --body "<change>"`. Treat a failed or uncertain start according to its receipt and the installed recovery guide before attempting another launch.
