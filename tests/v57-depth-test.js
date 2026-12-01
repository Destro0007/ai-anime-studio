const assert = require('node:assert/strict');
const Studio = require('../studio.js');
const script = {
  title: 'V5.7 camera pitch and depth staging',
  characters: { hero: { name: 'Hero' } },
  scenes: [{
    id: 'depth-room',
    camera: { yaw: 350, pitch: 10, fov: 90 },
    actors: [{ char: 'hero', x: 400, depth: 0.2 }],
    objects: [{ id: 'sofa', x: 600, y: 470, h: 180, depth: 0.8 }],
    timeline: [
      { do: 'camera', yaw: 10, pitch: -20, fov: 70, dur: 4, t: 0 },
      { do: 'depth', actor: 'hero', value: 1, dur: 2, t: 1 }
    ]
  }]
};
const result = Studio.compile(script, { has: () => true, size: () => null, dur: () => null });
const scene = result.scenes[0];
let camera = Studio.cameraAt(scene, 0);
assert.equal(camera.pitch, 10);
assert.equal(camera.fov, 90);
camera = Studio.cameraAt(scene, 2);
assert.equal(camera.pitch, -5);
assert.equal(camera.fov, 80);
camera = Studio.cameraAt(scene, 4);
assert.equal(camera.pitch, -20);
assert.equal(camera.yaw, 10);
assert.equal(Studio.actorAt(scene, 'hero', 0.5).depth, 0.2);
assert.equal(Studio.actorAt(scene, 'hero', 1).depth, 0.2);
assert.ok(Math.abs(Studio.actorAt(scene, 'hero', 2).depth - 0.6) < 1e-9);
assert.equal(Studio.actorAt(scene, 'hero', 3).depth, 1);
assert.equal(scene.environment[0].depth, 0.8);
assert.equal(result.issues.filter(x => x.code === 'UNKNOWN_EVENT').length, 0);
console.log('PASS: camera pitch interpolation, depth staging and actor depth animation');
