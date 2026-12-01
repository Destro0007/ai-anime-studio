/* AI Anime Studio V5.62 — Live Preview Canvas
   See characters animate in real-time while your episode generates.
   Walk cycles, expressions, parallax backgrounds, speech bubbles.
   Pure Canvas 2D — no external libs, no cost. */

(function(root) {
'use strict';

// ── SPRITE DRAWING ────────────────────────────────────────────────────────────
// Simple anime-style stick figure with expression overlay

function drawCharacter(ctx, x, y, scale, anim, expression, color) {
  const s   = scale || 1;
  const t   = anim  || 0;
  const col = color || '#a78bfa';

  ctx.save();
  ctx.translate(x, y);

  // Walk cycle offsets
  const walkPhase = Math.sin(t * 6) * (s * 8);
  const bodyBob   = Math.abs(Math.sin(t * 6)) * (s * 3);

  // Shadow
  ctx.fillStyle    = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, s*55 - bodyBob, s*20, s*6, 0, 0, Math.PI*2);
  ctx.fill();

  // Legs (walk cycle)
  ctx.strokeStyle = col;
  ctx.lineWidth   = s * 5;
  ctx.lineCap     = 'round';
  ctx.beginPath(); ctx.moveTo(0, s*20 - bodyBob); ctx.lineTo(-s*8 + walkPhase*0.5, s*50 - bodyBob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, s*20 - bodyBob); ctx.lineTo( s*8 - walkPhase*0.5, s*50 - bodyBob); ctx.stroke();

  // Body
  ctx.strokeStyle = col;
  ctx.lineWidth   = s * 7;
  ctx.beginPath(); ctx.moveTo(0, s*-10 - bodyBob); ctx.lineTo(0, s*20 - bodyBob); ctx.stroke();

  // Arms (swing with walk)
  ctx.lineWidth = s * 4;
  ctx.beginPath(); ctx.moveTo(0, s*0 - bodyBob); ctx.lineTo(-s*18 - walkPhase*0.3, s*18 - bodyBob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, s*0 - bodyBob); ctx.lineTo( s*18 + walkPhase*0.3, s*18 - bodyBob); ctx.stroke();

  // Head
  ctx.fillStyle   = col;
  ctx.beginPath();
  ctx.arc(0, s*-22 - bodyBob, s*14, 0, Math.PI*2);
  ctx.fill();

  // Hair (simple anime style)
  ctx.fillStyle = '#1e1b4b';
  ctx.beginPath();
  ctx.arc(0, s*-28 - bodyBob, s*12, Math.PI, Math.PI*2);
  ctx.fill();
  // Hair spike
  ctx.beginPath();
  ctx.moveTo(s*8, s*-30 - bodyBob);
  ctx.lineTo(s*18, s*-45 - bodyBob);
  ctx.lineTo(s*4, s*-28 - bodyBob);
  ctx.fill();

  // Face / Expression
  ctx.fillStyle = '#fff';
  const ex = expression || 'neutral';
  const ey = s*-22 - bodyBob;

  // Eyes
  if (ex === 'happy' || ex === 'excited') {
    // Closed happy eyes (arcs)
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = s*2;
    ctx.beginPath(); ctx.arc(-s*5, ey, s*4, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc( s*5, ey, s*4, Math.PI, 0); ctx.stroke();
  } else if (ex === 'angry' || ex === 'tense') {
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(-s*8, ey - s*4, s*5, s*2);
    ctx.fillRect( s*3, ey - s*4, s*5, s*2);
    ctx.fillRect(-s*7, ey - s*2, s*4, s*4);
    ctx.fillRect( s*3, ey - s*2, s*4, s*4);
  } else if (ex === 'sad') {
    ctx.fillStyle = '#93c5fd';
    ctx.beginPath(); ctx.ellipse(-s*5, ey, s*3, s*4, 0, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse( s*5, ey, s*3, s*4, 0, 0, Math.PI*2); ctx.fill();
    // Tear
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath(); ctx.ellipse(-s*5, ey + s*7, s*2, s*4, 0, 0, Math.PI*2); ctx.fill();
  } else {
    // Neutral eyes
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath(); ctx.ellipse(-s*5, ey, s*3, s*4, 0, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse( s*5, ey, s*3, s*4, 0, 0, Math.PI*2); ctx.fill();
    // Shine
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-s*4, ey-s*1, s*1, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc( s*6, ey-s*1, s*1, 0, Math.PI*2); ctx.fill();
  }

  // Mouth
  ctx.strokeStyle = '#1e1b4b';
  ctx.lineWidth   = s*2;
  ctx.beginPath();
  if (ex === 'happy' || ex === 'excited') {
    ctx.arc(0, ey + s*4, s*5, 0.1, Math.PI - 0.1); // smile
  } else if (ex === 'sad') {
    ctx.arc(0, ey + s*10, s*5, Math.PI + 0.3, -0.3); // frown
  } else if (ex === 'surprised') {
    ctx.arc(0, ey + s*5, s*3, 0, Math.PI*2); // O mouth
  } else {
    ctx.moveTo(-s*4, ey + s*7); ctx.lineTo(s*4, ey + s*7); // straight
  }
  ctx.stroke();

  ctx.restore();
}

// ── BACKGROUND PAINTER ────────────────────────────────────────────────────────
const BG_PALETTES = {
  action:   { sky:['#0a0012','#1a0030'], ground:'#0d0020', accent:'#ff6600' },
  peaceful: { sky:['#87ceeb','#c8e6ff'], ground:'#2d5a1b', accent:'#ffffff' },
  sad:      { sky:['#1a1a2e','#2d2d44'], ground:'#1a1a2e', accent:'#4466aa' },
  tense:    { sky:['#1a0000','#2d0010'], ground:'#0d0010', accent:'#ff0000' },
  happy:    { sky:['#ff9f43','#ff6b6b'], ground:'#2ecc71', accent:'#ffd700' },
  dramatic: { sky:['#070720','#1a0a2e'], ground:'#07111f', accent:'#7c3aed' }
};

function drawBackground(ctx, W, H, mood, t) {
  const pal = BG_PALETTES[mood] || BG_PALETTES.dramatic;

  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H * 0.7);
  grad.addColorStop(0, pal.sky[0]);
  grad.addColorStop(1, pal.sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Parallax clouds / particles
  for (let i = 0; i < 5; i++) {
    const cx = ((i * W/4 + t * (20 + i*5)) % (W + 100)) - 50;
    const cy = H * 0.1 + i * H * 0.05;
    ctx.fillStyle = pal.accent + '22';
    ctx.beginPath(); ctx.ellipse(cx, cy, 60 + i*10, 20 + i*5, 0, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx+40, cy-10, 40, 15, 0, 0, Math.PI*2); ctx.fill();
  }

  // Ground
  ctx.fillStyle = pal.ground;
  ctx.fillRect(0, H * 0.72, W, H * 0.28);

  // Ground line
  ctx.strokeStyle = pal.accent + '44';
  ctx.lineWidth   = 1;
  ctx.beginPath(); ctx.moveTo(0, H*0.72); ctx.lineTo(W, H*0.72); ctx.stroke();

  // Mood-specific background elements
  if (mood === 'action' || mood === 'dramatic') {
    // Speed lines
    for (let i = 0; i < 8; i++) {
      const angle  = (i/8)*Math.PI*2 + t*0.5;
      const startR = W*0.3;
      const endR   = W*0.8;
      ctx.strokeStyle = pal.accent + '18';
      ctx.lineWidth   = 1 + i%3;
      ctx.beginPath();
      ctx.moveTo(W/2 + Math.cos(angle)*startR, H*0.4 + Math.sin(angle)*startR*0.5);
      ctx.lineTo(W/2 + Math.cos(angle)*endR,   H*0.4 + Math.sin(angle)*endR*0.5);
      ctx.stroke();
    }
  }

  if (mood === 'peaceful' || mood === 'happy') {
    // Floating petals
    for (let i = 0; i < 12; i++) {
      const px = ((i * W/8 + t * (10+i*3)) % (W+40)) - 20;
      const py = H*0.1 + ((t*(5+i*2) + i*H/8) % (H*0.6));
      ctx.fillStyle = '#ffb7c5aa';
      ctx.beginPath(); ctx.ellipse(px, py, 6, 3, Math.sin(t+i), 0, Math.PI*2); ctx.fill();
    }
  }
}

// ── SPEECH BUBBLE ─────────────────────────────────────────────────────────────
function drawSpeechBubble(ctx, x, y, text, maxWidth) {
  if (!text) return;
  ctx.save();
  ctx.font       = 'bold 11px system-ui, sans-serif';
  ctx.textAlign  = 'left';
  const lines    = [];
  const words    = text.split(' ');
  let   line     = '';
  const lh       = 14;

  words.forEach(w => {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > (maxWidth||150)) { lines.push(line); line = w; }
    else line = test;
  });
  if (line) lines.push(line);

  const bw = Math.min(maxWidth||150, Math.max(...lines.map(l=>ctx.measureText(l).width)) + 16);
  const bh = lines.length * lh + 12;
  const bx = x - bw/2;
  const by = y - bh - 20;

  // Bubble body
  ctx.fillStyle   = 'rgba(255,255,255,0.95)';
  ctx.strokeStyle = '#1e1b4b';
  ctx.lineWidth   = 1.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 8);
  ctx.fill(); ctx.stroke();

  // Tail
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.moveTo(x-6, by+bh); ctx.lineTo(x+6, by+bh); ctx.lineTo(x, by+bh+10); ctx.fill();
  ctx.strokeStyle = '#1e1b4b';
  ctx.beginPath(); ctx.moveTo(x-6, by+bh); ctx.lineTo(x, by+bh+10); ctx.lineTo(x+6, by+bh); ctx.stroke();

  // Text
  ctx.fillStyle  = '#1e1b4b';
  lines.forEach((l, i) => ctx.fillText(l, bx+8, by+16+i*lh));
  ctx.restore();
}

// ── LIVE PREVIEW ENGINE ───────────────────────────────────────────────────────
const LivePreview = {

  _canvas:   null,
  _ctx:      null,
  _rafId:    null,
  _t:        0,
  _scene:    null,
  _charIdx:  0,
  _dialogue: null,
  _dialogueT:0,
  _chars:    [],

  // Attach to a <canvas> element
  attach(canvasEl) {
    LivePreview._canvas = canvasEl;
    LivePreview._ctx    = canvasEl.getContext('2d');
    LivePreview.start();
  },

  // Set the current scene data to display
  setScene(scene, characters) {
    LivePreview._scene  = scene;
    LivePreview._chars  = characters || [];
    LivePreview._charIdx = 0;
    LivePreview._dialogueT = 0;
  },

  // Show dialogue line
  showDialogue(charName, text, durationMs) {
    LivePreview._dialogue = { name: charName, text, until: Date.now() + (durationMs||3000) };
  },

  // Animate the loading state (before episode starts)
  setLoading(message) {
    LivePreview._scene = { mood:'dramatic', loading: true, message: message||'Generating...' };
  },

  start() {
    if (LivePreview._rafId) cancelAnimationFrame(LivePreview._rafId);
    const loop = () => {
      LivePreview._tick();
      LivePreview._rafId = requestAnimationFrame(loop);
    };
    LivePreview._rafId = requestAnimationFrame(loop);
  },

  stop() {
    if (LivePreview._rafId) { cancelAnimationFrame(LivePreview._rafId); LivePreview._rafId = null; }
  },

  _tick() {
    const canvas = LivePreview._canvas;
    if (!canvas) return;
    const ctx = LivePreview._ctx;
    const W   = canvas.width;
    const H   = canvas.height;
    const dt  = 0.016;
    LivePreview._t += dt;
    const t = LivePreview._t;

    // Background
    const mood = LivePreview._scene?.mood || 'dramatic';
    drawBackground(ctx, W, H, mood, t);

    // Loading state
    if (LivePreview._scene?.loading) {
      ctx.fillStyle   = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle   = '#a78bfa';
      ctx.font        = 'bold 14px system-ui, sans-serif';
      ctx.textAlign   = 'center';
      ctx.fillText('⏳ ' + (LivePreview._scene.message||''), W/2, H/2 - 10);
      // Spinning indicator
      ctx.strokeStyle = '#7c3aed';
      ctx.lineWidth   = 3;
      ctx.beginPath();
      ctx.arc(W/2, H/2 + 20, 12, t*3, t*3 + Math.PI*1.5);
      ctx.stroke();
      return;
    }

    // Characters — place up to 3 on screen
    const chars = LivePreview._chars.slice(0, 3);
    const positions = chars.length === 1 ? [W/2]
                    : chars.length === 2 ? [W*0.3, W*0.7]
                    : [W*0.2, W/2, W*0.8];

    chars.forEach((ch, i) => {
      const ex = LivePreview._scene?.expression || ch.expression || 'neutral';
      const isActive = (LivePreview._dialogue?.name === ch.name);
      const col = ['#a78bfa','#34d399','#fbbf24','#f87171'][i % 4];
      const anim = isActive ? t : t * 0.3; // Active chars walk faster
      drawCharacter(ctx, positions[i], H * 0.72, isActive ? 1 : 0.85, anim, ex, col);

      // Name label
      ctx.fillStyle  = 'rgba(0,0,0,0.6)';
      ctx.fillRect(positions[i]-25, H*0.72+10, 50, 14);
      ctx.fillStyle  = col;
      ctx.font       = 'bold 9px system-ui, sans-serif';
      ctx.textAlign  = 'center';
      ctx.fillText(ch.name||'Character', positions[i], H*0.72+21);
    });

    // Speech bubble for current dialogue
    if (LivePreview._dialogue && Date.now() < LivePreview._dialogue.until) {
      const speakerIdx = chars.findIndex(c => c.name === LivePreview._dialogue.name);
      const sx = speakerIdx >= 0 ? positions[speakerIdx] : W/2;
      drawSpeechBubble(ctx, sx, H * 0.65, LivePreview._dialogue.text, 180);
    } else {
      LivePreview._dialogue = null;
    }

    // Scene title overlay (first 2 seconds of new scene)
    if (LivePreview._scene?.title) {
      const fadeIn = Math.min(1, t * 2);
      ctx.fillStyle = `rgba(0,0,0,${0.5 * fadeIn})`;
      ctx.fillRect(0, H*0.05, W, 28);
      ctx.fillStyle = `rgba(255,255,255,${fadeIn})`;
      ctx.font      = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(LivePreview._scene.title, W/2, H*0.05 + 18);
    }

    // HUD — episode info bottom bar
    if (LivePreview._scene && !LivePreview._scene.loading) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, H-24, W, 24);
      ctx.fillStyle = '#94a3b8';
      ctx.font      = '9px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`🎌 ${LivePreview._scene.seriesTitle||'AI Anime Studio'} · Scene ${LivePreview._scene.sceneNum||'—'} · ${mood}`, 8, H-8);
    }
  },

  // Build the preview canvas panel
  buildHTML() {
    return `<div class="card" style="padding:10px">
      <div style="font-weight:700;font-size:13px;margin-bottom:8px">🎬 Live Preview — V5.62</div>
      <div style="position:relative;aspect-ratio:16/9;background:#000;border-radius:14px;overflow:hidden">
        <canvas id="livePreviewCanvas" width="480" height="270"
          style="width:100%;height:100%;display:block"></canvas>
      </div>
      <div class="row" style="margin-top:8px;gap:6px">
        <button class="btn small" onclick="LivePreview._testMood('action')"  style="flex:1;font-size:10px">⚡ Action</button>
        <button class="btn small" onclick="LivePreview._testMood('peaceful')" style="flex:1;font-size:10px">🌸 Peaceful</button>
        <button class="btn small" onclick="LivePreview._testMood('sad')"     style="flex:1;font-size:10px">😢 Sad</button>
        <button class="btn small" onclick="LivePreview._testMood('happy')"   style="flex:1;font-size:10px">😄 Happy</button>
        <button class="btn small" onclick="LivePreview._testMood('tense')"   style="flex:1;font-size:10px">😈 Tense</button>
      </div>
    </div>`;
  },

  _testMood(mood) {
    const expressions = { action:'angry', peaceful:'happy', sad:'sad', happy:'excited', tense:'tense', dramatic:'neutral' };
    LivePreview.setScene(
      { mood, title: mood.charAt(0).toUpperCase()+mood.slice(1)+' Scene', sceneNum:'Demo', seriesTitle:'AI Anime Studio' },
      [{ name:'Hero' }, { name:'Rival' }]
    );
    LivePreview.showDialogue('Hero', mood === 'action' ? "I won't lose!" : mood === 'peaceful' ? "What a beautiful day..." : mood === 'sad' ? "Why did it have to end this way?" : "Let's go!", 3000);
  },

  // Wire into episode engine — called when each scene starts rendering
  onSceneStart(scene, episodeResult) {
    const chars = Object.keys(episodeResult?.seriesMemory?.characters||{}).map(name => ({ name }));
    LivePreview.setScene({
      mood:        scene.mood || 'dramatic',
      title:       scene.location || scene.title || '',
      sceneNum:    scene.index,
      seriesTitle: episodeResult?.seriesTitle || ''
    }, chars);
    if (scene.dialogue?.[0]) {
      LivePreview.showDialogue(scene.dialogue[0].character, scene.dialogue[0].text, 4000);
    }
    if (window.MusicEngine) MusicEngine.crossfadeTo(scene.mood, 4);
  }
};

// Auto-attach when DOM is ready
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('livePreviewCanvas');
    if (canvas) LivePreview.attach(canvas);
  });
  // Also try immediately in case DOM is already ready
  setTimeout(() => {
    const canvas = document.getElementById('livePreviewCanvas');
    if (canvas && !LivePreview._canvas) LivePreview.attach(canvas);
  }, 500);
}

if (typeof module !== 'undefined') module.exports = LivePreview;
root.LivePreview = LivePreview;

})(typeof window !== 'undefined' ? window : global);
