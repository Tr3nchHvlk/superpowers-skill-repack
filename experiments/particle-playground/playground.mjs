const LOGICAL_WIDTH = 1000;
const LOGICAL_HEIGHT = 600;
const MAX_PARTICLES = 300;

export function createPlayground({
  canvas,
  context,
  pauseButton,
  clearButton,
  countOutput,
  statusOutput,
  simulationApi,
  random,
  requestFrame,
  cancelFrame,
}) {
  const simulation = simulationApi.createSimulation({ maxParticles: MAX_PARTICLES });
  let paused = false;
  let disposed = false;
  let previousTimestamp = null;
  let frameId = null;

  countOutput.textContent = 'Particles: 0';

  function refreshCount() {
    const text = `Particles: ${simulation.particles.length}`;
    if (countOutput.textContent !== text) countOutput.textContent = text;
  }

  function draw() {
    context.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    for (const particle of simulation.particles) {
      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fillStyle = particle.color;
      context.fill();
    }
    refreshCount();
  }

  function frame(timestamp) {
    if (disposed) return;
    if (!paused) {
      if (previousTimestamp !== null) {
        simulationApi.stepSimulation(
          simulation,
          (timestamp - previousTimestamp) / 1000,
          { width: LOGICAL_WIDTH, height: LOGICAL_HEIGHT },
        );
      }
      previousTimestamp = timestamp;
    }
    draw();
    frameId = requestFrame(frame);
  }

  function handleCanvasClick(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * LOGICAL_WIDTH / rect.width;
    const y = (event.clientY - rect.top) * LOGICAL_HEIGHT / rect.height;
    const added = simulationApi.addParticle(simulation, {
      x,
      y,
      vx: (random() - 0.5) * 160,
      vy: (random() - 0.5) * 160,
      radius: 3 + random() * 4,
      color: `hsl(${Math.floor(random() * 360)} 80% 65%)`,
    });
    if (added) {
      statusOutput.textContent = '';
      countOutput.textContent = `Particles: ${simulation.particles.length}`;
      draw();
    } else {
      statusOutput.textContent = 'Particle limit reached (300).';
    }
  }

  function handlePauseClick() {
    paused = !paused;
    previousTimestamp = null;
    pauseButton.textContent = paused ? 'Resume' : 'Pause';
    pauseButton.setAttribute('aria-pressed', String(paused));
  }

  function handleClearClick() {
    simulationApi.clearSimulation(simulation);
    countOutput.textContent = 'Particles: 0';
    statusOutput.textContent = '';
    draw();
  }

  canvas.addEventListener('click', handleCanvasClick);
  pauseButton.addEventListener('click', handlePauseClick);
  clearButton.addEventListener('click', handleClearClick);
  frameId = requestFrame(frame);

  function dispose() {
    if (disposed) return;
    disposed = true;
    canvas.removeEventListener('click', handleCanvasClick);
    pauseButton.removeEventListener('click', handlePauseClick);
    clearButton.removeEventListener('click', handleClearClick);
    cancelFrame(frameId);
  }

  return { simulation, dispose };
}
