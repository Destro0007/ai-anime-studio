/* AI Anime Studio V5.80 — Weather Canvas System
   Turns 1 background image into 12 weather/time variants using only Canvas API.
   Zero API calls. All effects are pure canvas draw operations.
*/
'use strict';

window.WeatherCanvas = (() => {

  /* ── Particle pools ──────────────────────────────────────────────────────── */
  function makeParticles(count, init) {
    return Array.from({ length: count }, init);
  }

  /* ── Color overlay helper ────────────────────────────────────────────────── */
  function overlay(ctx, w, h, r, g, b, a) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function tintOverlay(ctx, w, h, color, alpha, mode='source-atop') {
    ctx.save();
    ctx.globalCompositeOperation = mode;
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  /* ── Draw background image with time-of-day grade ───────────────────────── */
  function drawBG(ctx, img, w, h, timeOfDay) {
    if (img && img.complete && img.naturalWidth) {
      ctx.drawImage(img, 0, 0, w, h);
    } else {
      // Fallback gradient BG
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      const palettes = {
        day:   ['#87ceeb','#e0f0ff'],
        night: ['#0a0a2a','#1a1a4a'],
        dawn:  ['#ff9966','#ff5e62'],
        dusk:  ['#fc5c7d','#6a3093'],
      };
      const p = palettes[timeOfDay] || palettes.day;
      grad.addColorStop(0, p[0]);
      grad.addColorStop(1, p[1]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Time-of-day color grade
    if (timeOfDay === 'night') {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = 'rgba(10,10,50,0.65)';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      drawStars(ctx, w, h, 120);
    } else if (timeOfDay === 'dawn') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const grad = ctx.createLinearGradient(0, h, 0, 0);
      grad.addColorStop(0, 'rgba(255,160,80,0.45)');
      grad.addColorStop(1, 'rgba(255,100,50,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    } else if (timeOfDay === 'dusk') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const grad = ctx.createLinearGradient(0, h, 0, 0);
      grad.addColorStop(0, 'rgba(255,100,50,0.5)');
      grad.addColorStop(0.5, 'rgba(200,50,150,0.2)');
      grad.addColorStop(1, 'rgba(80,0,120,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  /* ── Stars ───────────────────────────────────────────────────────────────── */
  function drawStars(ctx, w, h, count) {
    ctx.save();
    for (let i = 0; i < count; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h * 0.6;
      const r = Math.random() * 1.5 + 0.3;
      const a = Math.random() * 0.6 + 0.4;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.fill();
    }
    ctx.restore();
  }

  /* ── Rain ────────────────────────────────────────────────────────────────── */
  class RainSystem {
    constructor(w, h, intensity = 0.5) {
      this.w = w; this.h = h;
      const count = Math.floor(120 * intensity);
      this.drops = makeParticles(count, () => ({
        x: Math.random() * w, y: Math.random() * h,
        spd: 8 + Math.random() * 6, len: 12 + Math.random() * 10,
        a: 0.3 + Math.random() * 0.4
      }));
      // Puddle ripples
      this.ripples = makeParticles(8, () => ({ x: Math.random() * w, y: h * 0.85 + Math.random() * h * 0.1, r: 0, maxR: 20 + Math.random() * 20, life: Math.random() }));
    }
    draw(ctx) {
      ctx.save();
      ctx.strokeStyle = 'rgba(180,220,255,0.6)';
      ctx.lineWidth = 1;
      for (const d of this.drops) {
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 2, d.y + d.len);
        ctx.globalAlpha = d.a;
        ctx.stroke();
        d.y += d.spd;
        d.x -= 1.5;
        if (d.y > this.h) { d.y = -d.len; d.x = Math.random() * this.w; }
      }
      // Ripples
      ctx.globalAlpha = 1;
      for (const rip of this.ripples) {
        rip.life += 0.02;
        if (rip.life >= 1) { rip.life = 0; rip.r = 0; rip.x = Math.random() * this.w; }
        rip.r = rip.life * rip.maxR;
        ctx.beginPath();
        ctx.ellipse(rip.x, rip.y, rip.r, rip.r * 0.3, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(180,220,255,${(1-rip.life)*0.4})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /* ── Snow ────────────────────────────────────────────────────────────────── */
  class SnowSystem {
    constructor(w, h) {
      this.w = w; this.h = h;
      this.flakes = makeParticles(80, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: 1.5 + Math.random() * 3,
        spd: 0.8 + Math.random() * 1.5,
        drift: (Math.random() - 0.5) * 0.5,
        a: 0.5 + Math.random() * 0.5
      }));
    }
    draw(ctx) {
      ctx.save();
      for (const f of this.flakes) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${f.a})`;
        ctx.fill();
        f.y += f.spd;
        f.x += f.drift + Math.sin(f.y * 0.02) * 0.3;
        if (f.y > this.h) { f.y = -f.r; f.x = Math.random() * this.w; }
      }
      ctx.restore();
    }
  }

  /* ── Sakura petals ───────────────────────────────────────────────────────── */
  class SakuraSystem {
    constructor(w, h) {
      this.w = w; this.h = h;
      this.petals = makeParticles(40, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: 4 + Math.random() * 4,
        spd: 0.5 + Math.random() * 1,
        drift: (Math.random() - 0.5) * 1.5,
        rot: Math.random() * Math.PI * 2,
        rotSpd: (Math.random() - 0.5) * 0.05,
        a: 0.6 + Math.random() * 0.4
      }));
    }
    draw(ctx) {
      ctx.save();
      for (const p of this.petals) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,182,193,${p.a})`;
        ctx.fill();
        ctx.restore();
        p.y += p.spd;
        p.x += p.drift + Math.sin(p.y * 0.03) * 0.5;
        p.rot += p.rotSpd;
        if (p.y > this.h) { p.y = -p.r; p.x = Math.random() * this.w; }
      }
      ctx.restore();
    }
  }

  /* ── Fog ─────────────────────────────────────────────────────────────────── */
  function drawFog(ctx, w, h, t) {
    ctx.save();
    const grad = ctx.createLinearGradient(0, h, 0, h * 0.4);
    const pulse = 0.25 + Math.sin(t * 0.0005) * 0.05;
    grad.addColorStop(0, `rgba(200,210,220,${pulse + 0.1})`);
    grad.addColorStop(0.5, `rgba(200,210,220,${pulse})`);
    grad.addColorStop(1, 'rgba(200,210,220,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  /* ── Lightning flash ─────────────────────────────────────────────────────── */
  function maybeFlash(ctx, w, h, t) {
    if (Math.random() < 0.003) {
      ctx.save();
      ctx.fillStyle = 'rgba(220,230,255,0.4)';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  /* ── Ash / ember fall ────────────────────────────────────────────────────── */
  class AshSystem {
    constructor(w, h) {
      this.w = w; this.h = h;
      this.particles = makeParticles(50, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: 1 + Math.random() * 2,
        spd: 0.3 + Math.random() * 0.8,
        a: 0.3 + Math.random() * 0.4,
        color: Math.random() > 0.5 ? '180,180,180' : '255,140,0'
      }));
    }
    draw(ctx) {
      ctx.save();
      for (const p of this.particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color},${p.a})`;
        ctx.fill();
        p.y -= p.spd;
        p.x += (Math.random() - 0.5) * 0.5;
        if (p.y < 0) { p.y = this.h; p.x = Math.random() * this.w; }
      }
      ctx.restore();
    }
  }

  /* ── Vignette ────────────────────────────────────────────────────────────── */
  function drawVignette(ctx, w, h, strength = 0.5) {
    ctx.save();
    const grad = ctx.createRadialGradient(w/2, h/2, h*0.3, w/2, h/2, h*0.85);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${strength})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  /* ── Color grade ─────────────────────────────────────────────────────────── */
  const COLOR_GRADES = {
    epic:      { tint:'rgba(255,200,80,0.12)',  mode:'screen',   vignette:0.3 },
    tense:     { tint:'rgba(0,30,80,0.3)',       mode:'multiply', vignette:0.5 },
    mysterious:{ tint:'rgba(80,0,120,0.2)',      mode:'multiply', vignette:0.45 },
    happy:     { tint:'rgba(255,220,100,0.12)',  mode:'screen',   vignette:0.15 },
    sad:       { tint:'rgba(60,80,120,0.3)',     mode:'multiply', vignette:0.55 },
    action:    { tint:'rgba(200,0,0,0.08)',      mode:'screen',   vignette:0.35 },
    romance:   { tint:'rgba(255,150,180,0.15)',  mode:'screen',   vignette:0.2  },
    horror:    { tint:'rgba(0,40,0,0.35)',       mode:'multiply', vignette:0.65 },
  };

  function applyColorGrade(ctx, w, h, mood) {
    const grade = COLOR_GRADES[mood] || COLOR_GRADES.epic;
    ctx.save();
    ctx.globalCompositeOperation = grade.mode;
    ctx.fillStyle = grade.tint;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    drawVignette(ctx, w, h, grade.vignette);
  }

  /* ── Main WeatherScene class ─────────────────────────────────────────────── */
  class WeatherScene {
    constructor(canvas, bgImage, weather, timeOfDay, mood) {
      this.canvas    = canvas;
      this.ctx       = canvas.getContext('2d');
      this.w         = canvas.width;
      this.h         = canvas.height;
      this.bgImage   = bgImage;
      this.weather   = weather   || 'clear';
      this.timeOfDay = timeOfDay || 'day';
      this.mood      = mood      || 'epic';
      this.t         = 0;
      this._buildSystems();
    }

    _buildSystems() {
      const { w, h, weather } = this;
      this.rain   = (weather === 'rain' || weather === 'storm') ? new RainSystem(w, h, weather === 'storm' ? 1.0 : 0.5) : null;
      this.snow   = weather === 'snow'   ? new SnowSystem(w, h)  : null;
      this.sakura = weather === 'sakura' ? new SakuraSystem(w, h): null;
      this.ash    = weather === 'ash'    ? new AshSystem(w, h)   : null;
    }

    drawFrame() {
      const { ctx, w, h } = this;
      this.t++;

      // 1. Background + time-of-day grade
      drawBG(ctx, this.bgImage, w, h, this.timeOfDay);

      // 2. Fog layer
      if (this.weather === 'fog' || this.weather === 'storm') drawFog(ctx, w, h, this.t);

      // 3. Weather particles
      if (this.rain)   this.rain.draw(ctx);
      if (this.snow)   this.snow.draw(ctx);
      if (this.sakura) this.sakura.draw(ctx);
      if (this.ash)    this.ash.draw(ctx);

      // 4. Lightning on storm
      if (this.weather === 'storm') maybeFlash(ctx, w, h, this.t);

      // 5. Color grade
      applyColorGrade(ctx, w, h, this.mood);
    }
  }

  /* ── Detect weather from scene setting string ────────────────────────────── */
  function detectFromSetting(setting) {
    const s = String(setting || '').toLowerCase();
    let weather = 'clear', timeOfDay = 'day';
    if (s.includes('rain') || s.includes('storm') || s.includes('thunder')) weather = 'rain';
    else if (s.includes('snow') || s.includes('blizzard') || s.includes('winter')) weather = 'snow';
    else if (s.includes('sakura') || s.includes('cherry blossom') || s.includes('spring')) weather = 'sakura';
    else if (s.includes('fog') || s.includes('mist')) weather = 'fog';
    else if (s.includes('ash') || s.includes('ember') || s.includes('ruin')) weather = 'ash';
    if (s.includes('night') || s.includes('midnight')) timeOfDay = 'night';
    else if (s.includes('dawn') || s.includes('sunrise')) timeOfDay = 'dawn';
    else if (s.includes('dusk') || s.includes('sunset') || s.includes('evening')) timeOfDay = 'dusk';
    return { weather, timeOfDay };
  }

  return { WeatherScene, detectFromSetting, applyColorGrade, drawVignette, drawStars };
})();
