'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(typeof Studio.walkCycleFrame === 'function', 'walkCycleFrame exported');

/* basic structure */
const f = Studio.walkCycleFrame(0, 130, 0);
assert.ok(typeof f.hipSwing === 'number', 'hipSwing is number');
assert.ok(typeof f.shoulderSwing === 'number', 'shoulderSwing is number');
assert.ok(typeof f.leftLegAngle === 'number', 'leftLegAngle is number');
assert.ok(typeof f.rightLegAngle === 'number', 'rightLegAngle is number');
assert.ok(typeof f.bobY === 'number', 'bobY is number');
assert.ok(typeof f.leftContact === 'boolean', 'leftContact is boolean');
assert.ok(typeof f.rightContact === 'boolean', 'rightContact is boolean');
assert.ok(typeof f.frame === 'number' && f.frame >= 0 && f.frame <= 7, 'frame 0–7');

/* left and right feet should not both be grounded at same time (they alternate) */
/* At t=0 leftContact=true, rightContact=false */
assert.ok(!(f.leftContact && f.rightContact), 'feet alternate (not both grounded)');

/* hip and shoulder should counter-rotate (opposite signs in general) */
/* At most frames they should be opposite; check at a few points */
let counterCount = 0;
for (let i = 0; i < 8; i++) {
  const fi = Studio.walkCycleFrame(i * 0.1, 130, 0);
  if (fi.hipSwing * fi.shoulderSwing <= 0) counterCount++;
}
assert.ok(counterCount >= 6, 'hip and shoulder mostly counter-rotate');

/* different speeds should produce different periods (frame values differ) */
const slow = Studio.walkCycleFrame(1.0, 60, 0);
const fast = Studio.walkCycleFrame(1.0, 300, 0);
/* At same absolute time, faster speed should cycle further */
assert.ok(slow.frame !== fast.frame || slow.hipSwing !== fast.hipSwing, 'speed affects cycle');

/* phase offset shifts cycle */
const p0 = Studio.walkCycleFrame(0.5, 130, 0);
const p1 = Studio.walkCycleFrame(0.5, 130, 0.5);
assert.ok(p0.frame !== p1.frame || p0.hipSwing !== p1.hipSwing, 'phase offset shifts cycle');

/* leg angles are equal and opposite at opposing phases */
const fHalf = Studio.walkCycleFrame(0.3, 130, 0);
/* |leftLeg| roughly == |rightLeg| */
assert.ok(Math.abs(Math.abs(fHalf.leftLegAngle) - Math.abs(fHalf.rightLegAngle)) < 5, 'leg angles roughly equal magnitude');

console.log('PASS: V5.16 walk cycle — frame structure, foot alternation, counter-rotation, speed/phase variation');
