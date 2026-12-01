/* AI Anime Studio V5.64 — Social Media Auto-Poster
   After YouTube upload, auto-posts to Twitter/X, copies captions for
   Instagram/TikTok. Generates optimized hashtags from episode data.
   Twitter API v2 OAuth2 (free tier: 1500 tweets/month). No other cost. */

(function(root) {
'use strict';

const SOCIAL_KEY     = 'aias_social_config_v1';
const POSTED_KEY     = 'aias_social_posted_v1';

function loadConfig() { try { return JSON.parse(localStorage.getItem(SOCIAL_KEY)||'{}'); } catch { return {}; } }
function saveConfig(c) { localStorage.setItem(SOCIAL_KEY, JSON.stringify(c)); }
function loadPosted() { try { return JSON.parse(localStorage.getItem(POSTED_KEY)||'[]'); } catch { return []; } }
function savePosted(p) { localStorage.setItem(POSTED_KEY, JSON.stringify(p.slice(0,50))); }

// ── HASHTAG ENGINE ────────────────────────────────────────────────────────────
const MOOD_TAGS = {
  action:   ['#anime','#actionanime','#animefight','#shounen'],
  dramatic: ['#anime','#animedrama','#animemoments','#otaku'],
  sad:      ['#anime','#animefeel','#animecry','#emotionalanime'],
  peaceful: ['#anime','#sliceoflife','#animescenery','#kawaii'],
  happy:    ['#anime','#animefun','#kawaii','#animelove'],
  tense:    ['#anime','#animemystery','#animethriller','#otaku'],
  funny:    ['#anime','#animefunny','#animememe','#animemoments'],
  exciting: ['#anime','#animeexciting','#animehype','#weeb']
};

const GENRE_TAGS = {
  'action':     ['#actionanime','#battleanime'],
  'fantasy':    ['#fantasyanime','#isekai'],
  'romance':    ['#romanceanime','#animelove'],
  'horror':     ['#horroranime','#darkanime'],
  'mecha':      ['#mechaanime','#robotanime'],
  'isekai':     ['#isekai','#fantasyanime'],
  'adventure':  ['#adventureanime','#animeescape'],
  'mystery':    ['#mysteryanime','#animemystery'],
  'comedy':     ['#comedyanime','#animefunny'],
  'shonen':     ['#shounen','#animefight'],
  'slice of life':['#sliceoflife','#moe']
};

function buildHashtags(episodeResult) {
  const mood  = episodeResult?.scenes?.[0]?.mood || 'dramatic';
  const genre = (episodeResult?.genre || '').toLowerCase();

  const tags = new Set([...( MOOD_TAGS[mood] || MOOD_TAGS.dramatic)]);

  // Add genre tags
  for (const [key, gtags] of Object.entries(GENRE_TAGS)) {
    if (genre.includes(key)) gtags.forEach(t => tags.add(t));
  }

  // Add series-specific tag (cleaned series title)
  const seriesTag = '#' + (episodeResult?.seriesTitle||'AIAnimeStudio')
    .replace(/[^a-zA-Z0-9]/g, '').slice(0, 20);
  tags.add(seriesTag);
  tags.add('#AIAnimeStudio');
  tags.add('#MadeWithAI');

  return [...tags].slice(0, 10).join(' ');
}

// ── POST CAPTION BUILDER ──────────────────────────────────────────────────────
function buildCaption(episodeResult, youtubeUrl, platform) {
  const ep      = episodeResult;
  const title   = ep?.title || 'New Episode';
  const series  = ep?.seriesTitle || 'My Anime Series';
  const summary = ep?.summary || '';
  const epNum   = ep?.episodeNumber || 1;
  const hook    = ep?.cliffhanger || '';
  const tags    = buildHashtags(ep);

  if (platform === 'twitter') {
    // Max 280 chars — be concise
    const hook60   = hook.slice(0, 60) + (hook.length > 60 ? '…' : '');
    const short    = `🎌 ${series} — Ep ${epNum}: "${title}"\n\n${hook60}\n\n${youtubeUrl||''}\n\n${tags}`;
    return short.slice(0, 280);
  }

  if (platform === 'instagram' || platform === 'tiktok') {
    return `🎌 ${series} — Episode ${epNum}: "${title}"\n\n${summary.slice(0,150)}${summary.length>150?'…':''}\n\n${hook ? '⚡ ' + hook + '\n\n' : ''}${youtubeUrl ? '▶ Watch on YouTube (link in bio)\n\n' : ''}${tags}\n\n#animecreator #AIgenerated #animemaker`;
  }

  // Generic
  return `${series} — Episode ${epNum}: "${title}"\n\n${summary}\n\n${youtubeUrl||''}\n\n${tags}`;
}

// ── TWITTER / X API ───────────────────────────────────────────────────────────
async function postToTwitter(text, bearerToken) {
  if (!bearerToken) throw new Error('Twitter Bearer Token not configured. Get a free one at developer.twitter.com');

  const response = await fetch('https://api.twitter.com/2/tweets', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + bearerToken,
      'Content-Type':  'application/json'
    },
    body: JSON.stringify({ text: text.slice(0, 280) })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.detail || err.title || `Twitter API error ${response.status}`);
  }
  return response.json();
}

