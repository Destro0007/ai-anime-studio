/* AI Anime Studio V5.67 — Auto Episode Engine
   Fixed: duplicate const epNum2, compact prompt, robust error handling */

(function(root) {
'use strict';

const EpisodeEngine = {

  // ── MAIN ENTRY POINT ─────────────────────────────────────────────────────
  async generateEpisode(options, callbacks) {
    const {
      seriesTitle,
      genre,
      setting,
      userHint,
      characters
    } = options || {};

    const cb = {
      onLog:        callbacks?.onLog        || (m => console.log(m)),
      onProgress:   callbacks?.onProgress   || (() => {}),
      onSceneReady: callbacks?.onSceneReady || (() => {}),
      onDone:       callbacks?.onDone       || (() => {}),
      onError:      callbacks?.onError      || (e => console.error(e))
    };

    const AI  = root.StudioAI;
    const Mem = root.SeriesMemory;
    if (!AI)  { cb.onError('StudioAI not loaded');    return; }
    if (!Mem) { cb.onError('SeriesMemory not loaded'); return; }

    // ── STEP 1: Init series ───────────────────────────────────────────────
    cb.onLog('📚 Loading series memory...');
    cb.onProgress(2);
    let db = Mem.getSeries();
    if (!db.title && seriesTitle) {
      db = Mem.init(seriesTitle, genre || 'anime adventure', setting || 'fantasy world', characters || []);
      cb.onLog(`✓ Series "${db.title}" initialized`);
    }
    const epNum = Mem.getEpisodeCount() + 1;
    cb.onLog(`🎬 Generating Episode ${epNum}...`);

    // ── STEP 2: Generate script ───────────────────────────────────────────
    cb.onLog('📝 Writing episode script...');
    cb.onProgress(5);

    const compactPrompt = `Write episode ${epNum} of anime "${db.title || seriesTitle || 'Anime Series'}".
Genre: ${db.genre || genre || 'action adventure'}. Setting: ${db.setting || setting || 'fantasy world'}.
${userHint ? 'Direction: ' + userHint : 'Continue story naturally, raise stakes.'}
Return ONLY valid JSON (no markdown, no explanation):
{"title":"Episode Title","oneLineSummary":"one sentence","cliffhanger":"hook ending","scenes":[{"id":"scene_1","setting":"place description","mood":"tense","characters":["CharName"],"dialogue":[{"character":"CharName","line":"What they say"}],"action":"What physically happens"}]}
Write 3-4 scenes. Keep dialogue short (1-2 lines each).`;

    let episodeData;
    try {
      let raw, provider;
      if (typeof AI.generateText === 'function') {
        const r = await AI.generateText(compactPrompt, cb.onLog);
        raw = r.text; provider = r.provider;
      } else {
        const r = await AI.generateScript(compactPrompt, cb.onLog);
        raw = JSON.stringify(r.data); provider = r.provider;
      }
      // Strip markdown code fences if present
      const clean = raw.replace(/```json\s*/gi,'').replace(/```\s*/g,'').trim();
      // Find the JSON object
      const start = clean.indexOf('{');
      const end   = clean.lastIndexOf('}');
      if (start === -1 || end === -1) throw new Error('No JSON in response');
      episodeData = JSON.parse(clean.slice(start, end + 1));
      cb.onLog(`✓ Script from ${provider}: "${episodeData.title}" — ${(episodeData.scenes||[]).length} scenes`);
    } catch(e) {
      cb.onError('Script generation failed: ' + e.message);
      return;
    }
    cb.onProgress(20);

    // ── STEP 3: Character art ─────────────────────────────────────────────
    cb.onLog('🎨 Generating character art...');
    const charImages = {};
    const allChars = db.characters || {};
    const charList = Object.values(allChars);
    for (let i = 0; i < charList.length; i++) {
      const ch = charList[i];
      if (ch.imageUrl) { charImages[ch.id] = ch.imageUrl; continue; }
      try {
        cb.onLog(`  Drawing ${ch.name}...`);
        const imgPrompt = `anime character, ${ch.description || ch.name}, expressive face, full body, clean background, studio ghibli style`;
        const { result } = await AI.generateImage(imgPrompt, cb.onLog);
        charImages[ch.id] = result;
        // updateCharacterImage exists — safe to call
        if (typeof Mem.updateCharacterImage === 'function') {
          Mem.updateCharacterImage(ch.id, result);
        }
        cb.onLog(`  ✓ ${ch.name}`);
      } catch(e) { cb.onLog(`  ⚠ ${ch.name} skipped: ${e.message}`); }
    }
    cb.onProgress(30);

    // ── STEP 4: Scenes (backgrounds + voices) ────────────────────────────
    cb.onLog('🏞 Generating scenes...');
    const scenes = episodeData.scenes || [];
    const processedScenes = [];

    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      cb.onLog(`  Scene ${i+1}/${scenes.length}: ${sc.setting || 'unknown'}`);
      cb.onProgress(30 + Math.floor((i / Math.max(scenes.length,1)) * 40));

      const psc = { ...sc, backgroundUrl: null, audioLines: [] };

      // Background image
      try {
        const bgPrompt = `anime background art, ${sc.setting || 'fantasy landscape'}, ${sc.mood || 'dramatic'} atmosphere, no characters, cinematic lighting`;
        const { result: bgUrl } = await AI.generateImage(bgPrompt, cb.onLog);
        psc.backgroundUrl = bgUrl;
      } catch(e) { cb.onLog(`    ⚠ Background skipped: ${e.message}`); }

      // Voice lines
      for (const dl of (sc.dialogue || [])) {
        try {
          const ch = Object.values(allChars).find(c => c.name === dl.character) || {};
          const voiceOpts = { ...(ch.voiceSettings || {}) };
          const { url, provider: vp } = await AI.generateVoice(dl.line, voiceOpts, cb.onLog);
          psc.audioLines.push({ ...dl, audioUrl: url, provider: vp });
        } catch(e) { psc.audioLines.push({ ...dl, audioUrl: null }); }
      }

      processedScenes.push(psc);
      cb.onSceneReady(psc, i + 1, scenes.length);
    }
    cb.onProgress(72);

    // ── STEP 5: Music ─────────────────────────────────────────────────────
    cb.onLog('🎵 Generating soundtrack...');
    let musicUrl = null;
    try {
      const moods = [...new Set(scenes.map(s => s.mood).filter(Boolean))];
      const { url } = await AI.generateMusic((moods[0] || 'dramatic') + ' anime', cb.onLog);
      musicUrl = url;
    } catch(e) { cb.onLog('  ⚠ Music skipped: ' + e.message); }
    cb.onProgress(78);

    // ── STEP 6: Save to memory ────────────────────────────────────────────
    cb.onLog('💾 Saving to series memory...');
    let savedEpNum = epNum;
    try {
      if (typeof Mem.recordEpisode === 'function') {
        savedEpNum = Mem.recordEpisode({
          title:             episodeData.title,
          oneLineSummary:    episodeData.oneLineSummary || '',
          summary:           episodeData.summary || episodeData.oneLineSummary || '',
          keyEvents:         episodeData.keyEvents || [],
          cliffhanger:       episodeData.cliffhanger || '',
          nextEpisodeHints:  episodeData.nextEpisodeHints || [],
          worldStateChanges: episodeData.worldStateChanges || {},
          newThreads:        episodeData.newThreads || [],
          resolvedThreads:   episodeData.resolvedThreads || [],
          characterUpdates:  episodeData.characterUpdates || []
        });
        cb.onLog(`✓ Episode ${savedEpNum} saved to memory`);
      }
    } catch(e) { cb.onLog('⚠ Memory save skipped: ' + e.message); }
    cb.onProgress(82);

    // ── STEP 7: Render video (best-effort) ───────────────────────────────
    cb.onLog('🎞 Rendering episode video...');
    let videoBlob = null;
    try {
      videoBlob = await EpisodeEngine.renderVideo(processedScenes, {
        musicUrl,
        charImages,
        title: episodeData.title,
        epNum: savedEpNum,
        seriesTitle: db.title || seriesTitle || '',
        onProgress: p => cb.onProgress(82 + Math.floor(p * 0.15))
      });
      cb.onLog('✓ Video rendered');
    } catch(e) { cb.onLog('⚠ Video render skipped: ' + e.message); }
    cb.onProgress(98);

    // ── STEP 8: Package result ────────────────────────────────────────────
    const result = {
      episodeNumber: savedEpNum,
      title:         episodeData.title,
      summary:       episodeData.summary || episodeData.oneLineSummary || '',
      cliffhanger:   episodeData.cliffhanger || '',
      nextHints:     episodeData.nextEpisodeHints || [],
      scenes:        processedScenes,
      charImages,
      musicUrl,
      videoBlob,
      videoUrl:      videoBlob ? URL.createObjectURL(videoBlob) : null,
      seriesMemory:  Mem.getSeries()
    };

    cb.onProgress(100);
    cb.onLog('✅ Episode complete!');
    cb.onDone(result);
    return result;
  },

  // ── VIDEO RENDERER ────────────────────────────────────────────────────────
  async renderVideo(scenes, opts) {
    const { musicUrl, charImages, title, epNum, seriesTitle, onProgress } = opts || {};

    const canvas = document.createElement('canvas');
    canvas.width  = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');

    const stream = canvas.captureStream(24);
    const chunks = [];

    if (musicUrl) {
      try {
        const audio = new Audio(musicUrl);
        audio.loop   = true;
        audio.volume = 0.3;
        const actx = new AudioContext();
        const src  = actx.createMediaElementSource(audio);
        const dest = actx.createMediaStreamDestination();
        src.connect(dest);
        dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
        audio.play().catch(() => {});
      } catch(e) {}
    }

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
                   ? 'video/webm;codecs=vp9' : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType });
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    recorder.start(1000);

    await EpisodeEngine._renderTitleCard(ctx, seriesTitle, `Episode ${epNum}: ${title}`, 3);

    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      onProgress && onProgress(i / scenes.length);
      // Use short duration per scene so render doesn't take forever
      await EpisodeEngine._renderScene(ctx, sc, charImages, 8);
    }

    await EpisodeEngine._renderEndCard(ctx, seriesTitle, epNum, 2);

    recorder.stop();
    return new Promise(resolve => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
    });
  },

  async _renderTitleCard(ctx, series, title, seconds) {
    const fps = 12, frames = seconds * fps; // lower fps for speed
    for (let f = 0; f < frames; f++) {
      const t = f / frames;
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, 960, 540);
      ctx.globalAlpha = Math.min(1, t * 4);
      ctx.fillStyle = '#7c3aed';
      ctx.fillRect(0, 210, 960, 120);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 28px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(series || 'AI Anime Studio', 480, 200);
      ctx.font = 'bold 32px system-ui';
      ctx.fillText(title || '', 480, 268);
      ctx.globalAlpha = 1;
      await EpisodeEngine._frame(1000 / fps);
    }
  },

  async _renderScene(ctx, sc, charImages, durationSeconds) {
    const fps = 12, frames = Math.floor(durationSeconds * fps);

    // Try to load background — but skip crossOrigin to avoid CORS issues
    let bgImg = null;
    if (sc.backgroundUrl) {
      bgImg = await new Promise(res => {
        const img = new Image();
        img.onload = () => res(img);
        img.onerror = () => res(null);
        // No crossOrigin — avoids CORS block on Pollinations
        img.src = sc.backgroundUrl;
      });
    }

    for (let f = 0; f < frames; f++) {
      const t = f / frames;

      if (bgImg) {
        ctx.drawImage(bgImg, 0, 0, 960, 540);
      } else {
        const moodColors = {
          tense:    ['#1a0505','#3d1515'],
          peaceful: ['#0a1a2a','#1a3a5a'],
          exciting: ['#1a0a2a','#3d1545'],
          sad:      ['#0a0a1a','#15152a'],
          funny:    ['#0a1a0a','#1a3a1a'],
          dramatic: ['#1a0505','#2a1010']
        };
        const [c1, c2] = moodColors[sc.mood] || ['#07111f','#0b1a2f'];
        const grad = ctx.createLinearGradient(0,0,0,540);
        grad.addColorStop(0, c1); grad.addColorStop(1, c2);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 960, 540);
      }

      // Character silhouettes (placeholder — real images often CORS-blocked)
      const chars = sc.characters || [];
      chars.forEach((charName, ci) => {
        const x = chars.length === 1 ? 400 : (ci === 0 ? 150 : 580);
        ctx.fillStyle = ci === 0 ? '#7c3aed88' : '#dc262688';
        ctx.beginPath(); ctx.ellipse(x+90, 200, 35, 42, 0, 0, Math.PI*2); ctx.fill();
        ctx.fillRect(x+60, 240, 60, 110);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(charName, x+90, 370);
      });

      // Dialogue subtitle
      const dlLines = sc.audioLines || sc.dialogue || [];
      if (dlLines.length) {
        const dl = dlLines[Math.min(Math.floor(t * dlLines.length), dlLines.length - 1)];
        if (dl) {
          ctx.fillStyle = 'rgba(0,0,0,0.78)';
          ctx.fillRect(0, 450, 960, 90);
          ctx.fillStyle = '#fbbf24';
          ctx.font = 'bold 13px system-ui';
          ctx.textAlign = 'left';
          ctx.fillText((dl.character || '') + ':', 20, 472);
          ctx.fillStyle = '#fff';
          ctx.font = '14px system-ui';
          const words = (dl.line || '').split(' ');
          let line = '', lineY = 494;
          words.forEach(word => {
            const test = line + word + ' ';
            if (ctx.measureText(test).width > 920 && line) {
              ctx.fillText(line, 20, lineY); line = word + ' '; lineY += 20;
            } else { line = test; }
          });
          ctx.fillText(line, 20, lineY);
        }
      }

      // Fade in/out
      if (t < 0.08) { ctx.fillStyle = `rgba(0,0,0,${1 - t/0.08})`; ctx.fillRect(0,0,960,540); }
      if (t > 0.92) { ctx.fillStyle = `rgba(0,0,0,${(t-0.92)/0.08})`; ctx.fillRect(0,0,960,540); }

      await EpisodeEngine._frame(1000 / fps);
    }
  },

  async _renderEndCard(ctx, series, epNum, seconds) {
    const fps = 12, frames = seconds * fps;
    for (let f = 0; f < frames; f++) {
      ctx.fillStyle = '#020617';
      ctx.fillRect(0,0,960,540);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 26px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('END OF EPISODE ' + epNum, 480, 240);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '18px system-ui';
      ctx.fillText(series || '', 480, 280);
      ctx.fillStyle = '#7c3aed';
      ctx.font = '14px system-ui';
      ctx.fillText('Next episode coming soon...', 480, 320);
      await EpisodeEngine._frame(1000 / fps);
    }
  },

  _frame(ms) { return new Promise(r => setTimeout(r, ms)); }
};

if (typeof module !== 'undefined') module.exports = EpisodeEngine;
root.EpisodeEngine = EpisodeEngine;

})(typeof window !== 'undefined' ? window : global);
