/* AI Anime Studio V5.51 — Lip-Sync Engine
   Animates character mouth shapes in sync with spoken dialogue.
   Uses Web Speech API word timing + phoneme-to-viseme mapping.
   100% free, no microphone, no external API. */

(function(root) {
'use strict';

// Viseme (mouth shape) definitions — drawn on Canvas
// Each shape is a set of drawing instructions
const VISEMES = {
  // Closed mouth (silence / consonants B,M,P)
  closed: (ctx, x, y, s) => {
    ctx.beginPath();
    ctx.ellipse(x, y, 14*s, 3*s, 0, 0, Math.PI*2);
    ctx.fill();
  },
  // Open A sound (ah, father)
  A: (ctx, x, y, s) => {
    ctx.beginPath();
    ctx.ellipse(x, y, 13*s, 10*s, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1*s;
    ctx.stroke();
  },
  // E sound (ee, beat)
  E: (ctx, x, y, s) => {
    ctx.beginPath();
    ctx.ellipse(x, y, 16*s, 6*s, 0, 0, Math.PI*2);
    ctx.fill();
  },
  // I sound (ih, bit)
  I: (ctx, x, y, s) => {
    ctx.beginPath();
    ctx.ellipse(x, y, 11*s, 7*s, 0, 0, Math.PI*2);
    ctx.fill();
  },
  // O sound (oh, boat)
  O: (ctx, x, y, s) => {
    ctx.beginPath();
    ctx.ellipse(x, y, 10*s, 11*s, 0, 0, Math.PI*2);
    ctx.fill();
  },
  // U sound (oo, boot)
  U: (ctx, x, y, s) => {
    ctx.beginPath();
    ctx.ellipse(x, y, 8*s, 9*s, 0, 0, Math.PI*2);
    ctx.fill();
  },
  // F/V sound
  FV: (ctx, x, y, s) => {
    ctx.beginPath();
    ctx.moveTo(x - 12*s, y - 2*s);
    ctx.bezierCurveTo(x - 6*s, y - 8*s, x + 6*s, y - 8*s, x + 12*s, y - 2*s);
    ctx.bezierCurveTo(x + 6*s, y + 4*s, x - 6*s, y + 4*s, x - 12*s, y - 2*s);
    ctx.fill();
  },
  // Th sound
  TH: (ctx, x, y, s) => {
    ctx.beginPath();
    ctx.ellipse(x, y, 12*s, 5*s, 0, 0, Math.PI*2);
    ctx.fill();
    // tongue tip peeking out
    ctx.beginPath();
    ctx.ellipse(x, y + 2*s, 4*s, 2*s, 0, 0, Math.PI*2);
    ctx.fillStyle = '#e8a87c';
    ctx.fill();
  }
};

// Map phonemes/letters to viseme shapes
function wordToVisemes(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  const seq = [];
  let i = 0;
  while (i < w.length) {
    const two = w.slice(i, i+2);
    const one = w[i];
    if (two === 'th') { seq.push('TH'); i += 2; }
    else if (two === 'sh' || two === 'ch') { seq.push('I'); i += 2; }
    else if (two === 'oo') { seq.push('U'); i += 2; }
    else if (two === 'ee') { seq.push('E'); i += 2; }
    else if (two === 'ai' || two === 'ay') { seq.push('A'); seq.push('E'); i += 2; }
    else if ('aeiou'.includes(one)) {
      if (one === 'a') seq.push('A');
      else if (one === 'e') seq.push('E');
      else if (one === 'i') seq.push('I');
      else if (one === 'o') seq.push('O');
      else if (one === 'u') seq.push('U');
      i++;
    } else if ('bmp'.includes(one)) { seq.push('closed'); i++; }
    else if ('fv'.includes(one))    { seq.push('FV'); i++; }
    else { seq.push('closed'); i++; }
  }
  if (!seq.length) seq.push('closed');
  return seq;
}

const LipSync = {

  // Build a timed viseme sequence from a text line
  // Returns [{viseme, startMs, endMs}, ...]
  buildSequence(text, durationMs) {
    const words    = text.trim().split(/\s+/);
    const msPerWord = durationMs / words.length;
    const sequence  = [];
    let t = 0;

    words.forEach(word => {
      const visemes   = wordToVisemes(word);
      const msPerVis  = msPerWord / visemes.length;
      visemes.forEach(v => {
        sequence.push({ viseme: v, startMs: t, endMs: t + msPerVis });
        t += msPerVis;
      });
      // Brief closed mouth between words
      sequence.push({ viseme: 'closed', startMs: t, endMs: t + 60 });
      t += 60;
    });
    return sequence;
  },

  // Get current viseme at a given time offset (ms)
  getViseme(sequence, currentMs) {
    for (const s of sequence) {
      if (currentMs >= s.startMs && currentMs < s.endMs) return s.viseme;
    }
    return 'closed';
  },

  // Draw mouth on canvas at position (x,y), scale s (default 1)
  // Call this every frame with the current viseme
  drawMouth(ctx, viseme, x, y, scale, color) {
    ctx.save();
    ctx.fillStyle = color || '#1a0505';
    const fn = VISEMES[viseme] || VISEMES.closed;
    fn(ctx, x, y, scale || 1);
    ctx.restore();
  },

  // Draw upper lip outline over the mouth
  drawLip(ctx, x, y, scale, skinColor) {
    const s = scale || 1;
    ctx.save();
    ctx.strokeStyle = skinColor || '#c8956c';
    ctx.lineWidth   = 1.5 * s;
    // upper lip curve
    ctx.beginPath();
    ctx.moveTo(x - 14*s, y);
    ctx.bezierCurveTo(x - 7*s, y - 5*s, x, y - 7*s, x, y - 7*s);
    ctx.bezierCurveTo(x, y - 7*s, x + 7*s, y - 5*s, x + 14*s, y);
    ctx.stroke();
    // lower lip
    ctx.beginPath();
    ctx.moveTo(x - 14*s, y);
    ctx.bezierCurveTo(x - 7*s, y + 6*s, x + 7*s, y + 6*s, x + 14*s, y);
    ctx.stroke();
    ctx.restore();
  },

  // Animate a full dialogue line — calls onFrame(viseme, progressMs) every 40ms
  // Returns a cancel function
  animate(text, durationMs, onFrame) {
    const seq   = LipSync.buildSequence(text, durationMs);
    const start = performance.now();
    let handle;
    function tick() {
      const elapsed = performance.now() - start;
      if (elapsed >= durationMs) { onFrame('closed', durationMs); return; }
      onFrame(LipSync.getViseme(seq, elapsed), elapsed);
      handle = requestAnimationFrame(tick);
    }
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  },

  // Estimate speaking duration for a line of text (ms)
  estimateDuration(text) {
    const words = text.trim().split(/\s+/).length;
    return Math.max(800, words * 420); // ~142 wpm average
  },

  visemes: VISEMES,
  wordToVisemes
};

if (typeof module !== 'undefined') module.exports = LipSync;
root.LipSync = LipSync;

})(typeof window !== 'undefined' ? window : global);
