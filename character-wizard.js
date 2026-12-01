/* AI Anime Studio V5.59 — Character Creator Wizard
   Step-by-step guided creation: role → appearance → personality → voice → backstory.
   Characters saved to SeriesMemory and VoiceCast. All free, all local. */

(function(root) {
'use strict';

const WIZARD_KEY = 'aias_char_wizard_v1';

// ── STEP DEFINITIONS ─────────────────────────────────────────────────────────

const STEPS = [
  {
    id:    'role',
    title: '① Role & Archetype',
    icon:  '🎭',
    desc:  'What kind of character is this?',
    fields: [
      { id:'name',     label:'Character Name', type:'text',   placeholder:'e.g. Ryuu Kagami' },
      { id:'role',     label:'Story Role',     type:'select', options:['Hero','Rival','Mentor','Love Interest','Villain','Comic Relief','Mysterious Stranger','Childhood Friend','Anti-Hero'] },
      { id:'archetype',label:'Archetype',       type:'select', options:['Determined Underdog','Cool Genius','Hot-Blooded Fighter','Quiet Protector','Cheerful Optimist','Brooding Loner','Wise Elder','Cheerful Trickster','Reluctant Hero','Dark Knight'] }
    ]
  },
  {
    id:    'appearance',
    title: '② Appearance',
    icon:  '👁',
    desc:  'What do they look like?',
    fields: [
      { id:'hairColor',  label:'Hair Color',   type:'select', options:['Black','White','Silver','Brown','Blonde','Red','Blue','Green','Purple','Pink','Orange','Dual-toned'] },
      { id:'hairStyle',  label:'Hair Style',   type:'select', options:['Short spiky','Long flowing','Short neat','Wild / unkempt','Tied back','Twin tails','Half-up','Undercut','Wavy medium','Bun'] },
      { id:'eyeColor',   label:'Eye Color',    type:'select', options:['Black','Brown','Blue','Green','Red','Gold','Silver','Purple','Heterochromia','Glowing'] },
      { id:'build',      label:'Build',        type:'select', options:['Slim and agile','Athletic','Muscular','Slight / petite','Tall and imposing','Average'] },
      { id:'style',      label:'Clothing Style',type:'select',options:['School uniform','Traditional Japanese','Military / tactical','Casual streetwear','Elegant formal','Battle armor','Rugged traveler','Mysterious robes','Sports gear','Futuristic'] },
      { id:'signature',  label:'Signature Feature', type:'text', placeholder:'e.g. scar over left eye, always carries a sword' }
    ]
  },
  {
    id:    'personality',
    title: '③ Personality',
    icon:  '💬',
    desc:  'Who are they inside?',
    fields: [
      { id:'trait1',  label:'Primary Trait',    type:'select', options:['Courageous','Calculating','Kind-hearted','Stubborn','Loyal','Mysterious','Cheerful','Serious','Impulsive','Patient','Arrogant','Self-sacrificing'] },
      { id:'trait2',  label:'Secondary Trait',  type:'select', options:['Sarcastic','Protective','Competitive','Humble','Clumsy','Perfectionist','Secretive','Playful','Honorable','Reckless'] },
      { id:'flaw',    label:'Fatal Flaw',        type:'select', options:['Overconfidence','Fear of losing others','Inability to trust','Recklessness','Obsession with the past','Pride','Naivety','Inner darkness','Self-doubt','Repressed emotions'] },
      { id:'speech',  label:'Speech Pattern',   type:'select', options:['Formal and precise','Casual / uses slang','Rarely speaks','Speaks in metaphors','Loud and passionate','Calm and measured','Blunt / direct','Over-explains everything','Uses old-fashioned language'] },
      { id:'motivation',label:'Core Motivation', type:'text', placeholder:'e.g. Protect her younger sister at any cost' }
    ]
  },
  {
    id:    'voice',
    title: '④ Voice & Delivery',
    icon:  '🎙',
    desc:  'How do they sound? (100% free — Web Speech API)',
    fields: [
      { id:'voiceGender', label:'Voice Type',  type:'select', options:['Feminine','Masculine','Neutral'] },
      { id:'voiceTone',   label:'Tone',         type:'select', options:['Confident','Soft & gentle','Deep & commanding','Bright & energetic','Calm & cool','Raspy / rough','High-pitched & excitable'] },
      { id:'voiceRate',   label:'Speaking Pace',type:'select', options:['Slow and deliberate','Normal','Fast and excited','Variable (changes with mood)'] },
      { id:'catchphrase', label:'Catchphrase',  type:'text',   placeholder:'e.g. "I never back down!"' }
    ]
  },
  {
    id:    'backstory',
    title: '⑤ Backstory',
    icon:  '📖',
    desc:  'What shaped them?',
    fields: [
      { id:'origin',       label:'Origin',          type:'select', options:['Orphan raised in poverty','Noble family fallen from grace','Trained from birth as a warrior','Gifted prodigy who peaked early','Ordinary person thrust into extraordinary events','Survivor of a massacre','Raised by a hidden order','Child soldier now seeking peace','Born with a curse or special power','Transferred from another world'] },
      { id:'traumaEvent',  label:'Defining Trauma',  type:'text',  placeholder:'e.g. watched her village burn, never found who was responsible' },
      { id:'secretGoal',   label:'Secret Goal',       type:'text',  placeholder:'e.g. destroy the organization she once served' },
      { id:'relationship', label:'Key Relationship', type:'text',  placeholder:'e.g. rivals with the main hero; secretly respects them' }
    ]
  }
];

// Voice rate mapping
const RATE_MAP = { 'Slow and deliberate':0.75, 'Normal':1.0, 'Fast and excited':1.3, 'Variable (changes with mood)':1.0 };

// ── WIZARD STATE ─────────────────────────────────────────────────────────────
let _state = {
  currentStep: 0,
  data: {}
};

function saveState() { localStorage.setItem(WIZARD_KEY, JSON.stringify(_state)); }
function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(WIZARD_KEY)||'null');
    if (s) _state = s;
  } catch {}
}

