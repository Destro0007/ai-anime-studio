// Run from v5work with: node tests/smoke-test.js
const assert = require('node:assert/strict');
const Studio = require('../studio.js');
const script = {
  title: 'V5.5 rig and interaction smoke test',
  characters: { hero: { name: 'Hero' } },
  scenes: [{
    id: 'interaction',
    objects: [{ id: 'chair', x: 500, y: 470, h: 160, anchors: { seat: { x: 0, y: -80 }, approach: { x: -100, y: 0 } } }],
    actors: [{ char: 'hero', x: 100 }],
    timeline: [
      { do: 'pose', actor: 'hero', preset: 'standing' },
      { do: 'pose', actor: 'hero', preset: 'reaching', with: true, t: 2 },
      { do: 'prop', id: 'book', asset: 'prop_book', x: 300, h: 60 },
      { do: 'pickup', actor: 'hero', id: 'book', hand: 'right' },
      { do: 'putdown', actor: 'hero', id: 'book', x: 350, y: 470 },
      { do: 'sit', actor: 'hero', object: 'chair' }
    ]
  }]
};
const compiled = Studio.compile(script, { has: () => true, size: () => null, dur: () => null });
const scene = compiled.scenes[0];
assert.equal(scene.props.filter(p => p.id === 'book').length, 3);
assert.equal(scene.props.find(p => p.attachTo === 'hero').hand, 'right');
assert.equal(scene.environment[0].id, 'chair');
assert.equal(scene.actors.hero.poseKeys.length, 3);
assert.equal(scene.actors.hero.yKeys[0].y, -80);
const end = Studio.actorAt(scene, 'hero', 2).pose;
assert.equal(end.leftShoulder, Studio.POSE_PRESETS.reaching.leftShoulder);
console.log('PASS: pose interpolation, rig props, environment anchors, pickup/drop and sitting');
