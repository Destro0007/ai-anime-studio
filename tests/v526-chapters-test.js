'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(typeof Studio.chapterList === 'function', 'chapterList exported');
assert.ok(typeof Studio.episodeManifest === 'function', 'episodeManifest exported');

/* null/undefined guard */
assert.deepEqual(Studio.chapterList(null), [], 'null → []');
assert.deepEqual(Studio.chapterList(undefined), [], 'undefined → []');
assert.deepEqual(Studio.chapterList({ scenes: [] }), [], 'empty scenes → []');

/* from compiled script */
const C = Studio.compile(Studio.SAMPLE);
const chapters = Studio.chapterList(C);
assert.ok(Array.isArray(chapters), 'chapters is array');
assert.ok(chapters.length > 0, 'has chapters');

/* each chapter has required fields */
chapters.forEach((ch, i) => {
  assert.ok(typeof ch.index === 'number', `ch[${i}].index is number`);
  assert.ok(Array.isArray(ch.scenes), `ch[${i}].scenes is array`);
  assert.ok(ch.scenes.length > 0, `ch[${i}] has at least one scene`);
  assert.ok(typeof ch.t0 === 'number', `ch[${i}].t0 is number`);
  assert.ok(typeof ch.t1 === 'number', `ch[${i}].t1 is number`);
  assert.ok(ch.t1 >= ch.t0, `ch[${i}] t1>=t0`);
  assert.ok(typeof ch.label === 'string' && ch.label.length > 0, `ch[${i}].label non-empty`);
  assert.ok(typeof ch.renderStatus === 'string', `ch[${i}].renderStatus is string`);
});

/* all scenes covered */
const allSceneIds = C.scenes.map(s => s.id);
const coveredSceneIds = chapters.flatMap(ch => ch.scenes);
allSceneIds.forEach(id => assert.ok(coveredSceneIds.includes(id), `scene '${id}' in a chapter`));

/* chapters don't overlap */
for (let i = 1; i < chapters.length; i++) {
  assert.ok(chapters[i].t0 >= chapters[i-1].t1 || Math.abs(chapters[i].t0 - chapters[i-1].t1) < 0.01, `chapter ${i} starts after chapter ${i-1} ends`);
}

/* episodeManifest */
const manifest = Studio.episodeManifest('Test Episode', chapters);
assert.ok(typeof manifest === 'object', 'manifest is object');
assert.equal(manifest.title, 'Test Episode', 'title preserved');
assert.ok(typeof manifest.schema === 'string', 'has schema field');
assert.ok(typeof manifest.created === 'string', 'has created timestamp');
assert.ok(Array.isArray(manifest.chapters), 'manifest.chapters is array');
assert.equal(manifest.chapters.length, chapters.length, 'chapter count matches');
assert.ok(manifest.totalDuration > 0, 'totalDuration > 0');

manifest.chapters.forEach((ch, i) => {
  assert.ok(typeof ch.index === 'number', `manifest ch[${i}].index is number`);
  assert.ok(typeof ch.label === 'string', `manifest ch[${i}].label is string`);
  assert.ok(typeof ch.duration === 'number' && ch.duration >= 0, `manifest ch[${i}].duration >= 0`);
  assert.ok(Array.isArray(ch.scenes), `manifest ch[${i}].scenes is array`);
  assert.ok(typeof ch.renderStatus === 'string', `manifest ch[${i}].renderStatus is string`);
});

/* episodeManifest: default title */
const m2 = Studio.episodeManifest(null, chapters);
assert.ok(typeof m2.title === 'string' && m2.title.length > 0, 'default title for null input');

/* JSON-serialisable */
assert.doesNotThrow(() => JSON.stringify(manifest), 'manifest is JSON-serialisable');

console.log(`PASS: V5.26 chapter manager — ${chapters.length} chapters, scene coverage, manifest structure`);
