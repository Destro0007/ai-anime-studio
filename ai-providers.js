/* AI Anime Studio V5.37 — Free AI Provider Chain
   Auto-switches between free tiers: images, voice, script, music
   Never pays — cycles through providers when quota hits */

(function(root) {
'use strict';

// ─── CONFIG (user pastes keys once in Settings) ───────────────────────────
const CFG_KEY = 'aias_ai_cfg';
function getCfg() {
  try { return JSON.parse(localStorage.getItem(CFG_KEY) || '{}'); } catch { return {}; }
}
function saveCfg(c) { localStorage.setItem(CFG_KEY, JSON.stringify(c)); }

// ─── PROVIDER CHAINS ──────────────────────────────────────────────────────

// IMAGE GENERATION — free tier chain
const IMAGE_PROVIDERS = [
  {
    name: 'Pollinations',
    key: null, // no key needed — unlimited free
    async generate(prompt) {
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=512&height=512&nologo=true&seed=${Date.now()}`;
      // Pollinations returns image directly
      return url; // return URL directly, no fetch needed
    }
  },
  {
    name: 'Hugging Face SD',
    key: 'hf_key',
    async generate(prompt) {
      const cfg = getCfg();
      const key = cfg.hf_key;
      if (!key) throw new Error('no_key');
      const r = await fetch('https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-2-1', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ inputs: prompt })
      });
      if (!r.ok) throw new Error(r.status);
      const blob = await r.blob();
      return URL.createObjectURL(blob);
    }
  },
  {
    name: 'Craiyon (fallback)',
    key: null,
    async generate(prompt) {
      // Craiyon public API
      const r = await fetch('https://backend.craiyon.com/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, token: null, model: 'art', negative_prompt: '' })
      });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      const b64 = j.images[0];
      const blob = await fetch(`data:image/png;base64,${b64}`).then(x => x.blob());
      return URL.createObjectURL(blob);
    }
  }
];

// TEXT / SCRIPT GENERATION — free tier chain
const TEXT_PROVIDERS = [
  {
    // ✅ NO KEY NEEDED — works for everyone out of the box
    name: 'Pollinations Text (free, no key)',
    key: null,
    async generate(prompt) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 35000);
      // Pollinations text API — completely free, no auth, no rate limits for reasonable use
      const r = await fetch('https://text.pollinations.ai/openai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'openai',
          messages: [{ role: 'user', content: prompt }],
          seed: Date.now() % 99999,
          private: true
        }),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (!r.ok) throw new Error('Pollinations ' + r.status);
      const j = await r.json();
      const text = j.choices?.[0]?.message?.content;
      if (!text) throw new Error('Pollinations empty response');
      return text;
    }
  },
  {
    name: 'Gemini Flash (free)',
    key: 'gemini_key',
    async generate(prompt) {
      const cfg = getCfg();
      const key = cfg.gemini_key;
      if (!key) throw new Error('no_key');
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 30000);
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (!r.ok) {
        const errText = await Promise.race([
          r.text().catch(()=>''),
          new Promise(res => setTimeout(() => res(''), 2000))
        ]);
        throw new Error(`Gemini ${r.status}: ${errText.slice(0,120)}`);
      }
      const j = await r.json();
      return j.candidates[0].content.parts[0].text;
    }
  },
  {
    name: 'OpenAI GPT-4o-mini',
    key: 'openai_key',
    async generate(prompt) {
      const cfg = getCfg();
      const key = cfg.openai_key;
      if (!key) throw new Error('no_key');
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'gpt-4o-mini', messages: [{ role: 'user', content: prompt }], max_tokens: 1000 })
      });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      return j.choices[0].message.content;
    }
  },
  {
    name: 'Mistral (free)',
    key: 'mistral_key',
    async generate(prompt) {
      const cfg = getCfg();
      const key = cfg.mistral_key;
      if (!key) throw new Error('no_key');
      const r = await fetch('https://api.mistral.ai/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'mistral-small-latest', messages: [{ role: 'user', content: prompt }] })
      });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      return j.choices[0].message.content;
    }
  },
  {
    name: 'Groq (free)',
    key: 'groq_key',
    async generate(prompt) {
      const cfg = getCfg();
      const key = cfg.groq_key;
      if (!key) throw new Error('no_key');
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'llama3-8b-8192', messages: [{ role: 'user', content: prompt }] })
      });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      return j.choices[0].message.content;
    }
  },
  {
    name: 'Cohere (free)',
    key: 'cohere_key',
    async generate(prompt) {
      const cfg = getCfg();
      const key = cfg.cohere_key;
      if (!key) throw new Error('no_key');
      const r = await fetch('https://api.cohere.ai/v1/generate', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'command', prompt, max_tokens: 800 })
      });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      return j.generations[0].text;
    }
  }
];

// VOICE / TTS — free tier chain
const VOICE_PROVIDERS = [
  {
    name: 'Web Speech API (always free)',
    key: null,
    async speak(text, options = {}) {
      return new Promise((resolve, reject) => {
        if (!window.speechSynthesis) return reject(new Error('unsupported'));
        const utt = new SpeechSynthesisUtterance(text);
        utt.rate = options.rate || 0.9;
        utt.pitch = options.pitch || 1.0;
        utt.volume = options.volume || 1.0;
        const voices = speechSynthesis.getVoices();
        if (voices.length) utt.voice = voices.find(v => v.lang.startsWith('en')) || voices[0];
        utt.onend = resolve;
        utt.onerror = reject;
        speechSynthesis.speak(utt);
        resolve({ type: 'speech_synthesis', utterance: utt });
      });
    },
    async toBlob(text, options = {}) {
      // Web Speech can't export to blob — returns null, caller falls back to next
      throw new Error('no_blob');
    }
  },
  {
    name: 'ElevenLabs (free tier)',
    key: 'elevenlabs_key',
    async toBlob(text, options = {}) {
      const cfg = getCfg();
      const key = cfg.elevenlabs_key;
      if (!key) throw new Error('no_key');
      const voiceId = options.voiceId || '21m00Tcm4TlvDq8ikWAM'; // Rachel (free)
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, model_id: 'eleven_monolingual_v1', voice_settings: { stability: 0.5, similarity_boost: 0.75 } })
      });
      if (!r.ok) throw new Error(r.status);
      return await r.blob();
    }
  },
  {
    name: 'OpenAI TTS (free credits)',
    key: 'openai_key',
    async toBlob(text, options = {}) {
      const cfg = getCfg();
      const key = cfg.openai_key;
      if (!key) throw new Error('no_key');
      const r = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'tts-1', input: text, voice: options.voice || 'nova' })
      });
      if (!r.ok) throw new Error(r.status);
      return await r.blob();
    }
  }
];

// MUSIC GENERATION — free tier chain
const MUSIC_PROVIDERS = [
  {
    name: 'Mubert (free)',
    key: 'mubert_key',
    async generate(mood, duration = 30) {
      const cfg = getCfg();
      const key = cfg.mubert_key;
      if (!key) throw new Error('no_key');
      const r = await fetch('https://api-b2b.mubert.com/v2/RecordTrackTTM', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method: 'RecordTrackTTM', params: { pat: key, text: mood, mode: 'track', duration, format: 'mp3' } })
      });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      return j.data?.tasks?.[0]?.download_link || null;
    }
  },
  {
    name: 'Beatoven (free tier)',
    key: 'beatoven_key',
    async generate(mood) {
      const cfg = getCfg();
      const key = cfg.beatoven_key;
      if (!key) throw new Error('no_key');
      const r = await fetch('https://public-api.beatoven.ai/api/v1/tracks', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: { text: mood }, format: 'mp3', duration: 30000 })
      });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      return j.download_url || null;
    }
  }
];

// ─── AUTO-FALLBACK ENGINE ─────────────────────────────────────────────────

async function tryChain(providers, method, args, onProgress) {
  const errors = [];
  for (let i = 0; i < providers.length; i++) {
    const p = providers[i];
    try {
      onProgress && onProgress(`Trying ${p.name}...`);
      const result = await p[method](...args);
      if (result) {
        onProgress && onProgress(`✓ ${p.name}`);
        return { result, provider: p.name };
      }
    } catch (e) {
      const code = String(e.message || e);
      errors.push(`${p.name}: ${code}`);
      if (code === 'no_key') continue; // skip — no key configured
      if (code === '429' || code === '503') continue; // quota hit — try next
      if (code === '401' || code === '403') continue; // auth failed — try next
      // For unknown errors, still try next
      continue;
    }
  }
  throw new Error('All providers failed: ' + errors.join(' | '));
}

// ─── PUBLIC API ───────────────────────────────────────────────────────────

const AI = {

  // Raw text generation — calls provider directly with your prompt (no wrapping)
  async generateText(prompt, onProgress) {
    const { result, provider } = await tryChain(TEXT_PROVIDERS, 'generate', [prompt], onProgress);
    return { text: result, provider };
  },

  // Generate image for a scene/character description
  async generateImage(prompt, onProgress) {
    return tryChain(IMAGE_PROVIDERS, 'generate', [prompt], onProgress);
  },

  // Generate script/story breakdown from a prompt
  async generateScript(storyPrompt, onProgress) {
    const sysPrompt = `You are an anime film director. Break this story into scenes for an animation studio.
Return JSON only, no markdown, in this format:
{
  "title": "Film Title",
  "scenes": [
    {
      "id": "scene_1",
      "setting": "location description",
      "background": "day-meadow OR night-city OR indoor-room",
      "characters": [{"name":"CharName","role":"hero/villain/side"}],
      "dialogue": [{"character":"Name","line":"What they say"}],
      "action": "Brief action description",
      "mood": "happy/tense/sad/exciting/peaceful"
    }
  ],
  "characters": [{"name":"Name","description":"appearance","color":"#hex"}]
}
Story: ${storyPrompt}`;
    const { result, provider } = await tryChain(TEXT_PROVIDERS, 'generate', [sysPrompt], onProgress);
    try {
      const clean = result.replace(/```json\n?/g,'').replace(/```\n?/g,'').trim();
      return { data: JSON.parse(clean), provider };
    } catch {
      return { data: { title: 'Generated Film', raw: result }, provider };
    }
  },

  // Generate voice audio for dialogue
  async generateVoice(text, options, onProgress) {
    // Try blob-capable providers first
    const blobProviders = VOICE_PROVIDERS.filter(p => p.toBlob);
    try {
      const { result, provider } = await tryChain(blobProviders, 'toBlob', [text, options || {}], onProgress);
      return { url: URL.createObjectURL(result), provider };
    } catch {
      // Fall back to Web Speech (no blob, but plays live)
      onProgress && onProgress('Using device voice synthesis...');
      await VOICE_PROVIDERS[0].speak(text, options || {});
      return { url: null, provider: 'Web Speech API' };
    }
  },

  // Generate background music
  async generateMusic(mood, onProgress) {
    try {
      const { result, provider } = await tryChain(MUSIC_PROVIDERS, 'generate', [mood, 30], onProgress);
      return { url: result, provider };
    } catch {
      return { url: null, provider: null, error: 'No music provider configured' };
    }
  },

  // ── GENERATE EVERYTHING from one story prompt ──────────────────────────
  async generateAll(storyPrompt, onProgress, onSceneReady) {
    const log = msg => { onProgress && onProgress(msg); console.log('[AI]', msg); };

    log('📖 Generating script...');
    const { data: script, provider: sp } = await AI.generateScript(storyPrompt, log);
    log(`✓ Script from ${sp}: "${script.title}" — ${(script.scenes||[]).length} scenes`);

    const output = { title: script.title, characters: {}, scenes: [], voices: {} };

    // Generate character images
    if (script.characters) {
      for (const ch of script.characters) {
        log(`🎨 Generating character: ${ch.name}...`);
        try {
          const imgPrompt = `anime character portrait, ${ch.description || ch.name}, ${ch.name}, clean white background, studio lighting`;
          const { result: imgUrl, provider: ip } = await AI.generateImage(imgPrompt, log);
          output.characters[ch.name] = { ...ch, imageUrl: imgUrl, imageProvider: ip };
          log(`✓ ${ch.name} image from ${ip}`);
        } catch (e) {
          log(`⚠ ${ch.name} image skipped: ${e.message}`);
          output.characters[ch.name] = ch;
        }
      }
    }

    // Generate scenes
    for (const sc of (script.scenes || [])) {
      log(`🎬 Scene: ${sc.id}...`);
      const sceneOut = { ...sc, backgroundUrl: null, voices: [] };

      // Background image
      try {
        const bgPrompt = `anime background, ${sc.setting}, ${sc.mood || ''} mood, no characters, cinematic`;
        const { result: bgUrl } = await AI.generateImage(bgPrompt, log);
        sceneOut.backgroundUrl = bgUrl;
      } catch (e) { log(`⚠ Background skipped: ${e.message}`); }

      // Voice lines
      for (const dl of (sc.dialogue || [])) {
        try {
          log(`🎤 Voicing: "${dl.line.slice(0,30)}..."`);
          const { url, provider: vp } = await AI.generateVoice(dl.line, {}, log);
          sceneOut.voices.push({ ...dl, audioUrl: url, provider: vp });
        } catch (e) { sceneOut.voices.push({ ...dl, audioUrl: null }); }
      }

      output.scenes.push(sceneOut);
      onSceneReady && onSceneReady(sceneOut);
    }

    // Background music for first scene mood
    const firstMood = (script.scenes||[{}])[0]?.mood || 'cinematic anime';
    log(`🎵 Generating music: ${firstMood}...`);
    try {
      const { url: musicUrl, provider: mp } = await AI.generateMusic(firstMood, log);
      output.musicUrl = musicUrl;
      output.musicProvider = mp;
    } catch (e) { log(`⚠ Music skipped: ${e.message}`); }

    log('✅ Generation complete!');
    return output;
  },

  // ── PLAIN TEXT GENERATION (for Story Bible, Continuity Guard etc.) ───────
  // Returns a plain string, not structured JSON
  async _textGenerate(prompt) {
    const { result } = await tryChain(TEXT_PROVIDERS, 'generate', [prompt], null);
    return result;
  },

  // ── SETTINGS ─────────────────────────────────────────────────────────────
  getKeys() { return getCfg(); },
  saveKeys(keys) { saveCfg({ ...getCfg(), ...keys }); },

  // Which providers are available (key set or keyless)
  status() {
    const cfg = getCfg();
    return {
      image: IMAGE_PROVIDERS.map(p => ({ name: p.name, ready: !p.key || !!cfg[p.key] })),
      text:  TEXT_PROVIDERS.map(p =>  ({ name: p.name, ready: !p.key || !!cfg[p.key] })),
      voice: VOICE_PROVIDERS.map(p => ({ name: p.name, ready: !p.key || !!cfg[p.key] })),
      music: MUSIC_PROVIDERS.map(p => ({ name: p.name, ready: !p.key || !!cfg[p.key] }))
    };
  }
};

// Expose
if (typeof module !== 'undefined') module.exports = AI;
root.StudioAI = AI;

})(typeof window !== 'undefined' ? window : global);
