/* AI Anime Studio V5.58 — Dynamic Background Music Engine
   Scene mood → matching music that changes per scene.
   All synthesized via Web Audio API — zero files, zero cost, unlimited use. */

(function(root) {
'use strict';

let _ac = null;
function ac() {
  if (!_ac) _ac = new (window.AudioContext || window.webkitAudioContext)();
  if (_ac.state === 'suspended') _ac.resume();
  return _ac;
}

// ── MUSIC BUILDING BLOCKS ─────────────────────────────────────────────────

// Scale definitions (intervals from root)
const SCALES = {
  minor:      [0,2,3,5,7,8,10],
  major:      [0,2,4,5,7,9,11],
  pentatonic: [0,2,4,7,9],
  diminished: [0,2,3,6,7,9,10],  // tense/villain
  dorian:     [0,2,3,5,7,9,10]   // mysterious
};

// Chord progressions (scale degrees)
const PROGRESSIONS = {
  sad:      [[0,2,4],[5,7,9],[3,5,7],[7,9,11]],      // i–VI–iv–VII
  happy:    [[0,2,4],[4,6,8],[5,7,9],[7,9,11]],      // I–III–IV–V
  tense:    [[0,3,6],[1,4,7],[2,5,8],[0,3,7]],       // dim chords
  epic:     [[0,2,4],[5,7,9],[7,9,11],[0,2,4]],
  peaceful: [[0,2,4],[4,6,8],[2,4,6],[5,7,9]],
  action:   [[0,2,4],[7,9,11],[5,7,9],[0,2,5]]
};

function midiToHz(midi) { return 440 * Math.pow(2, (midi-69)/12); }

function scaleNote(root, scale, degree) {
  const sc = SCALES[scale] || SCALES.minor;
  const oct = Math.floor(degree / sc.length);
  return root + sc[degree % sc.length] + oct * 12;
}

// ── INSTRUMENT SYNTHESIZERS ───────────────────────────────────────────────

function playNote(ctx, freq, startTime, duration, type, vol, attack, release) {
  const o    = ctx.createOscillator();
  const gain = ctx.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, startTime);
  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(vol||0.3, startTime + (attack||0.02));
  gain.gain.setValueAtTime(vol||0.3, startTime + duration - (release||0.1));
  gain.gain.linearRampToValueAtTime(0, startTime + duration);
  o.connect(gain); gain.connect(ctx.destination);
  o.start(startTime); o.stop(startTime + duration + 0.01);
}

function playDrum(ctx, startTime, type) {
  const ctx2 = ctx;
  if (type === 'kick') {
    const o = ctx2.createOscillator(), g = ctx2.createGain();
    o.frequency.setValueAtTime(150, startTime);
    o.frequency.exponentialRampToValueAtTime(40, startTime+0.15);
    g.gain.setValueAtTime(1, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime+0.3);
    o.connect(g); g.connect(ctx2.destination);
    o.start(startTime); o.stop(startTime+0.31);
  } else if (type === 'snare') {
    const bufSize = ctx2.sampleRate * 0.1;
    const buf = ctx2.createBuffer(1, bufSize, ctx2.sampleRate);
    const data = buf.getChannelData(0);
    for (let i=0;i<bufSize;i++) data[i] = Math.random()*2-1;
    const src = ctx2.createBufferSource();
    src.buffer = buf;
    const g = ctx2.createGain(), f = ctx2.createBiquadFilter();
    f.type='highpass'; f.frequency.value=1000;
    g.gain.setValueAtTime(0.5, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime+0.15);
    src.connect(f); f.connect(g); g.connect(ctx2.destination);
    src.start(startTime); src.stop(startTime+0.16);
  } else if (type === 'hihat') {
    const bufSize = ctx2.sampleRate * 0.05;
    const buf = ctx2.createBuffer(1, bufSize, ctx2.sampleRate);
    const data = buf.getChannelData(0);
    for (let i=0;i<bufSize;i++) data[i] = Math.random()*2-1;
    const src = ctx2.createBufferSource();
    src.buffer = buf;
    const g = ctx2.createGain(), f = ctx2.createBiquadFilter();
    f.type='highpass'; f.frequency.value=8000;
    g.gain.setValueAtTime(0.15, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime+0.05);
    src.connect(f); f.connect(g); g.connect(ctx2.destination);
    src.start(startTime); src.stop(startTime+0.06);
  }
}

// ── MUSIC TRACK GENERATORS ────────────────────────────────────────────────

const TRACKS = {

  // 🎵 Sad / emotional — solo piano melody
  sad(ctx, startTime, bars) {
    const root=48, bpm=72, beat=60/bpm, bar=beat*4;
    const scale=SCALES.minor, prog=PROGRESSIONS.sad;
    for (let b=0; b<bars; b++) {
      const chord = prog[b%prog.length];
      const bt    = startTime + b*bar;
      // Pad chords (piano left hand)
      chord.forEach((d,i) => {
        const midi = root + (scale[d%scale.length]||0);
        playNote(ctx, midiToHz(midi), bt+i*0.08, bar*0.9, 'triangle', 0.12, 0.1, 0.5);
      });
      // Melody (piano right hand)
      for (let n=0; n<4; n++) {
        const degree = [0,2,4,2,1,3,2,0][((b*4+n)%8)];
        const midi   = root+12 + (scale[degree%scale.length]||0);
        playNote(ctx, midiToHz(midi), bt+n*beat, beat*0.8, 'sine', 0.18, 0.02, 0.2);
      }
    }
  },

  // ⚡ Action — fast drums + electric bass + lead
  action(ctx, startTime, bars) {
    const root=36, bpm=140, beat=60/bpm, bar=beat*4;
    const scale=SCALES.pentatonic;
    for (let b=0; b<bars; b++) {
      const bt = startTime + b*bar;
      // Drums: kick on 1&3, snare on 2&4, hihat every 8th
      for (let n=0; n<4; n++) {
        const t = bt + n*beat;
        if (n===0||n===2) playDrum(ctx, t, 'kick');
        if (n===1||n===3) playDrum(ctx, t, 'snare');
        playDrum(ctx, t, 'hihat');
        playDrum(ctx, t+beat*0.5, 'hihat');
      }
      // Bass line
      const bassNote = root + (scale[b%scale.length]||0);
      playNote(ctx, midiToHz(bassNote), bt, beat, 'sawtooth', 0.2, 0.01, 0.1);
      playNote(ctx, midiToHz(bassNote), bt+beat*2, beat, 'sawtooth', 0.2, 0.01, 0.1);
      // Lead riff
      const riff = [0,2,4,0,4,2,4,0];
      for (let n=0; n<8; n++) {
        const midi = root+24 + (scale[riff[n]%scale.length]||0);
        playNote(ctx, midiToHz(midi), bt+n*(beat/2), beat*0.4, 'square', 0.12, 0.01, 0.05);
      }
    }
  },

  // 🌸 Peaceful — gentle strings + harp arpeggios
  peaceful(ctx, startTime, bars) {
    const root=48, bpm=80, beat=60/bpm, bar=beat*4;
    const scale=SCALES.major, prog=PROGRESSIONS.peaceful;
    for (let b=0; b<bars; b++) {
      const chord = prog[b%prog.length];
      const bt    = startTime + b*bar;
      // Harp arpeggio
      for (let n=0; n<8; n++) {
        const degree = chord[n%chord.length];
        const midi   = root+12 + (scale[degree%scale.length]||0) + (n>3?12:0);
        playNote(ctx, midiToHz(midi), bt+n*(beat/2), beat*0.6, 'sine', 0.1, 0.01, 0.3);
      }
      // Pad strings (filtered sawtooth)
      chord.forEach(d => {
        const midi = root + (scale[d%scale.length]||0);
        playNote(ctx, midiToHz(midi), bt, bar*0.95, 'sawtooth', 0.06, 0.4, 0.5);
      });
    }
  },

  // 😈 Tense / villain — low strings, dissonance, irregular rhythm
  tense(ctx, startTime, bars) {
    const root=36, bpm=90, beat=60/bpm, bar=beat*4;
    const scale=SCALES.diminished;
    for (let b=0; b<bars; b++) {
      const bt = startTime + b*bar;
      // Low menacing drone
      playNote(ctx, midiToHz(root), bt, bar, 'sawtooth', 0.15, 0.3, 0.3);
      playNote(ctx, midiToHz(root+6), bt, bar, 'sawtooth', 0.08, 0.5, 0.5);
      // Irregular stabs
      const stabs = [0, beat*0.75, beat*1.5, beat*2.25, beat*3];
      stabs.forEach(s => {
        const degree = Math.floor(Math.random()*scale.length);
        const midi   = root+12 + scale[degree];
        playNote(ctx, midiToHz(midi), bt+s, beat*0.3, 'square', 0.12, 0.01, 0.15);
      });
      // Kick pulse on every beat
      for (let n=0;n<4;n++) playDrum(ctx, bt+n*beat, 'kick');
    }
  },

  // 😄 Happy / comedy — bright ukulele-style + bounce
  happy(ctx, startTime, bars) {
    const root=48, bpm=120, beat=60/bpm, bar=beat*4;
    const scale=SCALES.major, prog=PROGRESSIONS.happy;
    for (let b=0; b<bars; b++) {
      const chord = prog[b%prog.length];
      const bt    = startTime + b*bar;
      // Ukulele strum (short notes)
      for (let n=0;n<4;n++) {
        chord.forEach((d,i) => {
          const midi = root+12 + (scale[d%scale.length]||0);
          playNote(ctx, midiToHz(midi), bt+n*beat+i*0.015, beat*0.5, 'triangle', 0.1, 0.01, 0.1);
        });
      }
      // Bass bounce
      const bassDeg = chord[0];
      const bassMidi = root + (scale[bassDeg%scale.length]||0);
      playNote(ctx, midiToHz(bassMidi), bt, beat, 'triangle', 0.2, 0.01, 0.1);
      playNote(ctx, midiToHz(bassMidi+7), bt+beat*2, beat, 'triangle', 0.2, 0.01, 0.1);
      // Hi-hats
      for (let n=0;n<8;n++) playDrum(ctx, bt+n*(beat/2), 'hihat');
    }
  },

  // 🌟 Epic / dramatic — full orchestral feel
  epic(ctx, startTime, bars) {
    const root=36, bpm=100, beat=60/bpm, bar=beat*4;
    const scale=SCALES.minor, prog=PROGRESSIONS.epic;
    for (let b=0; b<bars; b++) {
      const chord = prog[b%prog.length];
      const bt    = startTime + b*bar;
      // Low brass
      chord.forEach(d => {
        const midi = root + (scale[d%scale.length]||0);
        playNote(ctx, midiToHz(midi), bt, bar*0.9, 'sawtooth', 0.15, 0.1, 0.3);
      });
      // Strings (octave up)
      chord.forEach(d => {
        const midi = root+12 + (scale[d%scale.length]||0);
        playNote(ctx, midiToHz(midi), bt, bar*0.9, 'sawtooth', 0.08, 0.3, 0.4);
      });
      // Timpani
      if (b%2===0) playDrum(ctx, bt, 'kick');
      playDrum(ctx, bt+beat*2, 'kick');
      // Trumpet melody
      const melody = [0,2,4,7,4,2,0,2];
      for (let n=0;n<4;n++) {
        const midi = root+24 + (scale[melody[(b*4+n)%8]%scale.length]||0);
        playNote(ctx, midiToHz(midi), bt+n*beat, beat*0.85, 'square', 0.1, 0.05, 0.1);
      }
    }
  }
};

// ── MOOD → TRACK MAP ─────────────────────────────────────────────────────
const MOOD_TRACK = {
  sad:      'sad',
  emotional:'sad',
  peaceful: 'peaceful',
  calm:     'peaceful',
  romantic: 'peaceful',
  action:   'action',
  fight:    'action',
  exciting: 'action',
  tense:    'tense',
  dark:     'tense',
  villain:  'tense',
  funny:    'happy',
  comedy:   'happy',
  happy:    'happy',
  dramatic: 'epic',
  epic:     'epic',
  climax:   'epic'
};

const MusicEngine = {

  tracks:   TRACKS,
  moodMap:  MOOD_TRACK,
  _playing: false,
  _stopFns: [],

  // Play music for a mood (bars = how many musical bars, ~4s each)
  play(mood, bars) {
    MusicEngine.stop();
    const ctx      = ac();
    const trackKey = MOOD_TRACK[mood?.toLowerCase()] || 'peaceful';
    const track    = TRACKS[trackKey];
    if (!track) return;

    MusicEngine._playing = true;
    bars = bars || 4;

    // Schedule the track
    track(ctx, ctx.currentTime + 0.1, bars);

    // Auto-loop
    const loopDuration = bars * 4 * (60 / {
      sad:72, action:140, peaceful:80, tense:90, happy:120, epic:100
    }[trackKey] || 90);

    const loopId = setInterval(() => {
      if (!MusicEngine._playing) { clearInterval(loopId); return; }
      track(ctx, ctx.currentTime + 0.05, bars);
    }, loopDuration * 1000 - 100);

    MusicEngine._stopFns.push(() => clearInterval(loopId));
    return loopId;
  },

  stop() {
    MusicEngine._playing = false;
    MusicEngine._stopFns.forEach(f => { try { f(); } catch {} });
    MusicEngine._stopFns = [];
    // Recreate audio context to stop all sounds
    if (_ac) {
      try { _ac.close(); } catch {}
      _ac = null;
    }
  },

  // Crossfade to new mood
  crossfadeTo(newMood, bars) {
    MusicEngine.stop();
    setTimeout(() => MusicEngine.play(newMood, bars), 200);
  },

  // Build UI panel
  buildHTML() {
    const moods = Object.keys(MOOD_TRACK);
    return `<div class="card" style="padding:14px">
      <div style="font-weight:700;font-size:13px;margin-bottom:10px">🎵 Dynamic Music Engine — V5.58</div>
      <div style="font-size:11px;color:#94a3b8;margin-bottom:8px">Music auto-changes with each scene mood. Test any track:</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px">
        ${[...new Set(Object.values(MOOD_TRACK))].map(t =>
          `<button class="btn small" onclick="MusicEngine.play('${Object.keys(MOOD_TRACK).find(k=>MOOD_TRACK[k]===t)}',2)"
                  style="font-size:10px">${{sad:'🎹 Sad',action:'⚡ Action',peaceful:'🌸 Peaceful',tense:'😈 Tense',happy:'😄 Happy',epic:'🌟 Epic'}[t]||t}</button>`
        ).join('')}
      </div>
      <button class="btn small" style="width:100%;background:#ef4444" onclick="MusicEngine.stop()">⏹ Stop Music</button>
    </div>`;
  },

  pickForMood(mood) {
    return MOOD_TRACK[mood?.toLowerCase()] || 'peaceful';
  }
};

if (typeof module !== 'undefined') module.exports = MusicEngine;
root.MusicEngine = MusicEngine;

})(typeof window !== 'undefined' ? window : global);
