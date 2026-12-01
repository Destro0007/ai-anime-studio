/* AI Anime Studio V5.54 — Sound Effects Library
   Auto-triggers anime SFX based on script keywords.
   Uses Web Audio API to synthesize sounds — zero external files, zero cost.
   Every sound is procedurally generated. */

(function(root) {
'use strict';

let _ctx = null;
function getACtx() {
  if (!_ctx) {
    _ctx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (_ctx.state === 'suspended') _ctx.resume();
  return _ctx;
}

// ── SOUND SYNTHESIZER ─────────────────────────────────────────────────────
// All sounds built from oscillators + noise + filters — no files needed

function noise(ac, duration, volume) {
  const bufSize = ac.sampleRate * duration;
  const buf     = ac.createBuffer(1, bufSize, ac.sampleRate);
  const data    = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(volume || 0.5, ac.currentTime);
  src.connect(gain);
  gain.connect(ac.destination);
  return { src, gain };
}

function osc(ac, type, freq, duration, volume) {
  const o    = ac.createOscillator();
  const gain = ac.createGain();
  o.type      = type || 'sine';
  o.frequency.setValueAtTime(freq || 440, ac.currentTime);
  gain.gain.setValueAtTime(volume || 0.5, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
  o.connect(gain);
  gain.connect(ac.destination);
  return { osc: o, gain };
}

// ── SFX DEFINITIONS ───────────────────────────────────────────────────────
const SFX = {

  // 💥 Impact / punch
  impact() {
    const ac = getACtx();
    const { src, gain } = noise(ac, 0.15, 0.8);
    const filter = ac.createBiquadFilter();
    filter.type            = 'lowpass';
    filter.frequency.value = 300;
    filter.frequency.exponentialRampToValueAtTime(80, ac.currentTime + 0.12);
    src.connect(filter); filter.connect(gain); gain.connect(ac.destination);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.15);
    src.start(); src.stop(ac.currentTime + 0.15);
  },

  // ⚔️ Sword whoosh
  swordWhoosh() {
    const ac = getACtx();
    const { src, gain } = noise(ac, 0.3, 0.6);
    const filter = ac.createBiquadFilter();
    filter.type            = 'bandpass';
    filter.frequency.setValueAtTime(2000, ac.currentTime);
    filter.frequency.exponentialRampToValueAtTime(400, ac.currentTime + 0.3);
    filter.Q.value = 2;
    src.connect(filter); filter.connect(gain); gain.connect(ac.destination);
    gain.gain.setValueAtTime(0.6, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.3);
    src.start(); src.stop(ac.currentTime + 0.3);
  },

  // ✨ Magic / power-up sparkle
  sparkle() {
    const ac = getACtx();
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        const freq = 800 + Math.random() * 1200;
        const { osc: o, gain } = osc(ac, 'sine', freq, 0.4, 0.3);
        o.frequency.exponentialRampToValueAtTime(freq * 2, ac.currentTime + 0.3);
        gain.gain.setValueAtTime(0.3, ac.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.4);
        o.start(); o.stop(ac.currentTime + 0.4);
      }, i * 60);
    }
  },

  // 💔 Dramatic sting (revelation / shock)
  dramaticSting() {
    const ac = getACtx();
    const freqs = [110, 138, 164, 196];
    freqs.forEach((f, i) => {
      setTimeout(() => {
        const { osc: o, gain } = osc(ac, 'sawtooth', f, 1.5, 0.15);
        const filter = ac.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, ac.currentTime);
        filter.frequency.exponentialRampToValueAtTime(200, ac.currentTime + 1.5);
        o.connect(filter); filter.connect(gain);
        gain.gain.setValueAtTime(0.15, ac.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 1.5);
        o.start(); o.stop(ac.currentTime + 1.5);
      }, i * 100);
    });
  },

  // 👣 Footstep
  footstep() {
    const ac = getACtx();
    const { src, gain } = noise(ac, 0.08, 0.4);
    const filter = ac.createBiquadFilter();
    filter.type            = 'lowpass';
    filter.frequency.value = 200;
    src.connect(filter); filter.connect(gain); gain.connect(ac.destination);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.08);
    src.start(); src.stop(ac.currentTime + 0.08);
  },

  // 💨 Wind / atmosphere
  wind() {
    const ac = getACtx();
    const { src, gain } = noise(ac, 2.0, 0.15);
    const filter = ac.createBiquadFilter();
    filter.type            = 'bandpass';
    filter.frequency.value = 500;
    filter.Q.value         = 0.5;
    src.connect(filter); filter.connect(gain); gain.connect(ac.destination);
    gain.gain.setValueAtTime(0.08, ac.currentTime);
    gain.gain.linearRampToValueAtTime(0.15, ac.currentTime + 1);
    gain.gain.linearRampToValueAtTime(0.08, ac.currentTime + 2);
    src.start(); src.stop(ac.currentTime + 2);
  },

  // 🔔 Bell / notification
  bell() {
    const ac = getACtx();
    const { osc: o, gain } = osc(ac, 'sine', 880, 1.5, 0.4);
    const o2 = ac.createOscillator();
    o2.type = 'sine'; o2.frequency.value = 1320;
    const g2 = ac.createGain();
    g2.gain.setValueAtTime(0.2, ac.currentTime);
    g2.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 1.2);
    o2.connect(g2); g2.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + 1.5);
    o2.start(); o2.stop(ac.currentTime + 1.2);
  },

  // 💣 Explosion
  explosion() {
    const ac = getACtx();
    const { src, gain } = noise(ac, 1.0, 1.0);
    const filter = ac.createBiquadFilter();
    filter.type            = 'lowpass';
    filter.frequency.setValueAtTime(1000, ac.currentTime);
    filter.frequency.exponentialRampToValueAtTime(60, ac.currentTime + 1.0);
    src.connect(filter); filter.connect(gain); gain.connect(ac.destination);
    gain.gain.setValueAtTime(1.0, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 1.0);
    // Add boom bass
    const { osc: o } = osc(ac, 'sine', 55, 0.6, 0.6);
    o.frequency.exponentialRampToValueAtTime(20, ac.currentTime + 0.6);
    o.start(); o.stop(ac.currentTime + 0.6);
    src.start(); src.stop(ac.currentTime + 1.0);
  },

  // ❓ Sweat drop (comedy)
  sweatDrop() {
    const ac = getACtx();
    const { osc: o, gain } = osc(ac, 'sine', 440, 0.3, 0.3);
    o.frequency.setValueAtTime(440, ac.currentTime);
    o.frequency.linearRampToValueAtTime(220, ac.currentTime + 0.15);
    o.frequency.linearRampToValueAtTime(330, ac.currentTime + 0.3);
    o.start(); o.stop(ac.currentTime + 0.3);
  },

  // 💫 Power charge (ki / energy building)
  powerCharge() {
    const ac = getACtx();
    const { osc: o, gain } = osc(ac, 'sawtooth', 80, 2.0, 0.3);
    o.frequency.exponentialRampToValueAtTime(800, ac.currentTime + 2.0);
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(200, ac.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2000, ac.currentTime + 2.0);
    o.connect(filter); filter.connect(gain);
    gain.gain.setValueAtTime(0.3, ac.currentTime);
    o.start(); o.stop(ac.currentTime + 2.0);
  },

  // 🌊 Whoosh (scene transition / speed)
  whoosh() {
    const ac = getACtx();
    const { src, gain } = noise(ac, 0.5, 0.5);
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3000, ac.currentTime);
    filter.frequency.exponentialRampToValueAtTime(300, ac.currentTime + 0.5);
    filter.Q.value = 1.5;
    src.connect(filter); filter.connect(gain); gain.connect(ac.destination);
    gain.gain.setValueAtTime(0.5, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.5);
    src.start(); src.stop(ac.currentTime + 0.5);
  }
};

