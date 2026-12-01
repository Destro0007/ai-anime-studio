/* AI Anime Studio V5.61 — AI Story Bible
   Full series lore document: world rules, magic system, factions, timeline, key lore.
   AI generates from your premise. All episodes reference it for deep consistency.
   Stored in localStorage, exported as text. 100% free. */

(function(root) {
'use strict';

const BIBLE_KEY = 'aias_story_bible_v1';

function loadBible() { try { return JSON.parse(localStorage.getItem(BIBLE_KEY)||'null'); } catch { return null; } }
function saveBible(b) { localStorage.setItem(BIBLE_KEY, JSON.stringify(b)); }

// ── STORY BIBLE STRUCTURE ─────────────────────────────────────────────────
// Each section is generated independently so the UI can show partial progress

const SECTIONS = [
  { id:'world',    icon:'🌍', title:'World & Setting',    prompt:'Describe the world: geography, history, era, technology level, what makes it unique.' },
  { id:'rules',    icon:'⚡', title:'Rules of Power',     prompt:'What power systems exist? Magic rules, limitations, costs, forbidden techniques, how power is gained/lost.' },
  { id:'factions', icon:'⚔', title:'Factions & Politics', prompt:'Major factions/organizations, their goals, conflicts, leaders, symbols, public vs secret agendas.' },
  { id:'lore',     icon:'📜', title:'Ancient Lore',       prompt:'Ancient history, prophecies, myths, artifacts, the event that shaped the current world.' },
  { id:'timeline', icon:'🗓', title:'Timeline',           prompt:'Key events in chronological order from ancient history to now, with rough dates.' },
  { id:'glossary', icon:'📖', title:'Glossary',          prompt:'Important terms, place names, titles, and jargon unique to this world. Each with a 1-line definition.' },
  { id:'themes',   icon:'💡', title:'Core Themes',       prompt:'What deeper themes does this story explore? What does the hero\'s journey mean symbolically?' }
];

const StoryBible = {

  _bible: null,

  init() { StoryBible._bible = loadBible(); },

  getBible() { return loadBible(); },

  hasBible() { return !!loadBible(); },

  clearBible() {
    localStorage.removeItem(BIBLE_KEY);
    StoryBible._bible = null;
  },

  // ── GENERATE FULL BIBLE ───────────────────────────────────────────────────
  async generate(premise, onProgress) {
    const AI = root.StudioAI;
    if (!AI) throw new Error('StudioAI not loaded');

    // Check if any text AI key is configured
    const status = AI.status ? AI.status() : null;
    const hasTextKey = status?.text?.some(p => p.ready);
    if (status && !hasTextKey) {
      throw new Error('No AI key configured. Go to ⚙ AI Keys tab and add a free Gemini API key from aistudio.google.com');
    }

    // Pull in series memory context if available
    let memContext = '';
    if (root.SeriesMemory) {
      try {
        const mem = root.SeriesMemory;
        memContext = typeof mem.exportAll === 'function' ? mem.exportAll()
                  : typeof mem.getAll    === 'function' ? JSON.stringify(mem.getAll())
                  : '';
        if (memContext.length > 800) memContext = memContext.slice(0, 800) + '...';
      } catch {}
    }

    const bible = {
      premise,
      generatedAt: new Date().toISOString(),
      sections:    {}
    };

    const totalSections = SECTIONS.length;

    // Helper: generate plain text (not JSON script)
    async function genText(prompt) {
      // Try the raw text providers directly
      if (AI._textGenerate) return AI._textGenerate(prompt);
      // Fallback: use generateScript but extract raw text
      const result = await AI.generateScript(prompt, () => {});
      // generateScript returns {data, provider} — extract readable text
      if (result && typeof result === 'object' && result.data) {
        const d = result.data;
        if (typeof d === 'string') return d;
        if (d.raw) return d.raw;
        // Convert JSON data back to readable text
        return JSON.stringify(d, null, 2);
      }
      if (typeof result === 'string') return result;
      return JSON.stringify(result);
    }

    for (let i = 0; i < SECTIONS.length; i++) {
      const sec = SECTIONS[i];
      const pct = Math.round(10 + (i / totalSections) * 80);
      onProgress && onProgress(pct, `Generating ${sec.title}...`);

      const prompt = `You are the lore writer for an anime series.

SERIES PREMISE:
"${premise}"

${memContext ? `KNOWN CHARACTERS & EVENTS:\n${memContext}\n` : ''}

Your task: ${sec.prompt}

Write detailed, vivid, specific content (not generic). Make it feel like a real world from a beloved anime.
Write 150-250 words. Plain text, no markdown headers, just the content.`;

      try {
        const content = await genText(prompt);
        bible.sections[sec.id] = typeof content === 'string' ? content : JSON.stringify(content);
      } catch(e) {
        bible.sections[sec.id] = `[Could not generate ${sec.title}: ${e.message}]`;
      }
    }

    onProgress && onProgress(95, 'Saving story bible...');
    saveBible(bible);
    StoryBible._bible = bible;
    onProgress && onProgress(100, 'Story bible complete!');
    return bible;
  },

  // ── GET CONTEXT FOR EPISODE ENGINE ───────────────────────────────────────
  // Returns a compact summary (max 1000 chars) for injection into episode prompts
  getContext(maxLen) {
    const bible = loadBible();
    if (!bible) return '';
    maxLen = maxLen || 1000;

    const parts = [];
    if (bible.sections.world)   parts.push('WORLD: ' + bible.sections.world.slice(0, 150));
    if (bible.sections.rules)   parts.push('POWER RULES: ' + bible.sections.rules.slice(0, 150));
    if (bible.sections.factions)parts.push('FACTIONS: ' + bible.sections.factions.slice(0, 150));
    if (bible.sections.lore)    parts.push('LORE: ' + bible.sections.lore.slice(0, 100));
    if (bible.sections.themes)  parts.push('THEMES: ' + bible.sections.themes.slice(0, 100));

    return parts.join('\n').slice(0, maxLen);
  },

  // ── EXPORT AS TEXT ────────────────────────────────────────────────────────
  exportText() {
    const bible = loadBible();
    if (!bible) return 'No story bible generated yet.';

    const lines = [`═══ STORY BIBLE ═══`, `Premise: ${bible.premise}`, `Generated: ${new Date(bible.generatedAt).toLocaleString()}`, ``];
    SECTIONS.forEach(sec => {
      if (bible.sections[sec.id]) {
        lines.push(`${sec.icon} ${sec.title.toUpperCase()}`);
        lines.push(bible.sections[sec.id]);
        lines.push('');
      }
    });
    return lines.join('\n');
  },

  downloadText() {
    const text = StoryBible.exportText();
    const blob = new Blob([text], {type:'text/plain'});
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = 'story-bible.txt'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  },

  // ── BUILD UI ──────────────────────────────────────────────────────────────
  buildHTML() {
    const bible = loadBible();

    if (!bible) {
      return `<div class="card" style="padding:14px">
        <div style="font-weight:800;font-size:14px;margin-bottom:6px">📚 AI Story Bible — V5.61</div>
        <div style="font-size:11px;color:#94a3b8;margin-bottom:10px">
          Generate a complete series lore document: world rules, magic system, factions, ancient lore, timeline and more.
          All future episodes use it for deeper consistency.
        </div>
        <textarea id="biblePremiereInput" style="min-height:90px;font-size:12px"
          placeholder="A young mage discovers she was born without the ability to use magic — but can steal it from others with a touch. Now hunted by the Mage Council, she must uncover why she was hidden from the world at birth."></textarea>
        <button class="btn" style="margin-top:8px;width:100%;background:#0ea5e9" onclick="generateBible()">
          📖 Generate Story Bible (all 7 sections)
        </button>
        <div id="bibleProgress" class="small" style="margin-top:6px;display:none"></div>
        <div id="bibleProgressBar" style="display:none;margin-top:6px">
          <div class="progress"><i id="bibleFill"></i></div>
        </div>
      </div>`;
    }

    const sections = SECTIONS.map(sec => {
      const content = bible.sections[sec.id] || '';
      return `<div style="margin-bottom:14px">
        <div style="font-size:12px;font-weight:800;color:#a78bfa;margin-bottom:4px">${sec.icon} ${sec.title}</div>
        <div style="font-size:11px;color:#cbd5e1;line-height:1.6;background:#ffffff05;border-radius:10px;padding:10px">${content.replace(/\n/g,'<br>')}</div>
      </div>`;
    }).join('');

    return `<div class="card" style="padding:14px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
        <div style="font-weight:800;font-size:14px">📚 Story Bible</div>
        <div style="display:flex;gap:6px">
          <button class="btn small" style="font-size:10px" onclick="StoryBible.downloadText()">⬇ Export .txt</button>
          <button class="btn small" style="font-size:10px;background:#334155" onclick="StoryBible.clearBible();document.getElementById('storyBiblePanel').innerHTML=StoryBible.buildHTML()">🔄 Regenerate</button>
        </div>
      </div>
      <div style="font-size:10px;color:#64748b;margin-bottom:10px;border-bottom:1px solid #ffffff10;padding-bottom:8px">
        "${bible.premise.slice(0,80)}${bible.premise.length>80?'…':''}" · ${new Date(bible.generatedAt).toLocaleDateString()}
      </div>
      ${sections}
    </div>`;
  }
};

StoryBible.init();

if (typeof module !== 'undefined') module.exports = StoryBible;
root.StoryBible = StoryBible;

})(typeof window !== 'undefined' ? window : global);