// ── VOICE CAST INTEGRATION ───────────────────────────────────────────────────
function buildVoiceCastEntry(data) {
  const genderMap = { 'Feminine': 'female', 'Masculine': 'male', 'Neutral': 'neutral' };
  const toneRateMap = {
    'Confident':1.0, 'Soft & gentle':0.9, 'Deep & commanding':0.85,
    'Bright & energetic':1.2, 'Calm & cool':0.95, 'Raspy / rough':0.9, 'High-pitched & excitable':1.3
  };
  return {
    name:    data.name,
    gender:  genderMap[data.voiceGender] || 'neutral',
    rate:    RATE_MAP[data.voiceRate] || 1.0,
    pitch:   data.voiceGender === 'Feminine' ? 1.3 : data.voiceGender === 'Masculine' ? 0.8 : 1.0,
    volume:  1.0
  };
}

// ── GENERATE CHARACTER SUMMARY FOR SERIES MEMORY ─────────────────────────────
function buildCharacterSummary(data) {
  return `${data.archetype} ${data.role.toLowerCase()}.
Appearance: ${data.hairColor} ${data.hairStyle} hair, ${data.eyeColor} eyes, ${data.build} build, wears ${data.style}${data.signature ? '. ' + data.signature : ''}.
Personality: ${data.trait1}, ${data.trait2}. Flaw: ${data.flaw}. Speaks ${data.speech?.toLowerCase()}.
Motivation: ${data.motivation || 'unknown'}.
Origin: ${data.origin}. ${data.traumaEvent ? 'Trauma: ' + data.traumaEvent + '.' : ''} ${data.secretGoal ? 'Secret goal: ' + data.secretGoal + '.' : ''}
${data.relationship ? 'Key relationship: ' + data.relationship + '.' : ''}
${data.catchphrase ? 'Catchphrase: "' + data.catchphrase + '"' : ''}`.trim();
}

