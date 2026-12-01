const assert = require('node:assert/strict');
const Studio = require('../studio.js');
const script = {
  title: 'V5.8 continuity',
  characters: { hero: { name: 'Hero' }, friend: { name: 'Friend' } },
  scenes: [
    {
      id: 'room-a', location: 'living-room',
      actors: [{ char: 'hero', x: 120, facing: 1, depth: 0.35 }, { char: 'friend', x: 500 }],
      objects: [{ id: 'sofa', x: 640, y: 470, h: 180, anchors: { seat: { x: 0, y: -90 } } }],
      timeline: [
        { do: 'walk', actor: 'hero', to: 360, speed: 120, t: 0 },
        { do: 'depth', actor: 'hero', value: 0.8, t: 1 },
        { do: 'pose', actor: 'hero', preset: 'sitting', t: 2 }
      ], duration: 4
    },
    {
      id: 'room-b', location: 'living-room',
      actors: [{ char: 'hero' }, { char: 'friend', x: 520 }],
      timeline: [{ do: 'shot', shot: 'over-shoulder', focus: 'hero', t: 0 }], duration: 3
    },
    {
      id: 'street', location: 'street', actors: [{ char: 'hero' }], duration: 2
    },
    {
      id: 'reset', location: 'street', continuity: false,
      actors: [{ char: 'hero' }], duration: 2
    }
  ]
};
const C = Studio.compile(script, { has: () => true, size: () => null, dur: () => null });
const [a,b,street,reset] = C.scenes;
const end = Studio.actorAt(a, 'hero', a.duration);
const start = Studio.actorAt(b, 'hero', 0);
assert.equal(start.x, end.x, 'actor x should carry across same-location scenes');
assert.equal(start.face, end.face, 'actor facing should carry');
assert.ok(Math.abs(start.depth-end.depth)<1e-8, 'actor depth should carry');
assert.equal(b.continuity.actors.includes('hero'), true);
assert.equal(b.environment.some(o=>o.id==='sofa'), true, 'same-location object should carry');
assert.equal(street.environment.some(o=>o.id==='sofa'), false, 'different location resets objects');
assert.equal(reset.continuity.actors.includes('hero'), false, 'continuity:false resets actor inheritance');
assert.equal(b.shots[0].type, 'over-shoulder');
assert.equal(C.issues.filter(x=>x.code==='UNKNOWN_EVENT').length,0);
console.log('PASS: actor and set continuity, explicit reset, and over-shoulder shot parsing');
