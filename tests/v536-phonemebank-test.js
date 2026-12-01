'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(Array.isArray(Studio.PHONEME_BANK), 'PHONEME_BANK exported');
assert.ok(typeof Studio.PHONEME_GROUPS === 'object', 'PHONEME_GROUPS exported');
assert.ok(typeof Studio.CMU_DICT_MINI === 'object', 'CMU_DICT_MINI exported');
assert.ok(typeof Studio.textToPhonemes === 'function', 'textToPhonemes exported');
assert.ok(typeof Studio.syllabify === 'function', 'syllabify exported');
assert.ok(typeof Studio.phonemeBankPrompts === 'function', 'phonemeBankPrompts exported');
assert.ok(typeof Studio.stitchPlan === 'function', 'stitchPlan exported');
assert.ok(typeof Studio.bankCoverage === 'function', 'bankCoverage exported');
assert.ok(typeof Studio.stitchDuration === 'function', 'stitchDuration exported');
assert.ok(typeof Studio.phonemeVariants === 'function', 'phonemeVariants exported');

/* ── PHONEME_BANK structure ── */
assert.ok(Studio.PHONEME_BANK.length >= 40, 'at least 40 phonemes');
Studio.PHONEME_BANK.forEach((p, i) => {
  assert.ok(typeof p.symbol === 'string' && p.symbol.length > 0, `p[${i}].symbol non-empty`);
  assert.ok(typeof p.type === 'string', `p[${i}].type is string`);
  assert.ok(typeof p.example === 'string', `p[${i}].example is string`);
  assert.ok(typeof p.viseme === 'string', `p[${i}].viseme is string`);
  assert.ok(typeof p.duration === 'number' && p.duration > 0, `p[${i}].duration > 0`);
  assert.ok(typeof p.desc === 'string', `p[${i}].desc is string`);
});

/* required phonemes present */
['AA','AH','IY','UW','B','P','M','S','SH','T','D','N','L','R','SIL'].forEach(sym => {
  assert.ok(Studio.PHONEME_BANK.some(p => p.symbol === sym), `${sym} in PHONEME_BANK`);
});

/* all symbols unique */
const syms = Studio.PHONEME_BANK.map(p => p.symbol);
assert.equal(new Set(syms).size, syms.length, 'all phoneme symbols unique');

/* ── PHONEME_GROUPS ── */
assert.ok(Studio.PHONEME_GROUPS.vowels.length >= 10, 'at least 10 vowels');
assert.ok(Studio.PHONEME_GROUPS.stops.length >= 5, 'at least 5 stops');
assert.ok(Studio.PHONEME_GROUPS.fricatives.length >= 5, 'at least 5 fricatives');
assert.ok(Studio.PHONEME_GROUPS.nasals.length >= 2, 'at least 2 nasals');
// All groups together cover the full bank (minus special)
const groupedSyms = new Set(Object.values(Studio.PHONEME_GROUPS).flat().map(p => p.symbol));
syms.forEach(s => assert.ok(groupedSyms.has(s), `${s} in a group`));

/* ── CMU_DICT_MINI ── */
assert.ok(Object.keys(Studio.CMU_DICT_MINI).length >= 50, 'at least 50 dict words');
// Common words present
['the','and','i','you','is','not','we'].forEach(w =>
  assert.ok(Studio.CMU_DICT_MINI[w], `"${w}" in CMU_DICT_MINI`)
);
// Values are arrays of ARPAbet strings
Object.entries(Studio.CMU_DICT_MINI).forEach(([w, phones]) => {
  assert.ok(Array.isArray(phones) && phones.length > 0, `"${w}" has phonemes`);
  phones.forEach(ph => assert.ok(typeof ph === 'string' && ph.length > 0, `"${w}" phoneme non-empty`));
});

/* ── textToPhonemes ── */
// Null/empty guard
assert.deepEqual(Studio.textToPhonemes(''), [], 'empty → []');
assert.deepEqual(Studio.textToPhonemes(null), [], 'null → []');

// Dictionary word
const theResult = Studio.textToPhonemes('the');
assert.equal(theResult.length, 1, '"the" → 1 word entry');
assert.equal(theResult[0].word, 'the', 'word field correct');
assert.ok(Array.isArray(theResult[0].phonemes) && theResult[0].phonemes.length > 0, '"the" has phonemes');

