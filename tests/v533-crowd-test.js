'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(Array.isArray(Studio.CROWD_SILHOUETTE_TYPES), 'CROWD_SILHOUETTE_TYPES exported');
assert.ok(typeof Studio.CROWD_IDLE_CYCLES === 'object', 'CROWD_IDLE_CYCLES exported');
assert.ok(typeof Studio.crowdLayout === 'function', 'crowdLayout exported');
assert.ok(typeof Studio.crowdNpcOffset === 'function', 'crowdNpcOffset exported');
assert.ok(typeof Studio.crowdPrompt === 'function', 'crowdPrompt exported');

/* CROWD_SILHOUETTE_TYPES: at least 4 types */
assert.ok(Studio.CROWD_SILHOUETTE_TYPES.length >= 4, 'at least 4 silhouette types');

/* CROWD_IDLE_CYCLES: has still and at least 2 others */
assert.ok(Studio.CROWD_IDLE_CYCLES.still, 'has still cycle');
assert.ok(Object.keys(Studio.CROWD_IDLE_CYCLES).length >= 3, 'at least 3 idle cycles');
// still cycle has 0 amplitude
assert.equal(Studio.CROWD_IDLE_CYCLES.still.ampY, 0, 'still.ampY = 0');
assert.equal(Studio.CROWD_IDLE_CYCLES.still.ampX, 0, 'still.ampX = 0');

/* crowdLayout: defaults */
const crowd = Studio.crowdLayout();
assert.ok(Array.isArray(crowd), 'crowdLayout returns array');
assert.ok(crowd.length > 0, 'has NPCs');
crowd.forEach((npc, i) => {
  assert.ok(typeof npc.id === 'string', `npc[${i}].id is string`);
  assert.ok(typeof npc.type === 'string', `npc[${i}].type is string`);
  assert.ok(Studio.CROWD_SILHOUETTE_TYPES.includes(npc.type), `npc[${i}].type is valid`);
  assert.ok(typeof npc.x === 'number', `npc[${i}].x is number`);
  assert.ok(typeof npc.scale === 'number' && npc.scale > 0, `npc[${i}].scale > 0`);
  assert.ok(typeof npc.cycle === 'string', `npc[${i}].cycle is string`);
  assert.ok(npc.cycle in Studio.CROWD_IDLE_CYCLES, `npc[${i}].cycle is valid cycle`);
  assert.ok(typeof npc.z === 'number', `npc[${i}].z is number`);
  assert.ok(npc.z >= 0 && npc.z <= 1, `npc[${i}].z in [0,1]`);
});

/* crowdLayout: sorted back-to-front by z */
for (let i = 1; i < crowd.length; i++) {
  assert.ok(crowd[i].z >= crowd[i-1].z, `crowd sorted by z: ${crowd[i-1].z} <= ${crowd[i].z}`);
}

/* crowdLayout: custom count */
const crowd5 = Studio.crowdLayout({ count: 5 });
assert.equal(crowd5.length, 5, 'count=5 gives 5 NPCs');

/* crowdLayout: same seed → same layout */
const c1 = Studio.crowdLayout({ count: 4, seed: 7 });
const c2 = Studio.crowdLayout({ count: 4, seed: 7 });
assert.deepEqual(c1.map(n => n.x), c2.map(n => n.x), 'same seed → deterministic layout');

/* crowdLayout: different seeds → different positions */
const c3 = Studio.crowdLayout({ count: 4, seed: 99 });
const sameX = c1.every((n, i) => n.x === c3[i].x);
assert.ok(!sameX, 'different seeds → different positions');

/* crowdNpcOffset: still cycle → 0,0 */
const stillNpc = { cycle: 'still', cyclePhase: 0 };
const off0 = Studio.crowdNpcOffset(stillNpc, 1.5);
assert.equal(off0.dx, 0, 'still.dx = 0');
assert.equal(off0.dy, 0, 'still.dy = 0');

/* crowdNpcOffset: sway cycle → non-zero at some t */
const swayNpc = { cycle: 'sway', cyclePhase: 0 };
const offSway = Studio.crowdNpcOffset(swayNpc, 0.5);
assert.ok(typeof offSway.dy === 'number', 'sway.dy is number');

/* crowdNpcOffset: varies over time */
const off1 = Studio.crowdNpcOffset(swayNpc, 0.1);
const off2 = Studio.crowdNpcOffset(swayNpc, 1.5);
// At least one of dx/dy differs
const differs = (off1.dx !== off2.dx) || (off1.dy !== off2.dy);
assert.ok(differs, 'sway offset changes over time');

/* crowdPrompt: returns non-empty string */
const prompt = Studio.crowdPrompt({ location: 'train station' }, 'anime');
assert.ok(typeof prompt === 'string' && prompt.length > 10, 'prompt is non-empty');
assert.ok(prompt.toLowerCase().includes('crowd') || prompt.toLowerCase().includes('character'), 'prompt mentions crowd/characters');
assert.ok(prompt.includes('anime'), 'prompt includes style');
assert.ok(prompt.includes('train station'), 'prompt includes location');

/* crowdPrompt: null scene */
const p2 = Studio.crowdPrompt(null, 'cel-shaded');
assert.ok(typeof p2 === 'string' && p2.length > 0, 'null scene → valid prompt');

console.log(`PASS: V5.33 crowd system — ${crowd.length} NPCs, ${Object.keys(Studio.CROWD_IDLE_CYCLES).length} cycles, deterministic layout, offsets`);
