/* AI Anime Studio V5.87 — Starter Pack
   Pre-trains the local vault with 3 example series.
   Runs entirely on the user's device — calls Pollinations from their internet.
   Zero server, zero API key, zero cost. */

(function(root) {
'use strict';

const STARTER_SERIES = [
  {
    id: 'dragon_academy',
    title: 'Dragon Academy',
    genre: 'action fantasy',
    characters: [
      { name: 'Ryu',    desc: 'teenage fire-dragon tamer, spiky red hair, red jacket, determined eyes' },
      { name: 'Luna',   desc: 'ice mage girl, silver hair, blue cape, calm and elegant' },
      { name: 'Shadow', desc: 'dark villain, black cloak, glowing purple eyes, cold smile' },
    ],
    locations: [
      'Ancient dragon shrine in misty mountains',
      'Magic academy grand hall with floating candles',
      'Dark volcanic crater at night',
    ]
  },
  {
    id: 'cyber_samurai',
    title: 'Cyber Samurai',
    genre: 'cyberpunk action',
    characters: [
      { name: 'Kira', desc: 'female cyber-samurai, neon blue hair, glowing katana, black armour' },
      { name: 'Oni',  desc: 'robotic villain general, red eye visor, heavy mechanical armour' },
    ],
    locations: [
      'Neon-lit cyberpunk city street at night with rain',
      'High-tech underground arena with glowing floor panels',
    ]
  },
  {
    id: 'spirit_fox',
    title: 'Spirit Fox Chronicles',
    genre: 'supernatural romance',
    characters: [
      { name: 'Hana',  desc: 'spirit fox girl, white fox ears and tail, golden eyes, traditional kimono' },
      { name: 'Kenji', desc: 'ordinary high school boy, brown hair, school uniform, kind gentle face' },
    ],
    locations: [
      'Cherry blossom forest shrine at dawn',
      'Quiet Japanese village street in autumn',
    ]
  }
];

// ESSENTIAL sprites only — front view + neutral portrait.
// Full 11-sprite sheets fill in silently via background training after episodes generate.
// This keeps first install to ~14 fetches instead of 77 — much faster on mobile.
const ESSENTIAL_SPRITES = [
  { id: 'angle_front', prompt: 'front view, standing, full body, transparent background, full character visible head to toe' },
  { id: 'expr_neutral', prompt: 'front facing, close-up portrait, neutral calm expression, expressive anime face' },
];

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// Pollinations models — rotated per attempt so 402 on one model tries another
const POLL_MODELS = ['flux', 'turbo', 'flux-realism'];

async function fetchImageAsDataUrl(prompt, modelIndex) {
  const model = POLL_MODELS[(modelIndex || 0) % POLL_MODELS.length];
  const full  = `90s anime art style, cel shading, vibrant colors, no text, no watermark, ${prompt}`;
  const enc   = encodeURIComponent(full);
  const seed  = Math.floor(Math.random() * 999999);
  const url   = `https://image.pollinations.ai/prompt/${enc}?width=384&height=384&seed=${seed}&nologo=true&model=${model}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000); // 90s — mobile 5G can be slow
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch(e) {
    clearTimeout(timer);
    throw e;
  }
}

// Smart retry: 5 attempts, exponential back-off, model rotation
// On 402 (rate-limit): wait 6s then switch model
// On timeout/network: wait 3s then retry same model
async function fetchWithRetry(prompt, maxTries) {
  maxTries = maxTries || 5;
  let lastErr;
  for (let i = 0; i < maxTries; i++) {
    try {
      const dataUrl = await fetchImageAsDataUrl(prompt, i);
      return dataUrl;
    } catch(e) {
      lastErr = e;
      const is402     = e.message.includes('402');
      const isAbort   = e.name === 'AbortError' || e.message.includes('abort');
      const isNetwork = !is402 && !isAbort;
      // Back-off strategy:
      //   attempt 0 fail → wait 4s (402: 8s)
      //   attempt 1 fail → wait 6s (402: 12s)
      //   attempt 2 fail → wait 9s (402: 18s)
      //   attempt 3 fail → wait 13s (402: 26s)
      const base  = is402 ? 8000 : 4000;
      const delay = Math.min(base * Math.pow(1.5, i), 30000);
      console.warn(`[StarterPack] attempt ${i+1} failed (${e.message}) — wait ${Math.round(delay/1000)}s`);
      await sleep(delay);
    }
  }
  throw lastErr; // all retries exhausted — caller logs a skip
}

const StarterPack = {

  // Returns true if vault already has at least some starter content
  async isInstalled() {
    const vault = root.AssetVault;
    if (!vault) return false;
    try {
      await vault.init();
      const stats = await vault.getStats();
      return stats.characters >= 2 || stats.backgrounds >= 2;
    } catch { return false; }
  },

  // Main entry point — called by the UI button
  // onProgress(pct, msg) called throughout
  // onDone(summary) called on completion
  // onError(msg) called on fatal error
  async install(onProgress, onDone, onError) {
    const vault = root.AssetVault;
    const log   = (msg) => { console.log('[StarterPack]', msg); onProgress && onProgress(null, msg); };

    if (!vault) { onError && onError('Asset vault not loaded'); return; }

    try {
      await vault.init();
      log('🎌 Starting Starter Pack install...');

      let done = 0;
      // Total tasks: (chars × 2 essential sprites) + backgrounds
      // Full 11-sprite sheets fill in silently via background training later
      const totalChars = STARTER_SERIES.reduce((n, s) => n + s.characters.length, 0);
      const totalBGs   = STARTER_SERIES.reduce((n, s) => n + s.locations.length, 0);
      const total      = totalChars * ESSENTIAL_SPRITES.length + totalBGs;

      function tick(msg) {
        done++;
        const pct = Math.round(done / total * 100);
        onProgress && onProgress(pct, msg);
      }

      for (const series of STARTER_SERIES) {
        log(`📺 ${series.title}...`);

        // Characters — generate essential sprites only (front + neutral)
        for (const char of series.characters) {
          // Check vault — skip if essentials already cached
          const cached = await vault.getCharacter(char.name);
          const existing = cached?.sprites || {};
          const hasEssentials = ESSENTIAL_SPRITES.every(s => existing[s.id]);
          if (hasEssentials) {
            log(`♻️ ${char.name} essentials already in vault`);
            done += ESSENTIAL_SPRITES.length;
            onProgress && onProgress(Math.round(done / total * 100), `♻️ ${char.name} from vault`);
            continue;
          }

          log(`🎨 ${char.name} — generating essentials (${ESSENTIAL_SPRITES.length} sprites)...`);
          const sprites = { ...existing };

          for (const sp of ESSENTIAL_SPRITES) {
            if (sprites[sp.id]) { done++; continue; }
            try {
              sprites[sp.id] = await fetchWithRetry(
                `90s anime art style, full body character illustration, cel shading, vibrant colors, no text, no watermark, character: ${char.name}, ${char.desc}, ${sp.prompt}`
              );
              tick(`✅ ${char.name} ${sp.id}`);
            } catch(e) {
              log(`⚠ skip ${char.name} ${sp.id}: ${e.message}`);
              done++;
            }
            await sleep(2000); // 2s between sprites — avoids 402
          }

          await vault.saveCharacter(char.name, { name: char.name, desc: char.desc, sprites });
          log(`💾 Saved: ${char.name} (${Object.values(sprites).filter(Boolean).length} sprites — full sheet fills in background)`);
          await sleep(3000); // 3s between characters — lets Pollinations rate-limit reset
        }

        // Backgrounds
        for (const loc of series.locations) {
          const cached = await vault.getBackground(loc);
          if (cached && cached.dataUrl) {
            log(`♻️ BG cached: ${loc.slice(0,40)}`);
            done++;
            onProgress && onProgress(Math.round(done / total * 100), `♻️ BG: ${loc.slice(0,30)}...`);
            continue;
          }
          try {
            log(`🌄 BG: ${loc.slice(0,50)}...`);
            const dataUrl = await fetchWithRetry(
              `anime background scene, ${loc}, ${series.genre} style, cinematic wide shot, no characters, no text`
            );
            await vault.saveBackground(loc, { dataUrl, location: loc, series: series.id });
            tick(`✅ BG: ${loc.slice(0,30)}...`);
          } catch(e) {
            log(`⚠ BG skip: ${e.message}`);
            done++;
          }
          await sleep(2500); // 2.5s between backgrounds
        }
      }

      // Final stats
      const stats = await vault.getStats();
      const summary = {
        series:      STARTER_SERIES.length,
        characters:  stats.characters,
        backgrounds: stats.backgrounds,
        savedCalls:  stats.savedCalls,
      };
      log(`✅ Done! ${summary.characters} chars, ${summary.backgrounds} BGs in vault`);
      onDone && onDone(summary);

    } catch(e) {
      onError && onError('Starter Pack failed: ' + e.message);
    }
  },

  // Returns list of example prompts so user can try immediately after install
  getExamplePrompts() {
    return STARTER_SERIES.map(s => ({
      seriesTitle:  s.title,
      genre:        s.genre,
      characters:   s.characters.map(c => `${c.name}, ${c.desc}`),
      setting:      s.locations[0],
      userHint:     s.id === 'dragon_academy' ? 'Ryu discovers his dragon power for the first time' :
                    s.id === 'cyber_samurai'  ? 'Kira infiltrates the Oni\'s fortress' :
                                               'Hana reveals her true fox spirit form to Kenji',
    }));
  },

  STARTER_SERIES,
};

root.StarterPack = StarterPack;
if (typeof module !== 'undefined') module.exports = StarterPack;

})(typeof window !== 'undefined' ? window : global);
