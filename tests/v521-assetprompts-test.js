'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(typeof Studio.assetPrompts === 'function', 'assetPrompts exported');

const TYPES = ['character','background','background360','prop','expression','hands','turnaround','parallaxLayer','ui'];

/* each type returns a non-empty string */
TYPES.forEach(type => {
  const p = Studio.assetPrompts(type, { style: 'anime', charName: 'Hero', location: 'forest', prop: 'sword' });
  assert.ok(typeof p === 'string' && p.length > 20, `${type} → non-empty string`);
});

/* unknown type falls back gracefully (uses character template) */
const unknown = Studio.assetPrompts('nonexistent', {});
assert.ok(typeof unknown === 'string' && unknown.length > 10, 'unknown type → fallback string');

/* style injected */
const p = Studio.assetPrompts('character', { style: 'watercolour manga', charName: 'Sakura' });
assert.ok(p.includes('watercolour manga'), 'style injected');
assert.ok(p.includes('Sakura'), 'charName injected');

/* background360 mentions equirectangular */
const bg360 = Studio.assetPrompts('background360', { location: 'bamboo grove', style: 'cel animation' });
assert.ok(bg360.toLowerCase().includes('equirectangular') || bg360.toLowerCase().includes('360'), 'background360 mentions 360/equirectangular');
assert.ok(bg360.includes('bamboo grove'), 'location injected into bg360');

/* expression sheet mentions 4×3 or 12 expressions */
const expr = Studio.assetPrompts('expression', { charName: 'Ryo' });
assert.ok(expr.includes('12') || expr.includes('4') || expr.toLowerCase().includes('expression'), 'expression mentions grid/count');

/* prop mentions transparent background */
const prop = Studio.assetPrompts('prop', { prop: 'magic wand', style: 'fantasy anime' });
assert.ok(prop.toLowerCase().includes('transparent'), 'prop mentions transparent background');
assert.ok(prop.includes('magic wand'), 'prop name injected');

/* turnaround mentions 6 views */
const ta = Studio.assetPrompts('turnaround', { charName: 'Hero' });
assert.ok(ta.includes('6') || ta.toLowerCase().includes('front') || ta.toLowerCase().includes('turnaround'), 'turnaround mentions views');

/* parallaxLayer mentions transparent */
const pl = Studio.assetPrompts('parallaxLayer', { location: 'city' });
assert.ok(pl.toLowerCase().includes('transparent'), 'parallaxLayer mentions transparent');

/* default context (no ctx) doesn't throw */
TYPES.forEach(type => {
  assert.doesNotThrow(() => Studio.assetPrompts(type), `${type} with no ctx doesn't throw`);
});

console.log(`PASS: V5.21 asset prompts — ${TYPES.length} types, style/char/location injection, transparency requirements`);