// ── SOCIAL POSTER ─────────────────────────────────────────────────────────────
const SocialPoster = {

  buildHashtags,
  buildCaption,

  // Post to Twitter (requires free developer account bearer token)
  async postTwitter(episodeResult, youtubeUrl) {
    const cfg    = loadConfig();
    const token  = cfg.twitterBearer;
    const text   = buildCaption(episodeResult, youtubeUrl, 'twitter');
    const result = await postToTwitter(text, token);
    SocialPoster._logPost('twitter', episodeResult, youtubeUrl, result?.data?.id);
    return result;
  },

  // Copy caption to clipboard for manual posting
  copyCaption(episodeResult, youtubeUrl, platform) {
    const text = buildCaption(episodeResult, youtubeUrl, platform);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => alert(`${platform} caption copied to clipboard!`));
    } else {
      prompt('Copy this caption:', text);
    }
  },

  _logPost(platform, ep, url, id) {
    const log = loadPosted();
    log.unshift({
      platform, id,
      title:   ep?.title,
      series:  ep?.seriesTitle,
      epNum:   ep?.episodeNumber,
      url,
      postedAt: new Date().toISOString()
    });
    savePosted(log);
  },

  getLog() { return loadPosted(); },

  saveConfig(cfg) { saveConfig({ ...loadConfig(), ...cfg }); },
  getConfig()     { return loadConfig(); },

  buildHTML(episodeResult, youtubeUrl) {
    const cfg  = loadConfig();
    const log  = loadPosted();
    const hasEp = !!episodeResult;
    const ytUrl = youtubeUrl || '';

    const previewCaption = hasEp
      ? buildCaption(episodeResult, ytUrl, 'twitter').replace(/\n/g,'<br>')
      : '';

    const postHistory = log.length === 0 ? '' : `
      <div style="margin-top:10px">
        <div style="font-size:10px;color:#64748b;margin-bottom:4px">Recent Posts</div>
        ${log.slice(0,4).map(p=>`
          <div style="font-size:10px;color:#94a3b8;padding:4px 0;border-bottom:1px solid #ffffff10">
            ${p.platform==='twitter'?'🐦':'📱'} ${p.series} Ep.${p.epNum}: ${p.title} · ${new Date(p.postedAt).toLocaleDateString()}
          </div>`).join('')}
      </div>`;

    return `<div class="card" style="padding:14px">
      <div style="font-weight:700;font-size:13px;margin-bottom:8px">📣 Social Media Poster — V5.64</div>

      ${hasEp ? `
      <div style="font-size:11px;font-weight:700;color:#94a3b8;margin-bottom:4px">Tweet Preview</div>
      <div style="background:#0f172a;border:1px solid #334155;border-radius:12px;padding:10px;font-size:11px;color:#e2e8f0;margin-bottom:10px;line-height:1.5">${previewCaption}</div>
      ` : `<div style="font-size:11px;color:#64748b;margin-bottom:10px">Generate an episode to preview and post captions.</div>`}

      ${hasEp ? `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px">
        <button class="btn small" style="background:#1d9bf0;font-size:10px"
          onclick="SocialPoster._twitterPost()">🐦 Post to X/Twitter</button>
        <button class="btn small" style="background:#E1306C;font-size:10px"
          onclick="SocialPoster.copyCaption(window._lastEpisodeResult,'${ytUrl}','instagram')">📸 Copy Instagram Caption</button>
        <button class="btn small" style="background:#010101;font-size:10px"
          onclick="SocialPoster.copyCaption(window._lastEpisodeResult,'${ytUrl}','tiktok')">🎵 Copy TikTok Caption</button>
        <button class="btn small" style="background:#334155;font-size:10px"
          onclick="SocialPoster.copyCaption(window._lastEpisodeResult,'${ytUrl}','twitter')">📋 Copy Tweet Text</button>
      </div>
      ` : ''}

      <div style="margin-top:8px">
        <div style="font-size:11px;font-weight:700;color:#94a3b8;margin-bottom:4px">🐦 Twitter Bearer Token (optional)</div>
        <div style="font-size:10px;color:#64748b;margin-bottom:4px">Free at <a href="https://developer.twitter.com" target="_blank" style="color:#60a5fa">developer.twitter.com</a> → Essential tier (free)</div>
        <div class="row" style="gap:6px">
          <input type="password" id="socialTwitterToken" placeholder="AAAA..." value="${cfg.twitterBearer||''}"
            style="flex:1;max-width:none;font-size:11px">
          <button class="btn small" onclick="SocialPoster.saveConfig({twitterBearer:document.getElementById('socialTwitterToken').value});alert('Saved!')">Save</button>
        </div>
      </div>
      ${postHistory}
    </div>`;
  },

  _twitterPost() {
    if (!window._lastEpisodeResult) { alert('No episode to post!'); return; }
    const cfg  = loadConfig();
    if (!cfg.twitterBearer) {
      const tok = prompt('Enter your Twitter Bearer Token (get free at developer.twitter.com):');
      if (!tok) return;
      SocialPoster.saveConfig({ twitterBearer: tok });
    }
    const ytUrl = document.getElementById('epVideo')?.src?.startsWith('blob:')
      ? '' : ''; // YouTube URL would be from _lastEpisodeResult if stored

    SocialPoster.postTwitter(window._lastEpisodeResult, ytUrl)
      .then(() => { alert('✅ Posted to Twitter/X!'); })
      .catch(e => alert('Post failed: ' + e.message));
  }
};

if (typeof module !== 'undefined') module.exports = SocialPoster;
root.SocialPoster = SocialPoster;

})(typeof window !== 'undefined' ? window : global);
