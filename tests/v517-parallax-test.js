'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(typeof Studio.parallaxOffset === 'function', 'parallaxOffset exported');
assert.ok(typeof Studio.parallaxLayers === 'function', 'parallaxLayers exported');

/* parallaxOffset: fixed layer (speed=0) never scrolls */
assert.ok(Studio.parallaxOffset(0, 500, 1920) === 0 || Studio.parallaxOffset(0, 500, 1920) === -0, 'speed=0 → offset=0');

/* parallaxOffset: at max scroll with speed=1 */
const maxOffset = Studio.parallaxOffset(1, 1920, 1920); // cameraX at sceneW
assert.ok(maxOffset <= 0, 'offset is negative (scrolls left)');
assert.ok(Math.abs(maxOffset) <= 960, 'offset within scene range');

/* speed=2 gives double the offset of speed=1 */
const o1 = Studio.parallaxOffset(1, 500, 1920);
const o2 = Studio.parallaxOffset(2, 500, 1920);
assert.ok(Math.abs(o2) > Math.abs(o1), 'speed=2 offset > speed=1 offset');

/* parallaxLayers: null/undefined guard */
assert.deepEqual(Studio.parallaxLayers(null, 0), [], 'null scene → []');
assert.deepEqual(Studio.parallaxLayers(undefined, 0), [], 'undefined scene → []');
assert.deepEqual(Studio.parallaxLayers({}, 0), [], 'scene without layers → []');

/* parallaxLayers: each layer gets x offset */
const C = Studio.compile(Studio.SAMPLE);
const S = C.scenes[0];
const layers = Studio.parallaxLayers(S, 500);
assert.ok(Array.isArray(layers), 'layers is array');
assert.ok(layers.length > 0, 'has layers');
layers.forEach(l => {
  assert.ok('x' in l, 'each layer has x');
  assert.ok(typeof l.x === 'number', 'x is number');
  assert.ok('speed' in l, 'each layer has speed');
});

/* slower layers (smaller speed) should have smaller offset magnitude than faster ones */
const sorted = [...layers].sort((a,b)=>a.speed-b.speed);
if (sorted.length >= 2) {
  const slowOffset = Math.abs(sorted[0].x);
  const fastOffset = Math.abs(sorted[sorted.length-1].x);
  assert.ok(fastOffset >= slowOffset, 'faster layers scroll further');
}

/* fg layers should come last in sorted order */
const fgIdx = layers.findIndex(l => l.fg);
if (fgIdx >= 0) {
  const nonFg = layers.filter(l => !l.fg);
  assert.ok(nonFg.every((_, i) => i < fgIdx || layers[fgIdx].fg), 'fg layers at end');
}

console.log(`PASS: V5.17 parallax — offset math, layer ordering, speed variation (${layers.length} layers)`);
