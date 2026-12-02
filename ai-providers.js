/* AI Anime Studio V5.90 — 100% Free AI Provider Chain
   ZERO KEY NEEDED for full functionality.
   Every feature works out of the box — no signup, no login, no credit card.

   Provider priority (V5.90):
   TEXT  : Pollinations openai → Pollinations mistral (new) → Pollinations GET
           → Gemini Flash (if key) → Groq Llama3 (if key) → Mistral (if key)
   IMAGE : Pollinations flux → turbo → flux-realism (Retry-After header now respected)
   VOICE : Web Speech API (built into Android)
   MUSIC : Web Audio API (synthesised in-browser, no server needed)
*/

(function(root) {
'use strict';

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const CFG_KEY = 'aias_ai_cfg';
function getCfg()  { try { return JSON.parse(localStorage.getItem(CFG_KEY)||'{}'); } catch { return {}; } }
function saveCfg(c){ localStorage.setItem(CFG_KEY, JSON.stringify(c)); }

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function sleep(ms){ return new Promise(r => setTimeout(r, ms)); }

async function fetchWithTimeout(url, opts, timeoutMs) {
  const ctrl = new AbortController();
  const tid  = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { ...opts, signal: ctrl.signal });
    return r;
  } finally { clearTimeout(tid); }
}

// Extract clean JSON from AI response (handles markdown fences)
function extractJSON(raw) {
  const clean = raw.replace(/```json\s*/gi,'').replace(/```\s*/g,'').trim();
  const s = clean.indexOf('{'), e = clean.lastIndexOf('}');
  if (s === -1 || e === -1) throw new Error('No JSON in response');
  return JSON.parse(clean.slice(s, e+1));
}

// ─── TEXT GENERATION PROVIDERS ────────────────────────────────────────────────
// Tried in order. Skips any provider that throws 'no_key'.
// Rate-limit (402/429) triggers a 36-second wait then retry on the same provider.

