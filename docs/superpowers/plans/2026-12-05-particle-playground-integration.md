# Particle Playground Integration Implementation Plan

> **For agentic workers:** Adversarial-driven development is selected for the simulation and canvas-client implementation leaves. The root coordinator owns integration and final acceptance across the two Orca service branches. Track steps with checkboxes (`- [ ]`).

**Goal:** Integrate the independently reviewed simulation and canvas-client subprojects into a runnable particle playground and verify the approved design end to end.

**Architecture:** The root coordinator accepts only service commits that their evaluators have checked against the spec. It integrates the two subproject branches, resolves contract issues at the root, and verifies the combined browser page plus the complete Node test suite.

**Tech Stack:** Git, Orca orchestration, a static HTTP server with JavaScript MIME support for `.mjs`, Orca embedded browser, Node's built-in test runner.

**Spec:** [Particle Playground Design](../specs/2026-12-05-particle-playground-design.md)

## Global Constraints

- The application lives in `experiments/particle-playground/`.
- Do not add a framework, bundler, or runtime dependency.
- The logical playfield is 1000 by 600 units.
- The simulation has a limit of 300 particles.
- A non-positive or non-finite time step is a no-op; a valid step is capped at 50 ms.
- The page has no persistence, audio, or touch-specific controls.
- No deployment or publishing is part of this exercise.

---

## Files

- Create `experiments/particle-playground/README.md` with run and test instructions after both service branches are accepted.
- Integrate the simulation lead's `simulation.mjs` and `simulation.test.mjs`.
- Integrate the canvas-client lead's `index.html`, `styles.css`, `main.mjs`, `main.test.mjs`, `playground.mjs`, and `playground.test.mjs`.
- Root-owned changes to shared files are limited to integration fixes agreed with the relevant service lead.

## Orca dispatch

The user selected Orca defaults for all roles. Use the installed `omp` agent ID for both service leads, their implementation workers, and their evaluators; leave model and effort unset so Orca applies configured defaults. This caller is in a folder workspace; target the registered nested Git repo with `--repo id:6b77c2ba-fdad-47ef-8f2e-89a1590840ad` on each root `new-child` start. Start the simulation and canvas-client leads together with `orca orchestration worker-start --environment local --worktree new-child`, names `simulation` and `canvas-client`, and their respective plan files as `--spec-file`. Each lead owns its scoped plan, starts an implementer/evaluator pair in its child workspace using `--worktree current` and the same resolved role choices, and returns its accepted branch/commit and evidence. Record both dispatch IDs and follow each receipt's `next` action.

### Task 1: Accept and integrate the simulation service

**Files:**

- Integrate: `experiments/particle-playground/simulation.mjs`
- Integrate: `experiments/particle-playground/simulation.test.mjs`

**Interfaces:**

- Consumes: the simulation service lead's branch/commit, evaluator verdict, and test output.
- Produces: an integrated core matching the approved API and passing `node --test experiments/particle-playground/simulation.test.mjs`.

- [x] **Step 1: Confirm the evaluator's checked revision and acceptance report**

Require the dispatch ID's final report to name the exact revision, acceptance criteria exercised, commands run, and an **Accepted** verdict. If blockers remain, send the finding to the lead for its implementer/evaluator loop; do not integrate an unresolved revision.

- [x] **Step 2: Integrate the accepted core commit**

Bring in the reported commit using Orca's service-branch integration workflow. Preserve the client-owned files and check `git status --short` before resolving conflicts.

Run `git merge --no-ff` with the exact simulation branch name reported by its accepted service lead.

- [x] **Step 3: Run the core suite from the integrated revision**

Run: `node --test experiments/particle-playground/simulation.test.mjs`

Expected: all simulation tests pass at the integrated revision.

### Task 2: Accept and integrate the canvas client

**Files:**

- Integrate: `experiments/particle-playground/index.html`
- Integrate: `experiments/particle-playground/styles.css`
- Integrate: `experiments/particle-playground/main.mjs`
- Integrate: `experiments/particle-playground/main.test.mjs`
- Integrate: `experiments/particle-playground/playground.mjs`
- Integrate: `experiments/particle-playground/playground.test.mjs`

**Interfaces:**

- Consumes: the integrated simulation API and the canvas-client lead's branch/commit, evaluator verdict, and test output.
- Produces: an integrated browser page that imports the simulation contract without adapters or undocumented API changes.

- [x] **Step 1: Confirm the evaluator's checked revision and acceptance report**

Require the client evaluator's **Accepted** verdict and independent checks for click mapping, controls, rendering, the 300-particle capacity, the unavailable-canvas error, and keyboard access. If the client lead had to assume a changed simulation API, resolve the contract with the simulation lead before integration.

- [x] **Step 2: Integrate the accepted client commit**

Bring in the reported commit with the simulation branch present. Resolve only conflicts that affect integration and preserve the approved contract; ask the owning lead for a code change if the fix crosses its boundary.

Run `git merge --no-ff` with the exact canvas-client branch name reported by its accepted service lead.

- [x] **Step 3: Run every unit test from the integrated revision**

Run: `node --test experiments/particle-playground/simulation.test.mjs experiments/particle-playground/playground.test.mjs experiments/particle-playground/main.test.mjs`

Expected: all simulation and controller tests pass.

### Task 3: Document launch and verify the combined app

**Files:**

- Create: `experiments/particle-playground/README.md`

**Interfaces:**

- Consumes: the integrated project files and tests.
- Produces: exact local run/test commands and end-to-end evidence for the approved user experience.

- [x] **Step 1: Write exact run and test instructions**

Document commands from the repository root:

```powershell
npx --yes serve experiments/particle-playground -l 8000
```

Use a static server that labels `.mjs` modules as JavaScript. The built in Python server returned `text/plain` for `.mjs` on the verified Windows setup, which browsers reject for module imports.

Open `http://localhost:8000/` in the Orca embedded browser. In a second terminal, run:

```powershell
node --test experiments/particle-playground/simulation.test.mjs experiments/particle-playground/playground.test.mjs experiments/particle-playground/main.test.mjs
```

- [x] **Step 2: Verify the browser experience through Orca**

Use the version-matched Orca browser guide. Confirm the page loads without console errors; clicking adds a particle at the pointer; particles move and bounce; Pause stops motion and Resume restarts it; Clear empties the scene and updates the count; the canvas scales while preserving its 5:3 ratio; and controls work with keyboard focus. The controller test suite separately verifies capacity feedback at the 300-particle limit.

- [x] **Step 3: Record evidence and commit the README**

Integrated revision before documentation: `1c09a50`. Combined test command: `node --test experiments/particle-playground/simulation.test.mjs experiments/particle-playground/playground.test.mjs experiments/particle-playground/main.test.mjs` (44/44 passed). Both service evaluators accepted their revisions; the canvas evaluator reported 12/12 independent headless Chrome checks. The root Orca browser check loaded without console errors, added particles by canvas click, observed an unchanged pixel centroid during a 600 ms pause and movement after resume, cleared to zero, scaled the canvas at a 640 px viewport to 608 × 364.8 (5:3), and activated Pause and Clear by keyboard. The run command was verified with `.mjs` served as `application/javascript`. Commit the README and this completed plan with:

```text
git add experiments/particle-playground/README.md docs/superpowers/plans/2026-12-05-particle-playground-integration.md
git commit -m "docs: add particle playground run instructions"
```
