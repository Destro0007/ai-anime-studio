/* AI Anime Studio V5.70 — Episode Engine
   Full zero-key episode generation pipeline:
   Script → Character Art → Scene Images → Voice → Music → Result */

(function(root) {
'use strict';

const EpisodeEngine = {

  async generateEpisode(options, callbacks) {
    const { seriesTitle, genre, setting, userHint, characters } = options || {};
    const cb = {
      onLog:        callbacks?.onLog      || (m => console.log('[EE]', m)),
      onProgress:   callbacks?.onProgress || (() => {}),
      onSceneReady: callbacks?.onSceneReady || (() => {}),
      onDone:       callbacks?.onDone     || (() => {}),
      onError:      callbacks?.onError    || (e => console.error('[EE]', e))
    };

    const AI  = root.StudioAI;
    const Mem = root.SeriesMemory;

    if (!AI)  { cb.onError('StudioAI not loaded'); return; }

    // ── STEP 1: Series memory ──────────────────────────────────────────────
    cb.onLog('📚 Loading series...');
    cb.onProgress(2);

    let db = {};
    try { if (Mem) db = Mem.getSeries() || {}; } catch {}
    if (!db.title && seriesTitle) {
      try {
        if (Mem && typeof Mem.init === 'function') {
          db = Mem.init(seriesTitle, genre||'anime adventure', setting||'fantasy world', characters||[]);
        }
      } catch(e) { cb.onLog('⚠ Memory init: ' + e.message); }
    }

    const epNum = (() => { try { return Mem ? Mem.getEpisodeCount()+1 : 1; } catch { return 1; } })();
    const title  = db.title  || seriesTitle || 'Anime Series';
    const gn     = db.genre  || genre       || 'action adventure';
    const st     = db.setting|| setting     || 'fantasy world';

    // ── STEP 2: Build compact prompt ──────────────────────────────────────
    cb.onLog('✍️ Writing episode script...');
    cb.onProgress(5);

    // Build character list string
    const charList = (() => {
      if (characters && characters.length) return characters.map(c => typeof c === 'string' ? c : `${c.name}${c.description?' ('+c.description+')':''}`).join(', ');
      if (db.characters && Object.keys(db.characters).length) return Object.values(db.characters).map(c=>c.name).join(', ');
      return 'hero and villain';
    })();

    // Previous episode context (brief)
    let prevContext = '';
    try {
      const last = Mem?.getLastEpisodeSummary?.();
      if (last) prevContext = `Previous episode: "${last.title}" — ${last.oneLineSummary||''}. Ended: ${last.cliffhanger||'story continues'}.`;
    } catch {}

    const prompt = `Write episode ${epNum} of anime "${title}".
Genre: ${gn}. Setting: ${st}. Characters: ${charList}.
${prevContext}
${userHint ? 'This episode: '+userHint : epNum===1 ? 'This is the premiere — introduce the world and characters dramatically.' : 'Continue story, raise stakes, end on a cliffhanger.'}
Return ONLY valid JSON (no markdown, no text before or after):
{"title":"Episode Title","oneLineSummary":"one sentence what happens","cliffhanger":"exciting hook ending","mood":"tense","scenes":[{"id":"scene_1","setting":"specific place description","mood":"tense","characters":["CharName"],"dialogue":[{"character":"CharName","line":"What they say"}],"action":"Vivid description of what happens visually"}]}
Write exactly 3 scenes. Keep each dialogue exchange to 2-3 lines max. Be dramatic and exciting.`;

    // ── STEP 3: Generate script ────────────────────────────────────────────
    let episodeData;
    try {
      const { text, provider } = await AI.generateText(prompt, msg => cb.onLog(msg));
      cb.onLog(`✅ Script from ${provider}`);
      cb.onProgress(25);

      // Parse JSON robustly
      const clean = text.replace(/```json\s*/gi,'').replace(/```\s*/g,'').trim();
      const s = clean.indexOf('{'), e = clean.lastIndexOf('}');
      if (s === -1 || e === -1) throw new Error('AI did not return JSON — got: ' + clean.slice(0,80));
      episodeData = JSON.parse(clean.slice(s, e+1));

      // Validate minimal structure
      if (!Array.isArray(episodeData.scenes)) episodeData.scenes = [];
      if (!episodeData.title) episodeData.title = `Episode ${epNum}`;
      if (!episodeData.oneLineSummary) episodeData.oneLineSummary = '';
      if (!episodeData.cliffhanger)   episodeData.cliffhanger    = '';

    } catch(e) {
      cb.onError('Script failed: ' + e.message);
      return;
    }

    // ── STEP 4: Character art (Pollinations, no key) ──────────────────────
    cb.onLog('🎨 Drawing character art...');
    cb.onProgress(35);

    const charImages = {};
    if (characters && characters.length > 0) {
      // Draw first 2 characters only (speed)
      const toRender = characters.slice(0, 2);
      for (const ch of toRender) {
        try {
          const name = typeof ch === 'string' ? ch : ch.name;
          const desc = typeof ch === 'string' ? '' : (ch.description || '');
          const { url } = await AI.generateImage(
            `anime character portrait, ${name}, ${desc}, ${gn} style, full body, white background`,
            msg => cb.onLog(msg)
          );
          charImages[name] = url;
          cb.onLog(`✅ Art: ${name}`);
        } catch(e) { cb.onLog('⚠ Art skip: ' + e.message); }
        cb.onProgress(40);
      }
    }

    // ── STEP 5: Scene images ───────────────────────────────────────────────
    cb.onLog('🌄 Generating scene images...');
    cb.onProgress(50);

    for (let i = 0; i < episodeData.scenes.length; i++) {
      const sc = episodeData.scenes[i];
      try {
        const { url } = await AI.generateImage(
          `anime scene, ${sc.setting||st}, ${sc.mood||'dramatic'} mood, ${gn} style, cinematic lighting`,
          msg => cb.onLog(msg)
        );
        sc.imageUrl = url;
        cb.onSceneReady(sc, i);
        cb.onLog(`✅ Scene ${i+1} art done`);
      } catch(e) { cb.onLog('⚠ Scene art skip: ' + e.message); }
      cb.onProgress(50 + Math.round((i+1)/episodeData.scenes.length * 20));
    }

    // ── STEP 6: Background music ───────────────────────────────────────────
    cb.onLog('🎵 Starting background music...');
    cb.onProgress(72);
    try {
      const mood = episodeData.mood || episodeData.scenes[0]?.mood || 'epic';
      AI.playMusic(mood);
      cb.onLog('✅ Music playing');
    } catch(e) { cb.onLog('⚠ Music skip: ' + e.message); }

    // ── STEP 7: Save to series memory ─────────────────────────────────────
    cb.onLog('💾 Saving to library...');
    cb.onProgress(80);

    let savedEpNum = epNum;
    try {
      if (Mem && typeof Mem.recordEpisode === 'function') {
        savedEpNum = Mem.recordEpisode({
          title:         episodeData.title,
          oneLineSummary:episodeData.oneLineSummary,
          summary:       episodeData.oneLineSummary,
          keyEvents:     episodeData.scenes.map(s => s.action || '').filter(Boolean),
          cliffhanger:   episodeData.cliffhanger,
          nextEpisodeHints: []
        }) || epNum;
      }
    } catch(e) { cb.onLog('⚠ Memory save: ' + e.message); }

    // Save to EpisodeLibrary
    try {
      if (root.EpisodeLibrary && typeof root.EpisodeLibrary.save === 'function') {
        root.EpisodeLibrary.save(
          { ...episodeData, episodeNumber: savedEpNum, seriesTitle: title },
          '', ''
        );
      }
    } catch(e) { cb.onLog('⚠ Library save: ' + e.message); }

    cb.onProgress(95);

    // ── STEP 8: Done ──────────────────────────────────────────────────────
    cb.onLog('🎉 Episode ready!');
    cb.onProgress(100);

    cb.onDone({
      ...episodeData,
      episodeNumber: savedEpNum,
      seriesTitle:   title,
      charImages,
    });
  }
};

if (typeof module !== 'undefined') module.exports = EpisodeEngine;
root.EpisodeEngine = EpisodeEngine;

})(typeof window !== 'undefined' ? window : global);
