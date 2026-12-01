'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

/* ── helpers ── */
const EPS = 0.001;

/* ── verify exported overlay API ── */
assert.ok(Array.isArray(Studio.FACE_OVERLAY_MOUTH_NAMES), 'FACE_OVERLAY_MOUTH_NAMES exported');
assert.ok(Array.isArray(Studio.FACE_OVERLAY_EYE_NAMES),   'FACE_OVERLAY_EYE_NAMES exported');
assert.deepEqual(Studio.FACE_OVERLAY_MOUTH_NAMES,
  ['mouth_closed','mouth_small','mouth_mid','mouth_wide','mouth_o'],
  'mouth names array correct');
assert.deepEqual(Studio.FACE_OVERLAY_EYE_NAMES,
  ['eye_open','eye_half','eye_closed','eye_blink'],
  'eye names array correct');

/* ── DEFAULT_FIT ── */
const df = Studio.DEFAULT_FIT;
assert.ok(df, 'DEFAULT_FIT exported');
assert.ok(df.mx !== undefined && df.my !== undefined && df.mw !== undefined, 'DEFAULT_FIT has mouth fields');
assert.ok(df.ex !== undefined && df.ey !== undefined && df.ew !== undefined, 'DEFAULT_FIT has eye fields');
// Sanity: all fractions between 0 and 1
for (const k of ['mx','my','mw','ex','ey','ew'])
  assert.ok(df[k] >= 0 && df[k] <= 1, `DEFAULT_FIT.${k} in [0,1]`);

/* ── overlayFitFor ── */
// No chars object — should return DEFAULT_FIT clone
const fitA = Studio.overlayFitFor({}, 'hero');
assert.deepEqual(fitA, df, 'overlayFitFor returns DEFAULT_FIT when no overlayFit set');

// With a partial overlayFit override — should merge on top of defaults
const chars = { hero: { overlayFit: { mx: 0.48, my: 0.80 } } };
const fitB = Studio.overlayFitFor(chars, 'hero');
assert.ok(Math.abs(fitB.mx - 0.48) < EPS, 'overlayFitFor overrides mx');
assert.ok(Math.abs(fitB.my - 0.80) < EPS, 'overlayFitFor overrides my');
assert.ok(Math.abs(fitB.mw - df.mw) < EPS, 'overlayFitFor keeps default mw');
assert.ok(Math.abs(fitB.ex - df.ex) < EPS, 'overlayFitFor keeps default ex');

/* ── overlaySlots ── */
// mouth shape 2 (mid) → 'mouth_mid', eye 'open' → eSlot null (default open = head image)
const exMid = { eye: 'open', mouth: 2, emotion: 'neutral' };
const slots1 = Studio.overlaySlots({}, 'hero', exMid, 0);
assert.equal(slots1.mSlot, 'mouth_mid', 'overlaySlots mSlot = mouth_mid for shape 2');
assert.equal(slots1.eSlot, null, 'overlaySlots eSlot null for eye open (default)');

// mouth shape 0 (closed) → 'mouth_closed'
const exClosed = { eye: 'half', mouth: 0, emotion: 'neutral' };
const slots2 = Studio.overlaySlots({}, 'hero', exClosed, 0);
assert.equal(slots2.mSlot, 'mouth_closed', 'overlaySlots mSlot = mouth_closed for shape 0');
assert.equal(slots2.eSlot, 'eye_half', 'overlaySlots eSlot = eye_half');

// mouth shape 4 (o) + eye blink
const exO = { eye: 'blink', mouth: 4, emotion: 'surprise' };
const slots3 = Studio.overlaySlots({}, 'hero', exO, 0);
assert.equal(slots3.mSlot, 'mouth_o', 'overlaySlots mSlot = mouth_o for shape 4');
assert.equal(slots3.eSlot, 'eye_blink', 'overlaySlots eSlot = eye_blink');

