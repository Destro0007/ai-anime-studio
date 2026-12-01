'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(typeof Studio.timelineBlocks === 'function', 'timelineBlocks exported');
assert.ok(typeof Studio.snapToGrid === 'function', 'snapToGrid exported');

/* null/undefined guard */
assert.deepEqual(Studio.timelineBlocks(null), [], 'null → []');
assert.deepEqual(Studio.timelineBlocks(undefined), [], 'undefined → []');
assert.deepEqual(Studio.timelineBlocks({ scenes: [] }), [], 'empty scenes → []');

/* from compiled script */
const C = Studio.compile(Studio.SAMPLE);
const blocks = Studio.timelineBlocks(C);
assert.ok(Array.isArray(blocks), 'blocks is array');
assert.ok(blocks.length > 0, 'has blocks');

/* each block has required fields */
blocks.forEach(b => {
  assert.ok(typeof b.id === 'string' && b.id.length > 0, 'block.id is non-empty string');
  assert.ok(typeof b.type === 'string', 'block.type is string');
  assert.ok(typeof b.sceneId === 'string', 'block.sceneId is string');
  assert.ok(typeof b.t0 === 'number', 'block.t0 is number');
  assert.ok(typeof b.t1 === 'number', 'block.t1 is number');
  assert.ok(b.t1 >= b.t0, 'block t1 >= t0');
  assert.ok(typeof b.label === 'string', 'block.label is string');
  assert.ok(typeof b.color === 'string' && b.color.startsWith('#'), 'block.color is hex');
});

/* blocks sorted by t0 */
for (let i = 1; i < blocks.length; i++) {
  assert.ok(blocks[i].t0 >= blocks[i-1].t0, 'blocks sorted by t0');
}

/* should contain scene blocks */
const sceneBlocks = blocks.filter(b => b.type === 'scene');
assert.ok(sceneBlocks.length >= C.scenes.length, 'at least one scene block per scene');

/* scene block t0/t1 covers scene duration */
sceneBlocks.forEach(sb => {
  const scene = C.scenes.find(s => s.id === sb.sceneId);
  if (scene) {
    assert.ok(Math.abs(sb.t0 - scene.T0) < 0.01, 'scene block t0 matches T0');
    assert.ok(Math.abs(sb.t1 - (scene.T0 + scene.duration)) < 0.01, 'scene block t1 matches T0+dur');
  }
});

/* should contain sub/dialogue blocks */
const subBlocks = blocks.filter(b => b.type === 'sub');
assert.ok(subBlocks.length > 0, 'has dialogue/sub blocks');

/* snapToGrid */
assert.ok(Math.abs(Studio.snapToGrid(1.3, 0.5) - 1.5) < 0.001, 'snapToGrid(1.3, 0.5)=1.5');
assert.ok(Math.abs(Studio.snapToGrid(1.1, 0.5) - 1.0) < 0.001, 'snapToGrid(1.1, 0.5)=1.0');
assert.ok(Math.abs(Studio.snapToGrid(0.0, 0.5) - 0.0) < 0.001, 'snapToGrid(0.0)=0.0');
assert.ok(Math.abs(Studio.snapToGrid(2.0, 1.0) - 2.0) < 0.001, 'snapToGrid(2.0, 1.0)=2.0');
/* default grid */
assert.ok(typeof Studio.snapToGrid(1.3) === 'number', 'snapToGrid with default grid returns number');

/* block IDs are unique */
const ids = new Set(blocks.map(b => b.id));
assert.equal(ids.size, blocks.length, 'all block IDs are unique');

console.log(`PASS: V5.25 timeline editor — ${blocks.length} blocks, sorting, scene coverage, snap grid`);
