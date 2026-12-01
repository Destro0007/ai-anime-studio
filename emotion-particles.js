/* AI Anime Studio V5.57 — Emotion Particle Effects
   Classic anime visual language auto-applied from scene/dialogue emotion.
   All Canvas 2D — sweat drops, hearts, sparkles, speed lines, dark aura, etc. */

(function(root) {
'use strict';

// Particle pool for performance
class Particle {
  constructor(x, y, type) {
    this.x    = x; this.y = y; this.type = type;
    this.life = 1.0; this.reset();
  }
  reset() {
    this.vx   = (Math.random()-0.5)*2;
    this.vy   = -1 - Math.random()*2;
    this.life = 1.0;
    this.size = 6 + Math.random()*10;
    this.rot  = Math.random()*Math.PI*2;
    this.rotV = (Math.random()-0.5)*0.1;
  }
  update(dt) {
    this.x    += this.vx * dt * 60;
    this.y    += this.vy * dt * 60;
    this.vy   += 0.04 * dt * 60; // gravity
    this.life -= 0.016 * dt * 60;
    this.rot  += this.rotV;
  }
}

// ── EFFECT RENDERERS ─────────────────────────────────────────────────────
const FX = {

  // 💧 Sweat drop (nervousness, embarrassment, comedy)
  sweatDrop(ctx, x, y, t) {
    const a   = Math.min(1, t * 4) * Math.max(0, 1 - (t-0.7)/0.3);
    const bob = Math.sin(t * 20) * 3;
    ctx.save(); ctx.globalAlpha = a;
    // Teardrop shape
    ctx.fillStyle = '#93c5fd';
    ctx.beginPath();
    ctx.arc(x, y+8+bob, 10, 0, Math.PI*2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x-5, y+8+bob);
    ctx.quadraticCurveTo(x, y-8+bob, x+5, y+8+bob);
    ctx.fill();
    // Shine
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x-3, y+4+bob, 2.5, 0, Math.PI*2); ctx.fill();
    ctx.restore();
  },

  // ❤️ Hearts (romance, love, affection)
  hearts(ctx, x, y, t, particles) {
    particles.forEach(p => {
      if (p.life <= 0) return;
      const a = p.life;
      ctx.save(); ctx.globalAlpha = a;
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = `hsl(${340 + Math.random()*20},90%,65%)`;
      const s = p.size * 0.5;
      ctx.beginPath();
      ctx.moveTo(0, s*0.4);
      ctx.bezierCurveTo(-s, -s*0.2, -s*1.5, s*0.6, 0, s*1.5);
      ctx.bezierCurveTo(s*1.5, s*0.6, s, -s*0.2, 0, s*0.4);
      ctx.fill();
      ctx.restore();
    });
  },

  // ✨ Sparkles (magic, power, excitement)
  sparkles(ctx, x, y, t, particles) {
    particles.forEach(p => {
      if (p.life <= 0) return;
      ctx.save();
      ctx.globalAlpha   = p.life;
      ctx.strokeStyle   = `hsl(${50+Math.random()*60},100%,80%)`;
      ctx.lineWidth     = 2;
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      const s = p.size;
      // 4-point star
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-s); ctx.stroke();
        ctx.rotate(Math.PI/2);
      }
      // Diagonal arms (smaller)
      ctx.rotate(Math.PI/4);
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-s*0.6); ctx.stroke();
        ctx.rotate(Math.PI/2);
      }
      ctx.restore();
    });
  },

  // 💨 Speed lines (shock, surprise, impact)
  speedLines(ctx, cx, cy, t, W, H) {
    const alpha = Math.min(1, t*5) * Math.max(0, 1-(t-0.5)/0.5);
    ctx.save(); ctx.globalAlpha = alpha * 0.7;
    ctx.strokeStyle = '#fff';
    for (let i = 0; i < 24; i++) {
      const angle  = (i/24)*Math.PI*2;
      const inner  = 30 + Math.random()*20;
      const outer  = 150 + Math.random()*100;
      ctx.lineWidth = 1 + Math.random()*3;
      ctx.globalAlpha = alpha * (0.3+Math.random()*0.5);
      ctx.beginPath();
      ctx.moveTo(cx+Math.cos(angle)*inner, cy+Math.sin(angle)*inner);
      ctx.lineTo(cx+Math.cos(angle)*outer, cy+Math.sin(angle)*outer);
      ctx.stroke();
    }
    ctx.restore();
  },

  // 🌑 Dark aura (villain, anger, power)
  darkAura(ctx, x, y, t, W, H) {
    const alpha = (Math.sin(t*8)*0.3+0.7) * Math.min(1,t*3);
    const r     = 60 + Math.sin(t*12)*15;
    ctx.save();
    // Pulsing dark glow around character
    const grad = ctx.createRadialGradient(x,y,0,x,y,r*2);
    grad.addColorStop(0, `rgba(60,0,80,0)`);
    grad.addColorStop(0.4, `rgba(60,0,80,${alpha*0.4})`);
    grad.addColorStop(1, `rgba(0,0,0,${alpha*0.7})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0,0,W,H);
    // Jagged dark spikes
    ctx.fillStyle = `rgba(80,0,100,${alpha*0.5})`;
    for (let i = 0; i < 8; i++) {
      const angle = (i/8)*Math.PI*2 + t*2;
      const len   = r + Math.sin(t*15+i)*20;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x+Math.cos(angle-0.2)*len*0.6, y+Math.sin(angle-0.2)*len*0.6);
      ctx.lineTo(x+Math.cos(angle)*len, y+Math.sin(angle)*len);
      ctx.lineTo(x+Math.cos(angle+0.2)*len*0.6, y+Math.sin(angle+0.2)*len*0.6);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  },

  // 🌸 Flower petals (happy, peaceful, gentle)
  petals(ctx, x, y, t, particles) {
    particles.forEach(p => {
      if (p.life <= 0) return;
      ctx.save();
      ctx.globalAlpha = p.life * 0.9;
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = `hsl(${310+Math.random()*40},80%,80%)`;
      ctx.beginPath();
      ctx.ellipse(0, -p.size*0.4, p.size*0.3, p.size*0.6, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.restore();
    });
  },

  // 😤 Anger vein (rage, frustration)
  angerVein(ctx, x, y, t) {
    const a   = Math.min(1, t*5) * Math.max(0, 1-(t-0.6)/0.4);
    const pls = Math.sin(t*20)*0.15 + 1; // pulsing scale
    ctx.save(); ctx.globalAlpha = a;
    ctx.translate(x, y); ctx.scale(pls, pls);
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    // Classic anime anger symbol (crossed veins)
    ctx.beginPath(); ctx.moveTo(-15,-8); ctx.lineTo(-5,8); ctx.lineTo(5,-8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5,-8); ctx.lineTo(15,8); ctx.stroke();
    ctx.restore();
  },

  // 💫 Dizzy stars (knocked out, confused)
  dizzyStars(ctx, x, y, t) {
    const a   = Math.min(1, t*4);
    const orb = t * Math.PI * 4; // orbit speed
    ctx.save(); ctx.globalAlpha = a;
    for (let i = 0; i < 3; i++) {
      const angle = orb + (i/3)*Math.PI*2;
      const ox    = x + Math.cos(angle) * 20;
      const oy    = y - 20 + Math.sin(angle) * 8;
      ctx.fillStyle = '#fbbf24';
      ctx.font      = '14px serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', ox, oy);
    }
    ctx.restore();
  }
};

// ── EMOTION → EFFECT MAP ──────────────────────────────────────────────────
const EMOTION_FX = {
  nervous:    'sweatDrop',
  embarrassed:'sweatDrop',
  confused:   'sweatDrop',
  comedy:     'sweatDrop',
  love:       'hearts',
  romantic:   'hearts',
  happy:      'sparkles',
  excited:    'sparkles',
  magic:      'sparkles',
  power:      'sparkles',
  surprised:  'speedLines',
  shocked:    'speedLines',
  impact:     'speedLines',
  villain:    'darkAura',
  evil:       'darkAura',
  dark:       'darkAura',
  angry:      'angerVein',
  rage:       'angerVein',
  peaceful:   'petals',
  sad:        'petals',
  knocked:    'dizzyStars',
  dizzy:      'dizzyStars'
};

const EmotionParticles = {

  effects: FX,
  emotionMap: EMOTION_FX,

  // Map emotion/mood string to effect name
  detect(text) {
    if (!text) return null;
    const t = text.toLowerCase();
    for (const [keyword, fx] of Object.entries(EMOTION_FX)) {
      if (t.includes(keyword)) return fx;
    }
    return null;
  },

  // Create a live particle system for an effect
  // Returns { update(dt), draw(ctx,W,H), active }
  create(effectName, x, y, W, H) {
    const particles = [];
    let   t         = 0;
    let   spawnTimer= 0;

    // Spawn initial particles
    function spawnParticle() {
      const p = new Particle(
        x + (Math.random()-0.5)*40,
        y + (Math.random()-0.5)*40,
        effectName
      );
      particles.push(p);
    }
    for (let i = 0; i < 12; i++) spawnParticle();

    return {
      active: true,
      t,
      update(dt) {
        t += dt;
        this.t = t;
        spawnTimer += dt;
        // Respawn every 0.15s for continuous effects
        if (spawnTimer > 0.15 && t < 2) {
          spawnParticle();
          spawnTimer = 0;
        }
        particles.forEach(p => p.update(dt));
        // Deactivate after 2.5 seconds
        if (t > 2.5) this.active = false;
      },
      draw(ctx) {
        const ef = FX[effectName];
        if (!ef) return;
        // Single-point effects
        if (effectName === 'sweatDrop')  FX.sweatDrop(ctx, x, y-60, t);
        else if (effectName === 'angerVein') FX.angerVein(ctx, x, y-80, t);
        else if (effectName === 'dizzyStars') FX.dizzyStars(ctx, x, y-80, t);
        else if (effectName === 'speedLines') FX.speedLines(ctx, x, y, t, W, H);
        else if (effectName === 'darkAura')   FX.darkAura(ctx, x, y, t, W, H);
        // Particle-based effects
        else if (effectName === 'hearts')   FX.hearts(ctx, x, y, t, particles);
        else if (effectName === 'sparkles') FX.sparkles(ctx, x, y, t, particles);
        else if (effectName === 'petals')   FX.petals(ctx, x, y, t, particles);
      }
    };
  },

  // Auto-create effect from emotion string at character position
  autoCreate(emotion, charX, charY, W, H) {
    const fxName = EmotionParticles.detect(emotion);
    if (!fxName) return null;
    return EmotionParticles.create(fxName, charX, charY, W, H);
  }
};

if (typeof module !== 'undefined') module.exports = EmotionParticles;
root.EmotionParticles = EmotionParticles;

})(typeof window !== 'undefined' ? window : global);