// mouth -1 (animated fallback) → shape from mouthAt(t); at t=0.1 mouthAt=0 → mouth_closed
const exAnim = { eye: 'closed', mouth: -1, emotion: 'sad' };
const slots4 = Studio.overlaySlots({}, 'hero', exAnim, 0.1);
assert.equal(slots4.mSlot, 'mouth_closed', 'overlaySlots falls back to mouthAt when mouth=-1');
assert.equal(slots4.eSlot, 'eye_closed', 'overlaySlots eSlot = eye_closed');

/* ── mouth shape clamping ── */
// fractional mouth shapes should round cleanly
const exFrac = { eye: 'open', mouth: 2.6, emotion: 'neutral' };
const slotsFrac = Studio.overlaySlots({}, 'hero', exFrac, 0);
assert.equal(slotsFrac.mSlot, 'mouth_wide', 'overlaySlots rounds mouth 2.6 → 3 → mouth_wide');

/* ── fit event in compile ── */
const script = {
  characters: { maya: { name: 'Maya', height: 290 }, riku: { name: 'Riku', height: 310 } },
  scenes: [{
    id: 'plaza',
    background: 'builtin:day-city',
    actors: [{ char: 'maya', x: 400 }, { char: 'riku', x: 600 }],
    timeline: [
      // fit event for maya — custom mouth placement
      { do: 'fit', actor: 'maya', mx: 0.52, my: 0.78, mw: 0.38 },
      // fit event for maya — also set eye placement
      { do: 'fit', actor: 'maya', ex: 0.5, ey: 0.36, ew: 0.68, t: 0.1 },
      // riku gets no fit event — should use defaults
      { do: 'wait', dur: 3 }
    ]
  }]
};

const C = Studio.compile(script);
assert.equal(C.scenes.length, 1, 'scene compiled');

// maya's overlayFit should reflect both fit events (merged)
const mayaFit = Studio.overlayFitFor(C.chars, 'maya');
assert.ok(Math.abs(mayaFit.mx - 0.52) < EPS, 'fit event sets maya mx=0.52');
assert.ok(Math.abs(mayaFit.my - 0.78) < EPS, 'fit event sets maya my=0.78');
assert.ok(Math.abs(mayaFit.mw - 0.38) < EPS, 'fit event sets maya mw=0.38');
assert.ok(Math.abs(mayaFit.ex - 0.5)  < EPS, 'fit event sets maya ex=0.5');
assert.ok(Math.abs(mayaFit.ey - 0.36) < EPS, 'fit event sets maya ey=0.36');
assert.ok(Math.abs(mayaFit.ew - 0.68) < EPS, 'fit event sets maya ew=0.68');

// riku's overlayFit should return DEFAULT_FIT
const rikuFit = Studio.overlayFitFor(C.chars, 'riku');
assert.deepEqual(rikuFit, df, 'riku overlayFit = DEFAULT_FIT (no fit event)');

/* ── overlay asset names appear in C.used (or C.missing) ── */
// compile with a mock A that reports mouth/eye assets present for maya
// We simulate by checking the compile logic via FACE_OVERLAY_MOUTH_NAMES
// When assets ARE present, used includes them; when absent, missing includes them.
// For this test, compile is run without any assets object (defaults to no-has),
// so the keys should not appear in used (the if(A.has(k)) guard prevents it).
// But compile itself should not throw.
assert.ok(C.used && (Array.isArray(C.used) || C.used instanceof Set), 'C.used exists (array or set)');
assert.ok(C.missing && (Array.isArray(C.missing) || C.missing instanceof Set), 'C.missing exists (array or set)');

/* ── aiPrompt mentions fit event ── */
const prompt = Studio.aiPrompt([], 5);
assert.match(prompt, /"do": "fit"/, 'aiPrompt mentions fit event');
assert.match(prompt, /mouth_closed/, 'aiPrompt mentions mouth_closed asset');
assert.match(prompt, /mx/, 'aiPrompt mentions mx parameter');
assert.match(prompt, /overlay/, 'aiPrompt mentions overlay');

console.log('PASS: V5.11 face overlay compositing — FACE_OVERLAY_MOUTH_NAMES, FACE_OVERLAY_EYE_NAMES, DEFAULT_FIT, overlayFitFor, overlaySlots, fit event, aiPrompt guidance');
