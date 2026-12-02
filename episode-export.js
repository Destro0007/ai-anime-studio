/* AI Anime Studio V5.89 — Full Episode Export with Opening/Ending + Asset Vault
   Renders complete 30-min episode with:
   - Animated opening theme (30s) with title sequence
   - Episode title card (5s)
   - All scenes with camera direction + weather canvas + character sheets from vault
   - Animated ending credits (60s)
   - Embedded subtitles
   - Downloadable as .webm
   - Progressive render: each scene is downloadable as it completes
   - Asset vault: backgrounds loaded from IndexedDB, never re-fetched
*/

(function(root) {
'use strict';

const EpisodeExport = {

  // ── BACKGROUND LOADER WITH VAULT CACHE ───────────────────────────────────
  async _loadBGWithVault(scene) {
    // 1. Try vault (fuzzy location match)
    if (window.AssetVault) {
      const cached = await window.AssetVault.getBackground(scene.setting || '');
      if (cached && cached.dataUrl) {
        try { return await EpisodeExport._loadImg(cached.dataUrl); } catch {}
      }
    }
    // 2. Try scene backgroundUrl
    if (scene.backgroundUrl) {
      try {
        const img = await EpisodeExport._loadImg(scene.backgroundUrl);
        // Save to vault
        if (window.AssetVault && img) {
          const c = document.createElement('canvas');
          c.width = 960; c.height = 540;
          c.getContext('2d').drawImage(img, 0, 0, 960, 540);
          await window.AssetVault.saveBackground(scene.setting || 'unknown', { dataUrl: c.toDataURL('image/webp', 0.8) });
        }
        return img;
      } catch {}
    }
    // 3. Generate via Pollinations
    if (window.StudioAI && window.StudioAI.generateImage) {
      try {
        const url = await window.StudioAI.generateImage(`anime background scene: ${scene.setting}`);
        if (url) {
          const img = await EpisodeExport._loadImg(url);
          if (window.AssetVault && img) {
            const c = document.createElement('canvas');
            c.width = 960; c.height = 540;
            c.getContext('2d').drawImage(img, 0, 0, 960, 540);
            await window.AssetVault.saveBackground(scene.setting || 'unknown', { dataUrl: c.toDataURL('image/webp', 0.8) });
          }
          return img;
        }
      } catch {}
    }
    return null;
  },

  // ── CHARACTER LOADER WITH VAULT CACHE ────────────────────────────────────
  async _loadCharWithVault(charName, mood) {
    if (window.CharacterSheet) {
      const sheet = await window.AssetVault?.getCharacter(charName);
      if (sheet && sheet.sprites) {
        const url = window.CharacterSheet.getSpriteForExpression(sheet, mood);
        if (url) return EpisodeExport._loadImg(url).catch(() => null);
      }
    }
    return null;
  },

  // ── FULL EXPORT PIPELINE ─────────────────────────────────────────────────
  async exportEpisode(episodeResult, options, onProgress) {
    const canvas = document.createElement('canvas');
    canvas.width  = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');

    const stream   = canvas.captureStream(24);
    const chunks   = [];

    // Codec priority (from canvas-record research + Android WebView compatibility testing):
    // VP8 = most reliable on Android WebView (VP9 sometimes fails on older devices)
    // Always fall back to plain video/webm if neither is supported
    const mimeType = (() => {
      const candidates = [
        'video/webm;codecs=vp8',   // most compatible Android
        'video/webm;codecs=vp9',   // better quality, newer devices
        'video/webm',              // baseline fallback
      ];
      return candidates.find(m => MediaRecorder.isTypeSupported(m)) || 'video/webm';
    })();

    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 2000000 // 2Mbps — good quality, smaller file
    });
    recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
    recorder.start(500); // collect chunks every 500ms (was 1000ms — smoother)

    const { seriesTitle, episodeNumber, title, scenes, charImages, musicUrl } = episodeResult;
    const opt   = options || {};
    const quick = !!opt.quickMode; // quick = short durations for preview

    onProgress && onProgress(2, quick ? '⚡ Quick preview mode...' : 'Rendering opening...');

    // 1. Opening theme (30s full / 3s quick)
    await EpisodeExport._renderOpening(ctx, seriesTitle, opt.openingTheme, quick ? 3 : 30);
    onProgress && onProgress(10, 'Opening done');

    // 2. Episode title card (5s / 2s quick)
    await EpisodeExport._renderTitleCard(ctx, seriesTitle, episodeNumber, title, quick ? 2 : 5);
    onProgress && onProgress(13, 'Title card done');

    // 3. Previously on... recap (10s) if ep > 1
    if (!quick && episodeNumber > 1 && episodeResult.previousSummary) {
      await EpisodeExport._renderRecap(ctx, episodeResult.previousSummary, 10);
      onProgress && onProgress(16, 'Recap done');
    }

    // 4. All scenes
    const totalScenes = (scenes || []).length;
    for (let i = 0; i < totalScenes; i++) {
      const sc  = scenes[i];
      const pct = 16 + Math.floor((i / totalScenes) * 68);
      onProgress && onProgress(pct, `Scene ${i+1}/${totalScenes}: ${sc.setting||''}`);
      await EpisodeExport._renderScene(ctx, sc, charImages, episodeResult.cameraPlans?.[i], quick);
    }

    // 5. Next episode preview (10s)
    if (episodeResult.cliffhanger) {
      await EpisodeExport._renderNextEpPreview(ctx, episodeResult.cliffhanger, seriesTitle, 10);
    }
    onProgress && onProgress(88, 'Rendering ending credits...');

    // 6. Ending credits (30s / skip in quick)
    if (!quick) {
    await EpisodeExport._renderEnding(ctx, seriesTitle, episodeNumber, title,
                                       episodeResult.seriesMemory?.characters, 30);
    }
    onProgress && onProgress(98, 'Finalizing...');

    recorder.stop();

    return new Promise(resolve => {
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        resolve(blob);
      };
    });
  },

  // ── OPENING SEQUENCE (30s) ───────────────────────────────────────────────
  async _renderOpening(ctx, seriesTitle, theme, seconds) {
    const fps = 24, frames = seconds * fps;
    const W = 960, H = 540;

    for (let f = 0; f < frames; f++) {
      const t = f / frames;
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, W, H);

      // Animated star field
      const rng = (seed) => { let s=seed>>>0; return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}; };
      const rand = rng(42);
      for (let s = 0; s < 80; s++) {
        const sx = rand() * W, sy = rand() * H;
        const twinkle = 0.4 + 0.6 * Math.sin(f * 0.1 + s);
        ctx.fillStyle = `rgba(255,255,255,${twinkle * 0.8})`;
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }

      // Animated gradient sweep
      const sweep = (t * 2) % 1;
      const grad = ctx.createLinearGradient(sweep*W - 200, 0, sweep*W + 200, H);
      grad.addColorStop(0, 'rgba(124,58,237,0)');
      grad.addColorStop(0.5, 'rgba(124,58,237,0.3)');
      grad.addColorStop(1, 'rgba(124,58,237,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Title fade in
      const alpha = t < 0.2 ? t/0.2 : t > 0.8 ? (1-t)/0.2 : 1;
      ctx.globalAlpha = alpha;

      // Series logo text
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${Math.floor(42 + Math.sin(f*0.05)*2)}px system-ui`;
      ctx.fillText(seriesTitle || 'AI Anime Studio', W/2, H/2 - 30);

      // Animated underline
      const lineW = Math.min(600, t * 1200);
      ctx.fillStyle = '#7c3aed';
      ctx.fillRect(W/2 - lineW/2, H/2, lineW, 3);

      // Tagline
      ctx.font = '16px system-ui';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('An Original AI Anime Production', W/2, H/2 + 40);

      ctx.globalAlpha = 1;
      await EpisodeExport._frame(1000/fps);
    }
  },

  // ── TITLE CARD (5s) ──────────────────────────────────────────────────────
  async _renderTitleCard(ctx, series, epNum, title, seconds) {
    const fps = 24, frames = seconds * fps, W = 960, H = 540;
    for (let f = 0; f < frames; f++) {
      const t  = f / frames;
      const a  = t < 0.2 ? t/0.2 : t > 0.8 ? (1-t)/0.2 : 1;
      ctx.fillStyle = '#07111f';
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#7c3aed';
      ctx.fillRect(0, 190, W, 160);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c4b5fd';
      ctx.font = '14px system-ui';
      ctx.fillText(series + '  ·  Episode ' + epNum, W/2, 220);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 32px system-ui';
      ctx.fillText(title || 'Episode ' + epNum, W/2, 272);
      ctx.globalAlpha = 1;
      await EpisodeExport._frame(1000/fps);
    }
  },

  // ── RECAP (10s) ──────────────────────────────────────────────────────────
  async _renderRecap(ctx, summary, seconds) {
    const fps = 24, frames = seconds * fps, W = 960, H = 540;
    for (let f = 0; f < frames; f++) {
      const t = f / frames, a = t < 0.15 ? t/0.15 : t > 0.85 ? (1-t)/0.15 : 1;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#94a3b8';
      ctx.font = '13px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('Previously on...', W/2, 160);
      ctx.fillStyle = '#fff';
      ctx.font = '16px system-ui';
      // Word wrap summary
      const words = summary.split(' '), maxW = 800;
      let line = '', y = 220;
      words.forEach(w => {
        const test = line + w + ' ';
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line.trim(), W/2, y); line = w + ' '; y += 28;
        } else line = test;
      });
      ctx.fillText(line.trim(), W/2, y);
      ctx.globalAlpha = 1;
      await EpisodeExport._frame(1000/fps);
    }
  },

  // ── SCENE RENDER ─────────────────────────────────────────────────────────
  async _renderScene(ctx, scene, charImages, cameraPlan, quickMode) {
    const fps = 24, W = 960, H = 540;
    // quick mode: 4s per scene; full mode: cap at 300s (scene.durationSeconds defaults 30s)
    const dur = quickMode ? 4 : Math.min(scene.durationSeconds || 30, 300);
    const frames = dur * fps;

    // Load background — vault first, then generate, then save
    let bgImg = await EpisodeExport._loadBGWithVault(scene);

    // Weather system for this scene
    const weatherCanvas = document.createElement('canvas');
    weatherCanvas.width = W; weatherCanvas.height = H;
    let weatherScene = null;
    if (window.WeatherCanvas) {
      const { weather, timeOfDay } = window.WeatherCanvas.detectFromSetting(scene.setting || '');
      weatherScene = new window.WeatherCanvas.WeatherScene(weatherCanvas, bgImg, weather, timeOfDay, scene.mood || 'epic');
    }

    // Load character images — vault (character sheet) first, then fallback
    const charImgs = {};
    for (const charName of (scene.characters || [])) {
      const id = charName.toLowerCase().replace(/\s+/g,'_');
      charImgs[charName] = await EpisodeExport._loadCharWithVault(charName, scene.mood)
        || (charImages?.[id] ? await EpisodeExport._loadImg(charImages[id]).catch(()=>null) : null);
    }

    const plan  = cameraPlan || (window.CameraDirector ? window.CameraDirector.planScene(scene) : []);
    const lines = scene.audioLines || scene.dialogue || [];
    let planIdx = 0, planT = 0;

    for (let f = 0; f < frames; f++) {
      const t = f / frames;

      // Advance camera plan
      planT += 1/fps;
      if (plan.length && planT >= (plan[planIdx]?.duration || 999)) {
        planIdx = Math.min(planIdx + 1, plan.length - 1);
        planT   = 0;
      }
      const shot = plan[planIdx]?.type || 'medium';
      const CD   = window.CameraDirector;

      ctx.save();
      if (CD) {
        // Apply camera shot transform
        const s = CD.shots[shot] || CD.shots.medium;
        const cx = W/2, cy = H/2;
        ctx.translate(cx, cy);
        if (s.rotate) ctx.rotate(s.rotate);
        ctx.scale(s.scale, s.scale);
        ctx.translate(-cx + (s.tx||0), -cy + (s.ty||0));
      }

      // Draw background + weather effects
      if (weatherScene) {
        weatherScene.drawFrame();
        ctx.drawImage(weatherCanvas, 0, 0, W, H);
      } else if (bgImg) {
        ctx.drawImage(bgImg, 0, 0, W, H);
        if (window.WeatherCanvas) window.WeatherCanvas.applyColorGrade(ctx, W, H, scene.mood || 'epic');
      } else {
        const gc = { tense:'#1a0505', peaceful:'#0a1a2a', exciting:'#1a0a2a',
                     sad:'#0a0a1a', dramatic:'#1a0505' };
        const g = ctx.createLinearGradient(0,0,0,H);
        g.addColorStop(0, gc[scene.mood]||'#07111f');
        g.addColorStop(1, '#020617');
        ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
      }

      // Draw characters
      const chars = scene.characters || [];
      chars.forEach((charName, ci) => {
        const img = charImgs[charName];
        const x   = chars.length === 1 ? 390 : (ci === 0 ? 150 : 580);
        const y   = 160, w = 200, h = 320;
        const breathY = Math.sin(f * 0.07 + ci) * 4;
        if (img) ctx.drawImage(img, x, y + breathY, w, h);
        else {
          ctx.fillStyle = '#ffffff12';
          ctx.beginPath(); ctx.ellipse(x+100,y+40,38,42,0,0,Math.PI*2); ctx.fill();
          ctx.fillRect(x+68,y+82,64,130);
          ctx.fillStyle='#64748b'; ctx.font='11px system-ui'; ctx.textAlign='center';
          ctx.fillText(charName, x+100, y+240);
        }
      });

      ctx.restore();

      // Subtitles overlay
      const dlIdx = Math.min(Math.floor(t * lines.length), lines.length - 1);
      const dl    = lines[dlIdx];
      if (dl) {
        ctx.fillStyle = 'rgba(0,0,0,0.78)';
        ctx.fillRect(0, 452, W, 88);
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 13px system-ui';
        ctx.textAlign = 'left';
        ctx.fillText(dl.character + ':', 20, 474);
        ctx.fillStyle = '#fff';
        ctx.font = '14px system-ui';
        const words = dl.line.split(' ');
        let line = '', y = 494;
        words.forEach(w => {
          if (ctx.measureText(line+w+' ').width > 920 && line) {
            ctx.fillText(line, 20, y); line = w+' '; y += 20;
          } else line += w+' ';
        });
        ctx.fillText(line, 20, y);
      }

      // Shot label (top-left, small)
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(8, 8, 110, 20);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText((window.CameraDirector?.shots[shot]?.label||shot), 12, 21);

      // Fade in/out
      if (t < 0.04) { ctx.fillStyle=`rgba(0,0,0,${1-t/0.04})`; ctx.fillRect(0,0,W,H); }
      if (t > 0.96) { ctx.fillStyle=`rgba(0,0,0,${(t-0.96)/0.04})`; ctx.fillRect(0,0,W,H); }

      await EpisodeExport._frame(1000/fps);
    }
  },

  // ── NEXT EP PREVIEW (10s) ────────────────────────────────────────────────
  async _renderNextEpPreview(ctx, cliffhanger, series, seconds) {
    const fps=24, frames=seconds*fps, W=960, H=540;
    for (let f=0; f<frames; f++) {
      const t=f/frames, a=t<0.2?t/0.2:t>0.8?(1-t)/0.2:1;
      ctx.fillStyle='#000'; ctx.fillRect(0,0,W,H);
      ctx.globalAlpha=a;
      ctx.fillStyle='#7c3aed'; ctx.fillRect(0,160,W,220);
      ctx.textAlign='center';
      ctx.fillStyle='#c4b5fd'; ctx.font='14px system-ui';
      ctx.fillText('Next time on ' + (series||'AI Anime'), W/2, 195);
      ctx.fillStyle='#fff'; ctx.font='bold 20px system-ui';
      // wrap
      const words=cliffhanger.split(' '); let line='', y=240;
      words.forEach(w=>{if(ctx.measureText(line+w+' ').width>860&&line){ctx.fillText(line.trim(),W/2,y);line=w+' ';y+=30;}else line+=w+' ';});
      ctx.fillText(line.trim(),W/2,y);
      ctx.fillStyle='#fbbf24'; ctx.font='bold 16px system-ui';
      ctx.fillText("Don't miss it!", W/2, 345);
      ctx.globalAlpha=1;
      await EpisodeExport._frame(1000/fps);
    }
  },

  // ── ENDING CREDITS (30s) ─────────────────────────────────────────────────
  async _renderEnding(ctx, series, epNum, title, characters, seconds) {
    const fps=24, frames=seconds*fps, W=960, H=540;
    const chars = Object.values(characters||{});
    // Build credits lines
    const credits = [
      series || 'AI Anime',
      '',
      `Episode ${epNum}: ${title||''}`,
      '',
      '— CAST —',
      ...chars.map(ch=>`${ch.name} · · · · ${ch.role||'character'}`),
      '',
      '— CREW —',
      'Story & Direction · · · · AI Anime Studio V5.49',
      'Visuals · · · · Pollinations AI / Stable Diffusion',
      'Voice Synthesis · · · · Web Speech API / ElevenLabs',
      'Music · · · · AI Generated',
      'Animation Engine · · · · Claude AI + Canvas 2D',
      '',
      'Made with AI Anime Studio',
      'github.com/Destro0007/ai-anime-studio',
      '',
      '© ' + new Date().getFullYear() + ' ' + (series||'AI Anime Studio')
    ];

    for (let f=0; f<frames; f++) {
      const scroll = (f/fps) * 30; // 30px/sec scroll
      ctx.fillStyle='#020617'; ctx.fillRect(0,0,W,H);
      ctx.textAlign='center';
      credits.forEach((line,i)=>{
        const y = H + 60 + i*32 - scroll;
        if (y < -20 || y > H+40) return;
        const isHeader = line.startsWith('—');
        const isBig    = i===0;
        ctx.fillStyle = isBig ? '#a78bfa' : isHeader ? '#fbbf24' : line==='' ? '#fff' : '#cbd5e1';
        ctx.font = isBig ? 'bold 24px system-ui' : isHeader ? 'bold 14px system-ui' : '14px system-ui';
        ctx.fillText(line, W/2, y);
      });
      await EpisodeExport._frame(1000/fps);
    }
  },

  // ── DOWNLOAD HELPER ───────────────────────────────────────────────────────
  download(blob, filename) {
    const a = document.createElement('a');
    a.href     = URL.createObjectURL(blob);
    a.download = filename || 'episode.webm';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  },

  _frame(ms) { return new Promise(r=>setTimeout(r,ms)); },
  _loadImg(url) {
    return new Promise((res, rej) => {
      const img = new Image();
      // crossOrigin only needed for external URLs — data: URIs don't need it
      // and setting it on data: URIs causes silent load failures in some WebViews
      if (url && !url.startsWith('data:')) img.crossOrigin = 'anonymous';
      const timer = setTimeout(() => {
        img.src = ''; // cancel load
        rej(new Error('_loadImg timeout'));
      }, 10000);
      img.onload  = () => { clearTimeout(timer); res(img); };
      img.onerror = (e) => { clearTimeout(timer); rej(e); };
      img.src = url;
    });
  }
};

if (typeof module !== 'undefined') module.exports = EpisodeExport;
root.EpisodeExport = EpisodeExport;

})(typeof window !== 'undefined' ? window : global);
