'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(Array.isArray(Studio.MIXER_CHANNELS), 'MIXER_CHANNELS exported');
assert.ok(typeof Studio.MIXER_DEFAULTS === 'object', 'MIXER_DEFAULTS exported');
assert.ok(typeof Studio.mixerState === 'function', 'mixerState exported');
assert.ok(typeof Studio.duckingGain === 'function', 'duckingGain exported');
assert.ok(typeof Studio.mixerExportCmd === 'function', 'mixerExportCmd exported');

/* MIXER_CHANNELS has expected channels */
assert.ok(Studio.MIXER_CHANNELS.includes('dialogue'), 'has dialogue channel');
assert.ok(Studio.MIXER_CHANNELS.includes('bgm'), 'has bgm channel');
assert.ok(Studio.MIXER_CHANNELS.includes('sfx'), 'has sfx channel');
assert.ok(Studio.MIXER_CHANNELS.length >= 3, 'at least 3 channels');

/* MIXER_DEFAULTS: volumes in [0,1] */
Object.values(Studio.MIXER_DEFAULTS).forEach(v => {
  assert.ok(v >= 0 && v <= 1, `default volume ${v} in [0,1]`);
});

/* mixerState: defaults */
const ms = Studio.mixerState();
assert.ok(typeof ms === 'object' && ms.channels, 'mixerState returns {channels}');
Studio.MIXER_CHANNELS.forEach(ch => {
  assert.ok(ms.channels[ch], `has channel ${ch}`);
  assert.ok(typeof ms.channels[ch].volume === 'number', `${ch}.volume is number`);
  assert.ok(ms.channels[ch].volume >= 0 && ms.channels[ch].volume <= 1, `${ch}.volume in [0,1]`);
  assert.equal(ms.channels[ch].mute, false, `${ch}.mute starts false`);
  assert.equal(ms.channels[ch].solo, false, `${ch}.solo starts false`);
});

/* mixerState: overrides */
const ms2 = Studio.mixerState({ bgm: 0.1, dialogue: 0.9, bgm_mute: true });
assert.ok(Math.abs(ms2.channels.bgm.volume - 0.1) < 0.001, 'bgm volume overridden');
assert.ok(Math.abs(ms2.channels.dialogue.volume - 0.9) < 0.001, 'dialogue volume overridden');
assert.equal(ms2.channels.bgm.mute, true, 'bgm_mute applied');

/* mixerState: clamps volume to [0,1] */
const ms3 = Studio.mixerState({ bgm: 2.5, sfx: -0.5 });
assert.ok(ms3.channels.bgm.volume <= 1, 'volume clamped to 1');
assert.ok(ms3.channels.sfx.volume >= 0, 'volume clamped to 0');

/* duckingGain: without dialogue → bgm at full */
const C = Studio.compile(Studio.SAMPLE);
const mixSt = Studio.mixerState();
// Find a time with no dialogue
const gainAt0 = Studio.duckingGain(C, 0, mixSt);
assert.ok(typeof gainAt0.bgm === 'number', 'duckingGain.bgm is number');
assert.ok(typeof gainAt0.dialogue === 'number', 'duckingGain.dialogue is number');
Studio.MIXER_CHANNELS.forEach(ch => {
  assert.ok(gainAt0[ch] >= 0 && gainAt0[ch] <= 1, `gain[${ch}] in [0,1]`);
});

/* duckingGain: muted channel → 0 */
const mutedState = Studio.mixerState({ bgm_mute: true });
const gainMuted = Studio.duckingGain(C, 0, mutedState);
assert.equal(gainMuted.bgm, 0, 'muted bgm → gain 0');

/* duckingGain: BGM should be quieter when dialogue is active vs not */
// Find a time with active dialogue
const dialogueCue = Studio.dialogueCueAt(C, 2);
if (dialogueCue) {
  const gainDialogue = Studio.duckingGain(C, 2, mixSt);
  const gainSilence = Studio.duckingGain(C, 0.001, mixSt);
  // If there's dialogue at t=2, bgm should be ducked
  if (gainSilence.bgm > 0) {
    assert.ok(gainDialogue.bgm <= gainSilence.bgm, 'bgm ducked during dialogue');
  }
}

/* mixerExportCmd: empty → '' */
assert.equal(Studio.mixerExportCmd([]), '', 'empty tracks → empty string');
assert.equal(Studio.mixerExportCmd(null), '', 'null → empty string');

/* mixerExportCmd: basic */
const tracks = [
  { file: 'dialogue.webm', channel: 'dialogue', volume: 1.0 },
  { file: 'bgm.webm', channel: 'bgm', volume: 0.4 }
];
const cmd = Studio.mixerExportCmd(tracks, 'out.webm');
assert.ok(typeof cmd === 'string' && cmd.length > 0, 'cmd is non-empty string');
assert.ok(cmd.includes('ffmpeg'), 'cmd uses ffmpeg');
assert.ok(cmd.includes('dialogue.webm'), 'includes dialogue file');
assert.ok(cmd.includes('bgm.webm'), 'includes bgm file');
assert.ok(cmd.includes('amix'), 'uses amix filter');
assert.ok(cmd.includes('out.webm'), 'includes output path');
assert.ok(cmd.includes('0.40'), 'includes bgm volume');

console.log(`PASS: V5.30 audio mixer — ${Studio.MIXER_CHANNELS.length} channels, state, ducking, export cmd`);
