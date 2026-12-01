/* AI Anime Studio V5.55 — Season Arc Planner
   Plan a full 12-episode season from one idea.
   AI maps story beats, character arcs, climax episode.
   Each episode then auto-generates from the master plan. */

(function(root) {
'use strict';

const PLAN_KEY = 'aias_season_plan_v1';

function loadPlan() { try { return JSON.parse(localStorage.getItem(PLAN_KEY)||'null'); } catch { return null; } }
function savePlan(p) { localStorage.setItem(PLAN_KEY, JSON.stringify(p)); }

// Classic anime season structure (12 episodes)
const ARC_TEMPLATE = [
  { ep: 1,  role: 'Pilot',          beat: 'Introduce hero, world, inciting incident. End on a hook.' },
  { ep: 2,  role: 'Setup',          beat: 'Establish stakes. Hero meets key allies. First obstacle.' },
  { ep: 3,  role: 'Rising action',  beat: 'Training / bonding episode. First small victory.' },
  { ep: 4,  role: 'Complication',   beat: 'Enemy reveals true power. Hero is overwhelmed.' },
  { ep: 5,  role: 'Character focus',beat: 'Deep dive on ally or rival backstory. Builds empathy.' },
  { ep: 6,  role: 'Midpoint turn',  beat: 'Major revelation. Alliance shifts. Hero must change approach.' },
  { ep: 7,  role: 'Dark chapter',   beat: 'Setback. Hero loses something important. Lowest point.' },
  { ep: 8,  role: 'Rising resolve', beat: 'Hero finds inner strength. New power / idea unlocked.' },
  { ep: 9,  role: 'Confrontation',  beat: 'First face-off with main villain. Neither wins fully.' },
  { ep: 10, role: 'Calm before',    beat: 'Quiet episode. Characters reflect. Final preparations.' },
  { ep: 11, role: 'Climax pt.1',   beat: 'All-out battle begins. Allies in danger. Hero pushed to limit.' },
  { ep: 12, role: 'Finale',         beat: 'Resolution. Villain defeated or escaped. New status quo. Tease season 2.' }
];

const SeasonPlanner = {

  // ── GENERATE SEASON PLAN via AI ──────────────────────────────────────────
  async generatePlan(seriesIdea, onProgress) {
    const AI = root.StudioAI;
    if (!AI) throw new Error('StudioAI not loaded');

    onProgress && onProgress(5, 'Planning season arc...');

    const prompt = `You are an anime series writer. Plan a 12-episode season for this anime:

"${seriesIdea}"

Use the classic anime season structure. For each episode return:
- title: episode title (3-6 words, dramatic)
- hint: 2-3 sentences describing EXACTLY what happens this episode
- mainCharFocus: which character is spotlighted
- mood: one of: action, dramatic, sad, peaceful, funny, tense, exciting
- endHook: one sentence cliffhanger or closing beat

Return ONLY valid JSON, no explanation:
{
  "seriesTitle": "...",
  "genre": "...",
  "logline": "one sentence pitch",
  "mainVillain": "villain name and their goal",
  "mainHero": "hero name and their goal",
  "theme": "what this season is really about (e.g. 'found family', 'courage')",
  "episodes": [
    { "ep": 1, "title": "...", "hint": "...", "mainCharFocus": "...", "mood": "...", "endHook": "..." },
    ... all 12 episodes
  ]
}`;

    const script = await AI.generateScript(prompt, (msg) => {
      onProgress && onProgress(50, msg);
    });

    onProgress && onProgress(90, 'Saving season plan...');

    // Parse — script might be the full text or already parsed
    let plan;
    try {
      plan = typeof script === 'string' ? JSON.parse(script) : script;
    } catch {
      // Try to extract JSON from text
      const match = (typeof script === 'string' ? script : JSON.stringify(script))
        .match(/\{[\s\S]*\}/);
      plan = match ? JSON.parse(match[0]) : null;
    }

    if (!plan || !plan.episodes) {
      // Fallback: build plan from template
      plan = SeasonPlanner._buildFallbackPlan(seriesIdea);
    }

    // Merge with arc template beats
    plan.episodes = plan.episodes.map((ep, i) => ({
      ...ARC_TEMPLATE[i] || {},
      ...ep,
      generated: false
    }));

    plan.createdAt  = Date.now();
    plan.seriesIdea = seriesIdea;
    savePlan(plan);

    onProgress && onProgress(100, 'Season plan ready!');
    return plan;
  },

  _buildFallbackPlan(idea) {
    const words = idea.split(' ');
    const hero  = words[0] || 'The Hero';
    return {
      seriesTitle: idea.slice(0, 40),
      genre:       'action adventure',
      logline:     idea,
      mainVillain: 'The Dark Lord',
      mainHero:    hero,
      theme:       'courage and friendship',
      episodes: ARC_TEMPLATE.map(t => ({
        ...t,
        title:          `Episode ${t.ep}: ${t.role}`,
        hint:           t.beat + ` (featuring ${hero})`,
        mainCharFocus:  hero,
        mood:           ['action','dramatic','sad','peaceful','funny','tense','exciting'][t.ep % 7],
        endHook:        'What will happen next?',
        generated:      false
      }))
    };
  },

  // ── GENERATE ONE EPISODE FROM PLAN ───────────────────────────────────────
  async generateEpisodeFromPlan(epNumber, onProgress) {
    const plan = loadPlan();
    if (!plan) throw new Error('No season plan. Generate a plan first.');

    const epPlan = plan.episodes.find(e => e.ep === epNumber);
    if (!epPlan) throw new Error(`Episode ${epNumber} not in plan.`);

    if (!root.EpisodeEngine) throw new Error('EpisodeEngine not loaded');
    if (!root.SeriesMemory)  throw new Error('SeriesMemory not loaded');

    // Init series from plan if not already set
    const Mem = root.SeriesMemory;
    if (!Mem.hasSeries()) {
      Mem.init(plan.seriesTitle, plan.genre, '', {});
    }

    onProgress && onProgress(5, `Generating Ep ${epNumber}: ${epPlan.title}`);

    return new Promise((resolve, reject) => {
      root.EpisodeEngine.generateEpisode({
        hint:         epPlan.hint + '\n\nEnd hook: ' + epPlan.endHook,
        forcedTitle:  epPlan.title,
        forcedMood:   epPlan.mood
      }, {
        onLog:      (m)       => onProgress && onProgress(null, m),
        onProgress: (pct, m)  => onProgress && onProgress(pct, m),
        onDone: (result) => {
          // Mark as generated in plan
          epPlan.generated  = true;
          epPlan.resultTitle = result.title;
          savePlan(plan);
          resolve(result);
        },
        onError: reject
      });
    });
  },

  // ── AUTO-GENERATE ALL REMAINING EPISODES ─────────────────────────────────
  async generateAll(onEpisodeDone, onProgress) {
    const plan = loadPlan();
    if (!plan) throw new Error('No season plan.');

    const remaining = plan.episodes.filter(e => !e.generated);
    for (const ep of remaining) {
      onProgress && onProgress(0, `Starting Episode ${ep.ep}...`);
      try {
        const result = await SeasonPlanner.generateEpisodeFromPlan(ep.ep, onProgress);
        onEpisodeDone && onEpisodeDone(ep.ep, result);
      } catch(e) {
        onProgress && onProgress(null, `❌ Ep ${ep.ep} failed: ${e.message}`);
      }
    }
  },

  // ── GETTERS ───────────────────────────────────────────────────────────────
  getPlan()     { return loadPlan(); },
  clearPlan()   { localStorage.removeItem(PLAN_KEY); },

  getProgress() {
    const plan = loadPlan();
    if (!plan) return { total: 0, done: 0 };
    return {
      total: plan.episodes.length,
      done:  plan.episodes.filter(e=>e.generated).length
    };
  },

  // ── BUILD UI ──────────────────────────────────────────────────────────────
  buildHTML() {
    const plan = loadPlan();

    if (!plan) return `<div class="card" style="padding:14px">
      <div style="font-weight:700;font-size:13px;margin-bottom:10px">📺 Season Arc Planner — V5.55</div>
      <p class="small">Plan a full 12-episode season from one idea. AI maps the story beats — then generate each episode in order.</p>
      <textarea id="seasonIdeaInput" style="min-height:80px;font-size:12px"
        placeholder="A young samurai discovers he is the last heir to a cursed bloodline. He must master a forbidden sword style before the Winter Shogun destroys his village."></textarea>
      <button class="btn" style="margin-top:8px;width:100%;background:#7c3aed" onclick="planSeason()">
        🗺 Generate 12-Episode Season Plan
      </button>
      <div id="seasonPlanProgress" class="small" style="margin-top:6px;display:none"></div>
    </div>`;

    const prog = SeasonPlanner.getProgress();
    return `<div class="card" style="padding:14px">
      <div style="font-weight:700;font-size:13px;margin-bottom:4px">📺 ${plan.seriesTitle}</div>
      <div class="small" style="margin-bottom:4px;color:#a78bfa">${plan.logline||''}</div>
      <div class="small" style="margin-bottom:8px">Hero: <b>${plan.mainHero||''}</b> · Villain: <b>${plan.mainVillain||''}</b> · Theme: ${plan.theme||''}</div>
      <div style="font-size:11px;color:#94a3b8;margin-bottom:8px">Progress: ${prog.done}/${prog.total} episodes generated</div>
      <div class="progress" style="margin-bottom:10px"><i style="display:block;height:100%;background:#7c3aed;width:${(prog.done/prog.total*100)||0}%;transition:width 0.5s"></i></div>

      ${plan.episodes.map(ep => `
        <div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #ffffff10">
          <span style="font-size:10px;color:#64748b;width:24px;text-align:center">${ep.ep}</span>
          <div style="flex:1">
            <div style="font-size:12px;font-weight:700;color:${ep.generated?'#34d399':'#cbd5e1'}">${ep.title||ep.role}</div>
            <div style="font-size:10px;color:#64748b">${ep.role} · ${ep.mood||''}</div>
          </div>
          ${ep.generated
            ? `<span style="font-size:10px;color:#34d399">✅ Done</span>`
            : `<button class="btn small" onclick="genEpisodeFromPlan(${ep.ep})" style="font-size:10px;padding:4px 8px">Generate</button>`
          }
        </div>
      `).join('')}

      <div class="row" style="margin-top:10px;gap:6px">
        <button class="btn green" style="flex:1" onclick="genAllFromPlan()">▶ Generate All Remaining</button>
        <button class="btn small" onclick="SeasonPlanner.clearPlan();location.reload()">🗑 Clear Plan</button>
      </div>
      <div id="seasonPlanProgress" class="small" style="margin-top:6px;display:none"></div>
    </div>`;
  }
};

if (typeof module !== 'undefined') module.exports = SeasonPlanner;
root.SeasonPlanner = SeasonPlanner;

})(typeof window !== 'undefined' ? window : global);
