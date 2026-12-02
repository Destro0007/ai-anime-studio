/* AI Anime Studio V5.80 — Asset Vault
   IndexedDB permanent cache: generate once, reuse forever across all episodes.
   Characters, backgrounds, music, props — never re-generated if already saved.
*/
'use strict';

window.AssetVault = (() => {
  const DB_NAME    = 'AIAnimeStudio';
  const DB_VERSION = 3;
  const STORES     = ['characters', 'backgrounds', 'music', 'props', 'episodes'];

  let _db = null;

  /* ── Open DB ─────────────────────────────────────────────────────────────── */
  async function openDB() {
    if (_db) return _db;
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = e => {
        const db = e.target.result;
        STORES.forEach(s => { if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' }); });
      };
      req.onsuccess  = e => { _db = e.target.result; resolve(_db); };
      req.onerror    = e => reject(e.target.error);
    });
  }

  /* ── Generic get / set ───────────────────────────────────────────────────── */
  async function get(store, id) {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx  = db.transaction(store, 'readonly');
        const req = tx.objectStore(store).get(id);
        req.onsuccess = e => resolve(e.target.result || null);
        req.onerror   = e => reject(e.target.error);
      });
    } catch { return null; }
  }

  async function set(store, record) {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx  = db.transaction(store, 'readwrite');
        const req = tx.objectStore(store).put(record);
        req.onsuccess = () => resolve(true);
        req.onerror   = e => reject(e.target.error);
      });
    } catch { return false; }
  }

  async function getAll(store) {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx  = db.transaction(store, 'readonly');
        const req = tx.objectStore(store).getAll();
        req.onsuccess = e => resolve(e.target.result || []);
        req.onerror   = e => reject(e.target.error);
      });
    } catch { return []; }
  }

  /* ── Fuzzy location key ──────────────────────────────────────────────────── */
  function locationKey(raw) {
    const s = String(raw || '').toLowerCase()
      .replace(/\b(dark|light|bright|dim|misty|foggy|rainy|sunny|night|day|dawn|dusk|at|in|the|a|an)\b/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .replace(/_+/g, '_');
    return s || 'unknown';
  }

  function fuzzyMatch(raw, existingKeys) {
    const key   = locationKey(raw);
    const words = key.split('_').filter(w => w.length > 2);
    if (!words.length) return null;
    let best = null, bestScore = 0;
    for (const ek of existingKeys) {
      const ekWords = ek.split('_');
      const shared  = words.filter(w => ekWords.includes(w)).length;
      const score   = shared / Math.max(words.length, ekWords.length);
      if (score > 0.5 && score > bestScore) { best = ek; bestScore = score; }
    }
    return best;
  }

  /* ── Character sheet ─────────────────────────────────────────────────────── */
  // id = slugified character name e.g. "ryu"
  async function getCharacter(name) {
    const id = name.toLowerCase().replace(/[^a-z0-9]/g, '_');
    return get('characters', id);
  }

  async function saveCharacter(name, data) {
    const id = name.toLowerCase().replace(/[^a-z0-9]/g, '_');
    return set('characters', { id, name, ...data, savedAt: Date.now() });
  }

  async function characterExists(name) {
    const c = await getCharacter(name);
    return !!(c && c.sprites && Object.keys(c.sprites).length >= 5);
  }

  /* ── Background bank ─────────────────────────────────────────────────────── */
  async function getBackground(location) {
    const all  = await getAll('backgrounds');
    const keys  = all.map(b => b.id);
    const key   = locationKey(location);
    // exact match first
    const exact = all.find(b => b.id === key);
    if (exact) return exact;
    // fuzzy match
    const fk = fuzzyMatch(location, keys);
    if (fk) return all.find(b => b.id === fk) || null;
    return null;
  }

  async function saveBackground(location, data) {
    const id = locationKey(location);
    return set('backgrounds', { id, location, ...data, savedAt: Date.now() });
  }

  /* ── Music ───────────────────────────────────────────────────────────────── */
  async function getMusic(seriesId) {
    return get('music', String(seriesId));
  }

  async function saveMusic(seriesId, data) {
    return set('music', { id: String(seriesId), ...data, savedAt: Date.now() });
  }

  /* ── Episodes ────────────────────────────────────────────────────────────── */
  async function saveEpisode(seriesId, epNum, data) {
    const id = `${seriesId}_ep${epNum}`;
    return set('episodes', { id, seriesId, epNum, ...data, savedAt: Date.now() });
  }

  async function getEpisodes(seriesId) {
    const all = await getAll('episodes');
    return all.filter(e => e.seriesId === seriesId).sort((a,b) => a.epNum - b.epNum);
  }

  /* ── Stats ───────────────────────────────────────────────────────────────── */
  async function getStats() {
    const [chars, bgs, eps] = await Promise.all([
      getAll('characters'), getAll('backgrounds'), getAll('episodes')
    ]);
    return {
      characters:  chars.length,
      backgrounds: bgs.length,
      episodes:    eps.length,
      savedCalls:  chars.length * 11 + bgs.length  // approx Pollinations calls saved
    };
  }

  /* ── Clear all (settings) ────────────────────────────────────────────────── */
  async function clearAll() {
    try {
      const db = await openDB();
      await Promise.all(STORES.map(s => new Promise((res, rej) => {
        const tx  = db.transaction(s, 'readwrite');
        const req = tx.objectStore(s).clear();
        req.onsuccess = res; req.onerror = rej;
      })));
      return true;
    } catch { return false; }
  }

  /* ── Init ────────────────────────────────────────────────────────────────── */
  async function init() {
    try {
      await openDB();
      const stats = await getStats();
      console.log(`[AssetVault] Ready — ${stats.characters} chars, ${stats.backgrounds} BGs, ${stats.episodes} eps, ~${stats.savedCalls} API calls saved`);
      return true;
    } catch (e) {
      console.warn('[AssetVault] IndexedDB unavailable, using memory fallback:', e.message);
      return false;
    }
  }

  return {
    init,
    getCharacter, saveCharacter, characterExists,
    getBackground, saveBackground,
    getMusic, saveMusic,
    saveEpisode, getEpisodes,
    getStats, clearAll,
    locationKey, fuzzyMatch
  };
})();
