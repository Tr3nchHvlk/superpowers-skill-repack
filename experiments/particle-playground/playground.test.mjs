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

function sequence(values) {
  let index = 0;
  return () => values[index++ % values.length];
}

function makeHarness({
  rect = { left: 0, top: 0, width: 1000, height: 600 },
  random = () => 0.5,
  countText = '',
} = {}) {
  const canvas = makeTarget();
  let currentRect = rect;
  canvas.getBoundingClientRect = () => currentRect;
  const pauseButton = makeTarget();
  pauseButton.textContent = 'Pause';
  const clearButton = makeTarget();
  const countOutput = makeTarget();
  countOutput.textContent = countText;
  const statusOutput = makeTarget();
  const arcs = [];
  const fills = [];
  const clearRects = [];
  let clearCalls = 0;
  let currentArc = null;
  const context = {
    clearRect(...args) { clearCalls += 1; clearRects.push(args); },
    beginPath() { currentArc = null; },
    fill() { fills.push({ arc: currentArc, color: this.color }); },
    arc(...args) { arcs.push(args); currentArc = args; },
    set fillStyle(value) { this.color = value; },
  };
  const state = { maxParticles: 300, particles: [] };
  const calls = { create: [], add: [], steps: [], clears: 0 };
  let rejectNext = false;
  const simulationApi = {
    createSimulation(options) {
      calls.create.push(options);
      return state;
    },
    addParticle(model, next) {
      calls.add.push(next);
      if (rejectNext) {
        rejectNext = false;
        return false;
      }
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
    simulationApi, random, requestFrame, cancelFrame,
  });
  return { canvas, pauseButton, clearButton, countOutput, statusOutput,
    context, state, calls, arcs, fills, clearRects, clearCalls: () => clearCalls,
    frames, flushFrame, playground,
    rejectNextAdd() { rejectNext = true; },
    setRect(next) { currentRect = next; } };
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
  assert.equal(app.calls.add.length, 301);
  assert.equal(app.state.particles.length, 300);
  assert.equal(app.countOutput.textContent, 'Particles: 300');
  assert.equal(app.statusOutput.textContent, 'Particle limit reached (300).');
});

