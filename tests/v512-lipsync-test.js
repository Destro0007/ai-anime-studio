'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

/* ── visemeFor ── */
// Closed: M/B/P and silence
assert.equal(Studio.visemeFor('m'), 0, 'visemeFor m → 0 (closed)');
assert.equal(Studio.visemeFor('b'), 0, 'visemeFor b → 0 (closed)');
assert.equal(Studio.visemeFor('p'), 0, 'visemeFor p → 0 (closed)');
assert.equal(Studio.visemeFor(' '), 0, 'visemeFor space → 0 (closed)');
// Small: F/V/N/D/T/L/S/Z
assert.equal(Studio.visemeFor('f'), 1, 'visemeFor f → 1 (small)');
assert.equal(Studio.visemeFor('v'), 1, 'visemeFor v → 1 (small)');
assert.equal(Studio.visemeFor('s'), 1, 'visemeFor s → 1 (small)');
assert.equal(Studio.visemeFor('l'), 1, 'visemeFor l → 1 (small)');
// Mid: E/I/Y/K
assert.equal(Studio.visemeFor('e'), 2, 'visemeFor e → 2 (mid)');
assert.equal(Studio.visemeFor('i'), 2, 'visemeFor i → 2 (mid)');
assert.equal(Studio.visemeFor('k'), 2, 'visemeFor k → 2 (mid)');
// Wide: A/H/R
assert.equal(Studio.visemeFor('a'), 3, 'visemeFor a → 3 (wide)');
assert.equal(Studio.visemeFor('h'), 3, 'visemeFor h → 3 (wide)');
assert.equal(Studio.visemeFor('r'), 3, 'visemeFor r → 3 (wide)');
// O-shape: O/U/W
assert.equal(Studio.visemeFor('o'), 4, 'visemeFor o → 4 (o)');
assert.equal(Studio.visemeFor('u'), 4, 'visemeFor u → 4 (o)');
assert.equal(Studio.visemeFor('w'), 4, 'visemeFor w → 4 (o)');
// Case-insensitive
assert.equal(Studio.visemeFor('M'), 0, 'visemeFor M (upper) → 0');
assert.equal(Studio.visemeFor('A'), 3, 'visemeFor A (upper) → 3');

/* ── lipSyncKeys ── */
// Empty text → single closure key
const kEmpty = Studio.lipSyncKeys('', 0, 2);
assert.ok(kEmpty.length >= 1, 'lipSyncKeys empty text → at least 1 key');
assert.equal(kEmpty[0].shape, 0, 'lipSyncKeys empty → first key closed');

// Keys span the duration
const kHello = Studio.lipSyncKeys('hello', 0, 1.5);
assert.ok(kHello.length >= 2, 'lipSyncKeys hello → at least 2 keys');
assert.ok(kHello[0].t >= 0, 'first key t >= 0');
assert.ok(kHello[kHello.length - 1].t <= 1.5 + 0.001, 'last key t <= dur');
// All shapes in valid range
kHello.forEach(k => {
  assert.ok(k.shape >= 0 && k.shape <= 4, `lipSyncKeys: shape ${k.shape} in [0,4]`);
  assert.ok(typeof k.t === 'number', 'lipSyncKeys: t is number');
});
// Final key is always closed
assert.equal(kHello[kHello.length - 1].shape, 0, 'lipSyncKeys final key is closed (0)');

// Keys are sorted by time
for (let i = 1; i < kHello.length; i++)
  assert.ok(kHello[i].t >= kHello[i-1].t, 'lipSyncKeys keys are time-sorted');

// 'mama' → starts with M (closed=0)
const kMama = Studio.lipSyncKeys('mama', 0, 1.0);
assert.equal(kMama[0].shape, 0, 'lipSyncKeys mama → first shape closed (M)');

// 'ooh' → includes o-shape (4)
const kOoh = Studio.lipSyncKeys('ooh', 0, 0.8);
const hasO = kOoh.some(k => k.shape === 4);
assert.ok(hasO, 'lipSyncKeys ooh → includes o-shape (4)');

