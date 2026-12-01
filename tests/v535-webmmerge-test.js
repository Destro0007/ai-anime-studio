'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(typeof Studio.webmMergePlan === 'function', 'webmMergePlan exported');
assert.ok(typeof Studio.inBrowserMergePlan === 'function', 'inBrowserMergePlan exported');
assert.ok(typeof Studio.exportReadinessCheck === 'function', 'exportReadinessCheck exported');

/* webmMergePlan: null/empty → empty plan */
const empty = Studio.webmMergePlan(null, []);
assert.deepEqual(empty.videoInputs, [], 'null chapters → empty videoInputs');
assert.deepEqual(empty.audioInputs, [], 'null chapters → empty audioInputs');
assert.equal(empty.ffmpegCmd, '', 'null chapters → empty ffmpegCmd');

const empty2 = Studio.webmMergePlan([], []);
assert.deepEqual(empty2.videoInputs, [], 'empty chapters → empty videoInputs');

/* webmMergePlan: single chapter, no audio */
const chapters = [
  { index: 0, webmUrl: 'ch0.webm', duration: 30 },
  { index: 1, webmUrl: 'ch1.webm', duration: 45 }
];
const plan = Studio.webmMergePlan(chapters, []);
assert.ok(typeof plan === 'object', 'plan is object');
assert.equal(plan.videoInputs.length, 2, '2 video inputs');
assert.ok(typeof plan.ffmpegCmd === 'string' && plan.ffmpegCmd.length > 0, 'has ffmpegCmd');
assert.ok(plan.ffmpegCmd.includes('ffmpeg'), 'cmd uses ffmpeg');
assert.ok(plan.ffmpegCmd.includes('ch0.webm'), 'includes ch0');
assert.ok(plan.ffmpegCmd.includes('ch1.webm'), 'includes ch1');
assert.ok(plan.ffmpegCmd.includes('concat'), 'uses concat filter');
assert.ok(plan.ffmpegCmd.includes('final_export.webm'), 'has output filename');
assert.ok(plan.ffmpegCmd.includes('libvpx-vp9') || plan.ffmpegCmd.includes('libvpx'), 'uses VP9 codec');

/* webmMergePlan: with audio tracks */
const audioTracks = [
  { channel: 'bgm', file: 'bgm.webm', volume: 0.4, startT: 0 },
  { channel: 'sfx', file: 'sfx.webm', volume: 0.8, startT: 0 }
];
const planAudio = Studio.webmMergePlan(chapters, audioTracks);
assert.equal(planAudio.audioInputs.length, 2, '2 audio inputs');
assert.ok(planAudio.ffmpegCmd.includes('bgm.webm'), 'includes bgm');
assert.ok(planAudio.ffmpegCmd.includes('amix'), 'uses amix with audio tracks');
assert.ok(planAudio.ffmpegCmd.includes('0.40'), 'includes bgm volume');

/* webmMergePlan: videoInputs structure */
plan.videoInputs.forEach((v, i) => {
  assert.ok(typeof v.index === 'number', `videoInput[${i}].index is number`);
  assert.ok(typeof v.url === 'string', `videoInput[${i}].url is string`);
  assert.ok(typeof v.duration === 'number', `videoInput[${i}].duration is number`);
});

/* inBrowserMergePlan: empty → empty */
const ibEmpty = Studio.inBrowserMergePlan([]);
assert.deepEqual(ibEmpty.segments, [], 'empty → []');
assert.equal(ibEmpty.totalDuration, 0, 'empty → totalDuration 0');

/* inBrowserMergePlan: basic */
const ibPlan = Studio.inBrowserMergePlan(chapters);
assert.ok(typeof ibPlan === 'object', 'inBrowserMergePlan returns object');
assert.equal(ibPlan.segments.length, 2, '2 segments');
assert.equal(ibPlan.totalDuration, 30 + 45, 'totalDuration = sum of chapter durations');

/* inBrowserMergePlan: segments start times are cumulative */
assert.equal(ibPlan.segments[0].startT, 0, 'first segment starts at 0');
assert.equal(ibPlan.segments[1].startT, 30, 'second segment starts after first');
ibPlan.segments.forEach((s, i) => {
  assert.ok(typeof s.startT === 'number', `seg[${i}].startT is number`);
  assert.ok(typeof s.duration === 'number', `seg[${i}].duration is number`);
  assert.ok(typeof s.url === 'string', `seg[${i}].url is string`);
});

/* exportReadinessCheck: no compiled → not ready */
const r1 = Studio.exportReadinessCheck(null, [], null);
assert.equal(r1.ready, false, 'null compiled → not ready');
assert.ok(r1.issues.length > 0, 'has issues');

/* exportReadinessCheck: no chapters → not ready */
const C = Studio.compile(Studio.SAMPLE);
const r2 = Studio.exportReadinessCheck(C, [], null);
assert.equal(r2.ready, false, 'no chapters → not ready');

/* exportReadinessCheck: unrendered chapters → not ready */
const unrendered = [{ index: 0, renderStatus: 'pending' }];
const r3 = Studio.exportReadinessCheck(C, unrendered, null);
assert.equal(r3.ready, false, 'unrendered chapter → not ready');
assert.ok(r3.issues.some(i => i.includes('rendered') || i.includes('chapter')), 'issue mentions rendering');

/* exportReadinessCheck: all done → ready */
const done = [{ index: 0, renderStatus: 'done' }, { index: 1, renderStatus: 'done' }];
const r4 = Studio.exportReadinessCheck(C, done, null);
assert.equal(r4.ready, true, 'all done → ready');
assert.deepEqual(r4.issues, [], 'no issues');

/* exportReadinessCheck: missing voice lines → not ready */
const voiceState = { missing: 3 };
const r5 = Studio.exportReadinessCheck(C, done, voiceState);
assert.equal(r5.ready, false, 'missing voice lines → not ready');
assert.ok(r5.issues.some(i => i.includes('voice') || i.includes('recorded')), 'issue mentions voice');

console.log(`PASS: V5.35 WebM merge — merge plan ${plan.videoInputs.length} chapters, in-browser plan, readiness check`);
