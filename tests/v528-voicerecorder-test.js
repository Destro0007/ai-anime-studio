'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(typeof Studio.voiceLineDescriptors === 'function', 'voiceLineDescriptors exported');
assert.ok(typeof Studio.voiceSessionState === 'function', 'voiceSessionState exported');
assert.ok(typeof Studio.voiceRecordingPrompt === 'function', 'voiceRecordingPrompt exported');
assert.ok(typeof Studio.voiceAutoSync === 'function', 'voiceAutoSync exported');

/* null guard */
assert.deepEqual(Studio.voiceLineDescriptors(null), [], 'null → []');
assert.deepEqual(Studio.voiceLineDescriptors(undefined), [], 'undefined → []');

const C = Studio.compile(Studio.SAMPLE);
const lines = Studio.voiceLineDescriptors(C);
assert.ok(Array.isArray(lines), 'lines is array');
assert.ok(lines.length > 0, 'has voice lines');

/* each line has required fields */
lines.forEach((l, i) => {
  assert.ok(typeof l.id === 'string' && l.id.length > 0, `l[${i}].id is non-empty string`);
  assert.ok(typeof l.sceneId === 'string', `l[${i}].sceneId is string`);
  assert.ok(typeof l.who === 'string', `l[${i}].who is string`);
  assert.ok(typeof l.text === 'string' && l.text.length > 0, `l[${i}].text non-empty`);
  assert.ok(typeof l.t0 === 'number', `l[${i}].t0 is number`);
  assert.ok(typeof l.t1 === 'number', `l[${i}].t1 is number`);
  assert.ok(l.t1 > l.t0, `l[${i}] t1>t0`);
  assert.ok(typeof l.duration === 'number' && l.duration > 0, `l[${i}].duration > 0`);
  assert.equal(l.recorded, false, `l[${i}].recorded starts false`);
});

/* unique IDs */
const ids = lines.map(l => l.id);
const uniqueIds = new Set(ids);
assert.equal(uniqueIds.size, ids.length, 'all line IDs are unique');

/* voiceSessionState: no recordings */
const state = Studio.voiceSessionState(lines, {});
assert.equal(state.total, lines.length, 'state.total matches line count');
assert.equal(state.recorded, 0, 'recorded=0 with no recordings');
assert.equal(state.missing, lines.length, 'missing=total with no recordings');
assert.ok(typeof state.byActor === 'object', 'byActor is object');

/* voiceSessionState: with one recording */
const fakeRecs = { [lines[0].id]: { url: 'blob:fake', duration: 1.2, take: 1 } };
const state2 = Studio.voiceSessionState(lines, fakeRecs);
assert.equal(state2.recorded, 1, 'one recorded line');
assert.equal(state2.missing, lines.length - 1, 'missing = total-1');

/* voiceRecordingPrompt */
const prompt = Studio.voiceRecordingPrompt(lines[0]);
assert.ok(typeof prompt === 'string' && prompt.length > 0, 'prompt is non-empty string');
assert.ok(prompt.includes(lines[0].text), 'prompt includes line text');

/* voiceAutoSync: no recordings → empty */
const sync = Studio.voiceAutoSync(lines, {});
assert.deepEqual(sync, [], 'no recordings → empty sync list');

/* voiceAutoSync: with one recording */
const sync2 = Studio.voiceAutoSync(lines, fakeRecs);
assert.equal(sync2.length, 1, 'one sync entry for one recording');
const s = sync2[0];
assert.equal(s.lineId, lines[0].id, 'lineId matches');
assert.ok(typeof s.t0 === 'number', 'sync.t0 is number');
assert.ok(typeof s.stretch === 'number', 'sync.stretch is number');
assert.ok(s.stretch >= 0.5 && s.stretch <= 2.0, `stretch in [0.5,2]: ${s.stretch}`);

console.log(`PASS: V5.28 voice recorder — ${lines.length} lines, session state, prompt, auto-sync`);
