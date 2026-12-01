'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(typeof Studio.buildSRT === 'function', 'buildSRT exported');
assert.ok(typeof Studio.buildVTT === 'function', 'buildVTT exported');
assert.ok(typeof Studio.burnInSubtitleCmd === 'function', 'burnInSubtitleCmd exported');
assert.ok(typeof Studio.subtitleStats === 'function', 'subtitleStats exported');

/* null/undefined guard */
assert.equal(Studio.buildSRT(null), '', 'buildSRT(null) → empty string');
assert.equal(Studio.buildSRT(undefined), '', 'buildSRT(undefined) → empty string');
assert.equal(Studio.buildVTT(null), 'WEBVTT\n\n', 'buildVTT(null) → WEBVTT header only');

/* from compiled script */
const C = Studio.compile(Studio.SAMPLE);
const srt = Studio.buildSRT(C);
assert.ok(typeof srt === 'string', 'SRT is string');
assert.ok(srt.length > 0, 'SRT is non-empty');

/* SRT format: starts with "1" */
const srtLines = srt.trim().split('\n');
assert.equal(srtLines[0].trim(), '1', 'SRT first line is sequence number "1"');

/* SRT timestamps: HH:MM:SS,mmm --> HH:MM:SS,mmm */
const tsLine = srtLines[1];
assert.ok(/^\d{2}:\d{2}:\d{2},\d{3} --> \d{2}:\d{2}:\d{2},\d{3}$/.test(tsLine), 'SRT timestamp format correct');

/* SRT timestamps are chronological */
const tsLines = srtLines.filter(l => l.includes('-->'));
for (let i = 1; i < tsLines.length; i++) {
  const prev = tsLines[i-1].split(' --> ')[0];
  const curr = tsLines[i].split(' --> ')[0];
  assert.ok(curr >= prev, `SRT timestamps monotone: ${prev} → ${curr}`);
}

/* SRT includes speaker names for character dialogue */
const hasCharName = srt.includes('[Aiko]') || srt.includes('[Ren]') || srt.includes('Aiko') || srt.includes('Ren');
assert.ok(hasCharName, 'SRT includes character names');

/* WebVTT format */
const vtt = Studio.buildVTT(C);
assert.ok(typeof vtt === 'string', 'VTT is string');
assert.ok(vtt.startsWith('WEBVTT'), 'VTT starts with WEBVTT');
/* VTT uses . not , for milliseconds */
const vttTs = vtt.split('\n').find(l => l.includes('-->'));
if (vttTs) {
  assert.ok(!vttTs.includes(','), 'VTT timestamps use . not ,');
  assert.ok(vttTs.includes('.'), 'VTT timestamps use decimal point');
}

/* SRT and VTT have same number of subtitle entries */
const srtCount = (srt.match(/^\d+$/mg) || []).length;
const vttCount = (vtt.match(/^\d+$/mg) || []).length;
assert.equal(srtCount, vttCount, 'SRT and VTT have same subtitle count');

/* burnInSubtitleCmd returns a string with ffmpeg */
const cmd = Studio.burnInSubtitleCmd('subs.srt', 'output.webm', 'output_sub.webm');
assert.ok(typeof cmd === 'string', 'burnInSubtitleCmd returns string');
assert.ok(cmd.includes('ffmpeg'), 'command uses ffmpeg');
assert.ok(cmd.includes('subs.srt'), 'SRT path in command');
assert.ok(cmd.includes('output.webm'), 'input video in command');
assert.ok(cmd.includes('output_sub.webm'), 'output path in command');
assert.ok(cmd.includes('subtitles'), 'uses subtitles filter');

/* burnInSubtitleCmd: auto-derives output path */
const cmd2 = Studio.burnInSubtitleCmd('subs.srt', 'film.webm');
assert.ok(cmd2.includes('film_subtitled.webm'), 'auto-derives output path with _subtitled suffix');

/* subtitleStats */
const stats = Studio.subtitleStats(C);
assert.ok(typeof stats === 'object', 'stats is object');
assert.ok(typeof stats.lineCount === 'number' && stats.lineCount > 0, 'lineCount > 0');
assert.ok(typeof stats.totalWords === 'number' && stats.totalWords > 0, 'totalWords > 0');
assert.ok(typeof stats.avgDuration === 'number' && stats.avgDuration > 0, 'avgDuration > 0');
assert.ok(Array.isArray(stats.speakers), 'speakers is array');
assert.ok(stats.speakers.length > 0, 'has speakers');

/* subtitleStats: null guard */
const emptyStats = Studio.subtitleStats(null);
assert.equal(emptyStats.lineCount, 0, 'null → lineCount=0');
assert.deepEqual(emptyStats.speakers, [], 'null → speakers=[]');

console.log(`PASS: V5.27 SRT/VTT export — ${srtCount} subtitles, format validation, ffmpeg burn-in command, stats`);
