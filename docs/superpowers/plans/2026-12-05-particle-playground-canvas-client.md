# Particle Playground Canvas Client Implementation Plan

> **For agentic workers:** Adversarial-driven development is selected. A canvas-client lead owns this subproject in its Orca child worktree and coordinates an implementer/evaluator pair. The client controller accepts the simulation API as an argument so it can be tested independently while the simulation lead works in a separate checkout. Track steps with checkboxes (`- [ ]`).

**Goal:** Deliver a responsive and keyboard-usable canvas client that satisfies the particle playground design and consumes the approved simulation contract.

**Architecture:** Keep app behavior in a testable `playground.mjs` controller that receives canvas elements, animation functions, a random source, and the simulation API. Keep `main.mjs` as the browser bootstrap; it obtains DOM elements and the Canvas 2D context, then wires the real simulation module into the controller.

**Tech Stack:** Browser-native HTML, CSS, JavaScript ES modules, Canvas 2D, Node's built-in `node:test` and `node:assert/strict` for controller tests.

**Spec:** [Particle Playground Design](../specs/2026-12-05-particle-playground-design.md)

## Global Constraints

- Use browser-native HTML, CSS, JavaScript modules, and the Canvas 2D API.
- Do not add a framework, bundler, or runtime dependency.
- Use Node's built-in test runner for the simulation tests.
- Use Node's built-in test runner for the controller tests.
- The simulation has a limit of 300 particles.
- A non-positive or non-finite time step is a no-op; a valid step is capped at 50 ms.
- The logical playfield is 1000 by 600 units.
- The page has no persistence, audio, or touch-specific controls.
- Use native buttons with visible labels, a labeled canvas, and a polite live region for count and status updates. All controls must work with keyboard focus and activation.

---

## Files

- Create `experiments/particle-playground/playground.mjs` for pointer mapping, particle admission, controls, frame updates, and rendering.
- Create `experiments/particle-playground/playground.test.mjs` for controller tests using fake elements and a fake simulation API.
- Create `experiments/particle-playground/main.mjs` for browser bootstrap and real API wiring.
- Create `experiments/particle-playground/main.test.mjs` for the unavailable-canvas fallback test.
- Create `experiments/particle-playground/index.html` for semantic controls and canvas markup.
- Create `experiments/particle-playground/styles.css` for responsive layout and visible focus states.
- Do not edit the simulation module or alter the public contract without agreement from the root coordinator.

## Orca service lead instructions

- The root resolved all role choices with the user: use the installed `omp` harness for the service lead, implementation worker, and evaluator, with Orca's configured model. Do not pass `--model` or `--effort`, and do not ask the user for role choices again.
- Own only `experiments/particle-playground/playground.mjs`, `experiments/particle-playground/playground.test.mjs`, `experiments/particle-playground/main.mjs`, `experiments/particle-playground/main.test.mjs`, `experiments/particle-playground/index.html`, and `experiments/particle-playground/styles.css`. Coordinate any public-contract change with the root coordinator before implementation.
- Start one implementation worker and one evaluator together in this service workspace. Use Orca supervised workers, the `current` workspace, `--environment local`, and the `omp` agent ID for both. The implementer follows the red/green steps below. The evaluator uses `skills/superpowers-adversarial-driven-development/evaluator-prompt.md`, derives independent checks, and has no edit ownership.
- The simulation module lives in the sibling service worktree until root integration. Keep controller tests independent through the injected simulation API. The root coordinator owns the combined browser check after integrating both services.
- At each checkpoint, give the evaluator the exact candidate revision and the implementer's red/green evidence. Send findings to the implementer, then have the evaluator verify each fix. Do not report completion until the evaluator accepts the final revision.
- Report the service branch and final commit, implementer/evaluator dispatch IDs, test commands and results, the evaluator verdict, and any remaining blockers to the root coordinator.

### Task 1: Map clicks and spawn particles through the contract

**Files:**

- Create: `experiments/particle-playground/playground.mjs`
- Create: `experiments/particle-playground/playground.test.mjs`

