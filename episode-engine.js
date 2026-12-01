/* AI Anime Studio V5.38 — Auto Episode Engine
   One prompt → full 30-minute episode, fully automated.
   Chains: script → images → voices → music → render → export */

(function(root) {
'use strict';

const EpisodeEngine = {

  // ── MAIN ENTRY POINT ─────────────────────────────────────────────────────
  // Call this once. It runs everything and fires callbacks as it progresses.
  async generateEpisode(options, callbacks) {
    const {
      seriesTitle,
      genre,
      setting,
      userHint,        // optional direction for this episode
      characters       // array of character defs (only needed for ep 1)
    } = options || {};

    const cb = {
      onLog:         callbacks?.onLog         || (m => console.log(m)),
      onProgress:    callbacks?.onProgress    || (() => {}),  // 0–100
      onSceneReady:  callbacks?.onSceneReady  || (() => {}),
      onDone:        callbacks?.onDone        || (() => {}),
      onError:       callbacks?.onError       || (e => console.error(e))
    };

    const AI  = root.StudioAI;
    const Mem = root.SeriesMemory;
    if (!AI)  { cb.onError('StudioAI not loaded');    return; }
    if (!Mem) { cb.onError('SeriesMemory not loaded'); return; }

    // ── STEP 1: Init series if first episode ─────────────────────────────
    cb.onLog('📚 Loading series memory...');
    cb.onProgress(2);
    let db = Mem.getSeries();
    if (!db.title && seriesTitle) {
      db = Mem.init(seriesTitle, genre || 'anime adventure', setting || 'fantasy world', characters || []);
      cb.onLog(`✓ Series "${db.title}" initialized`);
    }
    const epNum = Mem.getEpisodeCount() + 1;
    cb.onLog(`🎬 Generating Episode ${epNum}...`);

    // ── STEP 2: Generate script via AI ───────────────────────────────────
    cb.onLog('📝 Writing episode script...');
    cb.onProgress(5);
    // Build a compact prompt to avoid timeouts on mobile
    const epNum2 = Mem.getEpisodeCount() + 1;
    const compactPrompt = `Write episode ${epNum2} of anime "${db.title || seriesTitle}".
Genre: ${db.genre || genre || 'action adventure'}. Setting: ${db.setting || setting || 'fantasy world'}.
${userHint ? 'Direction: ' + userHint : 'Continue story naturally, raise stakes.'}
Return ONLY valid JSON (no markdown):
{"title":"ep title","oneLineSummary":"1 sentence","cliffhanger":"hook","scenes":[{"id":"scene_1","setting":"place","mood":"tense","characters":["Name"],"dialogue":[{"character":"Name","line":"text"}],"action":"what happens","backgroundType":"night-city"}]}
Include 3-5 scenes. Keep each dialogue to 1-2 lines.`;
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
      const clean = raw.replace(/```json\n?/g,'').replace(/```\n?/g,'').trim();
      episodeData = JSON.parse(clean);
      cb.onLog(`✓ Script from ${provider}: "${episodeData.title}" — ${(episodeData.scenes||[]).length} scenes`);
    } catch(e) {
      cb.onError('Script generation failed: ' + e.message);
      return;
    }
    cb.onProgress(15);

    // ── STEP 3: Generate character images (new chars only) ────────────────
    cb.onLog('🎨 Generating character art...');
    const charImages = {};
    const allChars = db.characters || {};
    const charList = Object.values(allChars);
    for (let i = 0; i < charList.length; i++) {
      const ch = charList[i];
      if (ch.imageUrl) { charImages[ch.id] = ch.imageUrl; continue; } // already have it
      try {
        cb.onLog(`  Drawing ${ch.name}...`);
        const imgPrompt = `anime character, ${ch.description || ch.name}, ${ch.role} character, expressive face, full body, clean background, studio ghibli style`;
        const { result } = await AI.generateImage(imgPrompt, cb.onLog);
        charImages[ch.id] = result;
        Mem.updateCharacterImage(ch.id, result);
        cb.onLog(`  ✓ ${ch.name}`);
      } catch(e) { cb.onLog(`  ⚠ ${ch.name} skipped: ${e.message}`); }
    }
    cb.onProgress(25);

    // ── STEP 4: Process scenes (backgrounds + voices) ─────────────────────
    cb.onLog('🏞 Generating scenes...');
    const scenes = episodeData.scenes || [];
    const processedScenes = [];

    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      cb.onLog(`  Scene ${i+1}/${scenes.length}: ${sc.setting}`);
      cb.onProgress(25 + Math.floor((i / scenes.length) * 45));

      const psc = { ...sc, backgroundUrl: null, audioLines: [] };

      // Background image
      try {
        const bgPrompt = `anime background, ${sc.setting}, ${sc.mood} atmosphere, no characters, cinematic lighting, ${sc.backgroundType || ''} style`;
        const { result: bgUrl } = await AI.generateImage(bgPrompt, cb.onLog);
        psc.backgroundUrl = bgUrl;
      } catch(e) { cb.onLog(`    ⚠ Background skipped`); }

      // Voice each dialogue line
      for (const dl of (sc.dialogue || [])) {
        try {
          const ch = Object.values(allChars).find(c => c.name === dl.character);
          const voiceOpts = ch?.voiceSettings || {};
          if (dl.emotion === 'angry')    voiceOpts.rate  = (voiceOpts.rate || 0.9) * 1.15;
          if (dl.emotion === 'sad')      voiceOpts.pitch = (voiceOpts.pitch || 1) * 0.85;
          if (dl.emotion === 'excited')  voiceOpts.rate  = (voiceOpts.rate || 0.9) * 1.2;

          const { url, provider: vp } = await AI.generateVoice(dl.line, voiceOpts, cb.onLog);
          psc.audioLines.push({ ...dl, audioUrl: url, provider: vp });
        } catch(e) { psc.audioLines.push({ ...dl, audioUrl: null }); }
      }

      processedScenes.push(psc);
      cb.onSceneReady(psc, i + 1, scenes.length);
    }
    cb.onProgress(72);

    // ── STEP 5: Generate music ────────────────────────────────────────────
    cb.onLog('🎵 Generating soundtrack...');
    let musicUrl = null;
    try {
      const moods = [...new Set((scenes).map(s => s.mood).filter(Boolean))];
      const { url } = await AI.generateMusic(moods.join(', ') + ' anime', cb.onLog);
      musicUrl = url;
    } catch(e) { cb.onLog('  ⚠ Music skipped: ' + e.message); }
    cb.onProgress(78);

    // ── STEP 6: Save to series memory ─────────────────────────────────────
    cb.onLog('💾 Saving to series memory...');
    const epNum2 = Mem.recordEpisode({
      title:            episodeData.title,
      oneLineSummary:   episodeData.oneLineSummary || '',
      summary:          episodeData.summary || '',
      keyEvents:        episodeData.keyEvents || [],
      cliffhanger:      episodeData.cliffhanger || '',
      nextEpisodeHints: episodeData.nextEpisodeHints || [],
      worldStateChanges:episodeData.worldStateChanges || {},
      newThreads:       episodeData.newThreads || [],
      resolvedThreads:  episodeData.resolvedThreads || [],
      characterUpdates: episodeData.characterUpdates || []
    });
    cb.onLog(`✓ Episode ${epNum2} saved to memory`);
    cb.onProgress(82);

    // ── STEP 7: Render video ──────────────────────────────────────────────
    cb.onLog('🎞 Rendering episode video...');
    let videoBlob = null;
    try {
      videoBlob = await EpisodeEngine.renderVideo(processedScenes, {
        musicUrl,
        charImages,
        title: episodeData.title,
        epNum: epNum2,
        seriesTitle: db.title,
        onProgress: p => cb.onProgress(82 + Math.floor(p * 0.15))
      });
      cb.onLog('✓ Video rendered');
    } catch(e) { cb.onLog('⚠ Video render skipped: ' + e.message); }
    cb.onProgress(98);

    // ── STEP 8: Package result ────────────────────────────────────────────
    const result = {
      episodeNumber:  epNum2,
      title:          episodeData.title,
      summary:        episodeData.summary,
      cliffhanger:    episodeData.cliffhanger,
      nextHints:      episodeData.nextEpisodeHints || [],
      scenes:         processedScenes,
      charImages,
      musicUrl,
      videoBlob,
      videoUrl:       videoBlob ? URL.createObjectURL(videoBlob) : null,
      seriesMemory:   Mem.getSeries()
    };

    cb.onProgress(100);
    cb.onLog('✅ Episode complete!');
    cb.onDone(result);
    return result;
  },

  // ── VIDEO RENDERER ────────────────────────────────────────────────────────
  // Renders all scenes into one WebM video using Canvas + MediaRecorder
  async renderVideo(scenes, opts) {
    const { musicUrl, charImages, title, epNum, seriesTitle, onProgress } = opts || {};

    const canvas = document.createElement('canvas');
    canvas.width  = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');

    // Set up MediaRecorder
    const stream = canvas.captureStream(24);
    const chunks = [];

    // Try to add audio track if music available
    if (musicUrl) {
      try {
        const audio = new Audio(musicUrl);
        audio.loop  = true;
        audio.volume = 0.3;
        const actx  = new AudioContext();
        const src   = actx.createMediaElementSource(audio);
        const dest  = actx.createMediaStreamDestination();
        src.connect(dest);
        dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
        audio.play().catch(() => {});
      } catch(e) {}
    }

    const recorder = new MediaRecorder(stream, {
      mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
                 ? 'video/webm;codecs=vp9' : 'video/webm'
    });
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };

    recorder.start(1000);

    // ── Render title card (5 seconds) ──
    await EpisodeEngine._renderTitleCard(ctx, canvas, seriesTitle, `Episode ${epNum}: ${title}`, 5);

    // ── Render each scene ──
    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      onProgress && onProgress(i / scenes.length);
      const dur = Math.min(sc.durationSeconds || 120, 300); // cap at 5min per scene for render
      await EpisodeEngine._renderScene(ctx, canvas, sc, charImages, dur);
    }

    // ── End card (3 seconds) ──
    await EpisodeEngine._renderEndCard(ctx, canvas, seriesTitle, epNum, 3);

    recorder.stop();

    return new Promise(resolve => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
    });
  },

  async _renderTitleCard(ctx, canvas, series, title, seconds) {
    const fps = 24, frames = seconds * fps;
    for (let f = 0; f < frames; f++) {
      const t = f / frames;
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, 960, 540);
      // Fade in
      ctx.globalAlpha = Math.min(1, t * 3);
      ctx.fillStyle = '#7c3aed';
      ctx.fillRect(0, 220, 960, 100);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 28px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(series || 'AI Anime Studio', 480, 200);
      ctx.font = 'bold 36px system-ui';
      ctx.fillText(title, 480, 272);
      ctx.globalAlpha = 1;
      await EpisodeEngine._frame(1000 / fps);
    }
  },

  async _renderScene(ctx, canvas, sc, charImages, durationSeconds) {
    const fps = 24, frames = Math.floor(durationSeconds * fps);
    let bgImg = null;
    if (sc.backgroundUrl) {
      bgImg = await EpisodeEngine._loadImage(sc.backgroundUrl).catch(() => null);
    }

    // Load character images for this scene
    const sceneCharImgs = {};
    for (const charName of (sc.characters || [])) {
      const charId = charName.toLowerCase().replace(/\s+/g,'_');
      if (charImages[charId]) {
        sceneCharImgs[charName] = await EpisodeEngine._loadImage(charImages[charId]).catch(() => null);
      }
    }

    for (let f = 0; f < frames; f++) {
      const t = f / frames;

      // Background
      if (bgImg) {
        ctx.drawImage(bgImg, 0, 0, 960, 540);
      } else {
        // Fallback gradient based on mood
        const moodColors = {
          tense:    ['#1a0a0a','#3d1515'],
          peaceful: ['#0a1a2a','#1a3a5a'],
          exciting: ['#1a0a2a','#3d1545'],
          sad:      ['#0a0a1a','#15152a'],
          funny:    ['#0a1a0a','#1a3a1a'],
          dramatic: ['#1a0505','#2a1010']
        };
        const [c1,c2] = moodColors[sc.mood] || ['#07111f','#0b1a2f'];
        const grad = ctx.createLinearGradient(0,0,0,540);
        grad.addColorStop(0,c1); grad.addColorStop(1,c2);
        ctx.fillStyle = grad;
        ctx.fillRect(0,0,960,540);
      }

      // Characters
      const chars = sc.characters || [];
      chars.forEach((charName, ci) => {
        const img = sceneCharImgs[charName];
        const x = chars.length === 1 ? 400 : (ci === 0 ? 200 : 620);
        const y = 150;
        const w = 180, h = 300;
        if (img) {
          // Slight breath animation
          const breathY = Math.sin(f * 0.08) * 3;
          ctx.drawImage(img, x, y + breathY, w, h);
        } else {
          // Placeholder silhouette
          ctx.fillStyle = '#ffffff15';
          ctx.beginPath();
          ctx.ellipse(x+90, y+40, 35, 40, 0, 0, Math.PI*2);
          ctx.fill();
          ctx.fillRect(x+60, y+80, 60, 120);
          ctx.fillStyle = '#94a3b8';
          ctx.font = '11px system-ui';
          ctx.textAlign = 'center';
          ctx.fillText(charName, x+90, y+220);
        }
      });

      // Show current dialogue line based on time
      const dlLines = sc.audioLines || sc.dialogue || [];
      if (dlLines.length) {
        const dlIdx = Math.floor(t * dlLines.length);
        const dl = dlLines[Math.min(dlIdx, dlLines.length-1)];
        if (dl) {
          // Subtitle bar
          ctx.fillStyle = 'rgba(0,0,0,0.75)';
          ctx.fillRect(0, 450, 960, 90);
          ctx.fillStyle = '#fbbf24';
          ctx.font = 'bold 13px system-ui';
          ctx.textAlign = 'left';
          ctx.fillText(dl.character + ':', 20, 472);
          ctx.fillStyle = '#fff';
          ctx.font = '14px system-ui';
          // Word-wrap
          const words = dl.line.split(' ');
          let line = '', lineY = 492;
          words.forEach(word => {
            const test = line + word + ' ';
            if (ctx.measureText(test).width > 920 && line) {
              ctx.fillText(line, 20, lineY); line = word + ' '; lineY += 20;
            } else { line = test; }
          });
          ctx.fillText(line, 20, lineY);
        }
      }

      // Scene label top-right
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(760, 8, 192, 24);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px system-ui';
      ctx.textAlign = 'right';
      ctx.fillText(sc.id || `Scene`, 950, 24);
      ctx.textAlign = 'left';

      // Fade in/out
      if (t < 0.05) { ctx.fillStyle = `rgba(0,0,0,${1-t/0.05})`; ctx.fillRect(0,0,960,540); }
      if (t > 0.95) { ctx.fillStyle = `rgba(0,0,0,${(t-0.95)/0.05})`; ctx.fillRect(0,0,960,540); }

      await EpisodeEngine._frame(1000/fps);
    }
  },

  async _renderEndCard(ctx, canvas, series, epNum, seconds) {
    const fps = 24, frames = seconds * fps;
    for (let f = 0; f < frames; f++) {
      ctx.fillStyle = '#020617';
      ctx.fillRect(0,0,960,540);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 24px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('END OF EPISODE ' + epNum, 480, 240);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px system-ui';
      ctx.fillText(series || '', 480, 280);
      ctx.fillStyle = '#7c3aed';
      ctx.font = '13px system-ui';
      ctx.fillText('Next episode coming soon...', 480, 320);
      await EpisodeEngine._frame(1000/fps);
    }
  },

  _frame(ms) { return new Promise(r => setTimeout(r, ms)); },

  _loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  }
};

if (typeof module !== 'undefined') module.exports = EpisodeEngine;
root.EpisodeEngine = EpisodeEngine;

})(typeof window !== 'undefined' ? window : global);
