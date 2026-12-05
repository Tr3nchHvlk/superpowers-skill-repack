# Particle Playground Simulation Implementation Plan

> **For agentic workers:** Adversarial-driven development is selected. A simulation lead owns this subproject in its Orca child worktree and coordinates an implementer/evaluator pair. The implementer writes tests first; the evaluator checks each reviewable revision independently. Track steps with checkboxes (`- [ ]`).

**Goal:** Deliver a deterministic, tested particle simulation module that the canvas client can use through the approved contract.

**Architecture:** Keep all simulation state and physics in one browser/Node-compatible ES module. The module exposes creation, particle admission, time stepping, and clearing; it has no DOM or canvas dependencies.

**Tech Stack:** JavaScript ES modules (`.mjs`), Node's built-in `node:test` and `node:assert/strict`.

**Spec:** [Particle Playground Design](../specs/2026-12-05-particle-playground-design.md)

## Global Constraints

- Use browser-native HTML, CSS, JavaScript modules, and the Canvas 2D API.
- Do not add a framework, bundler, or runtime dependency.
- Use Node's built-in test runner for the simulation tests.
- The simulation has a limit of 300 particles.
- A non-positive or non-finite time step is a no-op; a valid step is capped at 50 ms.
- The logical playfield is 1000 by 600 units.
- Particles move in straight lines and bounce off the canvas edges. They do not collide with one another, accelerate, or disappear over time.

---

## Files

- Create `experiments/particle-playground/simulation.mjs` for simulation state and pure-environment physics functions.
- Create `experiments/particle-playground/simulation.test.mjs` for deterministic unit tests.
- Do not edit the client files or change the public contract without the root coordinator's agreement.

## Orca service lead instructions

- The root resolved all role choices with the user: use the installed `omp` harness for the service lead, implementation worker, and evaluator, with Orca's configured model. Do not pass `--model` or `--effort`, and do not ask the user for role choices again.
- Own only `experiments/particle-playground/simulation.mjs` and `experiments/particle-playground/simulation.test.mjs`. Coordinate any public-contract change with the root coordinator before implementation.
- Start one implementation worker and one evaluator together in this service workspace. Use Orca supervised workers, the `current` workspace, `--environment local`, and the `omp` agent ID for both. The implementer follows the red/green steps below. The evaluator uses `skills/superpowers-adversarial-driven-development/evaluator-prompt.md`, derives independent checks, and has no edit ownership.
- At each checkpoint, give the evaluator the exact candidate revision and the implementer's red/green evidence. Send findings to the implementer, then have the evaluator verify each fix. Do not report completion until the evaluator accepts the final revision.
- Report the service branch and final commit, implementer/evaluator dispatch IDs, test commands and results, the evaluator verdict, and any remaining blockers to the root coordinator.

### Task 1: Create state and admit particles

**Files:**

- Create: `experiments/particle-playground/simulation.mjs`
- Create: `experiments/particle-playground/simulation.test.mjs`

**Interfaces:**

- Consumes: none.
- Produces: `createSimulation({ maxParticles })` returns `{ maxParticles, particles: [] }`; `addParticle(simulation, particle)` appends a valid copy and returns `true`, or returns `false` for invalid values or a full simulation.

- [ ] **Step 1: Write the failing creation and admission tests**

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addParticle, createSimulation } from './simulation.mjs';

const particle = { x: 10, y: 20, vx: 3, vy: -2, radius: 4, color: '#ffffff' };

test('creates an empty simulation with its configured limit', () => {
  assert.deepEqual(createSimulation({ maxParticles: 2 }), {
    maxParticles: 2,
    particles: [],
  });
});

test('adds a copy of a valid particle', () => {
  const simulation = createSimulation({ maxParticles: 2 });
  assert.equal(addParticle(simulation, particle), true);
  assert.deepEqual(simulation.particles, [particle]);
  assert.notEqual(simulation.particles[0], particle);
});

