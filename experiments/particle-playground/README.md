# Particle Playground

A small browser based particle simulation with a 1000 by 600 playfield. Particles bounce off the edges.

## Run

From the repository root, start a static server that serves `.mjs` files with a JavaScript MIME type:

```powershell
npx --yes serve experiments/particle-playground -l 8000
```

Open <http://localhost:8000/>. On first use, `npx` may download the `serve` command. This is only a local development server; the playground has no runtime dependencies. Python's built in HTTP server returned `text/plain` for `.mjs` on the verified Windows setup, which prevents browsers from loading the modules.

Click the canvas to add particles. Use **Pause**/**Resume** to stop and restart motion, and **Clear** to remove all particles. The controls work with keyboard focus and Enter or Space.

## Test

From the repository root, run:

```powershell
node --test experiments/particle-playground/simulation.test.mjs experiments/particle-playground/playground.test.mjs experiments/particle-playground/main.test.mjs
```
