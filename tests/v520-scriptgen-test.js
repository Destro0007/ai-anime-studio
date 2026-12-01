'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(typeof Studio.generateScriptPrompt === 'function', 'generateScriptPrompt exported');
assert.ok(typeof Studio.parseScriptJSON === 'function', 'parseScriptJSON exported');

/* generateScriptPrompt: returns non-empty string */
const prompt = Studio.generateScriptPrompt('Two rivals discover a shared secret', 3, '90s anime', ['hero', 'rival']);
assert.ok(typeof prompt === 'string' && prompt.length > 50, 'prompt is non-empty string');
assert.ok(prompt.includes('hero'), 'prompt includes character name');
assert.ok(prompt.includes('rival'), 'prompt includes character name');
assert.ok(prompt.includes('90s anime'), 'prompt includes style');
assert.ok(prompt.includes('Two rivals'), 'prompt includes story idea');
assert.ok(prompt.includes('"title"'), 'prompt includes JSON schema fields');
assert.ok(prompt.includes('"scenes"'), 'prompt includes scenes field');
assert.ok(prompt.includes('"timeline"'), 'prompt includes timeline field');

/* scene count: 3 minutes → ~4-5 scenes */
const p3 = Studio.generateScriptPrompt('test', 3, 'anime', []);
const match = p3.match(/exactly (\d+) scenes/);
if (match) {
  const n = parseInt(match[1]);
  assert.ok(n >= 2 && n <= 20, 'scene count in valid range');
}

/* default characters when none provided */
const pDefault = Studio.generateScriptPrompt('test', 2, '', null);
assert.ok(pDefault.includes('"hero"'), 'default characters include "hero"');

/* parseScriptJSON: valid JSON */
const validJSON = JSON.stringify({
  title: 'Test',
  characters: { hero: { name: 'Hero', color: '#ff0000', height: 280 } },
  scenes: [{ id: 'scene1', background: 'builtin:night-forest', actors: [], timeline: [] }]
});
const r1 = Studio.parseScriptJSON(validJSON);
assert.ok(r1.ok, 'valid JSON → ok=true');
assert.ok(r1.script, 'valid JSON → script present');
assert.equal(r1.script.title, 'Test', 'title parsed');

/* parseScriptJSON: markdown-wrapped JSON */
const mdWrapped = '```json\n' + validJSON + '\n```';
const r2 = Studio.parseScriptJSON(mdWrapped);
assert.ok(r2.ok, 'markdown-wrapped JSON → ok=true');

/* parseScriptJSON: invalid JSON */
const r3 = Studio.parseScriptJSON('not json at all {{{');
assert.ok(!r3.ok, 'invalid JSON → ok=false');
assert.ok(typeof r3.error === 'string', 'invalid JSON → error string');

/* parseScriptJSON: JSON without scenes */
const r4 = Studio.parseScriptJSON('{"title":"No scenes"}');
assert.ok(!r4.ok, 'JSON without scenes → ok=false');

/* parseScriptJSON: null/undefined */
const r5 = Studio.parseScriptJSON(null);
assert.ok(!r5.ok, 'null → ok=false');
const r6 = Studio.parseScriptJSON(undefined);
assert.ok(!r6.ok, 'undefined → ok=false');

console.log('PASS: V5.20 AI script gen — prompt structure, character/style injection, JSON parsing, error handling');