// Multi-word sentence
const sentence = Studio.textToPhonemes('I love you');
assert.equal(sentence.length, 3, '3 words');
assert.equal(sentence[0].word, 'i', 'first word "i"');
assert.equal(sentence[2].word, 'you', 'last word "you"');
sentence.forEach((e, i) => {
  assert.ok(Array.isArray(e.phonemes) && e.phonemes.length > 0, `word[${i}] has phonemes`);
  e.phonemes.forEach(ph => assert.ok(typeof ph === 'string' && ph.length > 0, `phoneme non-empty`));
});

// Punctuation stripped
const punct = Studio.textToPhonemes('Hello, world!');
assert.equal(punct.length, 2, 'punctuation stripped → 2 words');

// Unknown word falls back to G2P (returns something, not empty)
const unk = Studio.textToPhonemes('xyzq');
assert.equal(unk.length, 1, 'unknown word → 1 entry');
assert.ok(unk[0].phonemes.length > 0, 'unknown word has G2P fallback phonemes');

// All returned phonemes are valid ARPAbet symbols or in the bank
const allBankSymbols = new Set(Studio.PHONEME_BANK.map(p => p.symbol));
const longSentence = Studio.textToPhonemes('I think we should stop and think about this');
longSentence.forEach(e => {
  e.phonemes.forEach(ph => assert.ok(allBankSymbols.has(ph), `${ph} is a valid ARPAbet symbol`));
});

/* ── syllabify ── */
assert.deepEqual(Studio.syllabify([]), [], 'empty → []');
// 'cat' → K AE T — one syllable
const catSylls = Studio.syllabify(['K','AE','T']);
assert.equal(catSylls.length, 1, 'K AE T → 1 syllable');
// 'table' → T EY B AH L — two syllables
const tableSylls = Studio.syllabify(['T','EY','B','AH','L']);
assert.ok(tableSylls.length >= 1, 'T EY B AH L → at least 1 syllable');
assert.ok(tableSylls.length <= 3, 'T EY B AH L → at most 3 syllables');
// Output is an array of arrays
tableSylls.forEach((s, i) => assert.ok(Array.isArray(s), `syllable[${i}] is array`));
// All phonemes preserved across syllables
const flatSylls = tableSylls.flat();
assert.ok(flatSylls.includes('T'), 'T preserved in syllables');
assert.ok(flatSylls.includes('EY'), 'EY preserved');

/* ── phonemeBankPrompts ── */
const prompts = Studio.phonemeBankPrompts('Aiko', 'kawaii anime');
assert.ok(typeof prompts === 'object', 'prompts is object');
assert.equal(prompts.charName, 'Aiko', 'charName');
assert.ok(Array.isArray(prompts.recording), 'recording is array');
assert.ok(Array.isArray(prompts.tts), 'tts is array');
assert.ok(prompts.recording.length > 0, 'has recording cues');
assert.ok(prompts.totalPhonemes > 0, 'totalPhonemes > 0');
assert.ok(prompts.estimatedRecordingMinutes > 0, 'estimatedRecordingMinutes > 0');
assert.ok(typeof prompts.sessionNote === 'string', 'has sessionNote');
prompts.recording.forEach((r, i) => {
  assert.ok(typeof r.phoneme === 'string', `recording[${i}].phoneme`);
  assert.ok(typeof r.cue === 'string', `recording[${i}].cue`);
  assert.ok(r.duration > 0, `recording[${i}].duration > 0`);
});

// Group-limited prompts
const vowelPrompts = Studio.phonemeBankPrompts('Ren', 'deep', { group: 'vowels' });
assert.ok(vowelPrompts.totalPhonemes <= Studio.PHONEME_GROUPS.vowels.length, 'vowel group limited');

/* ── stitchPlan ── */
// Empty → []
assert.deepEqual(Studio.stitchPlan([], {}), [], 'empty words → []');

// Basic stitch
const wordPhones = Studio.textToPhonemes('hello');
const fakeBank = {};
Studio.PHONEME_BANK.forEach(p => { fakeBank[p.symbol] = `audio/${p.symbol}.webm`; });
const plan = Studio.stitchPlan(wordPhones, fakeBank);
assert.ok(Array.isArray(plan), 'plan is array');
assert.ok(plan.length > 0, 'has clips');
plan.forEach((c, i) => {
  assert.ok(typeof c.phoneme === 'string', `clip[${i}].phoneme`);
  assert.ok(typeof c.startT === 'number' && c.startT >= 0, `clip[${i}].startT >= 0`);
  assert.ok(typeof c.dur === 'number' && c.dur > 0, `clip[${i}].dur > 0`);
  assert.ok(typeof c.overlapNext === 'number', `clip[${i}].overlapNext is number`);
});
// clips are time-ordered
for (let i = 1; i < plan.length; i++) {
  assert.ok(plan[i].startT >= plan[i-1].startT, `clip[${i}] starts after clip[${i-1}]`);
}

