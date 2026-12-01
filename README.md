# AI Anime Studio — V5.36

> Browser-based 2.5D anime film production engine. Canvas renderer, cel animation, full audio pipeline, and phoneme bank synthesis — all in one self-contained JavaScript module.

**Live app:** open `index.html` in any modern browser. No build step, no server needed.

---

## Features (V5.10 → V5.36)

| Version | Feature |
|---------|---------|
| V5.10 | Expression & yaw blending |
| V5.11 | Overlay compositor |
| V5.12 | Lip-sync engine (viseme mapping) |
| V5.13 | Storyboard planner |
| V5.14 | Character turnaround rig |
| V5.15 | Export pipeline (WebM / PNG sequence) |
| V5.16 | Walk cycle animator |
| V5.17 | 2.5D parallax camera |
| V5.18 | Scene transitions |
| V5.19 | Audio sync markers |
| V5.20 | Script generator |
| V5.21 | Asset prompt builder |
| V5.22 | Prop system |
| V5.23 | Expression library |
| V5.24 | Background builder |
| V5.25 | Multi-track timeline |
| V5.26 | Chapter / act system |
| V5.27 | SRT subtitle export |
| V5.28 | Voice recorder (Web Audio + MediaRecorder) |
| V5.29 | Advanced lip-sync (amplitude envelope) |
| V5.30 | Audio mixer (multi-channel gain/pan/mute) |
| V5.31 | Colour grading (LUT + HSL) |
| V5.32 | Animation baking (keyframe → flat data) |
| V5.33 | Crowd system (N-character instances) |
| V5.34 | Title card generator |
| V5.35 | WebM merge (MediaSource Extensions) |
| V5.36 | **Phoneme bank synthesis** (record 41 atoms → stitch any dialogue) |

---

## Phoneme Bank (V5.36)

Record a small bank of 41 phoneme sounds once per character voice, then stitch any dialogue line from those atoms — the same recordings reuse across the whole film.

- **ARPAbet** phoneme system (same as CMU Pronouncing Dictionary)
- 174-word built-in dictionary + G2P fallback for unknown words
- `textToPhonemes()` → `stitchPlan()` → Web Audio playback
- Coverage tracker, variant takes (up to ×5 per phoneme), syllabifier

---

## File Structure

```
studio.js              — Main engine (all V5.10–V5.36 functions, IIFE module)
index.html             — Studio UI (all pages wired to engine)
rig.js                 — Character rig definitions
rig-engine.js          — Rig renderer
asset-pipeline.js      — Asset import/export helpers
service-worker.js      — Offline PWA cache
manifest.webmanifest   — PWA manifest
tests/                 — 34 Node.js test files (one per feature version)
```

---

## Running Tests

```bash
# Run all 34 tests
for f in tests/*.js; do node "$f" && echo "PASS: $f" || echo "FAIL: $f"; done

# Run one test
node tests/v536-phonemebank-test.js
```

Tests use Node's built-in `assert/strict` — no dependencies needed.

---

## Architecture

- **Renderer:** Canvas 2D, 960×540, 2.5D parallax layers
- **Animation:** Cel-on-twos (12 fps drawing), interpolated at 30 fps
- **Audio:** Web Audio API — recorder, mixer, lip-sync, phoneme stitcher
- **Module:** IIFE pattern, `module.exports` for Node test compat
- **PWA:** Service worker + manifest for offline use

---

## Progress log

Built session by session with Claude Code. Each version adds one production feature and a matching test file that must pass before the next version starts.
