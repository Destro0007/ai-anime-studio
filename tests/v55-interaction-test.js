// Run from v5work with: node tests/v55-interaction-test.js
const assert = require('node:assert/strict');
const Studio = require('../studio.js');
const script = {
  title: 'V5.5 environment interaction test',
  characters: { hero: { name: 'Hero' } },
  scenes: [{
    id: 'living-room',
    groundY: 470,
    objects: [
      { id: 'sofa', asset: 'PROP_SOFA.png', x: 600, y: 470, h: 180, anchors: { seat: { x: 0, y: -95 }, approach: { x: -110, y: 0 } } },
      { id: 'table', asset: 'PROP_TABLE.png', x: 820, y: 470, h: 130, anchors: { surface: { x: 0, y: -130 }, approach: { x: -90, y: 0 } } }
    ],
    actors: [{ char: 'hero', x: 120 }],
    timeline: [
      { do: 'prop', id: 'book', asset: 'PROP_BOOK.png', x: 400, y: 470, h: 45 },
      { do: 'walk', actor: 'hero', via: [260, 340], to: 400, speed: 100 },
      { do: 'pickup', actor: 'hero', id: 'book', hand: 'right' },
      { do: 'walk', actor: 'hero', toObject: 'sofa', anchor: 'approach', speed: 100 },
      { do: 'sit', actor: 'hero', object: 'sofa' },
      { do: 'putdown', actor: 'hero', id: 'book', x: 820, y: 340 },
      { do: 'stand', actor: 'hero' }
    ]
  }]
};
const result = Studio.compile(script, { has: () => true, size: () => null, dur: () => null });
const scene = result.scenes[0];
assert.equal(scene.environment.length, 2);
assert.equal(scene.environment[0].anchors.seat.y, -95);
assert.ok(scene.actors.hero.moves.length >= 2, 'waypoint path should create multiple movement segments');
assert.ok(scene.actors.hero.poseKeys.some(k => k.pose.leftHip === Studio.POSE_PRESETS.sitting.leftHip), 'sit should add sitting pose');
assert.ok(scene.actors.hero.yKeys.some(k => k.y === -95), 'sit should align actor to seat anchor');
const bookSegments = scene.props.filter(p => p.id === 'book');
assert.equal(bookSegments.length, 3, 'placed, held, and put-down prop segments');
assert.equal(bookSegments[0].t1, bookSegments[1].t0, 'pickup closes placed prop segment');
assert.equal(bookSegments[1].attachTo, 'hero');
assert.equal(bookSegments[2].attachTo, null);
assert.equal(bookSegments[2].x, 820);
assert.equal(result.issues.filter(x => x.code === 'UNKNOWN_EVENT').length, 0);
console.log('PASS: environment anchors, waypoint walking, sit/stand, pickup and putdown');
