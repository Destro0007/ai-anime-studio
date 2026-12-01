'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(typeof Studio.slicePanorama === 'function', 'slicePanorama exported');
assert.ok(typeof Studio.panoramaPrompt === 'function', 'panoramaPrompt exported');

/* slicePanorama: default 4 layers */
const slices = Studio.slicePanorama(3840, 1280, 90, 4);
assert.ok(Array.isArray(slices), 'slices is array');
assert.equal(slices.length, 4, '4 layers returned');

slices.forEach((s, i) => {
  assert.ok(typeof s.x === 'number', `slice ${i} has x`);
  assert.ok(typeof s.w === 'number', `slice ${i} has w`);
  assert.ok(typeof s.speed === 'number', `slice ${i} has speed`);
  assert.ok(typeof s.label === 'string', `slice ${i} has label`);
  assert.ok(typeof s.index === 'number', `slice ${i} has index`);
  assert.equal(s.index, i, `slice ${i} index matches`);
});

/* speeds increase from back to front (parallax) */
assert.ok(slices[0].speed < slices[slices.length - 1].speed, 'back layer slower than front');
assert.ok(slices[0].speed >= 0.05, 'back speed ≥ 0.05');
assert.ok(slices[slices.length - 1].speed <= 1.0, 'front speed ≤ 1.0');

/* x positions tile without overlap */
for (let i = 1; i < slices.length; i++) {
  assert.ok(slices[i].x >= slices[i-1].x, 'slices x positions non-decreasing');
}

/* total width = sum of all slice widths */
const totalW = slices.reduce((s, l) => s + l.w, 0);
assert.ok(Math.abs(totalW - 3840) <= slices.length, 'total width ≈ imageW (rounding allowed)');

/* last layer is fg */
assert.ok(slices[slices.length - 1].fg, 'last slice is foreground');

/* min 2 layers, max 8 layers */
const min = Studio.slicePanorama(1920, 1080, 90, 1);
assert.ok(min.length >= 2, 'min 2 layers (clamped from 1)');
const max = Studio.slicePanorama(1920, 1080, 90, 10);
assert.ok(max.length <= 8, 'max 8 layers (clamped from 10)');

/* panoramaPrompt: returns non-empty string */
const p = Studio.panoramaPrompt('bamboo forest', '90s anime', 'Mid Background');
assert.ok(typeof p === 'string' && p.length > 30, 'panoramaPrompt returns non-empty string');
assert.ok(p.includes('bamboo forest'), 'location included in prompt');
assert.ok(p.includes('90s anime'), 'style included in prompt');
assert.ok(p.toLowerCase().includes('transparent') || p.toLowerCase().includes('no content'), 'mentions transparency');

/* panoramaPrompt: unknown layer still returns string */
const pUnknown = Studio.panoramaPrompt('city', 'anime', 'Some Unknown Layer');
assert.ok(typeof pUnknown === 'string', 'unknown layer → string (not throw)');
assert.ok(pUnknown.includes('city'), 'location in unknown-layer prompt');

/* panoramaPrompt: default style */
const pDefault = Studio.panoramaPrompt('ocean', '', 'Sky/Far Background');
assert.ok(typeof pDefault === 'string' && pDefault.length > 10, 'default style fallback works');

console.log('PASS: V5.24 background builder — panorama slicing, speed gradient, transparency prompts');
