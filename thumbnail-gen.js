/* AI Anime Studio V5.63 — Episode Thumbnail Generator
   Auto-creates cinematic YouTube-style thumbnails for each episode.
   Episode title, mood lighting, character silhouettes, dramatic composition.
   Pure Canvas 2D → PNG blob — zero cost, zero API. */

(function(root) {
'use strict';

// ── MOOD THEMES ───────────────────────────────────────────────────────────────
const THEMES = {
  action:   { bg:['#0d0020','#300060','#ff4400'], accent:'#ff6600', title:'#fff',   glow:'#ff4400' },
  dramatic: { bg:['#030014','#1a0030','#4c1d95'], accent:'#a78bfa', title:'#fff',   glow:'#7c3aed' },
  sad:      { bg:['#020617','#0f172a','#1e3a5f'], accent:'#60a5fa', title:'#bfdbfe', glow:'#3b82f6' },
  peaceful: { bg:['#0a3020','#064e3b','#065f46'], accent:'#34d399', title:'#ecfdf5', glow:'#10b981' },
  happy:    { bg:['#431407','#7c2d12','#f97316'], accent:'#fbbf24', title:'#fff7ed', glow:'#f59e0b' },
  tense:    { bg:['#030000','#1a0000','#450a0a'], accent:'#ef4444', title:'#fff',   glow:'#dc2626' },
  funny:    { bg:['#1c1917','#292524','#78350f'], accent:'#fcd34d', title:'#fef9c3', glow:'#f59e0b' },
  exciting: { bg:['#040714','#0c0a3e','#1d4ed8'], accent:'#38bdf8', title:'#fff',   glow:'#0ea5e9' }
};

// ── SILHOUETTE SHAPES ─────────────────────────────────────────────────────────
function drawHeroSilhouette(ctx, x, y, h, facing) {
  const scale = h / 80;
  const dir   = facing === 'right' ? 1 : -1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);

  // Dynamic battle pose: leaning forward, arm extended
  ctx.fillStyle = 'rgba(0,0,0,0.9)';
  // Legs
  ctx.beginPath(); ctx.moveTo(-8,0); ctx.lineTo(-18, 50); ctx.lineTo(-10, 50); ctx.lineTo(-2, 10); ctx.fill();
  ctx.beginPath(); ctx.moveTo(8,0);  ctx.lineTo(-2, 50);  ctx.lineTo(6, 50);  ctx.lineTo(14, 10);  ctx.fill();
  // Body
  ctx.beginPath(); ctx.moveTo(-15,-50); ctx.lineTo(15,-50); ctx.lineTo(10,0); ctx.lineTo(-10,0); ctx.closePath(); ctx.fill();
  // Extended arm
  ctx.beginPath(); ctx.moveTo(10,-30); ctx.lineTo(45,-10); ctx.lineTo(43,-2); ctx.lineTo(8,-22); ctx.fill();
  // Back arm
  ctx.beginPath(); ctx.moveTo(-10,-30); ctx.lineTo(-25,-15); ctx.lineTo(-23,-8); ctx.lineTo(-8,-23); ctx.fill();
  // Head
  ctx.beginPath(); ctx.arc(0, -65, 15, 0, Math.PI*2); ctx.fill();
  // Hair (spiky)
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(i*5-5, -72); ctx.lineTo(i*5, -90); ctx.lineTo(i*5+5, -72); ctx.fill();
  }
  // Cape/coat
  ctx.beginPath(); ctx.moveTo(-15,-20); ctx.lineTo(-35,20); ctx.lineTo(-10,20); ctx.lineTo(5,-10); ctx.fill();

  ctx.restore();
}

function drawVillainSilhouette(ctx, x, y, h) {
  const scale = h / 80;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  // Long robe
  ctx.beginPath(); ctx.moveTo(-20,-50); ctx.lineTo(20,-50); ctx.lineTo(30,20); ctx.lineTo(-30,20); ctx.closePath(); ctx.fill();
  // Wider robe bottom
  ctx.beginPath(); ctx.moveTo(-30,20); ctx.lineTo(30,20); ctx.lineTo(45,55); ctx.lineTo(-45,55); ctx.closePath(); ctx.fill();
  // Arms spread wide (menacing)
  ctx.beginPath(); ctx.moveTo(-20,-30); ctx.lineTo(-60,-10); ctx.lineTo(-58,0); ctx.lineTo(-18,-20); ctx.fill();
  ctx.beginPath(); ctx.moveTo(20,-30); ctx.lineTo(60,-10); ctx.lineTo(58,0); ctx.lineTo(18,-20); ctx.fill();
  // Head (larger, more imposing)
  ctx.beginPath(); ctx.arc(0,-68, 18, 0, Math.PI*2); ctx.fill();
  // Crown/horns
  ctx.beginPath(); ctx.moveTo(-15,-80); ctx.lineTo(-10,-105); ctx.lineTo(-5,-80); ctx.fill();
  ctx.beginPath(); ctx.moveTo(5,-80); ctx.lineTo(10,-105); ctx.lineTo(15,-80); ctx.fill();

  ctx.restore();
}

