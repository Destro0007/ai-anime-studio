'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(typeof Studio.bakeSheetLayout === 'function', 'bakeSheetLayout exported');
assert.ok(typeof Studio.bakeAnimPlan === 'function', 'bakeAnimPlan exported');
assert.ok(typeof Studio.bakeSpriteCSS === 'function', 'bakeSpriteCSS exported');

/* bakeSheetLayout: basic */
const layout = Studio.bakeSheetLayout(12, 128, 192);
assert.ok(typeof layout === 'object', 'layout is object');
assert.ok(typeof layout.cols === 'number' && layout.cols > 0, 'cols > 0');
assert.ok(typeof layout.rows === 'number' && layout.rows > 0, 'rows > 0');
assert.ok(layout.cols * layout.rows >= 12, 'cols*rows >= frameCount');
assert.equal(layout.frameW, 128, 'frameW = 128');
assert.equal(layout.frameH, 192, 'frameH = 192');
assert.equal(layout.sheetW, layout.cols * 128, 'sheetW = cols*frameW');
assert.equal(layout.sheetH, layout.rows * 192, 'sheetH = rows*frameH');
assert.ok(Array.isArray(layout.frames), 'frames is array');
assert.equal(layout.frames.length, 12, 'frames.length = frameCount');

/* bakeSheetLayout: each frame has correct position */
layout.frames.forEach((f, i) => {
  assert.equal(f.index, i, `frame[${i}].index = ${i}`);
  assert.ok(typeof f.col === 'number', `frame[${i}].col is number`);
  assert.ok(typeof f.row === 'number', `frame[${i}].row is number`);
  assert.equal(f.x, f.col * 128, `frame[${i}].x = col*frameW`);
  assert.equal(f.y, f.row * 192, `frame[${i}].y = row*frameH`);
  assert.ok(f.col < layout.cols, `frame[${i}].col < cols`);
  assert.ok(f.row < layout.rows, `frame[${i}].row < rows`);
});

/* bakeSheetLayout: 1 frame */
const l1 = Studio.bakeSheetLayout(1, 64, 96);
assert.equal(l1.frames.length, 1, '1-frame layout has 1 frame');
assert.equal(l1.frames[0].index, 0, 'frame 0');

/* bakeSheetLayout: defaults */
const lDef = Studio.bakeSheetLayout(8);
assert.ok(lDef.frameW > 0, 'default frameW > 0');
assert.ok(lDef.frameH > 0, 'default frameH > 0');

/* bakeAnimPlan: null guard */
assert.equal(Studio.bakeAnimPlan(null, 'x', 'y'), null, 'null compiled → null');
assert.equal(Studio.bakeAnimPlan({ scenes: [] }, 'x', 'y'), null, 'scene not found → null');

/* bakeAnimPlan: from compiled */
const C = Studio.compile(Studio.SAMPLE);
const scene = C.scenes[0];
// Find a charId that actually appears in scene.actors
const charId = scene.actors ? Object.keys(scene.actors)[0] : (Object.keys(C.chars || {})[0] || 'aiko');
const plan = Studio.bakeAnimPlan(C, scene.id, charId, 12);
assert.ok(plan !== null, 'bakeAnimPlan returns plan');
assert.equal(plan.sceneId, scene.id, 'plan.sceneId matches');
assert.equal(plan.fps, 12, 'plan.fps = 12');
assert.ok(plan.frameCount > 0, 'plan.frameCount > 0');
assert.ok(plan.duration > 0, 'plan.duration > 0');
assert.ok(typeof plan.layout === 'object', 'plan.layout is object');
assert.ok(Array.isArray(plan.poseSamples), 'plan.poseSamples is array');
assert.equal(plan.poseSamples.length, plan.frameCount, 'poseSamples.length = frameCount');
plan.poseSamples.forEach((s, i) => {
  assert.equal(s.frame, i, `poseSample[${i}].frame = ${i}`);
  assert.ok(typeof s.t === 'number', `poseSample[${i}].t is number`);
  assert.ok(typeof s.expression === 'string', `poseSample[${i}].expression is string`);
});

/* bakeSpriteCSS: returns CSS string */
const css = Studio.bakeSpriteCSS(layout, 'sprite.png', 3);
assert.ok(typeof css === 'string', 'bakeSpriteCSS returns string');
assert.ok(css.includes('sprite.png'), 'CSS includes sheet URL');
assert.ok(css.includes('background-position'), 'CSS includes background-position');
assert.ok(css.includes('background-size'), 'CSS includes background-size');
assert.ok(css.includes('128px'), 'CSS includes frame width');

/* bakeSpriteCSS: frame 0 → position 0 0 */
const css0 = Studio.bakeSpriteCSS(layout, 'sheet.png', 0);
assert.ok(css0.includes('-0px -0px'), 'frame 0 at 0,0');

console.log(`PASS: V5.32 animation baking — layout ${layout.cols}×${layout.rows}, ${plan.frameCount} frames, sprite CSS`);