// Duration=0 → returns single closure
const kZero = Studio.lipSyncKeys('hello', 1.0, 0);
assert.equal(kZero[0].shape, 0, 'lipSyncKeys dur=0 → closed');

/* ── phonemeAt via compile ── */
const script = {
  characters: {
    hero: { name: 'Hero', height: 300 },
    friend: { name: 'Friend', height: 280 }
  },
  scenes: [{
    id: 'room',
    background: 'builtin:night-forest',
    actors: [{ char: 'hero', x: 300 }, { char: 'friend', x: 650 }],
    timeline: [
      { do: 'say', actor: 'hero', text: 'Oh my goodness what is this', dur: 2.5 },
      { do: 'say', actor: 'friend', text: 'I am so amazed', dur: 2.0, t: 3.0 }
    ]
  }]
};
const C = Studio.compile(script);
const S = C.scenes[0];

// Hero is speaking at t=0.5 — should return a valid shape
const hShape = Studio.phonemeAt(S, 'hero', 0.5);
assert.ok(hShape >= 0 && hShape <= 4, `phonemeAt hero at t=0.5 → valid shape ${hShape}`);

// Hero is not speaking at t=4 (dialogue ended at t=2.5) → returns -1
const hSilent = Studio.phonemeAt(S, 'hero', 4.0);
assert.equal(hSilent, -1, 'phonemeAt hero at t=4 (silent) → -1');

// Friend is speaking at t=3.5 → valid shape
const fShape = Studio.phonemeAt(S, 'friend', 3.5);
assert.ok(fShape >= 0 && fShape <= 4, `phonemeAt friend at t=3.5 → valid shape ${fShape}`);

// Friend not speaking at t=1 → -1
const fSilent = Studio.phonemeAt(S, 'friend', 1.0);
assert.equal(fSilent, -1, 'phonemeAt friend at t=1 (before dialogue) → -1');

// At start of hero's line (t=0) — first phoneme of "Oh" → O-shape area
const hStart = Studio.phonemeAt(S, 'hero', 0.0);
assert.ok(hStart >= 0 && hStart <= 4, `phonemeAt hero at t=0 → shape ${hStart}`);

/* ── overlaySlots phoneme priority ── */
const exprAnim = { eye: 'open', mouth: -1, emotion: 'neutral' };
// phonemeShape=-1 → falls back to mouthAt (hash)
const slots1 = Studio.overlaySlots({}, 'hero', exprAnim, 0.1, -1);
assert.ok(slots1.mSlot, 'overlaySlots with phoneme=-1 falls back to hash');
// phonemeShape=4 (O) → mSlot should be mouth_o
const slots2 = Studio.overlaySlots({}, 'hero', exprAnim, 0.1, 4);
assert.equal(slots2.mSlot, 'mouth_o', 'overlaySlots phoneme=4 → mouth_o');
// phonemeShape=0 → mouth_closed
const slots3 = Studio.overlaySlots({}, 'hero', exprAnim, 0.1, 0);
assert.equal(slots3.mSlot, 'mouth_closed', 'overlaySlots phoneme=0 → mouth_closed');
// express override (mouth=2) beats phoneme shape=4
const exprLocked = { eye: 'open', mouth: 2, emotion: 'neutral' };
const slots4 = Studio.overlaySlots({}, 'hero', exprLocked, 0.1, 4);
assert.equal(slots4.mSlot, 'mouth_mid', 'overlaySlots express mouth=2 overrides phoneme=4');

/* ── aiPrompt mentions phoneme / viseme ── */
const prompt = Studio.aiPrompt([], 5);
assert.match(prompt, /phoneme|viseme|lip.sync/i, 'aiPrompt mentions phoneme lip-sync');

console.log('PASS: V5.12 phoneme lip-sync — visemeFor, lipSyncKeys, phonemeAt, overlaySlots phoneme priority, aiPrompt guidance');
