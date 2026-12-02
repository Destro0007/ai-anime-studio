/* AI Anime Studio V5.82 — Episode Engine
   Full zero-key episode generation pipeline:
   Script → Character Sheet (vault) → Scene BG (vault) → Voice → Music → Result
   Asset Vault: generate once, reuse forever across all episodes. */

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

    // ── STEP 4: Character sheets (vault first, generate if new) ──────────
    cb.onLog('🎨 Loading character art...');
    cb.onProgress(30);

    const charImages = {};
    const vault = root.AssetVault;

    if (characters && characters.length > 0) {
      await vault?.init?.();
      const toRender = characters.slice(0, 4); // up to 4 characters
      for (const ch of toRender) {
        try {
          const name = typeof ch === 'string' ? ch.split(',')[0].trim() : (ch.name || String(ch));
          const desc = typeof ch === 'string' ? ch.split(',').slice(1).join(',').trim() : (ch.description || '');

          // Check vault — if 11 sprites cached, use them (zero API calls)
          const cached = vault ? await vault.getCharacter(name) : null;
          if (cached && cached.sprites && Object.keys(cached.sprites).length >= 5) {
            cb.onLog(`♻️ ${name} loaded from vault`);
            const spriteUrl = cached.sprites['angle_front'] || cached.sprites['expr_neutral'];
            if (spriteUrl) charImages[name] = spriteUrl;
          } else if (root.CharacterSheet) {
            // Generate full 11-sprite sheet and cache forever
            cb.onLog(`🖌️ Generating character sheet for ${name}...`);
            const sheet = await root.CharacterSheet.generate(name, desc, msg => cb.onLog(msg));
            if (sheet && sheet.sprites) {
              const spriteUrl = sheet.sprites['angle_front'] || sheet.sprites['expr_neutral'];
              if (spriteUrl) charImages[name] = spriteUrl;
            }
          } else {
            // Fallback: single image
            const { url } = await AI.generateImage(
              `anime character portrait, ${name}, ${desc}, ${gn} style, full body, transparent background`,
              msg => cb.onLog(msg)
            );
            charImages[name] = url;
            cb.onLog(`✅ Art: ${name}`);
          }
        } catch(e) { cb.onLog('⚠ Art skip: ' + e.message); }
        cb.onProgress(35 + toRender.indexOf(ch) * 5);
      }
    }

    // ── STEP 5: Scene backgrounds (vault first, generate if new) ─────────
    cb.onLog('🌄 Loading scene backgrounds...');
    cb.onProgress(50);

    for (let i = 0; i < episodeData.scenes.length; i++) {
      const sc = episodeData.scenes[i];
      try {
        // Check vault via fuzzy match — saves Pollinations call if location seen before
        const cachedBG = vault ? await vault.getBackground(sc.setting || '') : null;
        if (cachedBG && cachedBG.dataUrl) {
          sc.backgroundUrl = cachedBG.dataUrl;
          sc.imageUrl      = cachedBG.dataUrl;
          cb.onLog(`♻️ BG from vault: ${sc.setting}`);
        } else {
          const { url } = await AI.generateImage(
            `anime scene background, ${sc.setting||st}, ${sc.mood||'dramatic'} mood, ${gn} style, cinematic lighting, no characters`,
            msg => cb.onLog(msg)
          );
          sc.backgroundUrl = url;
          sc.imageUrl      = url;
          // Save to vault so future episodes with same location skip generation
          if (vault && url) {
            await vault.saveBackground(sc.setting || 'unknown', { dataUrl: url });
            cb.onLog(`💾 BG saved to vault: ${sc.setting}`);
          }
          cb.onLog(`✅ Scene ${i+1} art done`);
        }
        cb.onSceneReady(sc, i);
      } catch(e) { cb.onLog('⚠ Scene art skip: ' + e.message); }
      cb.onProgress(50 + Math.round((i+1)/episodeData.scenes.length * 20));
    }

    // Log vault savings
    if (vault) {
      try {
        const stats = await vault.getStats();
        cb.onLog(`📦 Vault: ${stats.characters} chars, ${stats.backgrounds} BGs, ~${stats.savedCalls} API calls saved`);
      } catch {}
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

    const result = {
      ...episodeData,
      episodeNumber: savedEpNum,
      seriesTitle:   title,
      charImages,
    };

    cb.onDone(result);

    // ── STEP 9: Background pre-training (silent, while user reads) ────────
    // Runs AFTER onDone so the user sees results immediately.
    // Fills vault with remaining character angles, next-episode locations,
    // and any characters not yet fully sheeted — zero user wait.
    EpisodeEngine._backgroundTrain(result, options, AI).catch(() => {});
  },

  // ── BACKGROUND TRAINER ────────────────────────────────────────────────────
  // Called silently after every episode. Fills gaps in the vault:
  //   • Remaining angle/expression sprites for each character
  //   • Common locations likely needed in future episodes
  //   • Series bible locations extracted from story
  // Uses requestIdleCallback so it only runs when the device is idle.
  async _backgroundTrain(episodeResult, options, AI) {
    const vault = window.AssetVault;
    const CS    = window.CharacterSheet;
    if (!vault || !CS) return;

    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const idle  = () => new Promise(r => {
      if (typeof requestIdleCallback !== 'undefined') {
        requestIdleCallback(r, { timeout: 5000 });
      } else {
        setTimeout(r, 500);
      }
    });

    console.log('[BG-Train] Starting background vault fill...');

    // 1. Complete character sheets for all characters in the series
    const allChars = (() => {
      try {
        const mem = window.SeriesMemory?.getSeries?.();
        const fromMem = mem?.characters ? Object.values(mem.characters).map(c => ({ name: c.name, desc: c.description || '' })) : [];
        const fromOpt = (options?.characters || []).map(c =>
          typeof c === 'string' ? { name: c.split(',')[0].trim(), desc: c.split(',').slice(1).join(',').trim() } : { name: c.name || '', desc: c.description || '' }
        );
        // Merge, dedupe by name
        const map = {};
        [...fromMem, ...fromOpt].forEach(c => { if (c.name) map[c.name] = c; });
        return Object.values(map);
      } catch { return []; }
    })();

    for (const char of allChars) {
      await idle();
      try {
        const cached = await vault.getCharacter(char.name);
        const spriteCount = cached?.sprites ? Object.keys(cached.sprites).length : 0;
        if (spriteCount >= 11) {
          console.log(`[BG-Train] ${char.name} already complete (${spriteCount} sprites)`);
          continue;
        }
        console.log(`[BG-Train] Filling character sheet: ${char.name} (has ${spriteCount}/11)`);
        await CS.generate(char.name, char.desc, msg => console.log('[BG-Train]', msg));
        await sleep(1000); // be gentle to Pollinations
      } catch(e) {
        console.log('[BG-Train] char skip:', e.message);
      }
    }

    // 2. Pre-generate backgrounds for locations mentioned in the story
    //    (scenes not yet visited — fuzzy match against vault)
    const predictedLocations = (() => {
      try {
        // Extract unique settings from current episode + common anime locations
        const fromScenes = (episodeResult.scenes || []).map(s => s.setting).filter(Boolean);
        const fromBible  = (() => {
          try {
            const bible = window.StoryBible?.get?.();
            return (bible?.locations || []).map(l => l.name || l).filter(Boolean);
          } catch { return []; }
        })();
        return [...new Set([...fromScenes, ...fromBible])];
      } catch { return []; }
    })();

    for (const loc of predictedLocations) {
      await idle();
      try {
        const cached = await vault.getBackground(loc);
        if (cached) { console.log(`[BG-Train] BG already cached: ${loc}`); continue; }

        console.log(`[BG-Train] Pre-generating BG: ${loc}`);
        const genre = options?.genre || episodeResult.seriesTitle || 'anime';
        const { url } = await AI.generateImage(
          `anime scene background, ${loc}, cinematic lighting, ${genre} style, no characters`,
          () => {}
        );
        if (url) {
          await vault.saveBackground(loc, { dataUrl: url });
          console.log(`[BG-Train] BG saved: ${loc}`);
        }
        await sleep(1500); // pace Pollinations calls
      } catch(e) {
        console.log('[BG-Train] BG skip:', e.message);
      }
    }

    // 3. Log final vault state
    try {
      const stats = await vault.getStats();
      console.log(`[BG-Train] ✅ Done — vault now: ${stats.characters} chars (${stats.characters * 11} sprites), ${stats.backgrounds} BGs, ~${stats.savedCalls} future calls saved`);
    } catch {}
  }
};

if (typeof module !== 'undefined') module.exports = EpisodeEngine;
root.EpisodeEngine = EpisodeEngine;

})(typeof window !== 'undefined' ? window : global);
