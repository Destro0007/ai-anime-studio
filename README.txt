AI ANIME STUDIO V5.13
=====================
Local-first anime pre-production and 2D/2.5D film builder. No paid API is required.
Open v5work/index.html in a modern Chromium browser (Chrome or Edge). For best PWA/offline
behaviour, serve this folder from a local static server; direct file opening may limit
IndexedDB/service-worker behaviour depending on browser security settings.

V5.13 — STORYBOARD PANEL EXPORT
---------------------------------
Hit "Export sheet PNG" (next to "Generate storyboard") to download a full
storyboard sheet — one thumbnail per director shot, laid out in a 3-column grid,
with scene/shot labels, speaker names, dialogue text and shot duration printed
below each frame. The sheet is rendered by the same live film renderer, so it
reflects your actual uploaded assets and scene lighting.

The "Generate storyboard" button still shows the interactive preview in-page;
"Export sheet PNG" saves the whole sheet as one file ready to share or print.

V5.12 — PHONEME LIP-SYNC
------------------------
When mouth overlay PNGs are uploaded, dialogue text is automatically analysed
frame-by-frame and mapped to the correct mouth shape — no extra event needed.

Viseme groups (English text → mouth shape):
  0 closed  — silence gaps, M / B / P (lips pressed)
  1 small   — F / V / N / D / T / L / S / Z (teeth/tongue tip)
  2 mid     — E / I / SH / CH / K (mid-open)
  3 wide    — A / AH / AY / R (wide-open)
  4 o       — O / U / W / OO (rounded)

Digraphs (SH, TH, OO, AY, EE, etc.) are recognised and mapped correctly.
The system builds a keyframe timeline from the dialogue text and distributes
shapes across the line's duration, with inter-word closures for natural rhythm.

Priority order:
  1. "express" event mouth value (0–4) — explicit override
  2. Phoneme lip-sync from dialogue text (new, automatic)
  3. Hash-based fallback (used when no dialogue is active)

Nothing changes in your script — just upload the mouth PNGs and dialogue
automatically drives the right shapes.

V5.11 — FACE OVERLAY COMPOSITING (PUZZLE-PIECE FACES)
------------------------------------------------------
Mouth and eye shapes are now separate PNG layers composited on top of the head
image at render time. This lets you generate one neutral head image and swap
in any mouth/eye combination without re-rendering the whole character.

Asset naming (place alongside your other character PNGs):
  char_<id>_mouth_closed.png   (mouth shape 0 — closed / resting)
  char_<id>_mouth_small.png    (mouth shape 1 — slight open)
  char_<id>_mouth_mid.png      (mouth shape 2 — talking)
  char_<id>_mouth_wide.png     (mouth shape 3 — wide open)
  char_<id>_mouth_o.png        (mouth shape 4 — O-shape / surprised)
  char_<id>_eye_half.png       (half-closed eyes)
  char_<id>_eye_closed.png     (eyes shut)
  char_<id>_eye_blink.png      (single-frame blink)

Upload only the shapes you have; the renderer uses whichever are present.
The eye_open PNG is optional — the head image already carries the resting eyes.

Mouth shapes animate automatically from dialogue (hash-based sync) unless you
lock a shape with the "express" event ("mouth": 0–4).

Tune overlay placement with the "fit" event (run once per character, any time):
  { "do": "fit", "actor": "hero", "mx": 0.50, "my": 0.74, "mw": 0.42 }
  { "do": "fit", "actor": "hero", "ex": 0.50, "ey": 0.36, "ew": 0.70 }
  mx/my = mouth centre as fraction of head width/height (0.0 = left/top, 1.0 = right/bottom)
  mw    = mouth image width as fraction of head width
  ex/ey/ew = same for the eye overlay
  Multiple fit events accumulate (each only overrides the keys it names).

Default fit values (used when no fit event is given):
  mx=0.50  my=0.72  mw=0.42  ex=0.50  ey=0.38  ew=0.70

V5.10 — 360° CHARACTER YAW, FACIAL EXPRESSION SYSTEM & VIEW SLOT SELECTION
---------------------------------------------------------------------------
1. Character 360° yaw with "turn" event
   Rotate a character's body and head to any angle:
     { "do": "turn", "actor": "hero", "to": "front", "dur": 0.4 }
   Named shorthands: front (0°), back (180°), left (−90°), right/side (90°).
   Use "yaw": 45 for exact angles. Add "spin": true for a full 360° spin:
     { "do": "turn", "actor": "hero", "spin": true, "dur": 1.2 }
   Add "dir": "ccw" for a counter-clockwise spin.
   The renderer picks the nearest available uploaded image slot: front, threeQuarter,
   side or back. Upload char_<name>_front.png, char_<name>_side.png etc. and the
   renderer automatically swaps to the correct view as the character turns.