test('rejects invalid particles and additions past the limit', () => {
  const simulation = createSimulation({ maxParticles: 1 });
  assert.equal(addParticle(simulation, { ...particle, x: Infinity }), false);
  assert.equal(addParticle(simulation, { ...particle, radius: 0 }), false);
  assert.equal(addParticle(simulation, { ...particle, color: '' }), false);
  assert.equal(addParticle(simulation, particle), true);
  assert.equal(addParticle(simulation, particle), false);
  assert.equal(simulation.particles.length, 1);
});
```

- [ ] **Step 2: Run the tests to capture the baseline failure**

Run: `node --test experiments/particle-playground/simulation.test.mjs`

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `simulation.mjs`.

- [ ] **Step 3: Implement state creation and particle admission**

Use these validation and return rules:

```js
export function createSimulation({ maxParticles }) {
  if (!Number.isInteger(maxParticles) || maxParticles < 0) {
    throw new RangeError('maxParticles must be a non-negative integer');
  }
  return { maxParticles, particles: [] };
}

export function addParticle(simulation, particle) {
  const numeric = ['x', 'y', 'vx', 'vy', 'radius'];
  if (!particle || !numeric.every((key) => Number.isFinite(particle[key]))) return false;
  if (particle.radius <= 0 || typeof particle.color !== 'string' || !particle.color.trim()) return false;
  if (simulation.particles.length >= simulation.maxParticles) return false;
  simulation.particles.push({ ...particle });
  return true;
}
```

- [ ] **Step 4: Run the focused tests**

Run: `node --test experiments/particle-playground/simulation.test.mjs`

Expected: all three tests pass.

- [ ] **Step 5: Commit the tested state and admission behavior**

```text
git add experiments/particle-playground/simulation.mjs experiments/particle-playground/simulation.test.mjs
git commit -m "feat: add particle simulation state"
```

### Task 2: Advance particles and bounce at bounds

**Files:**

- Modify: `experiments/particle-playground/simulation.mjs`
- Modify: `experiments/particle-playground/simulation.test.mjs`

**Interfaces:**

- Consumes: the simulation state and particles from Task 1.
- Produces: `stepSimulation(simulation, deltaSeconds, { width, height })`, which updates state in place and returns `undefined`.

- [ ] **Step 1: Add failing movement, edge, and time-step tests**

Add tests that assert a particle at `(10, 20)` with velocity `(20, -8)` moves to `(10.5, 19.8)` after `0.025` seconds. Add four boundary cases with bounds `100 × 100` and radius `5`: `x=6,vx=-40` clamps to `x=5,vx=40`; `x=94,vx=40` clamps to `x=95,vx=-40`; `y=6,vy=-40` clamps to `y=5,vy=40`; and `y=94,vy=40` clamps to `y=95,vy=-40`, each after `0.05` seconds. Assert that `0`, `-1`, `NaN`, and `Infinity` leave state unchanged, that a `1` second step advances no further than `0.05` seconds, and that an axis narrower than the particle diameter centers the particle and sets velocity on that axis to zero.

```js
import { stepSimulation } from './simulation.mjs';

test('moves by velocity and elapsed time', () => {
  const simulation = createSimulation({ maxParticles: 1 });
  addParticle(simulation, { ...particle, x: 10, y: 20, vx: 20, vy: -8 });
  stepSimulation(simulation, 0.025, { width: 100, height: 100 });
  assert.equal(simulation.particles[0].x, 10.5);
  assert.equal(simulation.particles[0].y, 19.8);
});

test('reverses velocity at all four edges', () => {
  const cases = [
    [{ x: 6, y: 50, vx: -40, vy: 0 }, { x: 5, vx: 40 }],
    [{ x: 94, y: 50, vx: 40, vy: 0 }, { x: 95, vx: -40 }],
    [{ x: 50, y: 6, vx: 0, vy: -40 }, { y: 5, vy: 40 }],
    [{ x: 50, y: 94, vx: 0, vy: 40 }, { y: 95, vy: -40 }],
  ];
  for (const [input, expected] of cases) {
    const simulation = createSimulation({ maxParticles: 1 });
    addParticle(simulation, { ...particle, ...input, radius: 5 });
    stepSimulation(simulation, 0.05, { width: 100, height: 100 });
    for (const [key, value] of Object.entries(expected)) {
      assert.equal(simulation.particles[0][key], value);
    }
  }
});

