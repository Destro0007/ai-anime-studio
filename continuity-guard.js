/* AI Anime Studio V5.60 — Continuity Guard
   AI scans series memory for plot contradictions before each episode.
   Flags: character deaths resurrected, timeline paradoxes, power inconsistencies,
   broken promises, forgotten allies. All free — uses StudioAI + localStorage. */

(function(root) {
'use strict';

const LOG_KEY = 'aias_continuity_log_v1';

function loadLog() { try { return JSON.parse(localStorage.getItem(LOG_KEY)||'[]'); } catch { return []; } }
function saveLog(l) { localStorage.setItem(LOG_KEY, JSON.stringify(l.slice(0,50))); }

// ── RULE-BASED CONTRADICTION DETECTOR ────────────────────────────────────────
// Runs instantly, no AI call needed. AI call adds deeper analysis.

const RULES = [
  {
    id: 'dead_alive',
    label: 'Dead Character Active',
    test(memory, hint) {
      const flags = [];
      const deaths = memory.match(/\b(\w+)\b.*\b(died|was killed|killed by|sacrificed|perished|died fighting)/gi) || [];
      deaths.forEach(match => {
        const name = match.match(/^(\w+)/)?.[1];
        if (name && hint.toLowerCase().includes(name.toLowerCase())) {
          flags.push(`"${name}" was killed earlier but appears in this episode's hint.`);
        }
      });
      return flags;
    }
  },
  {
    id: 'power_level',
    label: 'Power Level Inconsistency',
    test(memory, hint) {
      const flags = [];
      const limits = memory.match(/(\w+)\s+(cannot|can't|is unable to|lacks the ability to)\s+([^.]+)/gi) || [];
      limits.forEach(match => {
        const parts = match.match(/^(\w+)/);
        if (parts) {
          const name = parts[1];
          const ability = match.replace(/.*(?:cannot|can't|is unable to|lacks the ability to)\s+/, '').replace(/\..*/, '');
          // Check if hint has them doing what memory says they can't
          const hintWords = ability.split(' ').filter(w=>w.length>4);
          if (hintWords.some(w => hint.toLowerCase().includes(w.toLowerCase()))) {
            flags.push(`${name} was established as unable to "${ability}" but hint may contradict this.`);
          }
        }
      });
      return flags;
    }
  },
  {
    id: 'location',
    label: 'Location Paradox',
    test(memory, hint) {
      const flags = [];
      // Look for characters described as being somewhere specific
      const locations = memory.match(/(\w+)\s+(?:is|was|remains|stayed?)\s+(?:in|at|inside|trapped in)\s+([\w\s]+?)[\.,]/gi) || [];
      locations.forEach(match => {
        const parts = match.match(/^(\w+)/);
        if (parts && hint.length > 20) {
          // Simple heuristic: if memory locked someone somewhere, flag if hint has them elsewhere
          const loc = match.replace(/.*(?:in|at|inside|trapped in)\s+/, '').replace(/[\.,].*/, '').trim();
          if (loc.length > 3 && hint.includes('leaves') && hint.includes(parts[1])) {
            flags.push(`${parts[1]} was noted as being in "${loc}" — verify they can be elsewhere this episode.`);
          }
        }
      });
      return flags;
    }
  },
  {
    id: 'broken_vow',
    label: 'Broken Promise / Vow',
    test(memory, hint) {
      const flags = [];
      const vows = memory.match(/(\w+)\s+(?:promised|swore|vowed|pledged)\s+(?:to\s+)?([^.]+)/gi) || [];
      vows.forEach(match => {
        const name = match.match(/^(\w+)/)?.[1];
        if (name) {
          const vow = match.replace(/.*(?:promised|swore|vowed|pledged)\s+(?:to\s+)?/, '').trim();
          const vowWords = vow.split(' ').filter(w=>w.length>4);
          // Check if hint directly contradicts the vow
          const opposites = { 'protect':'abandon','never hurt':'attack','never kill':'kill','always return':'leave forever' };
          for (const [action, opposite] of Object.entries(opposites)) {
            if (vow.includes(action) && hint.toLowerCase().includes(opposite)) {
              flags.push(`${name} promised to "${vow.slice(0,60)}" but episode may show them doing the opposite.`);
            }
          }
        }
      });
      return flags;
    }
  },
  {
    id: 'timeline',
    label: 'Timeline Inconsistency',
    test(memory, hint) {
      const flags = [];
      // Look for established time markers
      const markers = memory.match(/(?:three years ago|last year|since childhood|when she was (?:young|a child)|after the [\w]+ incident)/gi) || [];
      if (markers.length && hint.match(/(?:since childhood|grew up together|known each other for years)/i)) {
        // Check for contradicting timeline
        const hintAge = hint.match(/\b(\d+)\s+years\s+(?:ago|old|later)\b/i);
        const memAge  = memory.match(/\b(\d+)\s+years\s+(?:ago|old|later)\b/i);
        if (hintAge && memAge && hintAge[1] !== memAge[1]) {
          flags.push(`Timeline: memory references ${memAge[1]} years, but hint says ${hintAge[1]} years — potential inconsistency.`);
        }
      }
      return flags;
    }
  }
];

// ── CONTINUITY GUARD ──────────────────────────────────────────────────────────
const ContinuityGuard = {

  // Run all rule-based checks (instant, no AI)
  checkRules(hint) {
    const memory = ContinuityGuard._getMemoryText();
    const issues = [];
    RULES.forEach(rule => {
      try {
        const flags = rule.test(memory, hint);
        flags.forEach(f => issues.push({ rule: rule.label, msg: f, severity: 'warning' }));
      } catch {}
    });
    return issues;
  },

  // Deep AI scan for subtle contradictions
  async deepScan(hint, onProgress) {
    const AI = root.StudioAI;
    if (!AI) return { issues: [], summary: 'StudioAI not loaded.' };

    const memory = ContinuityGuard._getMemoryText();
    if (!memory || memory.length < 50) {
      return { issues: [], summary: 'Not enough series memory to scan yet. Build a few episodes first!' };
    }

    onProgress && onProgress(10, 'Scanning series continuity...');

    const prompt = `You are a continuity editor for an anime series. Review this episode hint and find any plot holes or contradictions with established series canon.

SERIES MEMORY:
${memory.slice(0, 2000)}

NEW EPISODE HINT:
${hint}

Check for: character deaths & resurrections, power level inconsistencies, location paradoxes, broken vows, timeline errors, forgotten relationships, contradicted backstory, changed motivations without reason.

Return ONLY valid JSON:
{
  "issues": [
    { "type": "category", "character": "who", "issue": "specific problem", "suggestion": "how to fix it", "severity": "critical|warning|minor" }
  ],
  "summary": "one sentence overall continuity verdict",
  "safeToGenerate": true|false
}

If no issues, return: { "issues": [], "summary": "All clear! No continuity issues found.", "safeToGenerate": true }`;

    try {
      const raw = await AI.generateScript(prompt, (m) => onProgress && onProgress(60, m));
      onProgress && onProgress(90, 'Analyzing results...');

      let result;
      try {
        result = typeof raw === 'string' ? JSON.parse(raw) : raw;
      } catch {
        const match = (typeof raw === 'string' ? raw : '').match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : null;
      }

      if (!result) return { issues: [], summary: 'Could not parse AI response.', safeToGenerate: true };

      // Log this scan
      const log = loadLog();
      log.unshift({
        ts:            new Date().toISOString(),
        hint:          hint.slice(0,100),
        issueCount:    result.issues?.length || 0,
        safeToGenerate:result.safeToGenerate !== false,
        summary:       result.summary
      });
      saveLog(log);

      onProgress && onProgress(100, 'Scan complete!');
      return result;

    } catch(e) {
      return { issues: [], summary: `Scan failed: ${e.message}`, safeToGenerate: true };
    }
  },

  // Render issues as HTML
  renderIssues(result, ruleIssues) {
    const allIssues = [
      ...(ruleIssues||[]).map(i => ({ ...i, type: i.rule })),
      ...(result?.issues||[])
    ];

    if (allIssues.length === 0) {
      return `<div style="background:#052e16;border:1px solid #16a34a44;border-radius:12px;padding:12px;text-align:center">
        <div style="font-size:18px;margin-bottom:4px">✅</div>
        <div style="color:#34d399;font-size:12px;font-weight:700">${result?.summary || 'No continuity issues found!'}</div>
      </div>`;
    }

    const sevColor = { critical:'#ef4444', warning:'#f59e0b', minor:'#94a3b8' };
    const sevIcon  = { critical:'🚨', warning:'⚠️', minor:'ℹ️' };

    const cards = allIssues.map(i => {
      const sev = i.severity || 'warning';
      return `<div style="background:#ffffff08;border-left:3px solid ${sevColor[sev]||'#f59e0b'};border-radius:0 8px 8px 0;padding:8px 10px;margin-bottom:6px">
        <div style="font-size:11px;font-weight:700;color:${sevColor[sev]||'#f59e0b'};margin-bottom:2px">
          ${sevIcon[sev]||'⚠️'} ${i.type} ${i.character?'— '+i.character:''}
        </div>
        <div style="font-size:11px;color:#e2e8f0;margin-bottom:2px">${i.issue||i.msg}</div>
        ${i.suggestion?`<div style="font-size:10px;color:#94a3b8">Fix: ${i.suggestion}</div>`:''}
      </div>`;
    }).join('');

    const isSafe = result?.safeToGenerate !== false;
    return `<div>
      <div style="background:${isSafe?'#1c1917':'#1a0505'};border:1px solid ${isSafe?'#f59e0b44':'#ef444444'};border-radius:12px;padding:10px;margin-bottom:10px;text-align:center">
        <div style="font-size:11px;color:${isSafe?'#fbbf24':'#ef4444'};font-weight:700">${result?.summary||''}</div>
      </div>
      ${cards}
    </div>`;
  },

  _getMemoryText() {
    if (!root.SeriesMemory) return '';
    try {
      const mem = root.SeriesMemory;
      const all = typeof mem.exportAll === 'function' ? mem.exportAll()
                : typeof mem.getAll    === 'function' ? mem.getAll()
                : typeof mem.dump      === 'function' ? mem.dump()
                : JSON.stringify(mem.getState?.() || {});
      return typeof all === 'string' ? all : JSON.stringify(all);
    } catch { return ''; }
  },

  getScanLog() { return loadLog(); },
  clearLog()   { localStorage.removeItem(LOG_KEY); },

  // Build UI panel
  buildHTML() {
    const log  = loadLog();
    const history = log.length === 0 ? '' : `
      <div style="margin-top:12px">
        <div style="font-size:11px;color:#64748b;margin-bottom:6px">Recent Scans</div>
        ${log.slice(0,5).map(entry => {
          const icon = entry.safeToGenerate ? '✅' : '🚨';
          const date = new Date(entry.ts).toLocaleDateString();
          return `<div style="display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid #ffffff10;font-size:10px">
            <span>${icon}</span>
            <span style="flex:1;color:#94a3b8">${entry.hint||''}…</span>
            <span style="color:#64748b">${entry.issueCount} issues · ${date}</span>
          </div>`;
        }).join('')}
      </div>`;

    return `<div class="card" style="padding:14px">
      <div style="font-weight:700;font-size:13px;margin-bottom:8px">🛡 Continuity Guard — V5.60</div>
      <div style="font-size:11px;color:#94a3b8;margin-bottom:10px">
        Scans your series memory for plot holes and contradictions before generating. Enter your episode idea below:
      </div>
      <textarea id="cgHintInput" style="min-height:70px;font-size:12px;margin-bottom:8px"
        placeholder="Paste your episode hint here, e.g. 'Ryuu faces his old mentor who he believed died in episode 3...'"></textarea>
      <div style="display:flex;gap:6px;margin-bottom:10px">
        <button class="btn small" style="flex:1;background:#334155;font-size:11px" onclick="ContinuityGuard._quickCheck()">
          ⚡ Quick Check
        </button>
        <button class="btn small" style="flex:1;background:#7c3aed;font-size:11px" onclick="ContinuityGuard._deepCheck()">
          🔍 Deep AI Scan
        </button>
      </div>
      <div id="cgResults"></div>
      ${history}
    </div>`;
  },

  _quickCheck() {
    const hint = document.getElementById('cgHintInput')?.value || '';
    if (!hint.trim()) { alert('Enter an episode hint first.'); return; }
    const issues = ContinuityGuard.checkRules(hint);
    const el = document.getElementById('cgResults');
    if (el) el.innerHTML = ContinuityGuard.renderIssues(
      { summary: issues.length ? `Found ${issues.length} potential issue(s)` : 'Quick check: all clear!', safeToGenerate: issues.length === 0 },
      issues
    );
  },

  _deepCheck() {
    const hint = document.getElementById('cgHintInput')?.value || '';
    if (!hint.trim()) { alert('Enter an episode hint first.'); return; }
    const el = document.getElementById('cgResults');
    if (el) el.innerHTML = `<div style="text-align:center;color:#94a3b8;font-size:12px;padding:10px">🔍 Scanning… this may take 10-20 seconds</div>`;

    ContinuityGuard.deepScan(hint, (pct, msg) => {
      if (el) el.innerHTML = `<div style="font-size:11px;color:#94a3b8;text-align:center;padding:8px">${msg}</div>`;
    }).then(result => {
      if (el) {
        const ruleIssues = ContinuityGuard.checkRules(hint);
        el.innerHTML = ContinuityGuard.renderIssues(result, ruleIssues);
      }
    }).catch(err => {
      if (el) el.innerHTML = `<div style="color:#ef4444;font-size:11px">Error: ${err.message}</div>`;
    });
  }
};

if (typeof module !== 'undefined') module.exports = ContinuityGuard;
root.ContinuityGuard = ContinuityGuard;

})(typeof window !== 'undefined' ? window : global);
