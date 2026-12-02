/* AI Anime Studio V5.82 — Starter Pack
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

const ANGLES = [
  { id: 'angle_front',   prompt: 'front view, standing, full body' },
  { id: 'angle_three_q', prompt: 'three-quarter angle view, full body' },
  { id: 'angle_side',    prompt: 'side profile view, full body' },
  { id: 'angle_back_q',  prompt: 'three-quarter back view, full body' },
  { id: 'angle_back',    prompt: 'back view, full body' },
];
const EXPRESSIONS = [
  { id: 'expr_neutral',    prompt: 'neutral calm expression, face close-up portrait' },
  { id: 'expr_happy',      prompt: 'big happy smile expression, face close-up portrait' },
  { id: 'expr_sad',        prompt: 'sad tearful expression, face close-up portrait' },
  { id: 'expr_angry',      prompt: 'fierce angry expression, face close-up portrait' },
  { id: 'expr_shocked',    prompt: 'wide-eyed shocked expression, face close-up portrait' },
  { id: 'expr_determined', prompt: 'serious determined expression, face close-up portrait' },
];

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// Pollinations endpoint variants — try each on failure
const POLL_MODELS = ['flux', 'turbo', 'flux-realism'];

async function fetchImageAsDataUrl(prompt, attempt) {
  const model = POLL_MODELS[(attempt || 0) % POLL_MODELS.length];
  const full  = `90s anime art style, cel shading, vibrant colors, no text, no watermark, ${prompt}`;
  const enc   = encodeURIComponent(full);
  const seed  = Math.floor(Math.random() * 999999);
  const url   = `https://image.pollinations.ai/prompt/${enc}?width=512&height=512&seed=${seed}&nologo=true&model=${model}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000); // 45s timeout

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

// Fetch with auto-retry: 3 attempts, increasing delays, rotating models
async function fetchWithRetry(prompt, maxTries) {
  maxTries = maxTries || 3;
  let lastErr;
  for (let i = 0; i < maxTries; i++) {
    if (i > 0) {
      const delay = 2000 + i * 1500; // 3.5s, 5s between retries
      await sleep(delay);
    }
    try {
      return await fetchImageAsDataUrl(prompt, i);
    } catch(e) {
      lastErr = e;
      // 402 = rate limit — wait longer before retry
      if (e.message.includes('402')) await sleep(3000);
    }
  }
  throw lastErr;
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
      // Total tasks: (chars × 11 sprites) + backgrounds
      const totalChars = STARTER_SERIES.reduce((n, s) => n + s.characters.length, 0);
      const totalBGs   = STARTER_SERIES.reduce((n, s) => n + s.locations.length, 0);
      const total      = totalChars * 11 + totalBGs;

      function tick(msg) {
        done++;
        const pct = Math.round(done / total * 100);
        onProgress && onProgress(pct, msg);
      }

      for (const series of STARTER_SERIES) {
        log(`📺 ${series.title}...`);

        // Characters
        for (const char of series.characters) {
          // Check vault — skip if already complete
          const cached = await vault.getCharacter(char.name);
          const existing = cached?.sprites ? Object.keys(cached.sprites).length : 0;
          if (existing >= 11) {
            log(`♻️ ${char.name} already complete`);
            done += 11;
            onProgress && onProgress(Math.round(done / total * 100), `♻️ ${char.name} from vault`);
            continue;
          }

          log(`🎨 ${char.name} — generating sprites...`);
          const sprites = cached?.sprites ? { ...cached.sprites } : {};

          for (const ang of ANGLES) {
            if (sprites[ang.id]) { done++; continue; }
            try {
              sprites[ang.id] = await fetchWithRetry(`${char.desc}, ${ang.prompt}`);
              tick(`✅ ${char.name} ${ang.id}`);
            } catch(e) {
              log(`⚠ skip ${char.name} ${ang.id}: ${e.message}`);
              done++;
            }
            await sleep(1200);
          }

          for (const exp of EXPRESSIONS) {
            if (sprites[exp.id]) { done++; continue; }
            try {
              sprites[exp.id] = await fetchWithRetry(`${char.desc}, ${exp.prompt}`);
              tick(`✅ ${char.name} ${exp.id}`);
            } catch(e) {
              log(`⚠ skip ${char.name} ${exp.id}: ${e.message}`);
              done++;
            }
            await sleep(1200);
          }

          await vault.saveCharacter(char.name, { name: char.name, desc: char.desc, sprites });
          log(`💾 Saved: ${char.name} (${Object.values(sprites).filter(Boolean).length}/11 sprites)`);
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
          await sleep(1500);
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
