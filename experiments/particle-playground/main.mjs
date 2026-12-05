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
    random: () => Math.random(),
    requestFrame: window.requestAnimationFrame.bind(window),
    cancelFrame: window.cancelAnimationFrame.bind(window),
  });
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  void bootPlayground({ document, window });
}
