'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(typeof Studio.propAt === 'function', 'propAt exported');
assert.ok(typeof Studio.propZOrder === 'function', 'propZOrder exported');

/* propAt: null/undefined guard */
assert.equal(Studio.propAt(null, 'p1', 0), null, 'null scene → null');
assert.equal(Studio.propAt(undefined, 'p1', 0), null, 'undefined scene → null');
assert.equal(Studio.propAt({ props: [] }, 'p1', 0), null, 'prop not found → null');

/* propAt: prop not yet visible (before t0) */
const scene = {
  groundY: 470,
  props: [
    { id: 'table', asset: 'prop_table', x: 400, y: 460, h: 160, t0: 2, t1: 10, depth: 0.4 },
    { id: 'cup',   asset: 'prop_cup',   x: 450, y: 450, h: 80,  t0: 0, t1: 10, depth: 0.5, toX: 600 }
  ]
};

assert.equal(Studio.propAt(scene, 'table', 1.5), null, 'prop not visible before t0');
assert.equal(Studio.propAt(scene, 'table', 10), null, 'prop not visible at or after t1');

/* propAt: prop visible during active window */
const tableAt3 = Studio.propAt(scene, 'table', 3);
assert.ok(tableAt3 !== null, 'table visible at t=3');
assert.equal(tableAt3.x, 400, 'table x=400');
assert.equal(tableAt3.h, 160, 'table h=160');
assert.equal(tableAt3.depth, 0.4, 'table depth=0.4');
assert.ok(tableAt3.visible, 'table visible=true');
assert.equal(tableAt3.asset, 'prop_table', 'table asset correct');

/* propAt: linear movement interpolation */
const cupMid = Studio.propAt(scene, 'cup', 5); // midpoint of 0–10 → x midpoint of 450–600
assert.ok(cupMid !== null, 'cup visible at t=5');
assert.ok(Math.abs(cupMid.x - 525) < 5, 'cup x interpolated to midpoint (~525)');

/* propZOrder: empty */
assert.deepEqual(Studio.propZOrder(null, 0), [], 'null scene → []');
assert.deepEqual(Studio.propZOrder({ props: [] }, 0), [], 'no props → []');

/* propZOrder: returns active props sorted by depth */
const ordered = Studio.propZOrder(scene, 3);
assert.ok(Array.isArray(ordered), 'propZOrder returns array');
// table (depth 0.4) should come before cup (depth 0.5)
const tIdx = ordered.findIndex(p => p.id === 'table');
const cIdx = ordered.findIndex(p => p.id === 'cup');
assert.ok(tIdx >= 0 && cIdx >= 0, 'both props in z-order list at t=3');
assert.ok(tIdx < cIdx, 'lower-depth prop (table) renders before higher-depth (cup)');

/* propZOrder: excludes props outside active window */
const orderedAt1 = Studio.propZOrder(scene, 1); // table not yet active at t=1
const tableInList = orderedAt1.some(p => p.id === 'table');
assert.ok(!tableInList, 'table excluded before t0');

/* propAt: attached prop returns attachTo */
const attachScene = {
  groundY: 470,
  props: [{ id: 'sword', asset: 'prop_sword', x: 300, y: 450, h: 100, t0: 0, t1: 10, depth: 0.5, attachTo: 'hero', hand: 'right', gripX: 10, gripY: -20 }]
};
const sword = Studio.propAt(attachScene, 'sword', 2);
assert.equal(sword.attachTo, 'hero', 'attachTo preserved');
assert.equal(sword.hand, 'right', 'hand preserved');

console.log('PASS: V5.22 prop system — visibility window, linear interpolation, z-ordering, attachment');
