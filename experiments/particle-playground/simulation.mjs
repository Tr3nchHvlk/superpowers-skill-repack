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
