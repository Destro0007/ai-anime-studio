'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

/* ── helpers ── */
const EPS = 0.001;
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1 + EPS, `${msg}: got ${a}, expected ~${b}`);

/* ── script with turn, express and spin events ── */
const script = {
  characters: { hero: { name: 'Hero', height: 300 }, friend: { name: 'Friend', height: 280 } },
  scenes: [
    {
      id: 'room',
      background: 'builtin:night-forest',
      actors: [{ char: 'hero', x: 300 }, { char: 'friend', x: 650 }],
      timeline: [
        // hero starts side-facing (default), turns to front over 0.4s at t=0
        { do: 'turn', actor: 'hero', to: 'front', dur: 0.4 },
        // at t=1 hero turns back
        { do: 'turn', actor: 'hero', to: 'back', dur: 0.3, t: 1 },
        // at t=2 hero does a spin
        { do: 'turn', actor: 'hero', spin: true, dur: 1.0, t: 2 },
        // friend keeps default yaw (side-facing from face direction)
        { do: 'wait', dur: 4 },
        // express: hero half-eye + wide mouth for 1 second at t=0.5
        { do: 'express', actor: 'hero', eye: 'half', mouth: 3, emotion: 'happy', dur: 1.0, t: 0.5 },
        // friend: explicit expression
        { do: 'express', actor: 'friend', eye: 'blink', mouth: 0, emotion: 'surprise', t: 0.2 }
      ]
    }
  ]
};

const C = Studio.compile(script);
assert.equal(C.scenes.length, 1, 'one scene compiled');
const S = C.scenes[0];

/* ── charYawAt tests ── */
// At t=0: hero yaw key starts at 90 (side, default from facing), tweens to 0 (front) over 0.4s
const yaw0 = Studio.charYawAt(S, 'hero', 0);
near(yaw0, 90, 'hero yaw at t=0 start (side default)');

const yaw02 = Studio.charYawAt(S, 'hero', 0.2);
// At t=0.2 we're halfway through the 0→0.4 turn from 90→0: expect ~45
near(yaw02, 45, 'hero yaw at t=0.2 (midway front turn)');

const yaw04 = Studio.charYawAt(S, 'hero', 0.4);
near(yaw04, 0, 'hero yaw at t=0.4 (fully front)');

const yaw1 = Studio.charYawAt(S, 'hero', 1.0);
near(yaw1, 0, 'hero yaw at t=1.0 (start of back turn, still front)');

const yaw115 = Studio.charYawAt(S, 'hero', 1.15);
// Halfway from 0→180 over 0.3s: expect ~90
near(yaw115, 90, 'hero yaw at t=1.15 (halfway to back)');

const yaw13 = Studio.charYawAt(S, 'hero', 1.3);
near(yaw13, 180, 'hero yaw at t=1.3 (fully back)');

// Spin: t=2 to t=3, 180→540 (full 360). At t=2.5 halfway → 360
const yaw25 = Studio.charYawAt(S, 'hero', 2.5);
near(yaw25, 360, 'hero yaw at t=2.5 (halfway through spin = 360°)');

// Friend: no yawKeys, faces right (face=1 in default from x positions), expect side-right = 90
const friendYaw = Studio.charYawAt(S, 'friend', 1.0);
near(friendYaw, 90, 'friend default yaw = 90 (side from face direction)');

/* ── viewFor tests ── */
assert.equal(Studio.viewFor(0), 'front', 'viewFor 0° → front');
assert.equal(Studio.viewFor(45), 'threeQuarter', 'viewFor 45° → threeQuarter');
assert.equal(Studio.viewFor(90), 'side', 'viewFor 90° → side');
// 135° is equidistant from side(90) and back(180); the first match wins (side)
// Use back-three-quarter by explicitly providing only relevant views
assert.equal(Studio.viewFor(135, ['front','threeQuarter','back']), 'back', 'viewFor 135° with no side → back (nearest)');
assert.equal(Studio.viewFor(160), 'back', 'viewFor 160° → back');
assert.equal(Studio.viewFor(180), 'back', 'viewFor 180° → back');
assert.equal(Studio.viewFor(-90), 'side', 'viewFor -90° → side (mirrored)');
assert.equal(Studio.viewFor(360), 'front', 'viewFor 360° → front (wraps)');

// viewFor with limited available set
assert.equal(Studio.viewFor(45, ['front', 'side']), 'front', 'viewFor 45° with only front+side → front (nearest)');
assert.equal(Studio.viewFor(80, ['front', 'side']), 'side', 'viewFor 80° with only front+side → side');

/* ── expressionAt tests ── */
// Before t=0.5: hero should return defaults (eye:open, mouth:-1, emotion:neutral)
const exBefore = Studio.expressionAt(S, 'hero', 0.3);
assert.equal(exBefore.eye, 'open', 'hero expression before t=0.5 → eye open');
assert.equal(exBefore.mouth, -1, 'hero expression before t=0.5 → mouth -1 (animated)');

// At t=0.5–1.5: hero has the express override
const exDuring = Studio.expressionAt(S, 'hero', 0.8);
assert.equal(exDuring.eye, 'half', 'hero expression at t=0.8 → eye half');
assert.equal(exDuring.mouth, 3, 'hero expression at t=0.8 → mouth 3 (wide)');
assert.equal(exDuring.emotion, 'happy', 'hero expression at t=0.8 → emotion happy');

// After dur=1.0 expires at t=1.5: returns to neutral
const exAfter = Studio.expressionAt(S, 'hero', 1.6);
assert.equal(exAfter.eye, 'open', 'hero expression after t=1.5 → eye open (reset)');
assert.equal(exAfter.emotion, 'neutral', 'hero expression after t=1.5 → neutral (reset)');

// Friend: has a held expression (no dur) → stays indefinitely
const friendEx = Studio.expressionAt(S, 'friend', 2.0);
assert.equal(friendEx.eye, 'blink', 'friend expression at t=2 → eye blink (held)');
assert.equal(friendEx.mouth, 0, 'friend expression at t=2 → mouth 0 (closed, held)');
assert.equal(friendEx.emotion, 'surprise', 'friend expression at t=2 → surprise (held)');

/* ── aiPrompt includes new events ── */
const prompt = Studio.aiPrompt([], 5);
assert.match(prompt, /"do": "turn"/, 'aiPrompt mentions turn event');
assert.match(prompt, /"do": "express"/, 'aiPrompt mentions express event');
assert.match(prompt, /spin/, 'aiPrompt mentions spin');
assert.match(prompt, /360/, 'aiPrompt mentions 360');

console.log('PASS: 360° character yaw (turn/spin), viewFor with availability, expression system (express/expressionAt), aiPrompt guidance');
