'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(Array.isArray(Studio.LIP_SYNC_SHAPES), 'LIP_SYNC_SHAPES exported');
assert.ok(typeof Studio.amplitudeToMouth === 'function', 'amplitudeToMouth exported');
assert.ok(typeof Studio.envelopeToLipKeys === 'function', 'envelopeToLipKeys exported');
assert.ok(typeof Studio.lipSyncAutoFit === 'function', 'lipSyncAutoFit exported');
assert.ok(typeof Studio.lipSyncShapeAt === 'function', 'lipSyncShapeAt exported');

/* LIP_SYNC_SHAPES has at least 4 shapes */
assert.ok(Studio.LIP_SYNC_SHAPES.length >= 4, 'at least 4 lip shapes');
assert.ok(Studio.LIP_SYNC_SHAPES.includes('closed'), 'has closed shape');

/* amplitudeToMouth: silence → closed */
assert.equal(Studio.amplitudeToMouth(0), 'closed', 'amp=0 → closed');
assert.equal(Studio.amplitudeToMouth(0.01), 'closed', 'amp=0.01 → closed');

/* amplitudeToMouth: loud → open */
const loudShape = Studio.amplitudeToMouth(0.9);
assert.ok(Studio.LIP_SYNC_SHAPES.includes(loudShape), 'loud shape is a valid shape');
assert.notEqual(loudShape, 'closed', 'loud not closed');

/* amplitudeToMouth: monotone — higher amp → "more open" (index >= lower) */
const shapeOrder = Studio.LIP_SYNC_SHAPES;
const ampA = Studio.amplitudeToMouth(0.1);
const ampB = Studio.amplitudeToMouth(0.6);
const idxA = shapeOrder.indexOf(ampA);
const idxB = shapeOrder.indexOf(ampB);
assert.ok(idxB >= idxA, `higher amp (0.6="${ampB}") >= lower amp (0.1="${ampA}") in shape list`);

/* amplitudeToMouth: out-of-range clamp */
assert.ok(Studio.LIP_SYNC_SHAPES.includes(Studio.amplitudeToMouth(-1)), 'negative amp clamped');
assert.ok(Studio.LIP_SYNC_SHAPES.includes(Studio.amplitudeToMouth(5)), 'over-1 amp clamped');

/* envelopeToLipKeys: empty → [] */
assert.deepEqual(Studio.envelopeToLipKeys([], 0, 24), [], 'empty envelope → []');
assert.deepEqual(Studio.envelopeToLipKeys(null, 0, 24), [], 'null envelope → []');

/* envelopeToLipKeys: basic */
const env = [0, 0, 0.5, 0.8, 0.8, 0.5, 0.1, 0];
const keys = Studio.envelopeToLipKeys(env, 0, 24);
assert.ok(Array.isArray(keys), 'keys is array');
assert.ok(keys.length >= 2, 'at least 2 keyframes for varying envelope');
keys.forEach((k, i) => {
  assert.ok(typeof k.t === 'number', `key[${i}].t is number`);
  assert.ok(typeof k.shape === 'string', `key[${i}].shape is string`);
  assert.ok(Studio.LIP_SYNC_SHAPES.includes(k.shape), `key[${i}].shape is valid`);
  assert.ok(typeof k.amp === 'number', `key[${i}].amp is number`);
});

/* last key should be closed after silence */
assert.equal(keys[keys.length-1].shape, 'closed', 'last key is closed');

/* envelopeToLipKeys: startT applied */
const keysT2 = Studio.envelopeToLipKeys(env, 2, 24);
assert.ok(keysT2[0].t >= 2, 'startT applied to key times');

/* lipSyncShapeAt: empty keys → closed */
const def = Studio.lipSyncShapeAt([], 0.5);
assert.equal(def.shape, 'closed', 'empty keys → closed');

/* lipSyncShapeAt: picks correct frame */
const testKeys = [
  { t: 0, shape: 'closed', amp: 0 },
  { t: 0.5, shape: 'medium_open', amp: 0.5 },
  { t: 1.0, shape: 'closed', amp: 0 }
];
const at0 = Studio.lipSyncShapeAt(testKeys, 0);
assert.equal(at0.shape, 'closed', 'at t=0 → closed');
const at05 = Studio.lipSyncShapeAt(testKeys, 0.6);
assert.ok(at05.shape === 'medium_open' || at05.shape === 'closed', 'at t=0.6 is medium_open or closed');

/* lipSyncAutoFit: empty → [] */
assert.deepEqual(Studio.lipSyncAutoFit([], {}), [], 'empty → []');

/* lipSyncAutoFit: with sync items and no envelopes → empty lipKeys */
const fakeSync = [{ lineId: 'l1', t0: 0, t1: 1 }];
const fits = Studio.lipSyncAutoFit(fakeSync, {});
assert.equal(fits.length, 1, '1 fit for 1 sync item');
assert.deepEqual(fits[0].lipKeys, [], 'no envelope → empty lipKeys');
assert.equal(fits[0].lineId, 'l1', 'lineId preserved');

/* lipSyncAutoFit: with envelope */
const fakeEnvelopes = { l1: [0, 0.5, 0.8, 0.5, 0] };
const fits2 = Studio.lipSyncAutoFit(fakeSync, fakeEnvelopes);
assert.ok(fits2[0].lipKeys.length > 0, 'with envelope → has lipKeys');

console.log(`PASS: V5.29 lip-sync auto-fit — ${Studio.LIP_SYNC_SHAPES.length} shapes, envelope→keys, shapeAt, autoFit`);
