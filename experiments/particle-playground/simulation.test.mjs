import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addParticle, clearSimulation, createSimulation, stepSimulation } from './simulation.mjs';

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

test('leaves state unchanged when either bound is non-positive or non-finite', () => {
  const invalidBounds = [0, -1, NaN, Infinity, undefined, '100'];
  for (const invalid of invalidBounds) {
    for (const bounds of [
      { width: invalid, height: 100 },
      { width: 100, height: invalid },
    ]) {
      const simulation = createSimulation({ maxParticles: 1 });
      addParticle(simulation, { ...particle, x: 10, y: 20, vx: 3, vy: 4, radius: 5 });
      const before = structuredClone(simulation);
      stepSimulation(simulation, 0.01, bounds);
      assert.deepEqual(simulation, before);
    }
  }
});

test('clears particles without replacing the array', () => {
  const simulation = createSimulation({ maxParticles: 2 });
  addParticle(simulation, particle);
  const particles = simulation.particles;
  clearSimulation(simulation);
  assert.equal(simulation.particles, particles);
  assert.deepEqual(simulation.particles, []);
});
