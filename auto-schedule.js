/* AI Anime Studio V5.52 — Auto Episode Schedule
   Set a day + time → episodes auto-generate and export while you sleep.
   Uses localStorage schedule + periodic check via visibilitychange + setInterval.
   100% free, no server needed. */

(function(root) {
'use strict';

const SCHED_KEY = 'aias_schedule_v1';
const LOG_KEY   = 'aias_sched_log_v1';

function loadSched() { try { return JSON.parse(localStorage.getItem(SCHED_KEY)||'{}'); } catch { return {}; } }
function saveSched(s) { localStorage.setItem(SCHED_KEY, JSON.stringify(s)); }
function loadLog()   { try { return JSON.parse(localStorage.getItem(LOG_KEY)||'[]'); } catch { return []; } }
function saveLog(l)  { localStorage.setItem(LOG_KEY, JSON.stringify(l.slice(-50))); }

const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

const AutoSchedule = {

  // ── SETUP ─────────────────────────────────────────────────────────────────
  // days: array of day numbers 0-6 (0=Sun)
  // hour: 0-23, minute: 0-59
  // hint: optional episode direction text
  enable(days, hour, minute, hint) {
    const cfg = loadSched();
    cfg.enabled  = true;
    cfg.days     = days;    // e.g. [0] for every Sunday
    cfg.hour     = hour;
    cfg.minute   = minute;
    cfg.hint     = hint || '';
    cfg.lastRun  = cfg.lastRun || null;
    saveSched(cfg);
    AutoSchedule._install();
    return cfg;
  },

  disable() {
    const cfg = loadSched();
    cfg.enabled = false;
    saveSched(cfg);
    AutoSchedule._uninstall();
  },

  getConfig() { return loadSched(); },
  getLog()    { return loadLog(); },

  isEnabled() { return !!(loadSched().enabled); },

  // ── NEXT RUN TIME ─────────────────────────────────────────────────────────
  nextRunTime() {
    const cfg = loadSched();
    if (!cfg.enabled || !cfg.days?.length) return null;

    const now  = new Date();
    const target = new Date(now);
    target.setSeconds(0, 0);
    target.setHours(cfg.hour || 10, cfg.minute || 0);

    for (let d = 0; d <= 7; d++) {
      const candidate = new Date(target);
      candidate.setDate(target.getDate() + d);
      if (cfg.days.includes(candidate.getDay()) && candidate > now) {
        return candidate;
      }
    }
    return null;
  },

  // ── CHECK & FIRE ─────────────────────────────────────────────────────────
  async check() {
    const cfg = loadSched();
    if (!cfg.enabled) return false;

    const now  = new Date();
    const day  = now.getDay();
    const h    = now.getHours();
    const m    = now.getMinutes();

    if (!cfg.days?.includes(day)) return false;
    if (h !== (cfg.hour || 10))   return false;
    if (m !== (cfg.minute || 0))  return false;

    // Avoid running twice in the same minute
    const runKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${h}-${m}`;
    if (cfg.lastRun === runKey) return false;

    // Mark as run before async work (prevent double-fire)
    cfg.lastRun = runKey;
    saveSched(cfg);

    AutoSchedule._log('⏰ Scheduled episode started at ' + now.toLocaleString());

    try {
      await AutoSchedule._runEpisode(cfg.hint);
      AutoSchedule._log('✅ Scheduled episode complete!');
    } catch(e) {
      AutoSchedule._log('❌ Error: ' + e.message);
    }
    return true;
  },

  async _runEpisode(hint) {
    // Requires EpisodeEngine and SeriesMemory to be loaded
    if (!root.EpisodeEngine) throw new Error('EpisodeEngine not loaded');
    if (!root.SeriesMemory)  throw new Error('SeriesMemory not loaded');

    const Mem = root.SeriesMemory;
    if (!Mem.hasSeries()) throw new Error('No series initialized. Set up a series first in Episode Studio.');

    AutoSchedule._log('📝 Generating episode script...');

    return new Promise((resolve, reject) => {
      root.EpisodeEngine.generateEpisode({
        hint: hint || '',
        autoScheduled: true
      }, {
        onLog: (msg)  => AutoSchedule._log(msg),
        onProgress: (pct, msg) => AutoSchedule._log(`[${pct}%] ${msg}`),
        onDone: async (result) => {
          AutoSchedule._log('🎬 Episode generated: ' + result.title);

          // Auto-export full video
          if (root.EpisodeExport && result.scenes) {
            AutoSchedule._log('🎥 Rendering full episode...');
            try {
              const blob = await root.EpisodeExport.exportEpisode(result, {}, (pct,msg) => {
                AutoSchedule._log(`[Export ${pct}%] ${msg}`);
              });
              // Auto-download
              root.EpisodeExport.download(blob,
                `${(result.seriesTitle||'series').replace(/\s+/g,'_')}_ep${result.episodeNumber}.webm`);
              AutoSchedule._log('⬇️ Episode downloaded!');

              // Auto-upload to YouTube if configured
              if (root.YouTubeUpload && root.YouTubeUpload.isConfigured()) {
                AutoSchedule._log('📺 Uploading to YouTube...');
                try {
                  const meta = root.YouTubeUpload.buildMetadata(result);
                  const yt   = await root.YouTubeUpload.upload(blob, meta, (pct,msg) => {
                    AutoSchedule._log(`[YT ${pct}%] ${msg}`);
                  });
                  AutoSchedule._log('✅ YouTube: ' + yt.videoUrl);
                } catch(ytErr) {
                  AutoSchedule._log('⚠️ YouTube upload failed: ' + ytErr.message);
                }
              }
            } catch(expErr) {
              AutoSchedule._log('⚠️ Export failed: ' + expErr.message);
            }
          }

          resolve(result);
        },
        onError: (e) => reject(new Error(e))
      });
    });
  },

  _log(msg) {
    const log = loadLog();
    log.push({ time: new Date().toISOString(), msg });
    saveLog(log);
    console.log('[AutoSchedule]', msg);
  },

  // ── POLLING INSTALLER ─────────────────────────────────────────────────────
  _intervalId: null,

  _install() {
    AutoSchedule._uninstall();
    // Check every 30 seconds
    AutoSchedule._intervalId = setInterval(() => AutoSchedule.check(), 30000);
    // Also check when app comes back to foreground
    document.addEventListener('visibilitychange', AutoSchedule._onVisible);
  },

  _uninstall() {
    if (AutoSchedule._intervalId) {
      clearInterval(AutoSchedule._intervalId);
      AutoSchedule._intervalId = null;
    }
    document.removeEventListener('visibilitychange', AutoSchedule._onVisible);
  },

  _onVisible() {
    if (!document.hidden) AutoSchedule.check();
  },

  // ── UI BUILDER ────────────────────────────────────────────────────────────
  buildHTML() {
    const cfg  = loadSched();
    const next = AutoSchedule.nextRunTime();
    const log  = loadLog().slice(-8).reverse();

    const dayCheckboxes = DAYS.map((d,i) =>
      `<label style="font-size:11px;margin-right:8px">
        <input type="checkbox" value="${i}" ${(cfg.days||[]).includes(i)?'checked':''}
          onchange="AutoSchedule._toggleDay(${i},this.checked)"> ${d}
      </label>`
    ).join('');

    return `<div class="card" style="padding:14px">
      <div style="font-weight:700;font-size:13px;margin-bottom:10px">⏰ Auto Episode Schedule — V5.52</div>

      <div style="margin-bottom:8px">
        <div style="font-size:11px;color:#94a3b8;margin-bottom:4px">Generate episodes on these days:</div>
        <div style="flex-wrap:wrap;display:flex">${dayCheckboxes}</div>
      </div>

      <div class="row" style="margin-bottom:8px">
        <span style="font-size:11px;color:#94a3b8;width:80px">Time</span>
        <input type="number" id="schedHour" min="0" max="23" value="${cfg.hour??10}"
               style="width:60px" onchange="AutoSchedule._setTime()"> :
        <input type="number" id="schedMinute" min="0" max="59" value="${cfg.minute??0}"
               style="width:60px" onchange="AutoSchedule._setTime()">
        <span style="font-size:11px;color:#94a3b8">(24h)</span>
      </div>

      <div style="margin-bottom:8px">
        <div style="font-size:11px;color:#94a3b8;margin-bottom:4px">Episode direction (optional)</div>
        <input type="text" id="schedHint" value="${cfg.hint||''}" placeholder="Leave blank to auto-continue story"
               style="width:100%;max-width:none" onchange="AutoSchedule._setHint(this.value)">
      </div>

      <div class="row" style="margin-bottom:8px">
        <button class="btn ${cfg.enabled?'green':'primary'}" onclick="AutoSchedule._toggle(this)">
          ${cfg.enabled ? '✅ Schedule ON — click to disable' : '▶ Enable Schedule'}
        </button>
        <button class="btn small" onclick="AutoSchedule.check().then(r=>r?alert('Episode triggered!'):alert('Not scheduled now — check day/time'))">
          ▶ Test Now
        </button>
      </div>

      ${next ? `<div style="font-size:11px;color:#34d399;margin-bottom:8px">
        ⏰ Next episode: <b>${next.toLocaleString()}</b>
      </div>` : ''}

      ${log.length ? `<div style="font-size:11px;color:#94a3b8;margin-top:8px">
        <div style="color:#fbbf24;margin-bottom:4px">Recent log:</div>
        ${log.map(l=>`<div>${new Date(l.time).toLocaleTimeString()} — ${l.msg}</div>`).join('')}
      </div>` : ''}
    </div>`;
  },

  _toggleDay(day, on) {
    const cfg = loadSched();
    cfg.days  = cfg.days || [];
    if (on && !cfg.days.includes(day)) cfg.days.push(day);
    if (!on) cfg.days = cfg.days.filter(d => d !== day);
    saveSched(cfg);
  },

  _setTime() {
    const h = parseInt(document.getElementById('schedHour')?.value||'10',10);
    const m = parseInt(document.getElementById('schedMinute')?.value||'0',10);
    const cfg = loadSched();
    cfg.hour   = h;
    cfg.minute = m;
    saveSched(cfg);
  },

  _setHint(val) {
    const cfg = loadSched();
    cfg.hint   = val;
    saveSched(cfg);
  },

  _toggle(btn) {
    const cfg = loadSched();
    if (cfg.enabled) {
      AutoSchedule.disable();
      btn.textContent = '▶ Enable Schedule';
      btn.className   = btn.className.replace('green','primary');
    } else {
      const days = [...document.querySelectorAll('[value]')]
        .filter(el=>el.type==='checkbox'&&el.checked)
        .map(el=>parseInt(el.value,10));
      AutoSchedule.enable(days,
        parseInt(document.getElementById('schedHour')?.value||'10',10),
        parseInt(document.getElementById('schedMinute')?.value||'0',10),
        document.getElementById('schedHint')?.value||'');
      btn.textContent = '✅ Schedule ON — click to disable';
      btn.className   = btn.className.replace('primary','green');
    }
  }
};

// Auto-install if schedule was previously enabled
if (loadSched().enabled) AutoSchedule._install();

if (typeof module !== 'undefined') module.exports = AutoSchedule;
root.AutoSchedule = AutoSchedule;

})(typeof window !== 'undefined' ? window : global);