// ── RENDER STEP ───────────────────────────────────────────────────────────────
function renderStep(stepIdx) {
  const step = STEPS[stepIdx];
  if (!step) return '';

  const fields = step.fields.map(f => {
    const val = _state.data[f.id] || '';
    if (f.type === 'select') {
      const opts = f.options.map(o =>
        `<option value="${o}" ${val===o?'selected':''}>${o}</option>`
      ).join('');
      return `<div style="margin-bottom:8px">
        <label style="font-size:11px;color:#94a3b8;display:block;margin-bottom:3px">${f.label}</label>
        <select id="cwf_${f.id}" style="width:100%;background:#0f172a;border:1px solid #334155;border-radius:8px;color:#e2e8f0;padding:7px;font-size:12px">
          <option value="">— choose —</option>${opts}
        </select>
      </div>`;
    } else {
      return `<div style="margin-bottom:8px">
        <label style="font-size:11px;color:#94a3b8;display:block;margin-bottom:3px">${f.label}</label>
        <input id="cwf_${f.id}" type="text" value="${val.replace(/"/g,'&quot;')}"
          placeholder="${f.placeholder||''}"
          style="width:100%;box-sizing:border-box;background:#0f172a;border:1px solid #334155;border-radius:8px;color:#e2e8f0;padding:7px;font-size:12px">
      </div>`;
    }
  }).join('');

  const isLast = stepIdx === STEPS.length - 1;
  const pct    = Math.round(((stepIdx+1)/STEPS.length)*100);

  return `<div>
    <div style="margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;font-size:11px;color:#64748b;margin-bottom:4px">
        <span>${step.icon} ${step.title}</span><span>${pct}%</span>
      </div>
      <div style="height:4px;background:#1e293b;border-radius:4px">
        <div style="height:100%;background:#7c3aed;width:${pct}%;border-radius:4px;transition:width 0.3s"></div>
      </div>
    </div>
    <div style="font-size:11px;color:#94a3b8;margin-bottom:10px">${step.desc}</div>
    <div>${fields}</div>
    <div style="display:flex;gap:8px;margin-top:12px">
      ${stepIdx > 0
        ? `<button class="btn small" onclick="CharacterWizard.prevStep()" style="flex:1;background:#334155">← Back</button>`
        : ''}
      <button class="btn" onclick="CharacterWizard.${isLast?'finish':'nextStep'}()" style="flex:2;background:#7c3aed">
        ${isLast ? '✅ Create Character' : 'Next →'}
      </button>
    </div>
  </div>`;
}

// ── RENDER CHARACTER CARD (completion) ───────────────────────────────────────
function renderCharCard(data) {
  const summary = buildCharacterSummary(data);
  return `<div style="background:linear-gradient(135deg,#1a0a2e,#2d1b69);border:1px solid #7c3aed44;border-radius:16px;padding:14px">
    <div style="font-size:11px;color:#a78bfa;font-weight:700;margin-bottom:4px">${data.role} · ${data.archetype}</div>
    <div style="font-size:18px;font-weight:900;color:#fff;margin-bottom:10px">${data.name}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px;font-size:10px">
      <div style="background:#ffffff08;border-radius:8px;padding:6px">
        <div style="color:#64748b;margin-bottom:2px">Appearance</div>
        <div style="color:#e2e8f0">${data.hairColor} ${data.hairStyle} · ${data.eyeColor} eyes</div>
        <div style="color:#94a3b8">${data.style}${data.signature?` · ${data.signature}`:''}</div>
      </div>
      <div style="background:#ffffff08;border-radius:8px;padding:6px">
        <div style="color:#64748b;margin-bottom:2px">Personality</div>
        <div style="color:#e2e8f0">${data.trait1} · ${data.trait2}</div>
        <div style="color:#94a3b8">Flaw: ${data.flaw}</div>
      </div>
      <div style="background:#ffffff08;border-radius:8px;padding:6px">
        <div style="color:#64748b;margin-bottom:2px">Motivation</div>
        <div style="color:#e2e8f0">${data.motivation||'Unknown'}</div>
      </div>
      <div style="background:#ffffff08;border-radius:8px;padding:6px">
        <div style="color:#64748b;margin-bottom:2px">Voice</div>
        <div style="color:#e2e8f0">${data.voiceTone||'Confident'} · ${data.voiceRate||'Normal'}</div>
        ${data.catchphrase?`<div style="color:#fbbf24;font-style:italic">"${data.catchphrase}"</div>`:''}
      </div>
    </div>
    ${data.traumaEvent?`<div style="background:#ffffff05;border-radius:8px;padding:6px;font-size:10px;margin-bottom:6px">
      <span style="color:#ef4444">▸ Trauma:</span> <span style="color:#cbd5e1">${data.traumaEvent}</span>
    </div>`:''}
    ${data.secretGoal?`<div style="background:#ffffff05;border-radius:8px;padding:6px;font-size:10px;margin-bottom:10px">
      <span style="color:#f59e0b">▸ Secret goal:</span> <span style="color:#cbd5e1">${data.secretGoal}</span>
    </div>`:''}
    <div style="display:flex;gap:6px">
      <button class="btn small" style="flex:1;font-size:10px" onclick="CharacterWizard.testVoice()">🔊 Test Voice</button>
      <button class="btn small" style="flex:1;font-size:10px;background:#7c3aed" onclick="CharacterWizard.saveToSeries()">💾 Save to Series</button>
      <button class="btn small" style="flex:1;font-size:10px;background:#334155" onclick="CharacterWizard.reset()">➕ New Char</button>
    </div>
  </div>`;
}

