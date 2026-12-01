/* AI Anime Studio V5.43 — Voice Cast per Character
   Each character gets a unique, consistent voice across all episodes.
   Uses Web Speech API (free, offline) with optional ElevenLabs/OpenAI upgrade. */

(function(root) {
'use strict';

// Predefined voice profiles — each feels distinct
const VOICE_PROFILES = {
  hero_male:     { pitch: 1.0,  rate: 0.92, volume: 1.0, name: 'Hero (Male)'      },
  hero_female:   { pitch: 1.25, rate: 0.90, volume: 1.0, name: 'Hero (Female)'    },
  villain:       { pitch: 0.70, rate: 0.80, volume: 1.0, name: 'Villain'           },
  elder:         { pitch: 0.80, rate: 0.75, volume: 0.9, name: 'Elder/Wise'        },
  child:         { pitch: 1.50, rate: 1.05, volume: 0.9, name: 'Child'             },
  sidekick:      { pitch: 1.10, rate: 1.00, volume: 1.0, name: 'Sidekick'          },
  narrator:      { pitch: 0.90, rate: 0.82, volume: 1.0, name: 'Narrator'          },
  comic_relief:  { pitch: 1.20, rate: 1.10, volume: 1.0, name: 'Comic Relief'      },
  mentor:        { pitch: 0.85, rate: 0.78, volume: 0.95, name: 'Mentor'           },
  rival:         { pitch: 1.05, rate: 0.95, volume: 1.0, name: 'Rival'             },
  mysterious:    { pitch: 0.95, rate: 0.70, volume: 0.85, name: 'Mysterious'       },
  warrior:       { pitch: 0.88, rate: 0.90, volume: 1.0, name: 'Warrior'           }
};

// Emotion modifiers applied on top of base voice
const EMOTION_MOD = {
  angry:     { pitchMul: 1.1,  rateMul: 1.2,  volumeMul: 1.1 },
  sad:       { pitchMul: 0.88, rateMul: 0.82, volumeMul: 0.85 },
  excited:   { pitchMul: 1.15, rateMul: 1.25, volumeMul: 1.1  },
  scared:    { pitchMul: 1.2,  rateMul: 1.15, volumeMul: 0.9  },
  surprised: { pitchMul: 1.25, rateMul: 1.1,  volumeMul: 1.0  },
  whispering:{ pitchMul: 1.0,  rateMul: 0.75, volumeMul: 0.4  },
  shouting:  { pitchMul: 1.05, rateMul: 1.1,  volumeMul: 1.0  },
  happy:     { pitchMul: 1.1,  rateMul: 1.05, volumeMul: 1.0  },
  neutral:   { pitchMul: 1.0,  rateMul: 1.0,  volumeMul: 1.0  }
};

const CAST_KEY = 'aias_voice_cast';

function loadCast() {
  try { return JSON.parse(localStorage.getItem(CAST_KEY) || '{}'); } catch { return {}; }
}
function saveCast(c) { localStorage.setItem(CAST_KEY, JSON.stringify(c)); }

const VoiceCast = {

  profiles: VOICE_PROFILES,

  // Assign a voice profile to a character (persists across episodes)
  assign(charId, profileKey) {
    const cast = loadCast();
    cast[charId] = { profileKey, assignedAt: Date.now() };
    saveCast(cast);
  },

  // Auto-assign based on role if not already set
  autoAssign(charId, role) {
    const cast = loadCast();
    if (cast[charId]) return cast[charId].profileKey;
    const roleMap = {
      hero: 'hero_male', heroine: 'hero_female', villain: 'villain',
      elder: 'elder', child: 'child', sidekick: 'sidekick',
      narrator: 'narrator', comic: 'comic_relief', mentor: 'mentor',
      rival: 'rival', mystery: 'mysterious', warrior: 'warrior',
      main: 'hero_male', ally: 'sidekick', side: 'sidekick'
    };
    const key = roleMap[role?.toLowerCase()] || 'sidekick';
    VoiceCast.assign(charId, key);
    return key;
  },

  // Get voice settings for a character + emotion
  getSettings(charId, role, emotion) {
    const cast  = loadCast();
    const pKey  = cast[charId]?.profileKey || VoiceCast.autoAssign(charId, role);
    const prof  = VOICE_PROFILES[pKey] || VOICE_PROFILES.sidekick;
    const eMod  = EMOTION_MOD[emotion?.toLowerCase()] || EMOTION_MOD.neutral;
    return {
      pitch:  Math.min(2, Math.max(0.1, prof.pitch  * eMod.pitchMul)),
      rate:   Math.min(2, Math.max(0.1, prof.rate   * eMod.rateMul)),
      volume: Math.min(1, Math.max(0.1, prof.volume * eMod.volumeMul)),
      profileName: prof.name
    };
  },

  // Speak a line using Web Speech API
  speakLine(charId, role, text, emotion) {
    return new Promise((resolve) => {
      if (!window.speechSynthesis) { resolve(); return; }
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      const cfg = VoiceCast.getSettings(charId, role, emotion);
      utt.pitch  = cfg.pitch;
      utt.rate   = cfg.rate;
      utt.volume = cfg.volume;
      const voices = window.speechSynthesis.getVoices();
      if (voices.length) {
        utt.voice = voices.find(v => v.lang.startsWith('en-')) || voices[0];
      }
      utt.onend = resolve;
      utt.onerror = resolve;
      window.speechSynthesis.speak(utt);
    });
  },

  // Record a voice line to AudioBuffer using offline AudioContext trick
  async recordLine(charId, role, text, emotion) {
    // Try ElevenLabs/OpenAI first via StudioAI
    if (window.StudioAI) {
      const cfg = VoiceCast.getSettings(charId, role, emotion);
      try {
        const { url } = await window.StudioAI.generateVoice(text, cfg, () => {});
        if (url) return url;
      } catch {}
    }
    // Fallback: Web Speech live (no recorded URL)
    await VoiceCast.speakLine(charId, role, text, emotion);
    return null;
  },

  getAll() { return loadCast(); },
  reset()  { localStorage.removeItem(CAST_KEY); },

  // Build cast panel HTML
  buildCastHTML(characters) {
    const cast = loadCast();
    return Object.entries(characters).map(([id, ch]) => {
      const pKey = cast[id]?.profileKey || 'sidekick';
      const opts = Object.entries(VOICE_PROFILES).map(([k,v]) =>
        `<option value="${k}"${k===pKey?' selected':''}>${v.name}</option>`
      ).join('');
      return `<div class="card" style="padding:8px;margin-bottom:6px">
        <div style="font-weight:700;font-size:12px">${ch.name}</div>
        <div class="row" style="margin-top:4px">
          <select style="flex:1;background:#020617;color:#fff;border:1px solid #ffffff22;border-radius:8px;padding:5px"
                  onchange="VoiceCast.assign('${id}',this.value)">${opts}</select>
          <button class="btn small" onclick="VoiceCast.speakLine('${id}','${ch.role||'side'}','Hello, I am ${ch.name}.')">▶ Test</button>
        </div>
      </div>`;
    }).join('');
  }
};

if (typeof module !== 'undefined') module.exports = VoiceCast;
root.VoiceCast = VoiceCast;

})(typeof window !== 'undefined' ? window : global);