const TEXT_PROVIDERS = [

  // ══════════════════════════════════════════════════════════════════════════
  // 1. POLLINATIONS TEXT (POST) — GPT-4o class, NO KEY, NO LOGIN, FREE
  //    Rate: 1 req / 30s per IP. We wait and retry automatically.
  // ══════════════════════════════════════════════════════════════════════════
  {
    name: 'Pollinations (POST)',
    key: null,
    async generate(prompt, onProgress) {
      if (onProgress) onProgress('🌸 Using free AI (Pollinations)...');
      for (let attempt = 0; attempt < 3; attempt++) {
        const r = await fetchWithTimeout('https://text.pollinations.ai/openai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'openai',
            messages: [{ role: 'system', content: 'You are an anime story writer. Reply with valid JSON only, no markdown.' },
                       { role: 'user',   content: prompt }],
            seed: (Date.now() + attempt * 7) % 99999,
            private: true,
            json_mode: true
          })
        }, 90000); // 90s — mobile can be very slow (seen 0.76 KB/s on 5G)
        if (r.status === 402 || r.status === 429) {
          // Read Retry-After header (Pollinations API docs: returns exact seconds to wait)
          const retryAfter = parseInt(r.headers.get('Retry-After') || '35');
          if (onProgress) onProgress(`⏳ AI busy — waiting ${retryAfter}s (Pollinations says so)...`);
          await sleep(retryAfter * 1000);
          continue;
        }
        if (!r.ok) throw new Error('Pollinations POST ' + r.status);
        const j = await r.json();
        const text = j.choices?.[0]?.message?.content || j.text;
        if (!text) throw new Error('Pollinations empty');
        return text;
      }
      throw new Error('Pollinations rate limited after retries');
    }
  },

  // ══════════════════════════════════════════════════════════════════════════
  // 2. POLLINATIONS TEXT (mistral model) — different model = separate rate limit
  //    Free, no key. Useful when openai model is rate-limited.
  // ══════════════════════════════════════════════════════════════════════════
  {
    name: 'Pollinations (mistral)',
    key: null,
    async generate(prompt, onProgress) {
      if (onProgress) onProgress('🌸 Free AI (mistral model)...');
      for (let attempt = 0; attempt < 2; attempt++) {
        const r = await fetchWithTimeout('https://text.pollinations.ai/openai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'mistral',
            messages: [{ role: 'system', content: 'You are an anime story writer. Reply with valid JSON only, no markdown.' },
                       { role: 'user',   content: prompt }],
            seed: (Date.now() + attempt * 13) % 99999,
            private: true
          })
        }, 90000); // 90s timeout for slow mobile
        if (r.status === 402 || r.status === 429) {
          const retryAfter = parseInt(r.headers.get('Retry-After') || '35');
          if (onProgress) onProgress(`⏳ Mistral busy — waiting ${retryAfter}s...`);
          await sleep(retryAfter * 1000);
          continue;
        }
        if (!r.ok) throw new Error('Pollinations mistral ' + r.status);
        const j = await r.json();
        const text = j.choices?.[0]?.message?.content || j.text;
        if (!text) throw new Error('Pollinations mistral empty');
        return text;
      }
      throw new Error('Pollinations mistral rate limited');
    }
  },

  // ══════════════════════════════════════════════════════════════════════════
  // 3. POLLINATIONS TEXT (GET) — simplest fallback, same free tier
  // ══════════════════════════════════════════════════════════════════════════
  {
    name: 'Pollinations (GET)',
    key: null,
    async generate(prompt, onProgress) {
      if (onProgress) onProgress('🌸 Free AI (GET fallback)...');
      const short = prompt.slice(0, 1800);
      const url = `https://text.pollinations.ai/${encodeURIComponent(short)}?json=true&seed=${Date.now()%9999}&system=${encodeURIComponent('Reply with valid JSON only, no markdown.')}`;
      for (let attempt = 0; attempt < 2; attempt++) {
        const r = await fetchWithTimeout(url, {}, 90000); // 90s for slow mobile
        if (r.status === 402 || r.status === 429) {
          const retryAfter = parseInt(r.headers.get('Retry-After') || '35');
          await sleep(retryAfter * 1000);
          continue;
        }
        if (!r.ok) throw new Error('Pollinations GET ' + r.status);
        const text = await r.text();
        if (!text) throw new Error('Pollinations GET empty');
        return text;
      }
      throw new Error('Pollinations GET rate limited');
    }
  },

  // ══════════════════════════════════════════════════════════════════════════
  // 3. GEMINI 2.0 FLASH — optional upgrade (user pastes key in settings)
  // ══════════════════════════════════════════════════════════════════════════
  {
    name: 'Gemini 2.0 Flash',
    key: 'gemini_key',
    async generate(prompt, onProgress) {
      const key = getCfg().gemini_key;
      if (!key) throw new Error('no_key');
      if (onProgress) onProgress('⚡ Using Gemini AI...');
      const r = await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
        { method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({ contents:[{ parts:[{ text: prompt }] }],
            generationConfig:{ responseMimeType:'application/json' } }) },
        30000
      );
      if (!r.ok) {
        const e = await Promise.race([r.text().catch(()=>''), sleep(2000).then(()=>'')]);
        throw new Error(`Gemini ${r.status}: ${String(e).slice(0,100)}`);
      }
      const j = await r.json();
      return j.candidates[0].content.parts[0].text;
    }
  },

  // ══════════════════════════════════════════════════════════════════════════
  // 4. GROQ — llama3 70B, optional (user key)
  // ══════════════════════════════════════════════════════════════════════════
  {
    name: 'Groq Llama3',
    key: 'groq_key',
    async generate(prompt, onProgress) {
      const key = getCfg().groq_key;
      if (!key) throw new Error('no_key');
      if (onProgress) onProgress('🦙 Using Groq AI...');
      const r = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
        method:'POST',
        headers:{ Authorization:`Bearer ${key}`, 'Content-Type':'application/json' },
        body: JSON.stringify({ model:'llama3-70b-8192', messages:[{role:'user',content:prompt}], response_format:{type:'json_object'} })
      }, 25000);
      if (!r.ok) throw new Error('Groq ' + r.status);
      const j = await r.json();
      return j.choices[0].message.content;
    }
  },

  // ══════════════════════════════════════════════════════════════════════════
  // 5. MISTRAL — optional (user key)
  // ══════════════════════════════════════════════════════════════════════════
  {
    name: 'Mistral',
    key: 'mistral_key',
    async generate(prompt, onProgress) {
      const key = getCfg().mistral_key;
      if (!key) throw new Error('no_key');
      if (onProgress) onProgress('🌊 Using Mistral AI...');
      const r = await fetchWithTimeout('https://api.mistral.ai/v1/chat/completions', {
        method:'POST',
        headers:{ Authorization:`Bearer ${key}`, 'Content-Type':'application/json' },
        body: JSON.stringify({ model:'mistral-small-latest', messages:[{role:'user',content:prompt}] })
      }, 25000);
      if (!r.ok) throw new Error('Mistral ' + r.status);
      const j = await r.json();
      return j.choices[0].message.content;
    }
  }
];