// ── KEYWORD → SFX TRIGGER MAP ─────────────────────────────────────────────
const TRIGGERS = [
  { pattern: /\b(punch|kick|hit|strike|slam|smash|clash)\b/i,  sfx: 'impact'       },
  { pattern: /\b(sword|slash|blade|cut|slice|katana)\b/i,      sfx: 'swordWhoosh'  },
  { pattern: /\b(magic|spell|power|energy|aura|ki|chakra)\b/i, sfx: 'sparkle'      },
  { pattern: /\b(reveal|realize|discover|gasp|no!|what!)\b/i,  sfx: 'dramaticSting'},
  { pattern: /\b(run|walk|step|footstep|approach)\b/i,         sfx: 'footstep'     },
  { pattern: /\b(wind|breeze|storm|gust|air)\b/i,              sfx: 'wind'         },
  { pattern: /\b(explode|explosion|blast|boom|destroy)\b/i,    sfx: 'explosion'    },
  { pattern: /\b(charge|power up|transform|evolve)\b/i,        sfx: 'powerCharge'  },
  { pattern: /\b(haha|lol|funny|laugh|joke|stupid)\b/i,        sfx: 'sweatDrop'    },
  { pattern: /\b(flash|speed|dash|zip|fly|leap)\b/i,           sfx: 'whoosh'       }
];

