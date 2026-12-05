const LOGICAL_WIDTH = 1000;
const LOGICAL_HEIGHT = 600;
const MAX_PARTICLES = 300;

export function createPlayground({
  canvas,
  context,
  countOutput,
  statusOutput,
  simulationApi,
  random,
}) {
  const simulation = simulationApi.createSimulation({ maxParticles: MAX_PARTICLES });
  countOutput.textContent = 'Particles: 0';

  function draw() {
    context.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    for (const particle of simulation.particles) {
      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fillStyle = particle.color;
      context.fill();
    }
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

  canvas.addEventListener('click', handleCanvasClick);

  return { simulation, draw };
}