**Interfaces:**

- Consumes: the injected API `{ createSimulation, addParticle, stepSimulation, clearSimulation }`.
- Produces: `createPlayground(options)`, which listens for canvas clicks and sends a particle specification to `addParticle`. It accepts `{ canvas, context, pauseButton, clearButton, countOutput, statusOutput, simulationApi, random, requestFrame, cancelFrame }`.

- [ ] **Step 1: Write a failing pointer-to-logical-coordinate test**

Create a fake event target and harness in `playground.test.mjs`. Use a canvas rect `{ left: 50, top: 50, width: 500, height: 300 }`; a click at `{ clientX: 250, clientY: 150 }` must call `addParticle` with `x: 400` and `y: 200`. Inject `random: () => 0.5` so generated velocity and color are repeatable. Assert the count changes to `Particles: 1` after an accepted addition. Also set the fake API to reject an addition and assert that the count stays unchanged and the limit status appears.

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlayground } from './playground.mjs';

function makeTarget() {
  const listeners = new Map();
  return {
    textContent: '',
    attributes: {},
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(listener);
    },
    removeEventListener(type, listener) { listeners.get(type)?.delete(listener); },
    setAttribute(name, value) { this.attributes[name] = value; },
    emit(type, event = {}) {
      for (const listener of listeners.get(type) ?? []) listener(event);
    },
  };
}

function makeHarness({ rect = { left: 0, top: 0, width: 1000, height: 600 } } = {}) {
  const canvas = makeTarget();
  canvas.getBoundingClientRect = () => rect;
  const pauseButton = makeTarget();
  pauseButton.textContent = 'Pause';
  const clearButton = makeTarget();
  const countOutput = makeTarget();
  const statusOutput = makeTarget();
  const arcs = [];
  let clearCalls = 0;
  const context = {
    clearRect() { clearCalls += 1; }, beginPath() {}, fill() {},
    arc(...args) { arcs.push(args); },
    set fillStyle(value) { this.color = value; },
  };
  const state = { maxParticles: 300, particles: [] };
  const calls = { add: [], steps: [], clears: 0 };
  const simulationApi = {
    createSimulation: () => state,
    addParticle(model, next) {
      calls.add.push(next);
      if (model.particles.length >= model.maxParticles) return false;
      model.particles.push({ ...next });
      return true;
    },
    stepSimulation(model, seconds, bounds) { calls.steps.push({ seconds, bounds }); },
    clearSimulation(model) { calls.clears += 1; model.particles.length = 0; },
  };
  const frames = new Map();
  let nextFrameId = 0;
  const requestFrame = (callback) => {
    const id = ++nextFrameId;
    frames.set(id, callback);
    return id;
  };
  const cancelFrame = (id) => frames.delete(id);
  const flushFrame = (timestamp) => {
    const pending = [...frames.values()];
    frames.clear();
    for (const callback of pending) callback(timestamp);
  };
  const playground = createPlayground({
    canvas, context, pauseButton, clearButton, countOutput, statusOutput,
    simulationApi, random: () => 0.5, requestFrame, cancelFrame,
  });
  return { canvas, pauseButton, clearButton, countOutput, statusOutput,
    context, state, calls, arcs, clearCalls: () => clearCalls,
    frames, flushFrame, playground };
}

test('maps a click into logical coordinates and updates the count', () => {
  const app = makeHarness({ rect: { left: 50, top: 50, width: 500, height: 300 } });
  app.canvas.emit('click', { clientX: 250, clientY: 150 });
  assert.equal(app.calls.add[0].x, 400);
  assert.equal(app.calls.add[0].y, 200);
  assert.equal(app.countOutput.textContent, 'Particles: 1');
});

test('reports the 300-particle limit without changing the count', () => {
  const app = makeHarness();
  for (let index = 0; index < 301; index += 1) {
    app.canvas.emit('click', { clientX: 500, clientY: 300 });
  }
  assert.equal(app.state.particles.length, 300);
  assert.equal(app.countOutput.textContent, 'Particles: 300');
  assert.equal(app.statusOutput.textContent, 'Particle limit reached (300).');
});

