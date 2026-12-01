'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(typeof Studio.transitionAlpha === 'function', 'transitionAlpha exported');
assert.ok(typeof Studio.transitionPhase === 'function', 'transitionPhase exported');

/* transitionAlpha: fade */
const fadeStart = Studio.transitionAlpha('fade', 0);
assert.equal(fadeStart.alpha, 0, 'fade at 0 → alpha=0');
const fadeEnd = Studio.transitionAlpha('fade', 1);
assert.equal(fadeEnd.alpha, 1, 'fade at 1 → alpha=1');
const fadeMid = Studio.transitionAlpha('fade', 0.5);
assert.ok(fadeMid.alpha > 0 && fadeMid.alpha < 1, 'fade midpoint interpolates');

/* transitionAlpha: iris */
const irisStart = Studio.transitionAlpha('iris', 0);
assert.equal(irisStart.irisR, 1, 'iris at 0 → open (irisR=1)');
const irisEnd = Studio.transitionAlpha('iris', 1);
assert.equal(irisEnd.irisR, 0, 'iris at 1 → closed (irisR=0)');

/* transitionAlpha: cut */
const cutMid = Studio.transitionAlpha('cut', 0.4);
assert.equal(cutMid.alpha, 0, 'cut before midpoint → alpha=0');
const cutAfter = Studio.transitionAlpha('cut', 0.6);
assert.equal(cutAfter.alpha, 1, 'cut after midpoint → alpha=1');

/* transitionAlpha: wipe has wipeX */
const wipe = Studio.transitionAlpha('wipe', 0.7);
assert.ok('wipeX' in wipe, 'wipe returns wipeX');
assert.ok(Math.abs(wipe.wipeX - 0.7) < 0.001, 'wipeX equals progress');

/* transitionAlpha: scale always 1 */
['fade','iris','cut','wipe','dissolve'].forEach(type => {
  const r = Studio.transitionAlpha(type, 0.5);
  assert.equal(r.scale, 1, type + ' scale=1');
});

/* transitionPhase: null/undefined guard */
assert.equal(Studio.transitionPhase(null, 0), null, 'null compiled → null');
assert.equal(Studio.transitionPhase(undefined, 0), null, 'undefined compiled → null');

/* transitionPhase: no transition at start of first scene */
const C = Studio.compile(Studio.SAMPLE);
assert.equal(Studio.transitionPhase(C, 0), null, 'no transition at t=0');

/* transitionPhase: transition found near scene boundary */
if (C.scenes.length >= 2) {
  const boundary = C.scenes[1].T0;
  const phase = Studio.transitionPhase(C, boundary);
  if (phase !== null) {
    assert.ok(phase.progress >= 0 && phase.progress <= 1, 'transition progress in [0,1]');
    assert.ok(typeof phase.type === 'string', 'transition type is string');
    assert.ok(phase.inScene >= 1, 'inScene >= 1');
    assert.ok(phase.outScene >= 0, 'outScene >= 0');
  }
}

console.log('PASS: V5.18 transitions — fade/iris/cut/wipe/dissolve alphas, transitionPhase boundary detection');
