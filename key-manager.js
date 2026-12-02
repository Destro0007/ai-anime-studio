/* AI Anime Studio V5.93 — Key Manager Plugin
   Stores MULTIPLE keys per provider. Auto-rotates when one hits rate limit or quota.
   User logs in once per provider — the app never runs out of AI as long as one key works.
   Zero server — all keys stored in localStorage on device only.

   Supported providers (all FREE signup, no credit card):
   Text: Gemini Flash, Groq, OpenRouter, Mistral, Cloudflare, Cohere
   Image: HuggingFace, Stability AI, Together AI
*/

(function(root) {
'use strict';

const STORE_KEY = 'aas_keymanager_v1';

// ─── PROVIDER CATALOGUE ───────────────────────────────────────────────────────
// Everything a user needs to know to get a free key
const PROVIDERS = [
  // ── TEXT ──────────────────────────────────────────────────────────────────
  {
    id: 'gemini',
    name: 'Google Gemini Flash',
    type: 'text',
    emoji: '⚡',
    color: '#4285f4',
    model: 'gemini-2.0-flash',
    freeLimit: '1,500 req/day · 15 RPM',
    getUrl: 'https://aistudio.google.com/app/apikey',
    howTo: 'Go to Google AI Studio → Create API key → Copy & paste here',
    testUrl: (key) => `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
    testBody: () => JSON.stringify({ contents:[{parts:[{text:'Say OK'}]}], generationConfig:{maxOutputTokens:5} }),
    testMethod: 'POST',
    testHeaders: {'Content-Type':'application/json'},
    parseTest: (j) => j.candidates?.[0]?.content?.parts?.[0]?.text || 'ok',
    isExhausted: (status) => status === 429 || status === 403,
    call: async (key, prompt, fetchFn) => {
      const r = await fetchFn(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
        { method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({ contents:[{parts:[{text:prompt}]}], generationConfig:{maxOutputTokens:600, responseMimeType:'application/json'} }) },
        40000
      );
      if (!r.ok) { const e=await r.text().catch(()=>''); throw new Error(`Gemini ${r.status}: ${e.slice(0,60)}`); }
      const j = await r.json();
      return j.candidates[0].content.parts[0].text;
    }
  },
  {
    id: 'groq',
    name: 'Groq (Llama 70B)',
    type: 'text',
    emoji: '🦙',
    color: '#f97316',
    model: 'llama3-70b-8192',
    freeLimit: '30 RPM · 14,400 req/day',
    getUrl: 'https://console.groq.com/keys',
    howTo: 'Sign up at Groq → API Keys → Create key → Copy & paste here',
    isExhausted: (status) => status === 429 || status === 401,
    call: async (key, prompt, fetchFn) => {
      const r = await fetchFn('https://api.groq.com/openai/v1/chat/completions', {
        method:'POST',
        headers:{ Authorization:`Bearer ${key}`, 'Content-Type':'application/json' },
        body: JSON.stringify({ model:'llama3-70b-8192', messages:[{role:'user',content:prompt}], max_tokens:600, response_format:{type:'json_object'} })
      }, 30000);
      if (!r.ok) throw new Error('Groq ' + r.status);
      return (await r.json()).choices[0].message.content;
    }
  },
  {
    id: 'openrouter',
    name: 'OpenRouter (Free models)',
    type: 'text',
    emoji: '🔀',
    color: '#8b5cf6',
    model: 'google/gemma-3-27b-it:free',
    freeLimit: '20 RPM · 50 req/day (free) — upgrade for more',
    getUrl: 'https://openrouter.ai/settings/keys',
    howTo: 'Sign up at OpenRouter → Keys → Create key → Copy & paste here. Free models have :free suffix',
    isExhausted: (status) => status === 429 || status === 402,
    call: async (key, prompt, fetchFn) => {
      const r = await fetchFn('https://openrouter.ai/api/v1/chat/completions', {
        method:'POST',
        headers:{ Authorization:`Bearer ${key}`, 'Content-Type':'application/json', 'HTTP-Referer':'https://github.com/Destro0007/ai-anime-studio' },
        body: JSON.stringify({ model:'google/gemma-3-27b-it:free', messages:[{role:'user',content:prompt}], max_tokens:600 })
      }, 40000);
      if (!r.ok) throw new Error('OpenRouter ' + r.status);
      return (await r.json()).choices[0].message.content;
    }
  },
  {
    id: 'cohere',
    name: 'Cohere Command',
    type: 'text',
    emoji: '🌊',
    color: '#06b6d4',
    model: 'command-r',
    freeLimit: '1,000 req/month free tier',
    getUrl: 'https://dashboard.cohere.com/api-keys',
    howTo: 'Sign up at Cohere → API Keys → Copy the trial key → Paste here',
    isExhausted: (status) => status === 429 || status === 402,
    call: async (key, prompt, fetchFn) => {
      const r = await fetchFn('https://api.cohere.com/v2/chat', {
        method:'POST',
        headers:{ Authorization:`Bearer ${key}`, 'Content-Type':'application/json' },
        body: JSON.stringify({ model:'command-r', messages:[{role:'user',content:prompt}], max_tokens:600 })
      }, 40000);
      if (!r.ok) throw new Error('Cohere ' + r.status);
      const j = await r.json();
      return j.message?.content?.[0]?.text || j.text || '';
    }
  },
  {
    id: 'mistral',
    name: 'Mistral AI',
    type: 'text',
    emoji: '🌪️',
    color: '#f59e0b',
    model: 'mistral-small-latest',
    freeLimit: 'Free tier (limited)',
    getUrl: 'https://console.mistral.ai/api-keys',
    howTo: 'Sign up at Mistral → API Keys → Create key → Paste here',
    isExhausted: (status) => status === 429 || status === 402,
    call: async (key, prompt, fetchFn) => {
      const r = await fetchFn('https://api.mistral.ai/v1/chat/completions', {
        method:'POST',
        headers:{ Authorization:`Bearer ${key}`, 'Content-Type':'application/json' },
        body: JSON.stringify({ model:'mistral-small-latest', messages:[{role:'user',content:prompt}], max_tokens:600 })
      }, 30000);
      if (!r.ok) throw new Error('Mistral ' + r.status);
      return (await r.json()).choices[0].message.content;
    }
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare Workers AI',
    type: 'text',
    emoji: '☁️',
    color: '#f97316',
    model: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    freeLimit: '10,000 neurons/day · 300 RPM',
    getUrl: 'https://dash.cloudflare.com/profile/api-tokens',
    howTo: 'Cloudflare account → API Tokens → Create token with Workers AI read → Also need Account ID from dashboard',
    needsAccountId: true,
    isExhausted: (status) => status === 429,
    call: async (key, prompt, fetchFn, accountId) => {
      if (!accountId) throw new Error('no_key');
      const r = await fetchFn(
        `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1/chat/completions`,
        { method:'POST', headers:{ Authorization:`Bearer ${key}`, 'Content-Type':'application/json' },
          body: JSON.stringify({ model:'@cf/meta/llama-3.3-70b-instruct-fp8-fast', messages:[{role:'user',content:prompt}], max_tokens:600 }) },
        40000
      );
      if (!r.ok) throw new Error('Cloudflare ' + r.status);
      return (await r.json()).result?.response || (await r.json()).choices?.[0]?.message?.content || '';
    }
  },
  // ── IMAGE ─────────────────────────────────────────────────────────────────
  {
    id: 'huggingface',
    name: 'Hugging Face (Images)',
    type: 'image',
    emoji: '🤗',
    color: '#fbbf24',
    model: 'stabilityai/stable-diffusion-xl-base-1.0',
    freeLimit: 'Free tier — rate limited',
    getUrl: 'https://huggingface.co/settings/tokens',
    howTo: 'HuggingFace → Settings → Access Tokens → New token (read) → Paste here',
    isExhausted: (status) => status === 429 || status === 503,
    call: async (key, prompt, fetchFn) => {
      const r = await fetchFn(
        'https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-xl-base-1.0',
        { method:'POST', headers:{ Authorization:`Bearer ${key}`, 'Content-Type':'application/json' },
          body: JSON.stringify({ inputs: `anime style, ${prompt}` }) },
        50000
      );
      if (!r.ok) throw new Error('HF ' + r.status);
      const blob = await r.blob();
      return URL.createObjectURL(blob);
    }
  },
  {
    id: 'together',
    name: 'Together AI (Images)',
    type: 'image',
    emoji: '🎨',
    color: '#10b981',
    model: 'black-forest-labs/FLUX.1-schnell-Free',
    freeLimit: '$1 free credit on signup',
    getUrl: 'https://api.together.xyz/settings/api-keys',
    howTo: 'Sign up at Together AI → API Keys → Copy key → Paste here. $1 free = many images',
    isExhausted: (status) => status === 429 || status === 402,
    call: async (key, prompt, fetchFn) => {
      const r = await fetchFn('https://api.together.xyz/v1/images/generations', {
        method:'POST',
        headers:{ Authorization:`Bearer ${key}`, 'Content-Type':'application/json' },
        body: JSON.stringify({ model:'black-forest-labs/FLUX.1-schnell-Free', prompt:`anime style, ${prompt}`, n:1, width:512, height:512 })
      }, 50000);
      if (!r.ok) throw new Error('Together ' + r.status);
      return (await r.json()).data[0].url;
    }
  }
];

// ─── STORAGE ──────────────────────────────────────────────────────────────────
// Stored format: { [providerId]: { keys: [{key, label, addedAt, uses, exhausted, exhaustedAt}], accountId?: string } }
function load() { try { return JSON.parse(localStorage.getItem(STORE_KEY)||'{}'); } catch { return {}; } }
function save(data) { try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch {} }

// ─── KEY ROTATION ─────────────────────────────────────────────────────────────
// Returns the best available key for a provider — skips exhausted ones
// If a key was exhausted >1h ago, tries it again (rate limits reset)
function getActiveKey(providerId) {
  const data = load();
  const pData = data[providerId];
  if (!pData?.keys?.length) return null;
  const now = Date.now();
  const RESET_AFTER = 60 * 60 * 1000; // 1 hour — most rate limits reset
  for (const k of pData.keys) {
    if (!k.exhausted) return k;
    if (now - (k.exhaustedAt||0) > RESET_AFTER) {
      k.exhausted = false; // auto-reset
      save(data);
      return k;
    }
  }
  return null; // all keys exhausted
}

function markExhausted(providerId, key) {
  const data = load();
  const pData = data[providerId];
  if (!pData?.keys) return;
  const k = pData.keys.find(k => k.key === key);
  if (k) { k.exhausted = true; k.exhaustedAt = Date.now(); save(data); }
}

function markUsed(providerId, key) {
  const data = load();
  const pData = data[providerId];
  if (!pData?.keys) return;
  const k = pData.keys.find(k => k.key === key);
  if (k) { k.uses = (k.uses||0) + 1; k.lastUsed = Date.now(); save(data); }
}

function addKey(providerId, key, label) {
  const data = load();
  if (!data[providerId]) data[providerId] = { keys: [] };
  // Don't add duplicates
  if (data[providerId].keys.find(k => k.key === key)) return false;
  data[providerId].keys.push({ key, label: label||'Key '+(data[providerId].keys.length+1), addedAt: Date.now(), uses:0, exhausted:false });
  save(data);
  return true;
}

function removeKey(providerId, key) {
  const data = load();
  if (!data[providerId]) return;
  data[providerId].keys = data[providerId].keys.filter(k => k.key !== key);
  save(data);
}

function setAccountId(providerId, accountId) {
  const data = load();
  if (!data[providerId]) data[providerId] = { keys: [] };
  data[providerId].accountId = accountId;
  save(data);
}

// ─── CALL WITH AUTO-ROTATION ──────────────────────────────────────────────────
async function callProvider(providerId, prompt, fetchFn) {
  const provider = PROVIDERS.find(p => p.id === providerId);
  if (!provider) throw new Error('Unknown provider: ' + providerId);
  const data = load();
  const accountId = data[providerId]?.accountId;

  while (true) {
    const keyObj = getActiveKey(providerId);
    if (!keyObj) throw new Error(`${provider.name}: no active keys — all exhausted or none added`);
    try {
      markUsed(providerId, keyObj.key);
      const result = await provider.call(keyObj.key, prompt, fetchFn, accountId);
      return { result, provider: provider.name, key: keyObj.label };
    } catch(e) {
      // Parse status from error message
      const statusMatch = e.message.match(/(\d{3})/);
      const status = statusMatch ? parseInt(statusMatch[1]) : 0;
      if (provider.isExhausted(status)) {
        markExhausted(providerId, keyObj.key);
        // Loop — try next key automatically
        continue;
      }
      throw e; // Non-quota error — propagate
    }
  }
}

// ─── PUBLIC API ───────────────────────────────────────────────────────────────
const KeyManager = {
  PROVIDERS,

  // Add a key for a provider
  addKey(providerId, key, label) {
    const trimmed = key.trim();
    if (!trimmed) return { ok:false, error:'Key cannot be empty' };
    if (trimmed.length < 10) return { ok:false, error:'Key too short — paste the full key' };
    const added = addKey(providerId, trimmed, label);
    return added ? { ok:true } : { ok:false, error:'Key already added' };
  },

  // Remove a key
  removeKey(providerId, key) { removeKey(providerId, key); },

  // Set account ID (for Cloudflare etc.)
  setAccountId(providerId, id) { setAccountId(providerId, id.trim()); },

  // Get status of all providers
  getStatus() {
    const data = load();
    return PROVIDERS.map(p => {
      const pData = data[p.id] || { keys: [] };
      const keys = pData.keys || [];
      const active = keys.filter(k => !k.exhausted);
      const exhausted = keys.filter(k => k.exhausted);
      return {
        id: p.id, name: p.name, emoji: p.emoji, color: p.color,
        type: p.type, freeLimit: p.freeLimit, getUrl: p.getUrl, howTo: p.howTo,
        needsAccountId: p.needsAccountId,
        keyCount: keys.length,
        activeCount: active.length,
        exhaustedCount: exhausted.length,
        keys: keys.map(k => ({ label:k.label, uses:k.uses||0, exhausted:k.exhausted, lastUsed:k.lastUsed, key:k.key })),
        accountId: pData.accountId || ''
      };
    });
  },

  // Call a provider with automatic key rotation
  async callText(providerId, prompt, fetchFn) {
    return callProvider(providerId, prompt, fetchFn);
  },

  // Get text providers that have active keys — for injecting into the AI chain
  getActiveTextProviders(fetchFn) {
    const data = load();
    return PROVIDERS
      .filter(p => p.type === 'text')
      .filter(p => (data[p.id]?.keys||[]).some(k => !k.exhausted))
      .map(p => ({
        name: p.name + ' (key)',
        key: p.id,
        async generate(prompt, onProgress) {
          if (onProgress) onProgress(`${p.emoji} Using ${p.name}...`);
          const { result } = await callProvider(p.id, prompt, fetchFn);
          return result;
        }
      }));
  },

  // Get image providers that have active keys
  getActiveImageProviders(fetchFn) {
    const data = load();
    return PROVIDERS
      .filter(p => p.type === 'image')
      .filter(p => (data[p.id]?.keys||[]).some(k => !k.exhausted))
      .map(p => ({
        name: p.name + ' (key)',
        async generate(prompt) {
          const { result } = await callProvider(p.id, prompt, fetchFn);
          return result;
        }
      }));
  },

  // Reset exhausted flag on all keys (force retry)
  resetExhausted(providerId) {
    const data = load();
    if (data[providerId]?.keys) {
      data[providerId].keys.forEach(k => { k.exhausted = false; k.exhaustedAt = null; });
      save(data);
    }
  },

  // Export keys (for backup)
  exportKeys() {
    return JSON.stringify(load(), null, 2);
  },

  // Import keys (from backup)
  importKeys(json) {
    try {
      const data = JSON.parse(json);
      save(data);
      return true;
    } catch { return false; }
  }
};

root.KeyManager = KeyManager;
if (typeof module !== 'undefined') module.exports = KeyManager;
})(typeof window !== 'undefined' ? window : global);