test('caps a long frame to 50 ms', () => {
  const simulation = createSimulation({ maxParticles: 1 });
  addParticle(simulation, { ...particle, x: 10, vx: 20 });
  stepSimulation(simulation, 1, { width: 100, height: 100 });
  assert.equal(simulation.particles[0].x, 11);
});

test('ignores invalid time steps and centers particles in undersized bounds', () => {
  const simulation = createSimulation({ maxParticles: 1 });
  addParticle(simulation, { ...particle, x: 10, y: 20, vx: 3, vy: 4, radius: 5 });
  for (const delta of [0, -1, NaN, Infinity]) {
    const before = structuredClone(simulation);
    stepSimulation(simulation, delta, { width: 100, height: 100 });
    assert.deepEqual(simulation, before);
  }
  stepSimulation(simulation, 0.01, { width: 8, height: 100 });
  assert.equal(simulation.particles[0].x, 4);
  assert.equal(simulation.particles[0].vx, 0);
});
```

- [ ] **Step 2: Run the focused tests and record the red result**

Run: `node --test experiments/particle-playground/simulation.test.mjs`

Expected: FAIL because `stepSimulation` is not exported yet.

- [ ] **Step 3: Implement the capped update and axis bounce**

Use a 50 ms cap, ignore non-finite/non-positive deltas and non-positive/non-finite bounds, and clamp/reverse only when the next position crosses an edge:

```js
const MAX_STEP_SECONDS = 0.05;

function advanceAxis(particle, positionKey, velocityKey, extent, deltaSeconds) {
  const minimum = particle.radius;
  const maximum = extent - particle.radius;
  if (maximum < minimum) {
    particle[positionKey] = extent / 2;
    particle[velocityKey] = 0;
    return;
  }

  const next = particle[positionKey] + particle[velocityKey] * deltaSeconds;
  if (next < minimum) {
    particle[positionKey] = minimum;
    particle[velocityKey] = Math.abs(particle[velocityKey]);
  } else if (next > maximum) {
    particle[positionKey] = maximum;
    particle[velocityKey] = -Math.abs(particle[velocityKey]);
  } else {
    particle[positionKey] = next;
  }
}
```

`stepSimulation` validates its arguments, computes `Math.min(deltaSeconds, MAX_STEP_SECONDS)`, then calls `advanceAxis` for `x/ vx / width` and `y / vy / height` for each particle.

- [ ] **Step 4: Run focused and full simulation tests**

Run: `node --test experiments/particle-playground/simulation.test.mjs`

Expected: all creation, admission, movement, bounce, cap, invalid-delta, and undersized-axis tests pass.

- [ ] **Step 5: Commit the physics behavior**

```text
git add experiments/particle-playground/simulation.mjs experiments/particle-playground/simulation.test.mjs
git commit -m "feat: move and bounce particles"
```

### Task 3: Clear the simulation

**Files:**

- Modify: `experiments/particle-playground/simulation.mjs`
- Modify: `experiments/particle-playground/simulation.test.mjs`

**Interfaces:**

- Consumes: the mutable `particles` array from Task 1.
- Produces: `clearSimulation(simulation)`, which empties the existing array so any client holding the state sees the cleared scene.

- [ ] **Step 1: Add a failing clear test**

```js
import { clearSimulation } from './simulation.mjs';

test('clears particles without replacing the array', () => {
  const simulation = createSimulation({ maxParticles: 2 });
  addParticle(simulation, particle);
  const particles = simulation.particles;
  clearSimulation(simulation);
  assert.equal(simulation.particles, particles);
  assert.deepEqual(simulation.particles, []);
});
```

- [ ] **Step 2: Run the test to confirm the missing export**

Run: `node --test experiments/particle-playground/simulation.test.mjs`

Expected: FAIL because `clearSimulation` is not exported.

- [ ] **Step 3: Implement clearing and rerun the full suite**

```js
export function clearSimulation(simulation) {
  simulation.particles.length = 0;
}
```

Run: `node --test experiments/particle-playground/simulation.test.mjs`

Expected: every simulation test passes.

- [ ] **Step 4: Commit the completed simulation subproject**

```text
git add experiments/particle-playground/simulation.mjs experiments/particle-playground/simulation.test.mjs
git commit -m "feat: clear particle simulation"
```