// ── PUBLIC API ────────────────────────────────────────────────────────────────
const CharacterWizard = {

  _done: false,

  init() { loadState(); },

  // Collect current step's field values
  _collectFields() {
    const step = STEPS[_state.currentStep];
    step.fields.forEach(f => {
      const el = document.getElementById('cwf_' + f.id);
      if (el) _state.data[f.id] = el.value;
    });
    saveState();
  },

  nextStep() {
    CharacterWizard._collectFields();
    if (_state.currentStep < STEPS.length - 1) {
      _state.currentStep++;
      saveState();
      CharacterWizard._refresh();
    }
  },

  prevStep() {
    CharacterWizard._collectFields();
    if (_state.currentStep > 0) {
      _state.currentStep--;
      saveState();
      CharacterWizard._refresh();
    }
  },

  finish() {
    CharacterWizard._collectFields();
    if (!_state.data.name) {
      alert('Please give your character a name first!');
      return;
    }
    _state.finished = true;
    saveState();
    CharacterWizard._refresh();
  },

  testVoice() {
    if (!window.speechSynthesis) { alert('Voice not supported in this browser.'); return; }
    const data = _state.data;
    const utter = new SpeechSynthesisUtterance(
      data.catchphrase || `My name is ${data.name}. ${data.motivation || 'I will not give up!'}`
    );
    const voices = speechSynthesis.getVoices();
    const gMap   = { 'Feminine':'female', 'Masculine':'male' };
    const gender = gMap[data.voiceGender] || null;
    if (gender) {
      const match = voices.find(v => v.name.toLowerCase().includes(gender));
      if (match) utter.voice = match;
    }
    utter.rate  = RATE_MAP[data.voiceRate] || 1.0;
    utter.pitch = data.voiceGender === 'Feminine' ? 1.3 : data.voiceGender === 'Masculine' ? 0.8 : 1.0;
    speechSynthesis.cancel();
    speechSynthesis.speak(utter);
  },

  saveToSeries() {
    const data    = _state.data;
    const summary = buildCharacterSummary(data);

    // Save to SeriesMemory
    if (root.SeriesMemory) {
      const mem  = root.SeriesMemory;
      const chars = mem.getCharacters ? mem.getCharacters() : {};
      chars[data.name] = summary;
      if (mem.setCharacters) mem.setCharacters(chars);
      else if (mem.addCharacter) mem.addCharacter(data.name, summary);
    }

    // Save to VoiceCast
    if (root.VoiceCast) {
      const vc = buildVoiceCastEntry(data);
      if (root.VoiceCast.set) root.VoiceCast.set(data.name, vc);
      else if (root.VoiceCast.assign) root.VoiceCast.assign(data.name, vc);
    }

    alert(`${data.name} has been added to your series! They will appear in future episodes.`);
  },

  reset() {
    _state = { currentStep: 0, data: {} };
    saveState();
    CharacterWizard._refresh();
  },

  _refresh() {
    const panel = document.getElementById('characterWizardPanel');
    if (panel) panel.innerHTML = CharacterWizard.buildHTML();
  },

  buildHTML() {
    loadState();
    const header = `<div style="font-weight:700;font-size:13px;margin-bottom:10px">🧙 Character Creator Wizard — V5.59</div>`;

    if (_state.finished && _state.data.name) {
      return `<div class="card" style="padding:14px">${header}${renderCharCard(_state.data)}</div>`;
    }

    return `<div class="card" style="padding:14px">
      ${header}
      ${renderStep(_state.currentStep)}
    </div>`;
  }
};

CharacterWizard.init();

if (typeof module !== 'undefined') module.exports = CharacterWizard;
root.CharacterWizard = CharacterWizard;

})(typeof window !== 'undefined' ? window : global);