const SFXLibrary = {

  sfx: SFX,

  // Play a specific SFX by name
  play(name) {
    if (SFX[name]) {
      try { SFX[name](); } catch(e) { console.warn('SFX error:', e); }
    }
  },

  // Auto-detect and play SFX from text
  autoPlay(text) {
    if (!text) return;
    for (const trigger of TRIGGERS) {
      if (trigger.pattern.test(text)) {
        SFXLibrary.play(trigger.sfx);
        return trigger.sfx; // play first match only
      }
    }
    return null;
  },

  // Get SFX name for text (without playing)
  detect(text) {
    if (!text) return null;
    for (const trigger of TRIGGERS) {
      if (trigger.pattern.test(text)) return trigger.sfx;
    }
    return null;
  },

  // Build UI panel
  buildHTML() {
    const names = Object.keys(SFX);
    const labels = {
      impact:'💥 Impact', swordWhoosh:'⚔️ Sword Whoosh', sparkle:'✨ Magic Sparkle',
      dramaticSting:'🎵 Dramatic Sting', footstep:'👣 Footstep', wind:'💨 Wind',
      bell:'🔔 Bell', explosion:'💣 Explosion', sweatDrop:'😅 Sweat Drop',
      powerCharge:'⚡ Power Charge', whoosh:'💨 Whoosh'
    };
    return `<div class="card" style="padding:14px">
      <div style="font-weight:700;font-size:13px;margin-bottom:10px">🎵 Sound Effects Library — V5.54</div>
      <div style="font-size:11px;color:#94a3b8;margin-bottom:8px">Auto-triggered from script keywords. Test any sound:</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
        ${names.map(n=>`<button class="btn small" onclick="SFXLibrary.play('${n}')">${labels[n]||n}</button>`).join('')}
      </div>
      <div style="margin-top:10px">
        <div style="font-size:11px;color:#94a3b8;margin-bottom:4px">Test keyword detection:</div>
        <div class="row">
          <input type="text" id="sfxTestInput" placeholder="Type: punch, magic, sword..." style="flex:1;max-width:none">
          <button class="btn small" onclick="
            const t=document.getElementById('sfxTestInput').value;
            const r=SFXLibrary.autoPlay(t);
            this.textContent=r?'▶ '+r:'no match';
            setTimeout(()=>this.textContent='Test',1500)
          ">Test</button>
        </div>
      </div>
    </div>`;
  },

  list() { return Object.keys(SFX); }
};

if (typeof module !== 'undefined') module.exports = SFXLibrary;
root.SFXLibrary = SFXLibrary;

})(typeof window !== 'undefined' ? window : global);
