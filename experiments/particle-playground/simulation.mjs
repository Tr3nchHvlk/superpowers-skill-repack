export function createSimulation({ maxParticles }) {
  if (!Number.isInteger(maxParticles) || maxParticles < 0) {
    throw new RangeError('maxParticles must be a non-negative integer');
  }
  return { maxParticles, particles: [] };
}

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

export function stepSimulation(simulation, deltaSeconds, { width, height }) {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return;
  if (!Number.isFinite(width) || width <= 0) return;
  if (!Number.isFinite(height) || height <= 0) return;
  const delta = Math.min(deltaSeconds, MAX_STEP_SECONDS);
  for (const particle of simulation.particles) {
    advanceAxis(particle, 'x', 'vx', width, delta);
    advanceAxis(particle, 'y', 'vy', height, delta);
  }
}

export function addParticle(simulation, particle) {
  const numeric = ['x', 'y', 'vx', 'vy', 'radius'];
  if (!particle || !numeric.every((key) => Number.isFinite(particle[key]))) return false;
  if (particle.radius <= 0 || typeof particle.color !== 'string' || !particle.color.trim()) return false;
  if (simulation.particles.length >= simulation.maxParticles) return false;
  simulation.particles.push({ ...particle });
  return true;
}

export function clearSimulation(simulation) {
  simulation.particles.length = 0;
}