2. Facial expression system with "express" event
   Override a character's eye and mouth state independently of movement:
     { "do": "express", "actor": "hero", "eye": "half", "mouth": 2, "emotion": "happy", "dur": 1.5 }
   Eye values: open | half | closed | blink
   Mouth values: 0=closed, 1=small, 2=medium, 3=wide, 4=O-shape
   Emotion values: neutral | happy | sad | angry | surprise | think | wink
   - "dur" resets the expression to neutral after the given seconds.
   - Omit "dur" to hold the expression until the next express event or end of scene.
   - "mouth": −1 (or omit) → revert to animated hash-based mouth sync.
   - Expressions layer with the emote system; emote overrides body movement,
     express overrides face/mouth independently.

3. viewFor() slot selection
   The studio automatically picks the nearest uploaded view for each character
   based on their current yaw angle. Upload any combination of:
     char_<name>_front.png      (0° — facing camera)
     char_<name>_threequarter.png (45° — front diagonal)
     char_<name>_side.png       (90° — profile)
     char_<name>_back.png       (180° — rear view)
   Only upload the views you have. The renderer finds the closest match.
   Left-side views are mirrored from right-side automatically.
   For the turnaround prompt, use the rig workshop "Copy turnaround prompt" button.

Script example with overlay compositing:
{
  "title": "The Revelation",
  "characters": { "maya": { "name": "Maya", "height": 290 } },
  "scenes": [{
    "id": "garden", "background": "builtin:day-meadow",
    "actors": [{ "char": "maya", "x": 480 }],
    "timeline": [
      { "do": "turn", "actor": "maya", "to": "front", "dur": 0.5 },
      { "do": "express", "actor": "maya", "eye": "half", "mouth": 1, "emotion": "sad", "dur": 2 },
      { "do": "say", "actor": "maya", "text": "I never thought it would end like this.", "t": 0.6 },
      { "do": "turn", "actor": "maya", "spin": true, "dur": 1.4, "t": 3.5 },
      { "do": "express", "actor": "maya", "eye": "open", "mouth": 3, "emotion": "surprise", "t": 3.5 }
    ]
  }]
}

Retained from earlier versions
-------------------------------
- Dialogue shot/reverse-shot (V5.9), lighting interpolation and location continuity.
- Prompts / Assets / Build workflow, ZIP import/export and manifest recognition.
- 14-part 2D sprite rig, pose presets, keyframes and hand-attached props.
- Furniture anchors, waypoint walking, sit/stand and pickup/putdown.
- Equirectangular 360 panorama yaw/pitch/FOV camera controls.
- 2.5D depth staging and manually aligned parallax panorama layers.
- Scene continuity for actors and furniture, automatic director shot planning.
- Storyboard thumbnail generation.
- Silent chapter rendering by default; audio remains optional.

Validation
----------
Run from this folder:
  node tests/smoke-test.js
  node tests/v55-interaction-test.js
  node tests/v56-camera-test.js
  node tests/v57-asset-test.js
  node tests/v57-depth-test.js
  node tests/v58-continuity-test.js
  node tests/v59-production-director-test.js
  node tests/v510-expression-yaw-test.js
  node tests/v511-overlay-test.js
  node tests/v512-lipsync-test.js
  node tests/v513-storyboard-test.js

Naming convention for character assets
--------------------------------------
Face overlay PNGs (new in V5.11):
  char_<character>_mouth_closed.png
  char_<character>_mouth_small.png
  char_<character>_mouth_mid.png
  char_<character>_mouth_wide.png
  char_<character>_mouth_o.png
  char_<character>_eye_half.png
  char_<character>_eye_closed.png
  char_<character>_eye_blink.png

Naming convention for view images
----------------------------------
  char_<character>_front.png
  char_<character>_threequarter.png
  char_<character>_side.png
  char_<character>_back.png
  char_<character>_<view>_<part>[_<gesture>].png  (rig parts; see asset pipeline)

Known limitations
-----------------
- Left-side view is a mirror of the right-side slot; upload separate left-specific
  images and name them char_<name>_left_<part>.png to override (future feature).
- Expression dur=0 (immediate reset) uses the same timestamp as the set event;
  add a small time offset if you want a brief flash e.g. dur=0.1.
- Yaw interpolation is linear; for realistic head turns you may want to chain
  two turn events with different durations.
- Full browser-based end-to-end film export should be tested on the target device
  before relying on a long production render.