// Missing phonemes flagged
const emptyBank = {};
const planMissing = Studio.stitchPlan(wordPhones, emptyBank);
assert.ok(planMissing.some(c => c.isMissing), 'missing phonemes flagged');
assert.ok(planMissing.some(c => c.clipUrl === null), 'missing clips have null url');

// Speed option: faster → shorter total duration
const planFast = Studio.stitchPlan(wordPhones, fakeBank, { speed: 2 });
const planSlow = Studio.stitchPlan(wordPhones, fakeBank, { speed: 0.5 });
assert.ok(Studio.stitchDuration(planFast) < Studio.stitchDuration(planSlow), 'faster speed → shorter duration');

/* ── stitchDuration ── */
assert.equal(Studio.stitchDuration([]), 0, 'empty → 0');
const dur = Studio.stitchDuration(plan);
assert.ok(typeof dur === 'number' && dur > 0, 'duration > 0');

/* ── bankCoverage ── */
// Empty bank
const covEmpty = Studio.bankCoverage({});
assert.equal(covEmpty.recorded, 0, 'empty bank → 0 recorded');
assert.equal(covEmpty.missing, covEmpty.total, 'missing = total');
assert.equal(covEmpty.pct, 0, 'pct = 0');
assert.equal(covEmpty.isComplete, false, 'not complete');
assert.ok(Array.isArray(covEmpty.missingList), 'missingList is array');
assert.ok(covEmpty.missingList.length > 0, 'has missing phonemes');

// Full bank
const covFull = Studio.bankCoverage(fakeBank);
assert.equal(covFull.recorded, Studio.PHONEME_BANK.length, 'full bank → all recorded');
assert.equal(covFull.missing, 0, 'no missing');
assert.equal(covFull.pct, 100, 'pct = 100');
assert.equal(covFull.isComplete, true, 'isComplete true');

// Partial bank (only vowels)
const partialBank = {};
Studio.PHONEME_GROUPS.vowels.forEach(p => { partialBank[p.symbol] = `audio/${p.symbol}.webm`; });
const covPart = Studio.bankCoverage(partialBank);
assert.ok(covPart.recorded > 0, 'partial > 0 recorded');
assert.ok(covPart.recorded < covPart.total, 'partial < total');
assert.ok(typeof covPart.groupSummary === 'object', 'has groupSummary');
assert.equal(covPart.groupSummary.vowels.missing, 0, 'vowels group fully covered');
assert.ok(covPart.groupSummary.stops.missing > 0, 'stops group has missing');

/* ── phonemeVariants ── */
const vNoVariants = Studio.phonemeVariants('AH', {});
assert.equal(vNoVariants.phoneme, 'AH', 'phoneme field');
assert.equal(vNoVariants.standard, null, 'no standard in empty bank');
assert.deepEqual(vNoVariants.variants, [], 'no variants');
assert.equal(vNoVariants.totalTakes, 1, 'totalTakes = 1 (slot + no clips)');

const varBank = { 'AH': 'ah.webm', 'AH_v2': 'ah2.webm', 'AH_v3': 'ah3.webm' };
const vWith = Studio.phonemeVariants('AH', varBank);
assert.equal(vWith.standard, 'ah.webm', 'standard clip');
assert.equal(vWith.variants.length, 2, '2 variant takes');
assert.equal(vWith.totalTakes, 3, 'totalTakes = 3');
assert.equal(vWith.variants[0].take, 2, 'first variant is take 2');
assert.equal(vWith.variants[0].url, 'ah2.webm', 'variant url');

console.log(`PASS: V5.36 phoneme bank — ${Studio.PHONEME_BANK.length} phonemes, dict ${Object.keys(Studio.CMU_DICT_MINI).length} words, stitch plan ${plan.length} clips (${Studio.stitchDuration(plan).toFixed(2)}s), coverage 100%=${covFull.isComplete}`);