test('generates finite particle specs within the contract ranges', () => {
  for (const value of [0, 0.5, 0.999999]) {
    const app = makeHarness({ random: () => value });
    app.canvas.emit('click', { clientX: 0, clientY: 0 });
    const spec = app.calls.add[0];
    for (const key of ['x', 'y', 'vx', 'vy', 'radius']) {
      assert.ok(Number.isFinite(spec[key]), `${key} should be finite`);
    }
    assert.ok(spec.vx >= -80 && spec.vx < 80);
    assert.ok(spec.vy >= -80 && spec.vy < 80);
    assert.ok(spec.radius >= 3 && spec.radius < 7);
    assert.equal(typeof spec.color, 'string');
    assert.match(spec.color, /^hsl\(/);
  }
});

test('maps injected random values to the documented spec values', () => {
  const low = makeHarness({ random: () => 0 });
  low.canvas.emit('click', { clientX: 0, clientY: 0 });
  assert.equal(low.calls.add[0].vx, -80);
  assert.equal(low.calls.add[0].vy, -80);
  assert.equal(low.calls.add[0].radius, 3);
  assert.equal(low.calls.add[0].color, 'hsl(0 80% 65%)');

  const mid = makeHarness({ random: () => 0.5 });
  mid.canvas.emit('click', { clientX: 0, clientY: 0 });
  assert.equal(mid.calls.add[0].vx, 0);
  assert.equal(mid.calls.add[0].vy, 0);
  assert.equal(mid.calls.add[0].radius, 5);
  assert.equal(mid.calls.add[0].color, 'hsl(180 80% 65%)');

  const high = makeHarness({ random: () => 0.999999 });
  high.canvas.emit('click', { clientX: 0, clientY: 0 });
  assert.ok(high.calls.add[0].vx > 79.9 && high.calls.add[0].vx < 80);
  assert.ok(high.calls.add[0].vy > 79.9 && high.calls.add[0].vy < 80);
  assert.ok(high.calls.add[0].radius > 6.9 && high.calls.add[0].radius < 7);
  assert.equal(high.calls.add[0].color, 'hsl(359 80% 65%)');
});

test('different random sequences produce different particle specs', () => {
  const first = makeHarness({ random: sequence([0, 0.1, 0.2, 0.3]) });
  const second = makeHarness({ random: sequence([0.9, 0.8, 0.7, 0.6]) });
  first.canvas.emit('click', { clientX: 0, clientY: 0 });
  second.canvas.emit('click', { clientX: 0, clientY: 0 });
  const a = first.calls.add[0];
  const b = second.calls.add[0];
  assert.notEqual(a.vx, b.vx);
  assert.notEqual(a.vy, b.vy);
  assert.notEqual(a.radius, b.radius);
  assert.notEqual(a.color, b.color);
});

test('uses the injected random source instead of Math.random', () => {
  const app = makeHarness();
  const originalRandom = Math.random;
  Math.random = () => { throw new Error('Math.random must not be used'); };
  try {
    app.canvas.emit('click', { clientX: 0, clientY: 0 });
  } finally {
    Math.random = originalRandom;
  }
  assert.equal(app.calls.add.length, 1);
  assert.equal(app.state.particles.length, 1);
});

test('creates exactly one simulation with the 300-particle limit', () => {
  const app = makeHarness();
  assert.equal(app.calls.create.length, 1);
  assert.deepEqual(app.calls.create[0], { maxParticles: 300 });
  app.canvas.emit('click', { clientX: 0, clientY: 0 });
  app.canvas.emit('click', { clientX: 0, clientY: 0 });
  assert.equal(app.calls.create.length, 1);
  assert.deepEqual(app.calls.create[0], { maxParticles: 300 });
});

test('trusts addParticle rejection and clears the limit status on the next success', () => {
  const app = makeHarness();
  app.rejectNextAdd();
  app.canvas.emit('click', { clientX: 0, clientY: 0 });
  assert.equal(app.calls.add.length, 1);
  assert.deepEqual(app.state.particles, []);
  assert.equal(app.countOutput.textContent, 'Particles: 0');
  assert.equal(app.statusOutput.textContent, 'Particle limit reached (300).');

  app.canvas.emit('click', { clientX: 0, clientY: 0 });
  assert.equal(app.calls.add.length, 2);
  assert.equal(app.state.particles.length, 1);
  assert.equal(app.countOutput.textContent, 'Particles: 1');
  assert.equal(app.statusOutput.textContent, '');
});

test('draws an accepted particle at its spec position, radius, and color', () => {
  const app = makeHarness({ random: sequence([0.1, 0.2, 0.3, 0.4]) });
  app.canvas.emit('click', { clientX: 200, clientY: 150 });
  const spec = app.calls.add[0];
  assert.deepEqual(app.clearRects, [[0, 0, 1000, 600]]);
  assert.equal(app.arcs.length, 1);
  assert.deepEqual(app.arcs[0], [spec.x, spec.y, spec.radius, 0, Math.PI * 2]);
  assert.equal(app.fills.length, 1);
  assert.deepEqual(app.fills[0].arc, app.arcs[0]);
  assert.equal(app.fills[0].color, spec.color);
});

test('a rejected click does not redraw or change the count', () => {
  const app = makeHarness();
  app.canvas.emit('click', { clientX: 0, clientY: 0 });
  const before = {
    clearRects: app.clearRects.length,
    arcs: app.arcs.length,
    fills: app.fills.length,
    count: app.countOutput.textContent,
  };
  app.rejectNextAdd();
  app.canvas.emit('click', { clientX: 0, clientY: 0 });
  assert.equal(app.clearRects.length, before.clearRects);
  assert.equal(app.arcs.length, before.arcs);
  assert.equal(app.fills.length, before.fills);
  assert.equal(app.countOutput.textContent, before.count);
});

test('maps clicks for an 800x480 display rect', () => {
  const app = makeHarness({ rect: { left: 0, top: 0, width: 800, height: 480 } });
  for (const [clientX, clientY] of [[0, 0], [400, 240], [800, 480]]) {
    app.canvas.emit('click', { clientX, clientY });
  }
  assert.deepEqual(
    app.calls.add.map(({ x, y }) => [x, y]),
    [[0, 0], [500, 300], [1000, 600]],
  );
});

test('maps the center of a fractional display rect', () => {
  const app = makeHarness({
    rect: { left: 10.5, top: 20.25, width: 812.5, height: 487.5 },
  });
  app.canvas.emit('click', {
    clientX: 10.5 + 812.5 / 2,
    clientY: 20.25 + 487.5 / 2,
  });
  const { x, y } = app.calls.add[0];
  assert.ok(Math.abs(x - 500) <= 1e-9, `expected 500, got ${x}`);
  assert.ok(Math.abs(y - 300) <= 1e-9, `expected 300, got ${y}`);
});

test('keeps fractional logical coordinates without rounding', () => {
  const app = makeHarness({ rect: { left: 0, top: 0, width: 750, height: 450 } });
  app.canvas.emit('click', { clientX: 250, clientY: 150 });
  const { x, y } = app.calls.add[0];
  assert.ok(Math.abs(x - 1000 / 3) <= 1e-9, `expected 1000/3, got ${x}`);
  assert.equal(y, 200);
});

test('maps clicks independently of the backing-store size', () => {
  const app = makeHarness({ rect: { left: 50, top: 50, width: 500, height: 300 } });
  app.canvas.width = 2000;
  app.canvas.height = 1200;
  app.canvas.emit('click', { clientX: 300, clientY: 200 });
  assert.equal(app.calls.add[0].x, 500);
  assert.equal(app.calls.add[0].y, 300);
});

test('maps each axis with its own scale', () => {
  const app = makeHarness({ rect: { left: 0, top: 0, width: 500, height: 600 } });
  app.canvas.emit('click', { clientX: 250, clientY: 300 });
  assert.equal(app.calls.add[0].x, 500);
  assert.equal(app.calls.add[0].y, 300);
});

test('re-reads the canvas rect after a resize', () => {
  const app = makeHarness();
  app.canvas.emit('click', { clientX: 250, clientY: 150 });
  app.setRect({ left: 0, top: 0, width: 500, height: 300 });
  app.canvas.emit('click', { clientX: 250, clientY: 150 });
  assert.equal(app.calls.add[1].x, 500);
  assert.equal(app.calls.add[1].y, 300);
});

test('initializes the particle count on setup', () => {
  const app = makeHarness({ countText: 'Particles: 99' });
  assert.equal(app.countOutput.textContent, 'Particles: 0');
});