// ─── IMAGE GENERATION PROVIDERS ───────────────────────────────────────────────
const IMAGE_PROVIDERS = [

  // ══════════════════════════════════════════════════════════════════════════
  // 1. POLLINATIONS IMAGE — Stable Diffusion XL, NO KEY, free
  //    Returns a URL directly — no fetch, no CORS issues
  // ══════════════════════════════════════════════════════════════════════════
  {
    name: 'Pollinations Image',
    key: null,
    async generate(prompt) {
      // Anime-style prefix makes output look great
      const animePrompt = `anime style, cel shading, vibrant colors, ${prompt}, high quality illustration`;
      const seed = Math.floor(Math.random() * 99999);
      return `https://image.pollinations.ai/prompt/${encodeURIComponent(animePrompt)}?width=512&height=512&nologo=true&seed=${seed}&model=flux`;
    }
  },

  // ══════════════════════════════════════════════════════════════════════════
  // 2. Hugging Face — optional (user key)
  // ══════════════════════════════════════════════════════════════════════════
  {
    name: 'HuggingFace SD',
    key: 'hf_key',
    async generate(prompt) {
      const key = getCfg().hf_key;
      if (!key) throw new Error('no_key');
      const r = await fetchWithTimeout(
        'https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-xl-base-1.0',
        { method:'POST', headers:{ Authorization:`Bearer ${key}`, 'Content-Type':'application/json' },
          body: JSON.stringify({ inputs: prompt }) },
        45000
      );
      if (!r.ok) throw new Error('HF ' + r.status);
      const blob = await r.blob();
      return URL.createObjectURL(blob);
    }
  }
];

// ─── VOICE / TTS ──────────────────────────────────────────────────────────────
// Web Speech API — built into every Android WebView, completely free
const VOICE_PROVIDERS = [
  {
    name: 'Web Speech (built-in)',
    key: null,
    async speak(text, options = {}) {
      if (!window.speechSynthesis) throw new Error('unsupported');
      return new Promise((resolve) => {
        speechSynthesis.cancel();
        const utt    = new SpeechSynthesisUtterance(text);
        utt.rate     = options.rate  || 0.88;
        utt.pitch    = options.pitch || 1.05;
        utt.volume   = options.volume|| 1.0;
        const voices = speechSynthesis.getVoices();
        if (voices.length) {
          utt.voice = voices.find(v => v.lang.startsWith('en-') && v.name.includes('Female'))
                   || voices.find(v => v.lang.startsWith('en'))
                   || voices[0];
        }
        utt.onend   = resolve;
        utt.onerror = resolve; // don't block on speech error
        speechSynthesis.speak(utt);
      });
    }
  }
];

// ─── MUSIC — Web Audio API (100% offline, no server) ─────────────────────────
// Generates looping background music using oscillators.
// Mood → scale + BPM mapping for anime feel.
const MUSIC_MOODS = {
  tense:     { scale:[0,2,3,5,7,8,10], bpm:140, wave:'sawtooth', base:220 },
  sad:       { scale:[0,2,3,5,7,8,10], bpm:72,  wave:'sine',     base:196 },
  happy:     { scale:[0,2,4,5,7,9,11], bpm:128, wave:'triangle', base:261 },
  epic:      { scale:[0,2,4,7,9],      bpm:160, wave:'square',   base:174 },
  peaceful:  { scale:[0,2,4,5,7,9,11], bpm:80,  wave:'sine',     base:261 },
  mysterious:{ scale:[0,1,4,5,7,8,11], bpm:90,  wave:'triangle', base:220 },
  default:   { scale:[0,2,4,5,7,9,11], bpm:110, wave:'sine',     base:220 }
};

let _audioCtx = null;
let _musicNodes = [];

function stopMusic() {
  _musicNodes.forEach(n => { try { n.stop(); } catch {} });
  _musicNodes = [];
}

