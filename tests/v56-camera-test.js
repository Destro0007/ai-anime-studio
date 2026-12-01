const assert = require('node:assert/strict');
const Studio = require('../studio.js');
const script = {
  title: 'V5.6 360 camera movement test',
  characters: { hero: { name: 'Hero' } },
  scenes: [{
    id: 'panorama-room',
    background: { asset: 'bg_living_room_360_equirect', projection: 'equirectangular', yaw: 15, fov: 90 },
    camera: { yaw: 350, fov: 100 },
    actors: [{ char: 'hero', x: 400 }],
    timeline: [
      { do: 'camera', yaw: 10, fov: 70, dur: 4 },
      { do: 'camera', yaw: 180, fov: 110, dur: 2 }
    ]
  }]
};
const result = Studio.compile(script, { has: () => true, size: () => null, dur: () => null });
const scene = result.scenes[0];
assert.equal(scene.cameraKeys.length, 3, 'initial camera plus one endpoint per timed move');
let c = Studio.cameraAt(scene, 0);
assert.equal(c.yaw, 350);
assert.equal(c.fov, 100);
c = Studio.cameraAt(scene, 2);
assert.ok(c.yaw < 1 || c.yaw > 359, '350 to 10 should rotate through 0, not 180');
assert.equal(c.fov, 85);
c = Studio.cameraAt(scene, 4);
assert.equal(c.yaw, 10);
assert.equal(c.fov, 70);
c = Studio.cameraAt(scene, 5);
assert.equal(c.yaw, 95);
assert.equal(c.fov, 90);
c = Studio.cameraAt(scene, 6);
assert.equal(c.yaw, 180);
assert.equal(c.fov, 110);
assert.equal(result.issues.filter(x => x.code === 'UNKNOWN_EVENT').length, 0);
console.log('PASS: 360 camera yaw/FOV timeline, shortest-path rotation and keyframe interpolation');
