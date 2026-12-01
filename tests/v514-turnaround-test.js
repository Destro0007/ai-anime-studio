'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

/* ── exports present ── */
assert.ok(typeof Studio.turnaroundPanels === 'function', 'turnaroundPanels exported');
assert.ok(typeof Studio.turnaroundPrompt === 'function', 'turnaroundPrompt exported');
assert.ok(Array.isArray(Studio.TURNAROUND_VIEWS),         'TURNAROUND_VIEWS exported');

/* ── TURNAROUND_VIEWS structure ── */
assert.equal(Studio.TURNAROUND_VIEWS.length, 6, '6 views defined');
const viewIds = Studio.TURNAROUND_VIEWS.map(v => v.id);
['front','threeQuarter','side','back','sideLeft','threeQuarterLeft'].forEach(id => {
  assert.ok(viewIds.includes(id), `view '${id}' defined`);
});
/* mirror fields */
const sideLeft = Studio.TURNAROUND_VIEWS.find(v => v.id === 'sideLeft');
assert.equal(sideLeft.mirrorOf, 'side', 'sideLeft.mirrorOf = side');
const tqLeft = Studio.TURNAROUND_VIEWS.find(v => v.id === 'threeQuarterLeft');
assert.equal(tqLeft.mirrorOf, 'threeQuarter', 'threeQuarterLeft.mirrorOf = threeQuarter');

/* ── turnaroundPanels: null/undefined guards ── */
assert.deepEqual(Studio.turnaroundPanels(null, []),      [], 'null chars → []');
assert.deepEqual(Studio.turnaroundPanels(undefined, []), [], 'undefined chars → []');
assert.deepEqual(Studio.turnaroundPanels({}, []),        [], 'empty chars → []');

/* ── single character, no assets ── */
const chars = { hero: { name: 'Hero' } };
const panelsNone = Studio.turnaroundPanels(chars, []);
assert.equal(panelsNone.length, 1, 'one char → one panel row');
const heroNone = panelsNone[0];
assert.equal(heroNone.charId, 'hero', 'charId correct');
assert.equal(heroNone.charName, 'Hero', 'charName correct');
assert.equal(heroNone.views.length, 6, '6 view slots');
heroNone.views.forEach(v => {
  assert.equal(v.present, false, `view ${v.id} not present when no assets`);
  assert.equal(v.assetKey, null, `assetKey null when not present`);
});

/* ── partial assets present ── */
const assetNames = [
  'char_hero_front',
  'char_hero_side',
  'char_hero_back',
];
const panelsPartial = Studio.turnaroundPanels(chars, assetNames);
const heroPartial = panelsPartial[0];
const front = heroPartial.views.find(v => v.id === 'front');
assert.equal(front.present, true,  'front view present');
assert.equal(front.assetKey, 'char_hero_front', 'front assetKey correct');
const side = heroPartial.views.find(v => v.id === 'side');
assert.equal(side.present, true, 'side view present');
const tq = heroPartial.views.find(v => v.id === 'threeQuarter');
assert.equal(tq.present, false, 'threeQuarter view absent');

/* ── all 6 views present ── */
const allAssets = [
  'char_hero_front', 'char_hero_threequarter', 'char_hero_side',
  'char_hero_back',  'char_hero_sideleft',     'char_hero_threequarterleft',
];
const panelsFull = Studio.turnaroundPanels(chars, allAssets);
const heroFull = panelsFull[0];
heroFull.views.forEach(v => {
  assert.equal(v.present, true, `all views present: ${v.id}`);
});

/* ── case variant: threeQuarter vs threequarter ── */
const tqVariant = Studio.turnaroundPanels(chars, ['char_hero_threequarter']);
const tqV = tqVariant[0].views.find(v => v.id === 'threeQuarter');
assert.equal(tqV.present, true, 'threequarter (lowercase) recognised as threeQuarter view');

/* ── slug normalisation: special characters in charId ── */
const charsSpecial = { 'Dark Hero': { name: 'Dark Hero' } };
const panelsSpecial = Studio.turnaroundPanels(charsSpecial, ['char_dark_hero_front']);
const dh = panelsSpecial[0];
assert.equal(dh.charId, 'Dark Hero', 'charId preserved');
const dhFront = dh.views.find(v => v.id === 'front');
assert.equal(dhFront.present, true, 'slug-normalised asset key matched for spaced charId');

/* ── multiple characters ── */
const chars2 = {
  hero:    { name: 'Hero' },
  villain: { name: 'Villain' },
};
const panelsMulti = Studio.turnaroundPanels(chars2, ['char_hero_front','char_villain_back']);
assert.equal(panelsMulti.length, 2, 'two chars → two rows');
const villainRow = panelsMulti.find(r => r.charId === 'villain');
assert.ok(villainRow, 'villain row present');
const villainBack = villainRow.views.find(v => v.id === 'back');
assert.equal(villainBack.present, true, 'villain back asset found');
const villainFront = villainRow.views.find(v => v.id === 'front');
assert.equal(villainFront.present, false, 'villain front not present');

/* ── turnaroundPrompt: basic output ── */
const prompt = Studio.turnaroundPrompt('hero', 'Hero', ['front','side'], 'back', '90s anime');
assert.ok(typeof prompt === 'string' && prompt.length > 0, 'prompt is non-empty string');
assert.ok(prompt.includes('Hero'), 'prompt includes character name');
assert.ok(prompt.includes('back'), 'prompt includes view direction');
assert.ok(prompt.includes('char_hero_back.png'), 'prompt includes expected filename');
assert.ok(prompt.includes('front') && prompt.includes('side'), 'prompt references existing views');
assert.ok(prompt.includes('90s anime'), 'prompt includes style');

/* ── turnaroundPrompt: no existing views ── */
const promptEmpty = Studio.turnaroundPrompt('hero', 'Hero', [], 'front', '');
assert.ok(!promptEmpty.includes('already drawn'), 'no "already drawn" when no existing views');

/* ── turnaroundPrompt: unknown view returns empty string ── */
const promptBad = Studio.turnaroundPrompt('hero', 'Hero', [], 'invalid_view', '');
assert.equal(promptBad, '', 'unknown view → empty string');

/* ── mirrorOf field present on correct views only ── */
Studio.TURNAROUND_VIEWS.forEach(v => {
  if (v.id === 'sideLeft' || v.id === 'threeQuarterLeft') {
    assert.ok(v.mirrorOf, `${v.id} has mirrorOf`);
  } else {
    assert.ok(!v.mirrorOf, `${v.id} has no mirrorOf`);
  }
});

console.log('PASS: V5.14 turnaround — TURNAROUND_VIEWS structure, turnaroundPanels asset resolution, slug normalisation, multi-char, turnaroundPrompt content and guards');
