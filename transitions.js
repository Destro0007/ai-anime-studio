/* AI Anime Studio V5.53 — Scene Transition Effects
   Classic anime-style transitions between scenes.
   All pure Canvas 2D — zero cost, zero dependencies. */

(function(root) {
'use strict';

const Transitions = {

  // ── TRANSITION REGISTRY ───────────────────────────────────────────────────
  // Each transition: (ctx, W, H, t) where t = 0..1 progress
  // t=0 = scene A fully visible, t=1 = scene B fully visible

  effects: {

    // Classic fade to black and back
    fade: (ctx, W, H, t) => {
      const alpha = t < 0.5 ? t * 2 : (1 - t) * 2;
      ctx.fillStyle = `rgba(0,0,0,${alpha})`;
      ctx.fillRect(0, 0, W, H);
    },

    // Iris wipe (classic anime circle transition)
    iris: (ctx, W, H, t) => {
      const maxR = Math.sqrt(W*W + H*H) / 2;
      const r    = t < 0.5
        ? maxR * (1 - t * 2)      // close in
        : maxR * ((t - 0.5) * 2); // open out
      ctx.save();
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(W/2, H/2, r, 0, Math.PI*2);
      ctx.fill();
      ctx.restore();
    },

    // Speed lines flash (action scenes)
    speedLines: (ctx, W, H, t) => {
      const alpha = Math.sin(t * Math.PI);
      ctx.fillStyle = `rgba(255,255,255,${alpha * 0.9})`;
      ctx.fillRect(0, 0, W, H);
      // Radial speed lines
      ctx.save();
      ctx.globalAlpha = alpha;
      const cx = W/2, cy = H/2;
      const lines = 32;
      for (let i = 0; i < lines; i++) {
        const angle = (i / lines) * Math.PI * 2;
        const len   = Math.sqrt(W*W+H*H)/2 * (0.5 + Math.random()*0.5);
        ctx.strokeStyle = '#000';
        ctx.lineWidth   = 1 + Math.random() * 3;
        ctx.globalAlpha = alpha * (0.3 + Math.random() * 0.5);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle)*40, cy + Math.sin(angle)*40);
        ctx.lineTo(cx + Math.cos(angle)*len, cy + Math.sin(angle)*len);
        ctx.stroke();
      }
      ctx.restore();
    },

    // Sakura petal dissolve (emotional / romance scenes)
    sakura: (ctx, W, H, t) => {
      const alpha = Math.sin(t * Math.PI);
      // Pink overlay
      ctx.fillStyle = `rgba(255,182,193,${alpha * 0.4})`;
      ctx.fillRect(0, 0, W, H);
      // Falling petals
      ctx.save();
      const count = Math.floor(alpha * 60);
      for (let i = 0; i < count; i++) {
        const seed = i * 137.508;
        const px   = ((seed * 7.3 + t * 200) % W);
        const py   = ((seed * 3.7 + t * 180) % H);
        const r    = 4 + (seed % 5);
        const rot  = seed + t * 5;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        ctx.fillStyle = `rgba(255,20,147,${alpha * 0.7})`;
        // Simple 5-petal flower
        for (let p = 0; p < 5; p++) {
          ctx.beginPath();
          ctx.ellipse(r, 0, r*0.6, r*0.3, 0, 0, Math.PI*2);
          ctx.fill();
          ctx.rotate(Math.PI*2/5);
        }
        ctx.restore();
      }
      ctx.restore();
    },

    // Lightning strike cut (dramatic reveals)
    lightning: (ctx, W, H, t) => {
      const alpha = Math.sin(t * Math.PI);
      // White flash
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.fillRect(0, 0, W, H);
      if (alpha > 0.3) {
        // Jagged lightning bolt down center
        ctx.save();
        ctx.strokeStyle = `rgba(100,150,255,${alpha})`;
        ctx.lineWidth   = 3;
        ctx.shadowColor = '#7cf';
        ctx.shadowBlur  = 20;
        ctx.beginPath();
        let lx = W/2, ly = 0;
        ctx.moveTo(lx, ly);
        while (ly < H) {
          lx += (Math.random()-0.5) * 60;
          ly += 40 + Math.random() * 40;
          ctx.lineTo(lx, ly);
        }
        ctx.stroke();
        ctx.restore();
      }
    },

    // Page turn (story / chapter break)
    pageTurn: (ctx, W, H, t) => {
      ctx.save();
      const angle  = t * Math.PI;
      const scaleX = Math.abs(Math.cos(angle));
      ctx.translate(W/2, H/2);
      ctx.scale(scaleX, 1);
      ctx.translate(-W/2, -H/2);
      // Curl shadow at fold
      if (scaleX < 0.3) {
        const grad = ctx.createLinearGradient(W/2-30, 0, W/2+30, 0);
        grad.addColorStop(0, 'rgba(0,0,0,0.5)');
        grad.addColorStop(0.5, 'rgba(0,0,0,0.9)');
        grad.addColorStop(1, 'rgba(0,0,0,0.3)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    },

    // Horizontal swipe left
    swipeLeft: (ctx, W, H, t) => {
      const x = W * t;
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, x, H);
    },

    // Vertical curtain drop
    curtain: (ctx, W, H, t) => {
      const alpha = t < 0.5 ? t * 2 : (1-t) * 2;
      const h     = H * alpha;
      const grad  = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#1a0a2e');
      grad.addColorStop(1, '#020617');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, h);
    },

    // Dark aura burst (villain entrance)
    darkAura: (ctx, W, H, t) => {
      const alpha = Math.sin(t * Math.PI);
      const cx = W/2, cy = H/2;
      const maxR = Math.sqrt(W*W+H*H);
      // Dark vignette pulse
      const grad = ctx.createRadialGradient(cx,cy, 0, cx, cy, maxR * (0.3 + alpha * 0.7));
      grad.addColorStop(0, `rgba(0,0,0,0)`);
      grad.addColorStop(0.5, `rgba(30,0,50,${alpha*0.5})`);
      grad.addColorStop(1, `rgba(0,0,0,${alpha*0.9})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    },

    // Simple cut (instant, no effect — 1 frame black)
    cut: (ctx, W, H, t) => {
      if (t > 0.45 && t < 0.55) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, W, H);
      }
    }
  },

  // ── MOOD → TRANSITION MAP ─────────────────────────────────────────────────
  moodTransition: {
    action:   'speedLines',
    fight:    'lightning',
    dramatic: 'darkAura',
    sad:      'sakura',
    peaceful: 'fade',
    romantic: 'sakura',
    comedy:   'iris',
    chapter:  'pageTurn',
    default:  'fade'
  },

  // Pick best transition for a scene mood
  pick(mood) {
    return Transitions.moodTransition[mood?.toLowerCase()] || 'fade';
  },

  // ── RENDER TRANSITION ON CANVAS ───────────────────────────────────────────
  // Renders frames of a transition between two draw calls
  // fromDraw / toDraw: (ctx) => void
  // duration: ms, fps: frames per sec
  // Returns Promise that resolves when done
  async render(ctx, W, H, fromDraw, toDraw, effectName, durationMs, fps) {
    const effect  = Transitions.effects[effectName] || Transitions.effects.fade;
    const frames  = Math.ceil((durationMs / 1000) * (fps || 24));
    const delay   = 1000 / (fps || 24);

    for (let f = 0; f <= frames; f++) {
      const t = f / frames;
      ctx.clearRect(0, 0, W, H);
      // Draw base scene (A fading out or B fading in)
      if (t < 0.5) fromDraw(ctx);
      else          toDraw(ctx);
      // Overlay transition effect
      effect(ctx, W, H, t);
      await new Promise(r => setTimeout(r, delay));
    }
  },

  // List all available effects
  list() { return Object.keys(Transitions.effects); }
};

if (typeof module !== 'undefined') module.exports = Transitions;
root.Transitions = Transitions;

})(typeof window !== 'undefined' ? window : global);
