'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(typeof Studio.GRADE_PRESETS === 'object', 'GRADE_PRESETS exported');
assert.ok(typeof Studio.gradeAt === 'function', 'gradeAt exported');
assert.ok(typeof Studio.gradeCanvasFilter === 'function', 'gradeCanvasFilter exported');

/* GRADE_PRESETS: neutral preset exists and has required fields */
const neutral = Studio.GRADE_PRESETS.neutral;
assert.ok(neutral, 'neutral preset exists');
assert.ok(typeof neutral.brightness === 'number', 'neutral.brightness is number');
assert.ok(typeof neutral.contrast === 'number', 'neutral.contrast is number');
assert.ok(typeof neutral.saturation === 'number', 'neutral.saturation is number');
assert.ok(typeof neutral.vignette === 'number', 'neutral.vignette is number');

/* GRADE_PRESETS: at least 4 presets */
assert.ok(Object.keys(Studio.GRADE_PRESETS).length >= 4, 'at least 4 presets');

/* GRADE_PRESETS: night preset darker than neutral */
const night = Studio.GRADE_PRESETS.night;
assert.ok(night.brightness < neutral.brightness, 'night is darker than neutral');
assert.ok(night.vignette > neutral.vignette, 'night has more vignette');

/* gradeAt: null/undefined scene → neutral */
const g0 = Studio.gradeAt(null, 0);
assert.ok(typeof g0 === 'object', 'null scene → object');
assert.ok(typeof g0.brightness === 'number', 'has brightness');
assert.equal(g0.brightness, neutral.brightness, 'null → neutral brightness');

/* gradeAt: scene with preset name */
const sceneWarm = { grade: 'warm' };
const gw = Studio.gradeAt(sceneWarm, 0);
assert.ok(typeof gw === 'object', 'warm grade is object');
assert.equal(gw.brightness, Studio.GRADE_PRESETS.warm.brightness, 'warm brightness from preset');

/* gradeAt: unknown preset → neutral */
const gu = Studio.gradeAt({ grade: 'nonexistent_preset' }, 0);
assert.equal(gu.brightness, neutral.brightness, 'unknown preset → neutral brightness');

/* gradeAt: gradeOverride merges */
const over = Studio.gradeAt({ grade: 'warm', gradeOverride: { brightness: 0.5 } }, 0);
assert.equal(over.brightness, 0.5, 'gradeOverride.brightness applied');

/* gradeAt: gradeKeys interpolation */
const sceneKeys = {
  gradeKeys: [
    { t: 0,   grade: { brightness: 1.0, contrast: 1.0, saturation: 1.0, vignette: 0, tint: '#ffffff', tintStrength: 0 } },
    { t: 2.0, grade: { brightness: 0.6, contrast: 1.3, saturation: 0.5, vignette: 0.4, tint: '#2244aa', tintStrength: 0.3 } }
  ]
};
const gStart = Studio.gradeAt(sceneKeys, 0);
const gEnd   = Studio.gradeAt(sceneKeys, 2);
const gMid   = Studio.gradeAt(sceneKeys, 1);
assert.ok(Math.abs(gStart.brightness - 1.0) < 0.001, 'at t=0 brightness=1.0');
assert.ok(Math.abs(gEnd.brightness - 0.6) < 0.001, 'at t=2 brightness=0.6');
assert.ok(gMid.brightness > 0.6 && gMid.brightness < 1.0, 'mid brightness interpolated');
assert.ok(Math.abs(gMid.vignette - 0.2) < 0.05, 'mid vignette interpolated');

/* gradeAt: beyond last key → clamp */
const gBeyond = Studio.gradeAt(sceneKeys, 10);
assert.ok(typeof gBeyond.brightness === 'number', 'beyond last key returns object');

/* gradeCanvasFilter: neutral → reasonable filter string */
const fNeutral = Studio.gradeCanvasFilter(neutral);
assert.ok(typeof fNeutral === 'string', 'filter is string');
assert.ok(fNeutral.includes('brightness'), 'filter includes brightness');
assert.ok(fNeutral.includes('contrast'), 'filter includes contrast');
assert.ok(fNeutral.includes('saturate'), 'filter includes saturate');
assert.ok(fNeutral.includes('1.00'), 'neutral filter has 1.00 values');

/* gradeCanvasFilter: null → valid filter */
const fNull = Studio.gradeCanvasFilter(null);
assert.ok(typeof fNull === 'string' && fNull.includes('brightness'), 'null grade → valid filter');

/* gradeCanvasFilter: night grade has lower brightness */
const fNight = Studio.gradeCanvasFilter(night);
assert.ok(fNight.includes('0.6') || fNight.match(/brightness\(0\.[1-6]/), 'night filter has low brightness');

console.log(`PASS: V5.31 colour grading — ${Object.keys(Studio.GRADE_PRESETS).length} presets, interpolation, canvas filter`);
