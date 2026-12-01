'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(typeof Studio.buildExportManifest === 'function', 'buildExportManifest exported');

/* null/undefined guard */
const m0 = Studio.buildExportManifest(null);
assert.deepEqual(m0, { scenes: [], totalDuration: 0, fps: 24 }, 'null → empty manifest');

/* from compiled script */
const C = Studio.compile(Studio.SAMPLE);
const m = Studio.buildExportManifest(C);
assert.ok(Array.isArray(m.scenes), 'scenes is array');
assert.ok(m.scenes.length > 0, 'has scenes');
assert.equal(m.fps, 24, 'fps=24');
assert.equal(m.width, 960, 'width=960');
assert.equal(m.height, 540, 'height=540');
assert.ok(m.totalDuration > 0, 'totalDuration > 0');

m.scenes.forEach((s, i) => {
  assert.ok(typeof s.id === 'string', 'scene.id is string');
  assert.ok(typeof s.duration === 'number' && s.duration > 0, 'scene.duration > 0');
  assert.ok(typeof s.t0 === 'number', 'scene.t0 is number');
  assert.ok(typeof s.t1 === 'number', 'scene.t1 is number');
  assert.ok(s.t1 >= s.t0, 't1 >= t0');
});

/* T0/T1 continuity: each scene starts where previous ended */
for (let i = 1; i < m.scenes.length; i++) {
  assert.ok(Math.abs(m.scenes[i].t0 - m.scenes[i-1].t1) < 0.01, 'scenes contiguous');
}

console.log(`PASS: V5.15 export manifest — ${m.scenes.length} scenes, duration ${m.totalDuration.toFixed(1)}s`);
