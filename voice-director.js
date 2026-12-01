/* AI Anime Studio V5.65 — AI Voice Director
   Smart voice casting: AI assigns the perfect Web Speech voice to each character
   based on their personality, role, and mood in each scene.
   Also includes real-time voice preview, emotion-to-pitch mapping, and
   line-by-line emotion acting directions. 100% free — Web Speech API only. */

(function(root) {
'use strict';

const DIR_KEY = 'aias_voice_dir_v1';

function loadDir() { try { return JSON.parse(localStorage.getItem(DIR_KEY)||'{}'); } catch { return {}; } }
function saveDir(d) { localStorage.setItem(DIR_KEY, JSON.stringify(d)); }

// ── VOICE PROFILE SYSTEM ──────────────────────────────────────────────────────
// Maps archetype + gender to voice parameters
const VOICE_PROFILES = {
  hero_male:        { rate:1.05, pitch:0.9,  volume:1.0, preferGender:'male'   },
  hero_female:      { rate:1.1,  pitch:1.2,  volume:1.0, preferGender:'female' },
  villain_male:     { rate:0.85, pitch:0.7,  volume:1.0, preferGender:'male'   },
  villain_female:   { rate:0.9,  pitch:1.0,  volume:0.9, preferGender:'female' },
  mentor:           { rate:0.85, pitch:0.8,  volume:0.9, preferGender:'male'   },
  comic:            { rate:1.3,  pitch:1.4,  volume:1.0, preferGender:'neutral' },
  rival:            { rate:1.0,  pitch:0.95, volume:1.0, preferGender:'male'   },
  mysterious:       { rate:0.8,  pitch:0.85, volume:0.8, preferGender:'neutral' },
  child:            { rate:1.3,  pitch:1.6,  volume:0.9, preferGender:'neutral' },
  elder:            { rate:0.75, pitch:0.75, volume:0.85, preferGender:'male'   }
};

// ── EMOTION → VOICE MODIFIER ──────────────────────────────────────────────────
const EMOTION_MOD = {
  angry:      { rateAdd: 0.15,  pitchAdd: 0.0,   volumeAdd: 0.1  },
  sad:        { rateAdd: -0.15, pitchAdd: -0.1,   volumeAdd:-0.1  },
  excited:    { rateAdd: 0.2,   pitchAdd: 0.2,   volumeAdd: 0.1  },
  scared:     { rateAdd: 0.15,  pitchAdd: 0.3,   volumeAdd:-0.1  },
  confident:  { rateAdd: 0.0,   pitchAdd:-0.05,  volumeAdd: 0.05 },
  whispering: { rateAdd:-0.1,   pitchAdd: 0.0,   volumeAdd:-0.3  },
  crying:     { rateAdd:-0.1,   pitchAdd: 0.2,   volumeAdd:-0.1  },
  laughing:   { rateAdd: 0.3,   pitchAdd: 0.3,   volumeAdd: 0.1  },
  threatening:{ rateAdd:-0.1,   pitchAdd:-0.2,   volumeAdd: 0.1  },
  pleading:   { rateAdd: 0.1,   pitchAdd: 0.2,   volumeAdd:-0.05 }
};

// ── VOICE DIRECTOR ────────────────────────────────────────────────────────────
const VoiceDirector = {

  _voices:   [],
  _casts:    {},  // charName → { profileKey, voiceIndex, ...params }
  _speaking: false,
  _queue:    [],

  // Load available voices
  init() {
    const dir = loadDir();
    VoiceDirector._casts = dir.casts || {};
    if (!window.speechSynthesis) return;

    const load = () => {
      VoiceDirector._voices = Array.from(speechSynthesis.getVoices());
    };
    load();
    speechSynthesis.onvoiceschanged = load;
  },

  getVoices() { return VoiceDirector._voices; },

  // ── AI AUTO-CAST ────────────────────────────────────────────────────────────
  // Analyze character descriptions and auto-assign voice profiles
  async autoCast(characters, onProgress) {
    const AI = root.StudioAI;
    if (!AI || !characters || Object.keys(characters).length === 0) {
      // Fallback: assign by name hash
      VoiceDirector._fallbackCast(characters);
      return;
    }

    onProgress && onProgress(10, 'AI is analyzing character voices...');

    const charList = Object.entries(characters).map(([name, desc]) =>
      `${name}: ${typeof desc === 'string' ? desc.slice(0,120) : JSON.stringify(desc).slice(0,120)}`
    ).join('\n');

    const prompt = `You are a voice casting director for an anime series.

CHARACTERS:
${charList}

For each character, choose the best voice profile from this list:
hero_male, hero_female, villain_male, villain_female, mentor, comic, rival, mysterious, child, elder

Also assign: gender (male/female/neutral), estimated age (child/teen/adult/elder)

Return ONLY valid JSON:
{
  "casts": {
    "CharacterName": { "profile": "hero_male", "gender": "male", "age": "teen", "reason": "one line" },
    ...
  }
}`;

    try {
      const raw  = await AI.generateScript(prompt, () => {});
      let result;
      try {
        result = typeof raw === 'string' ? JSON.parse(raw) : raw;
      } catch {
        const m = (typeof raw === 'string' ? raw : '').match(/\{[\s\S]*\}/);
        result  = m ? JSON.parse(m[0]) : null;
      }

      if (result?.casts) {
        for (const [name, cast] of Object.entries(result.casts)) {
          const profile = VOICE_PROFILES[cast.profile] || VOICE_PROFILES.hero_male;
          VoiceDirector._casts[name] = {
            profile: cast.profile,
            reason:  cast.reason,
            ...profile,
            voiceIndex: VoiceDirector._pickVoiceIndex(profile.preferGender)
          };
        }
        saveDir({ casts: VoiceDirector._casts });
      }
    } catch {
      VoiceDirector._fallbackCast(characters);
    }

    onProgress && onProgress(100, 'Voice casting complete!');
  },

  _fallbackCast(characters) {
    if (!characters) return;
    const profiles = Object.keys(VOICE_PROFILES);
    Object.keys(characters).forEach((name, i) => {
      const profileKey = profiles[i % profiles.length];
      const profile    = VOICE_PROFILES[profileKey];
      VoiceDirector._casts[name] = {
        profile: profileKey,
        ...profile,
        voiceIndex: VoiceDirector._pickVoiceIndex(profile.preferGender)
      };
    });
    saveDir({ casts: VoiceDirector._casts });
  },

  _pickVoiceIndex(preferGender) {
    const voices = VoiceDirector._voices;
    if (voices.length === 0) return -1;
    if (preferGender === 'female') {
      const idx = voices.findIndex(v => /female|woman|girl|zira|samantha|victoria|karen/i.test(v.name));
      if (idx >= 0) return idx;
    }
    if (preferGender === 'male') {
      const idx = voices.findIndex(v => /male|man|boy|david|mark|daniel|alex/i.test(v.name));
      if (idx >= 0) return idx;
    }
    return 0;
  },

  // ── SPEAK A LINE ────────────────────────────────────────────────────────────
  speakLine(charName, text, emotion, onDone) {
    if (!window.speechSynthesis) { onDone && onDone(); return; }

    const cast   = VoiceDirector._casts[charName] || VOICE_PROFILES.hero_male;
    const eMod   = EMOTION_MOD[emotion?.toLowerCase()] || { rateAdd:0, pitchAdd:0, volumeAdd:0 };
    const utter  = new SpeechSynthesisUtterance(text);

    utter.rate   = Math.min(1.8, Math.max(0.5, (cast.rate||1) + eMod.rateAdd));
    utter.pitch  = Math.min(2.0, Math.max(0.1, (cast.pitch||1) + eMod.pitchAdd));
    utter.volume = Math.min(1.0, Math.max(0.1, (cast.volume||1) + eMod.volumeAdd));

    if (cast.voiceIndex >= 0 && VoiceDirector._voices[cast.voiceIndex]) {
      utter.voice = VoiceDirector._voices[cast.voiceIndex];
    }

    utter.onend   = () => onDone && onDone();
    utter.onerror = () => onDone && onDone();

    speechSynthesis.speak(utter);
  },

  // ── QUEUE FULL SCENE ────────────────────────────────────────────────────────
  speakScene(scene, onLineDone, onSceneDone) {
    const dialogue = scene?.dialogue || [];
    if (dialogue.length === 0) { onSceneDone && onSceneDone(); return; }

    let i = 0;
    const next = () => {
      if (i >= dialogue.length) { onSceneDone && onSceneDone(); return; }
      const line = dialogue[i++];
      onLineDone && onLineDone(line);
      VoiceDirector.speakLine(line.character||line.char, line.text||line.dialogue, line.emotion, next);
    };
    speechSynthesis.cancel();
    next();
  },

  stopAll() {
    if (window.speechSynthesis) speechSynthesis.cancel();
  },

  getCast(charName) { return VoiceDirector._casts[charName] || null; },
  getAllCasts()      { return VoiceDirector._casts; },

  clearCasts() {
    VoiceDirector._casts = {};
    saveDir({ casts: {} });
  },

  // ── DETECT EMOTION FROM TEXT ─────────────────────────────────────────────────
  detectEmotion(text) {
    const t = text.toLowerCase();
    if (/\!{2,}|damn|how dare|enough|never|fight/.test(t))             return 'angry';
    if (/\?{2,}|no way|impossible|what is/.test(t))                    return 'excited';
    if (/please|i beg|forgive|don't go|why did/.test(t))              return 'pleading';
    if (/haha|hehe|lol|funny|hilarious/.test(t))                       return 'laughing';
    if (/i will destroy|you will pay|bow before|tremble/.test(t))      return 'threatening';
    if (/\.\.\.|i can't|it hurts|goodbye|farewell|sorry/.test(t))     return 'sad';
    if (/shhh|whisper|quiet|don't let them hear/.test(t))             return 'whispering';
    if (/tears|crying|sob|weeping/.test(t))                            return 'crying';
    if (/yes!|finally|amazing|incredible|we did it/.test(t))          return 'excited';
    return null;
  },

  // ── BUILD UI ──────────────────────────────────────────────────────────────
  buildHTML() {
    const casts  = VoiceDirector._casts;
    const names  = Object.keys(casts);
    const voices = VoiceDirector._voices;
    const profiles = Object.keys(VOICE_PROFILES);

    const castRows = names.length === 0
      ? `<div style="font-size:11px;color:#64748b">No characters cast yet. Generate an episode first, then click Auto-Cast.</div>`
      : names.map(name => {
          const c = casts[name];
          return `<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #ffffff10">
            <div style="flex:1">
              <div style="font-size:12px;font-weight:700;color:#e2e8f0">${name}</div>
              <div style="font-size:10px;color:#94a3b8">${c.profile||'hero_male'} · rate:${(c.rate||1).toFixed(2)} · pitch:${(c.pitch||1).toFixed(2)}</div>
              ${c.reason?`<div style="font-size:10px;color:#64748b;font-style:italic">"${c.reason}"</div>`:''}
            </div>
            <button class="btn small" style="font-size:10px" onclick="VoiceDirector.speakLine('${name}','My name is ${name}. I will not back down!',null,null)">🔊 Test</button>
          </div>`;
        }).join('');

    return `<div class="card" style="padding:14px">
      <div style="font-weight:700;font-size:13px;margin-bottom:8px">🎙 AI Voice Director — V5.65</div>
      <div style="font-size:11px;color:#94a3b8;margin-bottom:10px">
        AI casts the perfect voice for each character based on their personality.
        Emotion auto-detected from dialogue — voices shift in real-time.
      </div>
      <div class="row" style="margin-bottom:10px;gap:6px">
        <button class="btn small" style="flex:1;background:#7c3aed" onclick="VoiceDirector._autoCastUI()">🤖 AI Auto-Cast All Characters</button>
        <button class="btn small" style="flex:1;background:#334155" onclick="VoiceDirector.clearCasts();document.getElementById('voiceDirectorPanel').innerHTML=VoiceDirector.buildHTML()">🔄 Reset</button>
      </div>
      <div id="vdProgress" class="small" style="display:none;margin-bottom:6px"></div>
      <div style="font-size:11px;font-weight:700;color:#94a3b8;margin-bottom:6px">🎭 Current Cast (${names.length} characters)</div>
      <div>${castRows}</div>
      <div style="margin-top:10px">
        <div style="font-size:11px;font-weight:700;color:#94a3b8;margin-bottom:4px">🎵 Quick Voice Test</div>
        <div class="row" style="gap:6px">
          <input type="text" id="vdTestText" value="I won't give up — this is my fate!" style="flex:1;max-width:none;font-size:11px">
          <button class="btn small" onclick="VoiceDirector._quickTest()">▶ Speak</button>
          <button class="btn small" style="background:#334155" onclick="VoiceDirector.stopAll()">⏹</button>
        </div>
        <select id="vdProfilePick" style="margin-top:6px;width:100%;font-size:11px">
          ${profiles.map(p=>`<option value="${p}">${p}</option>`).join('')}
        </select>
      </div>
    </div>`;
  },

  _autoCastUI() {
    if (!window._lastEpisodeResult?.seriesMemory?.characters) {
      alert('Generate an episode first so characters exist.');
      return;
    }
    const prog = document.getElementById('vdProgress');
    if (prog) prog.style.display = 'block';
    VoiceDirector.autoCast(
      window._lastEpisodeResult.seriesMemory.characters,
      (pct, msg) => { if (prog) prog.textContent = msg; }
    ).then(() => {
      if (prog) prog.textContent = '✅ Voice cast complete!';
      document.getElementById('voiceDirectorPanel').innerHTML = VoiceDirector.buildHTML();
    });
  },

  _quickTest() {
    const text    = document.getElementById('vdTestText')?.value || 'Hello!';
    const profile = document.getElementById('vdProfilePick')?.value || 'hero_male';
    const params  = VOICE_PROFILES[profile] || VOICE_PROFILES.hero_male;
    speechSynthesis.cancel();
    const utter   = new SpeechSynthesisUtterance(text);
    utter.rate    = params.rate;
    utter.pitch   = params.pitch;
    utter.volume  = params.volume;
    const vidx    = VoiceDirector._pickVoiceIndex(params.preferGender);
    if (vidx >= 0 && VoiceDirector._voices[vidx]) utter.voice = VoiceDirector._voices[vidx];
    speechSynthesis.speak(utter);
  }
};

VoiceDirector.init();

if (typeof module !== 'undefined') module.exports = VoiceDirector;
root.VoiceDirector = VoiceDirector;

})(typeof window !== 'undefined' ? window : global);