// ── THUMBNAIL GENERATOR ───────────────────────────────────────────────────────
const ThumbnailGen = {

  // Generate a thumbnail canvas for an episode result
  // Returns: canvas element (600×338 — 16:9 YouTube thumbnail size)
  generate(episodeResult) {
    const W = 600, H = 338;
    const canvas  = document.createElement('canvas');
    canvas.width  = W;
    canvas.height = H;
    const ctx     = canvas.getContext('2d');

    const mood   = episodeResult?.scenes?.[0]?.mood || 'dramatic';
    const theme  = THEMES[mood] || THEMES.dramatic;
    const title  = episodeResult?.title || 'Episode';
    const series = episodeResult?.seriesTitle || 'AI Anime Studio';
    const epNum  = episodeResult?.episodeNumber || 1;

    // ── Background gradient ──────────────────────────────────────────────────
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, theme.bg[0]);
    bgGrad.addColorStop(0.5, theme.bg[1]);
    bgGrad.addColorStop(1, theme.bg[2]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // ── Radial glow center ──────────────────────────────────────────────────
    const glow = ctx.createRadialGradient(W*0.65, H*0.5, 0, W*0.65, H*0.5, H*0.8);
    glow.addColorStop(0, theme.glow + '55');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // ── Speed lines (diagonal for drama) ────────────────────────────────────
    if (mood === 'action' || mood === 'dramatic' || mood === 'tense') {
      ctx.save();
      ctx.globalAlpha = 0.12;
      for (let i = 0; i < 20; i++) {
        const angle = -0.3 + (i/20)*0.6;
        const dist  = i * (W/20);
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth   = 1 + (i%3);
        ctx.beginPath();
        ctx.moveTo(dist, 0); ctx.lineTo(dist + Math.tan(angle)*H, H);
        ctx.stroke();
      }
      ctx.restore();
    }

    // ── Particle effects ─────────────────────────────────────────────────────
    if (mood === 'peaceful' || mood === 'happy') {
      for (let i = 0; i < 20; i++) {
        ctx.fillStyle = theme.accent + '44';
        const px = (i * 97) % W;
        const py = (i * 73) % H;
        ctx.beginPath(); ctx.arc(px, py, 2+i%4, 0, Math.PI*2); ctx.fill();
      }
    }

    // ── Character silhouettes ────────────────────────────────────────────────
    // Hero (right side, facing left)
    drawHeroSilhouette(ctx, W * 0.72, H * 0.88, H * 0.8, 'left');

    // Villain (smaller, in back — only for certain moods)
    if (mood === 'dramatic' || mood === 'tense' || mood === 'action') {
      ctx.save(); ctx.globalAlpha = 0.6;
      drawVillainSilhouette(ctx, W * 0.25, H * 0.78, H * 0.6);
      ctx.restore();
    }

    // ── Foreground glow under characters ────────────────────────────────────
    const footGlow = ctx.createLinearGradient(0, H*0.75, 0, H);
    footGlow.addColorStop(0, 'transparent');
    footGlow.addColorStop(1, theme.bg[0] + 'cc');
    ctx.fillStyle = footGlow;
    ctx.fillRect(0, H*0.75, W, H*0.25);

    // ── Episode number badge ─────────────────────────────────────────────────
    ctx.save();
    ctx.fillStyle   = theme.accent;
    ctx.font        = 'bold 11px system-ui, sans-serif';
    ctx.textAlign   = 'left';
    const badge     = `EP.${epNum}`;
    const badgeW    = ctx.measureText(badge).width + 16;
    ctx.fillStyle   = theme.glow + 'cc';
    ctx.beginPath(); ctx.roundRect(14, 14, badgeW, 24, 4); ctx.fill();
    ctx.fillStyle   = '#fff';
    ctx.fillText(badge, 22, 30);
    ctx.restore();

    // ── Series title (top left) ──────────────────────────────────────────────
    ctx.font      = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = theme.accent + 'cc';
    ctx.textAlign = 'left';
    ctx.fillText(series.toUpperCase(), 14 + ctx.measureText(`EP.${epNum}`).width + 32, 30);

    // ── Episode title (large, left side) ─────────────────────────────────────
    ctx.save();
    // Shadow / glow behind title
    const titleGrad = ctx.createLinearGradient(0, H*0.4, W*0.6, H*0.4);
    titleGrad.addColorStop(0, 'rgba(0,0,0,0.9)');
    titleGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = titleGrad;
    ctx.fillRect(0, H*0.4, W*0.65, H*0.45);

    ctx.fillStyle  = theme.title;
    ctx.textAlign  = 'left';
    ctx.textBaseline = 'top';

    // Word wrap the title across 2 lines max
    const titleWords = title.split(' ');
    const lines      = [];
    let   line       = '';
    ctx.font = `bold 32px system-ui, sans-serif`;
    titleWords.forEach(w => {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > W * 0.52) { lines.push(line); line = w; }
      else line = test;
    });
    if (line) lines.push(line);

    const fontSize = lines.length > 1 ? 26 : 32;
    ctx.font       = `bold ${fontSize}px system-ui, sans-serif`;
    ctx.shadowColor  = theme.glow;
    ctx.shadowBlur   = 15;

    const titleY = H * 0.48;
    lines.slice(0,2).forEach((l,i) => {
      ctx.fillText(l, 18, titleY + i*(fontSize+6));
    });
    ctx.restore();

    // ── Mood tag (bottom left) ───────────────────────────────────────────────
    ctx.font      = 'bold 10px system-ui, sans-serif';
    ctx.fillStyle = theme.accent + 'aa';
    ctx.textAlign = 'left';
    ctx.fillText('▶ ' + mood.toUpperCase() + ' EPISODE', 18, H - 14);

    // ── Vignette overlay ─────────────────────────────────────────────────────
    const vig = ctx.createRadialGradient(W/2, H/2, H*0.3, W/2, H/2, H*0.9);
    vig.addColorStop(0, 'transparent');
    vig.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    return canvas;
  },

  // Get as PNG blob
  async toBlob(episodeResult) {
    return new Promise(resolve => {
      const canvas = ThumbnailGen.generate(episodeResult);
      canvas.toBlob(resolve, 'image/png');
    });
  },

  // Get as data URL for <img> src
  toDataURL(episodeResult) {
    return ThumbnailGen.generate(episodeResult).toDataURL('image/png');
  },

  // Download the thumbnail
  download(episodeResult) {
    const canvas = ThumbnailGen.generate(episodeResult);
    const ep     = episodeResult;
    const name   = `${ep?.seriesTitle||'series'}_ep${ep?.episodeNumber||1}_thumb.png`.replace(/[^a-z0-9_.-]/gi,'_');
    const a      = document.createElement('a');
    a.href       = canvas.toDataURL('image/png');
    a.download   = name;
    a.click();
  },

  // Build the preview UI panel
  buildHTML(episodeResult) {
    if (!episodeResult) {
      return `<div class="card" style="padding:14px">
        <div style="font-weight:700;font-size:13px;margin-bottom:8px">🖼 Thumbnail Generator — V5.63</div>
        <div style="font-size:11px;color:#64748b">Generate an episode first — a thumbnail will be created automatically.</div>
      </div>`;
    }

    const dataUrl = ThumbnailGen.toDataURL(episodeResult);
    return `<div class="card" style="padding:14px">
      <div style="font-weight:700;font-size:13px;margin-bottom:8px">🖼 Episode Thumbnail — V5.63</div>
      <img src="${dataUrl}" style="width:100%;border-radius:12px;display:block;margin-bottom:10px" alt="Episode Thumbnail">
      <div style="display:flex;gap:6px">
        <button class="btn small" style="flex:1" onclick="ThumbnailGen.download(window._lastEpisodeResult)">⬇ Download PNG</button>
        <button class="btn small" style="flex:1;background:#334155" onclick="document.getElementById('thumbPanel').innerHTML=ThumbnailGen.buildHTML(window._lastEpisodeResult)">🔄 Regenerate</button>
      </div>
    </div>`;
  }
};

if (typeof module !== 'undefined') module.exports = ThumbnailGen;
root.ThumbnailGen = ThumbnailGen;

})(typeof window !== 'undefined' ? window : global);
