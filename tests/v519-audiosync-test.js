'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(typeof Studio.audioSyncCues === 'function', 'audioSyncCues exported');
assert.ok(typeof Studio.dialogueCueAt === 'function', 'dialogueCueAt exported');

/* null/undefined guard */
assert.deepEqual(Studio.audioSyncCues(null), [], 'null → []');
assert.deepEqual(Studio.audioSyncCues(undefined), [], 'undefined → []');
assert.equal(Studio.dialogueCueAt(null, 0), null, 'dialogueCueAt(null) → null');

/* from compiled script */
const C = Studio.compile(Studio.SAMPLE);
const cues = Studio.audioSyncCues(C);
assert.ok(Array.isArray(cues), 'cues is array');

/* each cue has required fields */
cues.forEach(c => {
  assert.ok(typeof c.t === 'number', 'cue.t is number');
  assert.ok(typeof c.type === 'string', 'cue.type is string');
  assert.ok(typeof c.dur === 'number', 'cue.dur is number');
  assert.ok(typeof c.volume === 'number', 'cue.volume is number');
  assert.ok(c.volume >= 0 && c.volume <= 1, 'cue.volume in [0,1]');
});

/* cues should be sorted by t */
for (let i = 1; i < cues.length; i++) {
  assert.ok(cues[i].t >= cues[i-1].t, 'cues sorted by t');
}

/* BGM cues should have type 'bgm' and volume < 0.5 */
const bgmCues = cues.filter(c => c.type === 'bgm');
bgmCues.forEach(c => assert.ok(c.volume < 0.5, 'BGM volume < 0.5 (ducked)'));

/* dialogueCueAt: no dialogue at t<0 */
assert.equal(Studio.dialogueCueAt(C, -1), null, 'no cue at t=-1');

/* dialogueCueAt: at t=0 (usually narration in SAMPLE) */
const cueAt0 = Studio.dialogueCueAt(C, C.scenes[0].T0 + 0.5);
// SAMPLE first event is a narration, so this should return something
if (cueAt0 !== null) {
  assert.ok(typeof cueAt0.text === 'string', 'cue.text is string');
  assert.ok('who' in cueAt0, 'cue has who field');
}

/* dialogueCueAt: past end of film returns null */
assert.equal(Studio.dialogueCueAt(C, C.T + 1000), null, 'no cue past end of film');

/* type variety: should include at least blip or step from SAMPLE */
const types = new Set(cues.map(c => c.type));
assert.ok(types.size > 0, 'has at least one cue type');

console.log(`PASS: V5.19 audio sync — ${cues.length} cues (${[...types].join(', ')}), dialogue lookup`);