```

- [ ] **Step 2: Run the focused test to capture the baseline failure**

Run: `node --test experiments/particle-playground/playground.test.mjs`

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `playground.mjs`.

- [ ] **Step 3: Implement controller setup and click handling**

On setup call `simulationApi.createSimulation({ maxParticles: 300 })`. Map display coordinates by multiplying the offset by `1000 / rect.width` and `600 / rect.height`. Generate finite velocities from `random()` in the range `[-80, 80)`, a radius in `[3, 7)`, and a CSS `hsl(...)` color. Call `addParticle`; on success clear status, update the count, and draw; on rejection set `Particle limit reached (300).` and do not increment the count.

```js
const x = (event.clientX - rect.left) * 1000 / rect.width;
const y = (event.clientY - rect.top) * 600 / rect.height;
const added = simulationApi.addParticle(simulation, {
  x,
  y,
  vx: (random() - 0.5) * 160,
  vy: (random() - 0.5) * 160,
  radius: 3 + random() * 4,
  color: `hsl(${Math.floor(random() * 360)} 80% 65%)`,
});
```

- [ ] **Step 4: Run the focused controller tests**

Run: `node --test experiments/particle-playground/playground.test.mjs`

Expected: the mapped coordinates, accepted count, and rejected-addition status assertions pass.

- [ ] **Step 5: Commit click handling and its tests**

```text
git add experiments/particle-playground/playground.mjs experiments/particle-playground/playground.test.mjs
git commit -m "feat: spawn particles from canvas clicks"
```

### Task 2: Draw the scene and drive animation controls

**Files:**

- Modify: `experiments/particle-playground/playground.mjs`
- Modify: `experiments/particle-playground/playground.test.mjs`

**Interfaces:**

- Consumes: the injected simulation API and controller elements from Task 1.
- Produces: a render loop, pause/resume behavior, clear behavior, and a `dispose()` function that removes listeners and cancels its scheduled frame.

- [ ] **Step 1: Add failing render, pause, resume, and clear tests**

Use a fake animation queue and a fake 2D context that records `clearRect`, `beginPath`, `arc`, and `fill`. Assert that one rendered particle is drawn at its state position, no simulation step occurs while paused, resuming continues steps, and clear empties the model, sets `Particles: 0`, and immediately clears the canvas.

```js
test('pause stops updates and resume continues them', () => {
  const app = makeHarness();
  app.flushFrame(0);
  app.pauseButton.emit('click');
  app.flushFrame(16);
  assert.equal(app.calls.steps.length, 0);
  assert.equal(app.pauseButton.textContent, 'Resume');
  assert.equal(app.pauseButton.attributes['aria-pressed'], 'true');
  app.pauseButton.emit('click');
  app.flushFrame(32);
  app.flushFrame(48);
  assert.equal(app.calls.steps.length, 1);
  assert.equal(app.pauseButton.textContent, 'Pause');
  assert.equal(app.pauseButton.attributes['aria-pressed'], 'false');
});

test('draws the particle at its logical coordinates', () => {
  const app = makeHarness();
  app.canvas.emit('click', { clientX: 200, clientY: 150 });
  app.flushFrame(0);
  assert.deepEqual(app.arcs[0].slice(0, 3), [200, 150, 5]);
});

test('clear empties state, updates the count, and redraws', () => {
  const app = makeHarness();
  app.canvas.emit('click', { clientX: 200, clientY: 150 });
  const clearCallsBefore = app.clearCalls();
  app.clearButton.emit('click');
  assert.deepEqual(app.state.particles, []);
  assert.equal(app.countOutput.textContent, 'Particles: 0');
  assert.ok(app.clearCalls() > clearCallsBefore);
});

