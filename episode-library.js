/* AI Anime Studio V5.56 — Episode Library & Dashboard
   Beautiful home screen showing every episode made.
   Thumbnails, stats, replay, YouTube links. All from localStorage. */

(function(root) {
'use strict';

const LIB_KEY = 'aias_episode_library_v1';

function loadLib() { try { return JSON.parse(localStorage.getItem(LIB_KEY)||'[]'); } catch { return []; } }
function saveLib(l) { localStorage.setItem(LIB_KEY, JSON.stringify(l)); }

const EpisodeLibrary = {

  // ── SAVE EPISODE TO LIBRARY ───────────────────────────────────────────────
  save(episodeResult, videoUrl, youtubeUrl) {
    const lib = loadLib();
    const ep  = {
      id:           Date.now(),
      episodeNumber: episodeResult.episodeNumber || lib.length + 1,
      seriesTitle:  episodeResult.seriesTitle || 'My Series',
      title:        episodeResult.title || 'Episode',
      summary:      episodeResult.summary || '',
      cliffhanger:  episodeResult.cliffhanger || '',
      sceneCount:   (episodeResult.scenes||[]).length,
      charCount:    Object.keys(episodeResult.seriesMemory?.characters||{}).length,
      mood:         episodeResult.scenes?.[0]?.mood || 'dramatic',
      videoUrl:     videoUrl || null,
      youtubeUrl:   youtubeUrl || null,
      thumbnail:    episodeResult.thumbnail || null,
      createdAt:    new Date().toISOString(),
      durationMin:  episodeResult.durationMinutes || 30
    };
    // Keep newest first, max 100 episodes
    lib.unshift(ep);
    if (lib.length > 100) lib.pop();
    saveLib(lib);
    return ep;
  },

  getAll()     { return loadLib(); },
  clear()      { localStorage.removeItem(LIB_KEY); },

  getStats() {
    const lib = loadLib();
    const series = [...new Set(lib.map(e=>e.seriesTitle))];
    const chars  = [...new Set(lib.flatMap(e=>e.characters||[]))];
    return {
      totalEpisodes:  lib.length,
      totalSeries:    series.length,
      totalMinutes:   lib.reduce((s,e)=>s+(e.durationMin||30),0),
      seriesList:     series,
      youtubeUploads: lib.filter(e=>e.youtubeUrl).length
    };
  },

  updateYouTubeUrl(id, url) {
    const lib = loadLib();
    const ep  = lib.find(e=>e.id===id);
    if (ep) { ep.youtubeUrl = url; saveLib(lib); }
  },

  // ── MOOD → GRADIENT ───────────────────────────────────────────────────────
  _moodGrad: {
    action:   ['#1a0a2e','#4c1d95'],
    dramatic: ['#1a0505','#7f1d1d'],
    sad:      ['#0a0a1a','#1e3a5f'],
    peaceful: ['#071a07','#064e3b'],
    funny:    ['#1a1200','#78350f'],
    tense:    ['#0d0d0d','#292524'],
    exciting: ['#1a0a2e','#831843'],
    default:  ['#07111f','#1e293b']
  },

  // ── BUILD DASHBOARD HTML ──────────────────────────────────────────────────
  buildHTML() {
    const lib   = loadLib();
    const stats = EpisodeLibrary.getStats();

    const statCards = [
      { icon:'🎌', value: stats.totalEpisodes, label:'Episodes' },
      { icon:'📺', value: stats.totalSeries,   label:'Series'   },
      { icon:'⏱',  value: Math.floor(stats.totalMinutes/60)+'h '+stats.totalMinutes%60+'m', label:'Content Created' },
      { icon:'▶',  value: stats.youtubeUploads, label:'On YouTube' }
    ].map(s=>`
      <div style="background:#ffffff08;border:1px solid #ffffff14;border-radius:14px;padding:12px;text-align:center">
        <div style="font-size:22px">${s.icon}</div>
        <div style="font-size:20px;font-weight:800;color:#a78bfa">${s.value}</div>
        <div style="font-size:10px;color:#64748b">${s.label}</div>
      </div>`).join('');

    const episodeCards = lib.length === 0
      ? `<div style="text-align:center;color:#64748b;padding:40px;font-size:13px">
           No episodes yet. Generate your first episode in Episode Studio! 🎌
         </div>`
      : lib.map(ep => {
          const [c1,c2] = EpisodeLibrary._moodGrad[ep.mood] || EpisodeLibrary._moodGrad.default;
          const date    = new Date(ep.createdAt).toLocaleDateString();
          return `<div style="background:linear-gradient(135deg,${c1},${c2});border:1px solid #ffffff14;border-radius:16px;padding:12px;position:relative;overflow:hidden">
            <div style="position:absolute;top:8px;right:10px;font-size:10px;color:#ffffff44">Ep ${ep.episodeNumber}</div>
            <div style="font-size:10px;color:#a78bfa;font-weight:700;margin-bottom:2px">${ep.seriesTitle}</div>
            <div style="font-size:13px;font-weight:800;color:#fff;margin-bottom:4px">${ep.title}</div>
            <div style="font-size:10px;color:#94a3b8;margin-bottom:8px;line-height:1.4">${(ep.summary||'').slice(0,80)}${ep.summary?.length>80?'…':''}</div>
            <div style="display:flex;gap:6px;font-size:9px;color:#64748b;margin-bottom:8px">
              <span>🎬 ${ep.sceneCount||0} scenes</span>
              <span>👥 ${ep.charCount||0} chars</span>
              <span>📅 ${date}</span>
            </div>
            <div style="display:flex;gap:6px">
              ${ep.videoUrl ? `<button class="btn small" style="flex:1;font-size:10px;padding:5px"
                onclick="document.getElementById('epVideo').src='${ep.videoUrl}';document.getElementById('epVideoBox').style.display='block'">▶ Play</button>` : ''}
              ${ep.youtubeUrl ? `<a href="${ep.youtubeUrl}" target="_blank" class="btn small" style="flex:1;font-size:10px;padding:5px;background:#ef4444;text-decoration:none;text-align:center">▶ YouTube</a>` : ''}
              ${ep.cliffhanger ? `<div title="${ep.cliffhanger}" style="cursor:pointer;font-size:14px">⚡</div>` : ''}
            </div>
          </div>`;
        }).join('');

    return `<div>
      <div style="font-weight:800;font-size:15px;margin-bottom:12px">📚 Episode Library</div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px">${statCards}</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px">${episodeCards}</div>
      ${lib.length>0?`<button class="btn small" style="margin-top:10px;width:100%" onclick="if(confirm('Clear all episodes?'))EpisodeLibrary.clear();document.getElementById('libraryPanel').innerHTML=EpisodeLibrary.buildHTML()">🗑 Clear Library</button>`:''}
    </div>`;
  }
};

if (typeof module !== 'undefined') module.exports = EpisodeLibrary;
root.EpisodeLibrary = EpisodeLibrary;

})(typeof window !== 'undefined' ? window : global);
