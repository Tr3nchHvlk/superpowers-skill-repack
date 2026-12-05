import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bootPlayground } from './main.mjs';

test('shows an inline error and hides controls when Canvas 2D is unavailable', async () => {
  const nodes = {
    playfield: { getContext: () => null },
    controls: { hidden: false },
    'canvas-error': { hidden: true, textContent: '' },
  };
  const document = { getElementById: (id) => nodes[id] };
  await bootPlayground({ document, window: {} });
  assert.equal(nodes['canvas-error'].hidden, false);
  assert.match(nodes['canvas-error'].textContent, /Canvas 2D is unavailable/);
  assert.equal(nodes.controls.hidden, true);
});
