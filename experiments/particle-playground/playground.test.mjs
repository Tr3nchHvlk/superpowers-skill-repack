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