test('dispose removes listeners and cancels the queued frame', () => {
  const app = makeHarness();
  app.playground.dispose();
  app.canvas.emit('click', { clientX: 200, clientY: 150 });
  assert.equal(app.calls.add.length, 0);
  assert.equal(app.frames.size, 0);
});
```

- [ ] **Step 2: Run the focused tests and record the failing behavior**

Run: `node --test experiments/particle-playground/playground.test.mjs`

Expected: FAIL on missing animation, rendering, pause, and clear behavior.

- [ ] **Step 3: Implement bounded frame updates and drawing**

The frame callback computes seconds from successive timestamps, calls `stepSimulation` only while running, draws each particle as a filled circle, and schedules the next frame. The simulation itself enforces the 50 ms cap. Reset the previous timestamp when pause state changes so resuming does not create a large elapsed interval. The browser bootstrap sets the backing canvas to `1000 × devicePixelRatio` by `600 × devicePixelRatio` and calls `context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)`.

```js
let previousTimestamp = null;
function frame(timestamp) {
  if (!paused) {
    if (previousTimestamp !== null) {
      simulationApi.stepSimulation(simulation, (timestamp - previousTimestamp) / 1000, {
        width: 1000,
        height: 600,
      });
    }
    previousTimestamp = timestamp;
  }
  draw();
  frameId = requestFrame(frame);
}

function draw() {
  context.clearRect(0, 0, 1000, 600);
  for (const particle of simulation.particles) {
    context.beginPath();
    context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    context.fillStyle = particle.color;
    context.fill();
  }
}
```

- [ ] **Step 4: Implement controls and cleanup**

The pause button switches text between `Pause` and `Resume`, synchronizes `aria-pressed`, and resets the prior frame timestamp. Clear calls `clearSimulation`, writes `Particles: 0`, clears the status message, and renders immediately. `dispose()` unregisters the canvas and button listeners and calls `cancelFrame` for the queued frame.

```js
pauseButton.addEventListener('click', () => {
  paused = !paused;
  previousTimestamp = null;
  pauseButton.textContent = paused ? 'Resume' : 'Pause';
  pauseButton.setAttribute('aria-pressed', String(paused));
});

clearButton.addEventListener('click', () => {
  simulationApi.clearSimulation(simulation);
  countOutput.textContent = 'Particles: 0';
  statusOutput.textContent = '';
  draw();
});
```

- [ ] **Step 5: Run controller tests and commit**

Run: `node --test experiments/particle-playground/playground.test.mjs`

Expected: pointer, cap feedback, drawing, pause, resume, clear, and disposal tests all pass.

```text
git add experiments/particle-playground/playground.mjs experiments/particle-playground/playground.test.mjs
git commit -m "feat: render and control particle scene"
```

### Task 3: Build the accessible browser shell

**Files:**

- Create: `experiments/particle-playground/index.html`
- Create: `experiments/particle-playground/styles.css`
- Create: `experiments/particle-playground/main.mjs`
- Create: `experiments/particle-playground/main.test.mjs`
- Modify: `experiments/particle-playground/playground.test.mjs` if controller tests expose an integration gap.

**Interfaces:**

- Consumes: `createPlayground` and the four named exports from `simulation.mjs`.
- Produces: a browser page with a responsive 5:3 canvas, labeled Pause and Clear buttons, a particle count, and inline context-creation failure messaging.

- [ ] **Step 1: Create semantic page markup**

Provide a heading and click instruction, native `type="button"` Pause and Clear controls, a count element with `aria-live="polite"`, a `role="status"` element for capacity feedback, and a `1000 × 600` canvas with an accessible label. Include a hidden `role="alert"` element for canvas initialization errors.

```html
<section id="controls" aria-label="Particle controls">
<button id="pause-button" type="button" aria-pressed="false">Pause</button>
<button id="clear-button" type="button">Clear</button>
<p id="particle-count" aria-live="polite">Particles: 0</p>
<p id="status-message" role="status" aria-live="polite"></p>
<canvas id="playfield" class="playfield" width="1000" height="600"
        aria-label="Particle playground. Click to add particles."></canvas>