function playMusic(mood) {
  stopMusic();
  try {
    if (!_audioCtx) _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const ctx = _audioCtx;
    const cfg = MUSIC_MOODS[mood] || MUSIC_MOODS.default;
    const { scale, bpm, wave, base } = cfg;
    const beatLen = 60 / bpm;
    const gain = ctx.createGain();
    gain.gain.value = 0.08; // gentle background volume
    gain.connect(ctx.destination);

    // Generate a simple repeating melody
    const melody = [0,2,4,2,0,4,2,0,4,0,2,4].map(i => scale[i % scale.length]);
    let time = ctx.currentTime + 0.1;

    function scheduleMeasure() {
      melody.forEach((semitone, i) => {
        const freq = base * Math.pow(2, semitone / 12);
        const osc  = ctx.createOscillator();
        const env  = ctx.createGain();
        osc.type = wave;
        osc.frequency.value = freq;
        osc.connect(env);
        env.connect(gain);
        env.gain.setValueAtTime(0, time + i * beatLen);
        env.gain.linearRampToValueAtTime(1, time + i * beatLen + 0.02);
        env.gain.linearRampToValueAtTime(0, time + i * beatLen + beatLen * 0.8);
        osc.start(time + i * beatLen);
        osc.stop(time + i * beatLen + beatLen);
        _musicNodes.push(osc);
      });
      time += melody.length * beatLen;
      // Keep looping as long as audio context is running
      if (ctx.state === 'running') {
        setTimeout(scheduleMeasure, (melody.length * beatLen - 0.5) * 1000);
      }
    }
    scheduleMeasure();
  } catch(e) { console.warn('Music:', e.message); }
}

// ─── PROVIDER RUNNER ──────────────────────────────────────────────────────────
async function tryChain(providers, method, args, onProgress) {
  const errors = [];
  for (const p of providers) {
    try {
      const result = await p[method](...args, onProgress);
      if (onProgress) onProgress(`✅ ${p.name} responded`);
      return { result, provider: p.name };
    } catch(e) {
      if (e.message === 'no_key') continue; // skip silently
      errors.push(`${p.name}: ${e.message}`);
      if (onProgress) onProgress(`⚠ ${p.name} failed, trying next...`);
    }
  }
  throw new Error('All providers failed: ' + errors.join(' | '));
}

// ─── PUBLIC API ───────────────────────────────────────────────────────────────
const StudioAI = {

  // Generate anime episode script — returns { text, provider }
  async generateText(prompt, onProgress) {
    const { result, provider } = await tryChain(TEXT_PROVIDERS, 'generate', [prompt], onProgress);
    return { text: result, provider };
  },

  // Alias for compatibility
  async generateScript(prompt, onProgress) {
    const { text, provider } = await StudioAI.generateText(prompt, onProgress);
    try { return { data: extractJSON(text), provider }; }
    catch { return { data: text, provider }; }
  },

  // Generate character / scene image — returns URL string
  async generateImage(prompt, onProgress) {
    if (onProgress) onProgress('🎨 Drawing image...');
    const { result, provider } = await tryChain(IMAGE_PROVIDERS, 'generate', [prompt]);
    return { url: result, provider };
  },

  // Text-to-speech
  async speak(text, options) {
    const { result } = await tryChain(VOICE_PROVIDERS, 'speak', [text, options || {}]);
    return result;
  },

  // Background music
  playMusic,
  stopMusic,

  // Extract JSON helper (exposed for modules that need it)
  extractJSON,

  // Key management
  saveKeys(keys) {
    const cfg = getCfg();
    Object.assign(cfg, keys);
    saveCfg(cfg);
  },
  getKeys() { return getCfg(); },
  hasKey(name) { return !!(getCfg()[name]); },

  // Returns list of which providers are available (for settings UI)
  providerStatus() {
    const cfg = getCfg();
    return [
      { name:'Pollinations Text', free:true,  active:true,          label:'No key needed ✅' },
      { name:'Gemini Flash',      free:true,  active:!!cfg.gemini_key, label: cfg.gemini_key ? '🔑 Key set' : 'Optional — paste key' },
      { name:'Groq Llama3',       free:true,  active:!!cfg.groq_key,   label: cfg.groq_key   ? '🔑 Key set' : 'Optional' },
      { name:'Mistral',           free:true,  active:!!cfg.mistral_key, label: cfg.mistral_key? '🔑 Key set' : 'Optional' },
      { name:'Pollinations Image',free:true,  active:true,          label:'No key needed ✅' },
      { name:'Web Speech TTS',    free:true,  active:true,          label:'Built-in ✅' },
      { name:'Web Audio Music',   free:true,  active:true,          label:'Built-in ✅' },
    ];
  }
};

if (typeof module !== 'undefined') module.exports = StudioAI;
root.StudioAI = StudioAI;

})(typeof window !== 'undefined' ? window : global);
