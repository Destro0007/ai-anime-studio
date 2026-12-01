/* AI Anime Studio V5.38 — Series Memory Engine
   Remembers every episode: characters, events, relationships, world state.
   Next episode auto-continues. Works 100% offline via localStorage + JSON export. */

(function(root) {
'use strict';

const STORE_KEY = 'aias_series_v1';

function load() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null') || newSeries(); }
  catch { return newSeries(); }
}
function save(db) { localStorage.setItem(STORE_KEY, JSON.stringify(db)); }

function newSeries() {
  return {
    title: '',
    genre: '',
    setting: '',
    createdAt: Date.now(),
    episodes: [],          // episode summaries
    characters: {},        // id → character state
    worldState: {},        // persistent world facts
    plotThreads: [],       // ongoing story arcs
    nextEpisodeHints: []   // AI suggestions for next ep
  };
}

const Memory = {

  // ── SERIES SETUP ──────────────────────────────────────────────────────────
  init(title, genre, setting, mainCharacters) {
    const db = newSeries();
    db.title = title;
    db.genre = genre;
    db.setting = setting;
    (mainCharacters || []).forEach(ch => {
      db.characters[ch.id || ch.name.toLowerCase().replace(/\s+/g,'_')] = {
        id: ch.id || ch.name.toLowerCase().replace(/\s+/g,'_'),
        name: ch.name,
        description: ch.description || '',
        role: ch.role || 'main',
        color: ch.color || '#60a5fa',
        imageUrl: ch.imageUrl || null,
        voiceSettings: ch.voiceSettings || { pitch: 1, rate: 0.9 },
        // Living state — changes each episode
        currentMood: 'neutral',
        currentLocation: setting || 'unknown',
        relationships: {},  // other char id → relationship desc
        inventory: [],
        backstory: ch.backstory || '',
        arc: ch.arc || '',  // ongoing character arc
        episodeAppearances: []
      };
    });
    save(db);
    return db;
  },

  get() { return load(); },

  getSeries() { return load(); },

  // ── EPISODE RECORD ────────────────────────────────────────────────────────
  getEpisodeCount() { return load().episodes.length; },

  getLastEpisodeSummary() {
    const db = load();
    return db.episodes[db.episodes.length - 1] || null;
  },

  // Build context string for AI — what has happened so far
  buildContext() {
    const db = load();
    const lines = [];

    lines.push(`SERIES: "${db.title}" — ${db.genre} set in ${db.setting}`);
    lines.push(`EPISODE COUNT SO FAR: ${db.episodes.length}`);

    if (db.episodes.length > 0) {
      lines.push('\nPREVIOUS EPISODES:');
      // Last 3 episodes in full, earlier ones as one-liners
      const recent = db.episodes.slice(-3);
      const older  = db.episodes.slice(0, -3);
      older.forEach(ep => lines.push(`  Ep ${ep.number}: ${ep.oneLineSummary}`));
      recent.forEach(ep => {
        lines.push(`\n  EPISODE ${ep.number} — "${ep.title}"`);
        lines.push(`  Summary: ${ep.summary}`);
        lines.push(`  Key events: ${ep.keyEvents.join('; ')}`);
        lines.push(`  Ended with: ${ep.cliffhanger || 'no cliffhanger'}`);
      });
    }

    lines.push('\nCURRENT CHARACTER STATES:');
    Object.values(db.characters).forEach(ch => {
      lines.push(`  ${ch.name} (${ch.role}): mood=${ch.currentMood}, location=${ch.currentLocation}, arc="${ch.arc}"`);
      const rels = Object.entries(ch.relationships);
      if (rels.length) lines.push(`    Relationships: ${rels.map(([k,v]) => `${k}=${v}`).join(', ')}`);
    });

    if (Object.keys(db.worldState).length) {
      lines.push('\nWORLD STATE:');
      Object.entries(db.worldState).forEach(([k,v]) => lines.push(`  ${k}: ${v}`));
    }

    if (db.plotThreads.length) {
      lines.push('\nONGOING PLOT THREADS:');
      db.plotThreads.forEach(t => lines.push(`  [${t.status}] ${t.description}`));
    }

    if (db.nextEpisodeHints.length) {
      lines.push('\nSUGGESTED DIRECTIONS FOR NEXT EPISODE:');
      db.nextEpisodeHints.forEach(h => lines.push(`  - ${h}`));
    }

    return lines.join('\n');
  },

  // ── SAVE EPISODE AFTER GENERATION ────────────────────────────────────────
  recordEpisode(episodeData) {
    const db = load();
    const num = db.episodes.length + 1;

    // Extract character state changes from episode
    (episodeData.characterUpdates || []).forEach(upd => {
      const ch = db.characters[upd.id] || db.characters[upd.name?.toLowerCase().replace(/\s+/g,'_')];
      if (!ch) return;
      if (upd.mood)     ch.currentMood = upd.mood;
      if (upd.location) ch.currentLocation = upd.location;
      if (upd.arc)      ch.arc = upd.arc;
      if (upd.relationships) Object.assign(ch.relationships, upd.relationships);
      ch.episodeAppearances.push(num);
    });

    // Update world state
    if (episodeData.worldStateChanges) {
      Object.assign(db.worldState, episodeData.worldStateChanges);
    }

    // Update plot threads
    (episodeData.resolvedThreads || []).forEach(id => {
      const t = db.plotThreads.find(x => x.id === id);
      if (t) t.status = 'resolved';
    });
    (episodeData.newThreads || []).forEach(t => {
      db.plotThreads.push({ id: Date.now() + Math.random(), status: 'active', description: t });
    });

    // Save episode record
    db.episodes.push({
      number: num,
      title: episodeData.title || `Episode ${num}`,
      oneLineSummary: episodeData.oneLineSummary || '',
      summary: episodeData.summary || '',
      keyEvents: episodeData.keyEvents || [],
      cliffhanger: episodeData.cliffhanger || '',
      generatedAt: Date.now(),
      videoUrl: episodeData.videoUrl || null
    });

    // Store AI hints for next episode
    db.nextEpisodeHints = episodeData.nextEpisodeHints || [];

    save(db);
    return num;
  },

  // ── CHARACTER MANAGEMENT ─────────────────────────────────────────────────
  addCharacter(ch) {
    const db = load();
    const id = ch.id || ch.name.toLowerCase().replace(/\s+/g,'_');
    db.characters[id] = {
      id, name: ch.name, description: ch.description || '',
      role: ch.role || 'side', color: ch.color || '#94a3b8',
      imageUrl: ch.imageUrl || null,
      voiceSettings: ch.voiceSettings || { pitch: 1, rate: 0.9 },
      currentMood: 'neutral', currentLocation: '', relationships: {},
      inventory: [], backstory: ch.backstory || '', arc: ch.arc || '',
      episodeAppearances: []
    };
    save(db);
    return db.characters[id];
  },

  updateCharacterImage(charId, imageUrl) {
    const db = load();
    if (db.characters[charId]) { db.characters[charId].imageUrl = imageUrl; save(db); }
  },

  // ── EXPORT / IMPORT ──────────────────────────────────────────────────────
  exportJSON() {
    return JSON.stringify(load(), null, 2);
  },

  importJSON(jsonStr) {
    try {
      const db = JSON.parse(jsonStr);
      if (!db.episodes || !db.characters) throw new Error('Invalid format');
      save(db);
      return true;
    } catch { return false; }
  },

  reset() { localStorage.removeItem(STORE_KEY); },

  // ── PROMPT BUILDER ────────────────────────────────────────────────────────
  // Builds the full prompt for the AI to generate the next episode
  buildEpisodePrompt(userHint) {
    const db = load();
    const epNum = db.episodes.length + 1;
    const context = Memory.buildContext();

    return `You are the writer and director of an anime series.

${context}

NOW WRITE EPISODE ${epNum}${userHint ? ` with this direction: "${userHint}"` : ' (continue the story naturally)'}.

Return ONLY valid JSON, no markdown, in this exact format:
{
  "episodeNumber": ${epNum},
  "title": "Episode title",
  "oneLineSummary": "One sentence summary",
  "summary": "2-3 sentence summary of what happens",
  "keyEvents": ["event 1", "event 2", "event 3"],
  "cliffhanger": "How episode ends / hook for next episode",
  "nextEpisodeHints": ["possible direction 1", "possible direction 2"],
  "worldStateChanges": {"key": "new value"},
  "newThreads": ["new plot thread description"],
  "resolvedThreads": [],
  "characterUpdates": [
    {"id": "char_id", "mood": "new mood", "location": "new location", "arc": "updated arc description", "relationships": {}}
  ],
  "scenes": [
    {
      "id": "scene_1",
      "setting": "Where this scene takes place",
      "backgroundType": "night-city OR day-meadow OR indoor-room OR rooftop OR forest OR temple OR school",
      "mood": "tense OR peaceful OR exciting OR sad OR funny OR dramatic",
      "characters": ["character names present"],
      "action": "What physically happens in this scene",
      "dialogue": [
        {"character": "Name", "line": "What they say", "emotion": "happy/sad/angry/neutral/surprised"}
      ],
      "cameraStyle": "close-up OR wide OR over-shoulder OR dramatic-low-angle",
      "sfx": ["sound effect 1", "sound effect 2"],
      "durationSeconds": 150
    }
  ]
}

Make it ${epNum === 1 ? 'a compelling series premiere that establishes the world and characters' : 'build naturally on what came before — reference past events, show character growth'}.
Target: 8-12 scenes, total ~1800 seconds (30 minutes).
Genre: ${db.genre || 'anime action/adventure'}.`;
  }
};

if (typeof module !== 'undefined') module.exports = Memory;
root.SeriesMemory = Memory;

})(typeof window !== 'undefined' ? window : global);
