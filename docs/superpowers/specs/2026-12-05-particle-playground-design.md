# Particle Playground Design

## Goal

Create a small, playable browser particle playground as a controlled exercise of the two-dimensional Orca and adversarial-development workflows. The application lives in `experiments/particle-playground/` so it remains separate from the skill documentation.

## User experience

- The page presents a responsive canvas and a compact set of controls.
- Clicking the canvas adds a particle at the pointer location. The client chooses its initial velocity, radius, and color.
- Particles move in straight lines and bounce off the canvas edges. They do not collide with one another, accelerate, or disappear over time.
- Pause/resume stops and restarts motion. Clear removes every particle. A live count shows how many particles are in the scene.
- The simulation has a limit of 300 particles. When the limit is reached, additional clicks do not add particles and the page gives brief status feedback.
- The page has no persistence, audio, or touch-specific controls.

## Architecture and boundaries

Use browser-native HTML, CSS, JavaScript modules, and the Canvas 2D API. Do not add a framework, bundler, or runtime dependency. Serve the folder with a static HTTP server; use Node's built-in test runner for the simulation tests.

The application is divided into two subprojects for Orca ownership:

1. **Simulation core** owns deterministic particle state and update functions in `simulation.mjs`, along with `simulation.test.mjs`.
2. **Canvas client** owns `index.html`, `styles.css`, and `main.mjs`. It handles pointer input, animation timing, controls, responsive canvas drawing, and accessible status messages.

The root coordinator owns this spec, the shared interface contract, root-level project instructions, and integration. Each subproject has a lead in its own Orca child worktree. Each lead coordinates an implementer/evaluator pair in its workspace. The leads may not change the shared contract without asking the root coordinator.

The client consumes this contract:

```js
createSimulation({ maxParticles: 300 })
addParticle(simulation, { x, y, vx, vy, radius, color }) // returns true if added
stepSimulation(simulation, deltaSeconds, { width, height })
clearSimulation(simulation)
```

The simulation stores an ordered `particles` array. Particle positions, velocities, radius, and color use logical canvas coordinates and browser-compatible color strings. `stepSimulation` updates the existing state in place. Invalid particle values and additions beyond the limit are rejected with `false`. A non-positive or non-finite time step is a no-op; a valid step is capped at 50 ms. The simulation clamps particles to the bounds and reverses the corresponding velocity when a particle reaches an edge. If the canvas is narrower or shorter than a particle's diameter, that particle is centered on that axis and its velocity on that axis is set to zero.

The logical playfield is 1000 by 600 units. CSS scales it to the available display width while preserving its aspect ratio; the client maps pointer coordinates back into logical coordinates and scales the backing canvas for the device pixel ratio.

## Data flow

1. A canvas click is mapped from display coordinates to logical playfield coordinates.
2. The client creates a particle specification and calls `addParticle`.
3. Each animation frame supplies elapsed time and logical bounds to `stepSimulation` unless paused.
4. The renderer draws the current particle array and refreshes the count.
5. Pause/resume changes the client clock state. Clear calls `clearSimulation` and redraws the empty state immediately.

## Failure handling and accessibility

- If the browser cannot create a 2D canvas context, show an inline error explaining that the game cannot start.
- Clamp simulation time steps to prevent large jumps after a stalled or backgrounded tab.
- Report the particle limit through a concise status message rather than silently ignoring clicks.
- Use native buttons with visible labels, a labeled canvas, and a polite live region for count and status updates. All controls must work with keyboard focus and activation.
- If the display canvas is resized, preserve logical simulation coordinates and continue to map pointer input correctly.

## Verification

The simulation lead writes tests first with `node --test`. Core cases cover creation, accepted/rejected particles, movement, each edge bounce, invalid time steps, the time-step cap, undersized bounds, and clearing. The evaluator independently derives edge cases from this spec, checks the implementation and tests, and reports expected versus observed behavior for the checked revision.

The canvas client is checked in a browser for responsive rendering, pointer-to-canvas placement, particle count, pause/resume, clear, keyboard operation of controls, and the particle-limit message. The root coordinator integrates the two branches and verifies that the client uses the agreed contract and that the combined page can be served and played.

## Integration and completion

The root starts one Orca service lead for each subproject with this contract and its ownership boundaries. Each lead returns its branch/commit, test or browser-check evidence, and any blockers. The root integrates both changes, resolves cross-subproject issues, and records the final verification evidence. No deployment or publishing is part of this exercise.
