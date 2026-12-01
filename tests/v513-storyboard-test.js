'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

/* ── storyboardPanels exported ── */
assert.ok(typeof Studio.storyboardPanels === 'function', 'storyboardPanels exported');

/* ── empty compile → no panels ── */
const emptyC = Studio.compile({ characters: {}, scenes: [] });
const emptyPanels = Studio.storyboardPanels(emptyC);
assert.ok(Array.isArray(emptyPanels), 'storyboardPanels returns array');
assert.equal(emptyPanels.length, 0, 'empty film → 0 panels');

/* ── null/undefined guard ── */
assert.deepEqual(Studio.storyboardPanels(null), [], 'storyboardPanels(null) → []');
assert.deepEqual(Studio.storyboardPanels(undefined), [], 'storyboardPanels(undefined) → []');

/* ── single scene, multiple shots ── */
const script = {
  title: 'Test Film',
  characters: {
    hero:   { name: 'Hero',   height: 300 },
    friend: { name: 'Friend', height: 280 }
  },
  scenes: [
    {
      id: 'plaza',
      background: 'builtin:day-city',
      actors: [{ char: 'hero', x: 300 }, { char: 'friend', x: 650 }],
      timeline: [
        { do: 'say', actor: 'hero',   text: 'What a beautiful day!', dur: 2 },
        { do: 'say', actor: 'friend', text: 'Indeed it is.',         dur: 1.5, t: 2.5 },
        { do: 'emote', actor: 'hero', type: 'happy', t: 1 },
        { do: 'wait', dur: 1 }
      ]
    },
    {
      id: 'rooftop',
      background: 'builtin:night-forest',
      actors: [{ char: 'hero', x: 480 }],
      timeline: [
        { do: 'say', actor: 'hero', text: 'Up here alone.', dur: 2 },
        { do: 'wait', dur: 1 }
      ]
    }
  ]
};

const C = Studio.compile(script);
assert.equal(C.scenes.length, 2, 'two scenes compiled');

const panels = Studio.storyboardPanels(C);
assert.ok(panels.length > 0, 'panels.length > 0');

/* each panel has required fields */
for (const p of panels) {
  assert.ok(typeof p.sceneId === 'string',    'panel.sceneId is string');
  assert.ok(typeof p.sceneIdx === 'number',   'panel.sceneIdx is number');
  assert.ok(typeof p.shotIdx === 'number',    'panel.shotIdx is number');
  assert.ok(typeof p.shotType === 'string',   'panel.shotType is string');
  assert.ok(typeof p.tLocal === 'number',     'panel.tLocal is number');
  assert.ok(typeof p.tGlobal === 'number',    'panel.tGlobal is number');
  assert.ok(typeof p.duration === 'number',   'panel.duration is number');
  assert.ok(p.duration > 0,                   'panel.duration > 0');
  assert.ok(p.tLocal >= 0,                    'panel.tLocal >= 0');
  assert.ok(p.tGlobal >= 0,                   'panel.tGlobal >= 0');
  assert.ok(typeof p.sceneTitle === 'string', 'panel.sceneTitle is string');
}

/* panels from scene 0 have sceneId 'plaza', scene 1 have 'rooftop' */
const plazaPanels   = panels.filter(p => p.sceneId === 'plaza');
const rooftopPanels = panels.filter(p => p.sceneId === 'rooftop');
assert.ok(plazaPanels.length > 0,   'panels from plaza scene');
assert.ok(rooftopPanels.length > 0, 'panels from rooftop scene');

/* shotIdx increments within a scene */
const idxSeq = plazaPanels.map(p => p.shotIdx);
for (let i = 1; i < idxSeq.length; i++)
  assert.ok(idxSeq[i] > idxSeq[i-1], 'shotIdx increments within scene');

/* tGlobal is after scene 0's start for scene 1 */
const scene1T0 = C.scenes[1].T0;
for (const p of rooftopPanels)
  assert.ok(p.tGlobal >= scene1T0, 'rooftop tGlobal >= scene 1 T0');

/* tLocal is the midpoint of the shot */
const S0 = C.scenes[0];
plazaPanels.forEach(p => {
  const shot = S0.shots[p.shotIdx];
  if (shot) {
    const mid = (shot.t0 + shot.t1) / 2;
    assert.ok(Math.abs(p.tLocal - mid) < 0.001, `tLocal = shot midpoint for shotIdx ${p.shotIdx}`);
  }
});

/* dialogue: at least one panel should have hero's dialogue */
const withDialogue = panels.filter(p => p.dialogue);
assert.ok(withDialogue.length > 0, 'some panels have dialogue text');
const heroLine = panels.find(p => p.speakerName === 'Hero' && p.dialogue);
assert.ok(heroLine, 'found a panel with Hero as speaker');
assert.ok(heroLine.dialogue.length > 0, 'hero dialogue text is non-empty');

/* panels without active dialogue return null */
const noDialogue = panels.some(p => p.dialogue === null);
// Not required for all panels to have no-dialogue, but the field must exist
panels.forEach(p => assert.ok('dialogue' in p, 'panel.dialogue field exists'));

/* sceneTitle matches the script title */
panels.forEach(p => assert.equal(p.sceneTitle, 'Test Film', 'sceneTitle matches'));

/* panels are ordered: earlier tGlobal first */
for (let i = 1; i < panels.length; i++)
  assert.ok(panels[i].tGlobal >= panels[i-1].tGlobal, 'panels ordered by tGlobal');

console.log(`PASS: V5.13 storyboard panels — ${panels.length} panels across ${C.scenes.length} scenes, field validation, dialogue attribution, time ordering`);