</section>
<p id="canvas-error" role="alert" hidden></p>
<script type="module" src="./main.mjs"></script>
```

- [ ] **Step 2: Add responsive, focus-visible styles**

Give the canvas `width: 100%`, `aspect-ratio: 5 / 3`, and a visible playfield background. Constrain the layout to a readable maximum width, keep controls visible above the canvas, and add a high-contrast `:focus-visible` outline to both buttons. Do not make color the only way to identify control state; the pause button text changes.

```css
.playfield {
  display: block;
  width: 100%;
  aspect-ratio: 5 / 3;
  background: #07111f;
}

button:focus-visible {
  outline: 3px solid #ffcf5a;
  outline-offset: 3px;
}
```

- [ ] **Step 3: Write a failing test for unavailable Canvas 2D**

Create a fake document with a canvas whose `getContext('2d')` returns `null`, a visible controls section, and a hidden error element. Assert that booting the page reveals an explanatory error and hides controls without trying to import or start the simulation.

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bootPlayground } from './main.mjs';

test('shows an inline error and hides controls when Canvas 2D is unavailable', async () => {
  const nodes = {
    playfield: { getContext: () => null },
    controls: { hidden: false },
    'canvas-error': { hidden: true, textContent: '' },
  };
  const document = { getElementById: (id) => nodes[id] };
  await bootPlayground({ document, window: {} });
  assert.equal(nodes['canvas-error'].hidden, false);
  assert.match(nodes['canvas-error'].textContent, /Canvas 2D is unavailable/);
  assert.equal(nodes.controls.hidden, true);
});
```

- [ ] **Step 4: Run the focused fallback test**

Run: `node --test experiments/particle-playground/main.test.mjs`

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `main.mjs`.

- [ ] **Step 5: Implement the browser bootstrap and fallback**

Export `bootPlayground({ document, window })` so the context failure path can be tested without a browser. Query the canvas, controls, and error elements by ID. If `getContext('2d')` returns `null`, reveal the alert, set the explanatory text, hide controls, and return before importing the simulation. Otherwise dynamically import the simulation module, configure the logical backing size for device pixel ratio, and start `createPlayground`. Automatically call `bootPlayground` only when the module runs in a browser.

```js
import { createPlayground } from './playground.mjs';

export async function bootPlayground({ document, window }) {
  const canvas = document.getElementById('playfield');
  const controls = document.getElementById('controls');
  const canvasError = document.getElementById('canvas-error');
  const context = canvas.getContext('2d');
  if (!context) {
    canvasError.hidden = false;
    canvasError.textContent = 'This browser cannot start the particle playground because Canvas 2D is unavailable.';
    controls.hidden = true;
    return;
  }

  const simulationApi = await import('./simulation.mjs');
  const devicePixelRatio = window.devicePixelRatio || 1;
  canvas.width = 1000 * devicePixelRatio;
  canvas.height = 600 * devicePixelRatio;
  context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  createPlayground({
    canvas,
    context,
    pauseButton: document.getElementById('pause-button'),
    clearButton: document.getElementById('clear-button'),
    countOutput: document.getElementById('particle-count'),
    statusOutput: document.getElementById('status-message'),
    simulationApi,
    requestFrame: window.requestAnimationFrame.bind(window),
    cancelFrame: window.cancelAnimationFrame.bind(window),
  });
}

if (typeof document !== 'undefined') void bootPlayground({ document, window });
```

- [ ] **Step 6: Run client tests and commit the browser shell**

Run: `node --test experiments/particle-playground/playground.test.mjs experiments/particle-playground/main.test.mjs`

Expected: all canvas-client controller and bootstrap tests pass. The root integration plan runs these alongside the simulation tests after merging both subprojects.

```text
git add experiments/particle-playground/index.html experiments/particle-playground/styles.css experiments/particle-playground/main.mjs experiments/particle-playground/main.test.mjs
git commit -m "feat: add particle playground browser shell"
```
