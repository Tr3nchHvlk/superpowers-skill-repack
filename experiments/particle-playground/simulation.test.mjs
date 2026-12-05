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
