/* AI Anime Studio V5.50 — YouTube Auto-Upload via YouTube Data API v3
   Uploads finished episode WebM to YouTube automatically.
   Requires user to authenticate with their Google account once. */

(function(root) {
'use strict';

const YT_KEY = 'aias_yt_cfg';

function loadCfg() {
  try { return JSON.parse(localStorage.getItem(YT_KEY) || '{}'); } catch { return {}; }
}
function saveCfg(c) { localStorage.setItem(YT_KEY, JSON.stringify(c)); }

const YouTubeUpload = {

  // ── OAUTH SETUP ───────────────────────────────────────────────────────────
  // User must create a project at console.cloud.google.com and get OAuth client ID
  // Scopes needed: https://www.googleapis.com/auth/youtube.upload

  CLIENT_ID: null, // Set via YouTubeUpload.setup(clientId)

  setup(clientId) {
    const cfg = loadCfg();
    cfg.clientId = clientId;
    saveCfg(cfg);
    YouTubeUpload.CLIENT_ID = clientId;
  },

  isConfigured() {
    const cfg = loadCfg();
    return !!(cfg.clientId && cfg.accessToken && cfg.tokenExpiry > Date.now());
  },

  // ── GOOGLE OAUTH FLOW (popup) ─────────────────────────────────────────────
  async authenticate() {
    const cfg = loadCfg();
    const clientId = cfg.clientId || YouTubeUpload.CLIENT_ID;
    if (!clientId) throw new Error('No YouTube Client ID set. Call YouTubeUpload.setup(clientId) first.');

    const redirectUri = 'urn:ietf:wg:oauth:2.0:oob'; // For installed apps
    const scope       = 'https://www.googleapis.com/auth/youtube.upload';

    // Open Google OAuth in a popup
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth`
      + `?client_id=${encodeURIComponent(clientId)}`
      + `&redirect_uri=${encodeURIComponent('https://localhost')}`
      + `&response_type=token`
      + `&scope=${encodeURIComponent(scope)}`
      + `&include_granted_scopes=true`;

    return new Promise((resolve, reject) => {
      const popup = window.open(authUrl, 'youtube_auth',
        'width=500,height=600,scrollbars=yes,resizable=yes');

      if (!popup) {
        reject(new Error('Popup blocked! Please allow popups for this page.'));
        return;
      }

      const timer = setInterval(() => {
        try {
          if (popup.closed) {
            clearInterval(timer);
            reject(new Error('Auth window closed without completing sign-in.'));
            return;
          }
          const url = popup.location.href;
          if (url && url.includes('access_token=')) {
            clearInterval(timer);
            popup.close();
            const params = new URLSearchParams(url.split('#')[1] || url.split('?')[1]);
            const token  = params.get('access_token');
            const expiry = Date.now() + parseInt(params.get('expires_in') || '3600', 10) * 1000;
            if (token) {
              const c = loadCfg();
              c.accessToken  = token;
              c.tokenExpiry  = expiry;
              saveCfg(c);
              resolve(token);
            } else {
              reject(new Error('No access token in response.'));
            }
          }
        } catch {}  // Cross-origin access blocked until redirect
      }, 500);
    });
  },

  // ── UPLOAD EPISODE ────────────────────────────────────────────────────────
  async upload(videoBlob, metadata, onProgress) {
    let cfg   = loadCfg();
    let token = cfg.accessToken;

    // Re-auth if expired
    if (!token || (cfg.tokenExpiry || 0) < Date.now()) {
      onProgress && onProgress(0, 'Authenticating with YouTube...');
      token = await YouTubeUpload.authenticate();
    }

    const { title, description, tags, categoryId, privacyStatus } = metadata;

    onProgress && onProgress(5, 'Starting upload...');

    // Step 1: Initiate resumable upload
    const initRes = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': videoBlob.type || 'video/webm',
        'X-Upload-Content-Length': videoBlob.size
      },
      body: JSON.stringify({
        snippet: {
          title:       title       || 'AI Anime Studio — New Episode',
          description: description || 'Generated with AI Anime Studio\nhttps://github.com/Destro0007/ai-anime-studio',
          tags:        tags        || ['anime', 'ai', 'animation'],
          categoryId:  categoryId  || '1'  // 1 = Film & Animation
        },
        status: {
          privacyStatus: privacyStatus || 'unlisted',  // safe default
          selfDeclaredMadeForKids: false
        }
      })
    });

    if (!initRes.ok) {
      const err = await initRes.text();
      throw new Error(`YouTube init failed: ${initRes.status} — ${err}`);
    }

    const uploadUrl = initRes.headers.get('Location');
    if (!uploadUrl) throw new Error('No upload URL returned from YouTube.');

    onProgress && onProgress(10, `Upload URL ready. Uploading ${(videoBlob.size/1024/1024).toFixed(1)} MB...`);

    // Step 2: Upload video in chunks (5 MB each for reliability)
    const CHUNK = 5 * 1024 * 1024;
    let offset  = 0;
    let videoId = null;

    while (offset < videoBlob.size) {
      const end    = Math.min(offset + CHUNK, videoBlob.size);
      const chunk  = videoBlob.slice(offset, end);
      const pct    = Math.floor(10 + (offset / videoBlob.size) * 85);

      onProgress && onProgress(pct, `Uploading... ${Math.floor(offset/1024/1024)}/${Math.floor(videoBlob.size/1024/1024)} MB`);

      const res = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'Authorization':  `Bearer ${token}`,
          'Content-Type':   videoBlob.type || 'video/webm',
          'Content-Range':  `bytes ${offset}-${end-1}/${videoBlob.size}`,
          'Content-Length': chunk.size
        },
        body: chunk
      });

      if (res.status === 308) {
        // Resume Incomplete — keep going
        const range = res.headers.get('Range');
        if (range) offset = parseInt(range.split('-')[1], 10) + 1;
        else offset = end;
      } else if (res.status === 200 || res.status === 201) {
        const data = await res.json();
        videoId    = data.id;
        offset     = videoBlob.size; // done
      } else {
        const errText = await res.text().catch(()=>'');
        throw new Error(`Upload chunk failed: ${res.status} — ${errText}`);
      }
    }

    if (!videoId) throw new Error('Upload finished but no video ID returned.');

    onProgress && onProgress(98, 'Processing on YouTube...');

    const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
    onProgress && onProgress(100, 'Upload complete! ' + videoUrl);

    // Save upload record
    const c    = loadCfg();
    c.uploads  = c.uploads || [];
    c.uploads.unshift({ videoId, title, uploadedAt: Date.now(), url: videoUrl });
    if (c.uploads.length > 50) c.uploads = c.uploads.slice(0, 50);
    saveCfg(c);

    return { videoId, videoUrl };
  },

  // ── BUILD METADATA FROM EPISODE ───────────────────────────────────────────
  buildMetadata(episodeResult) {
    const { seriesTitle, episodeNumber, title, seriesMemory } = episodeResult;
    const chars = Object.values(seriesMemory?.characters || {}).map(c=>c.name).join(', ');
    return {
      title:         `${seriesTitle} — Episode ${episodeNumber}: ${title || ''}`,
      description:   [
        `${seriesTitle} — Episode ${episodeNumber}`,
        title ? `"${title}"` : '',
        '',
        chars ? `Characters: ${chars}` : '',
        '',
        'Generated with AI Anime Studio V5.50',
        'https://github.com/Destro0007/ai-anime-studio',
        '',
        '#AIAnime #AIAnimation #AIArtStudio'
      ].filter(l=>l!==undefined).join('\n'),
      tags:          ['AI anime', 'AI animation', 'anime', seriesTitle, 'AI generated'],
      categoryId:    '1',           // Film & Animation
      privacyStatus: 'unlisted'     // change to 'public' when ready
    };
  },

  // ── UI HELPERS ────────────────────────────────────────────────────────────
  buildSetupHTML() {
    const cfg = loadCfg();
    return `<div class="card" style="padding:14px">
      <div style="font-weight:700;font-size:13px;margin-bottom:10px">📺 YouTube Auto-Upload</div>
      <div style="font-size:11px;color:#94a3b8;margin-bottom:8px">
        Paste your Google OAuth Client ID (from console.cloud.google.com)
      </div>
      <div class="row" style="margin-bottom:8px">
        <input id="ytClientId" type="text" placeholder="Google OAuth Client ID"
               value="${cfg.clientId||''}"
               style="flex:1;background:#020617;color:#fff;border:1px solid #ffffff22;border-radius:8px;padding:8px;font-size:12px">
        <button class="btn small" onclick="
          const id=document.getElementById('ytClientId').value.trim();
          if(!id){alert('Enter your Client ID');return;}
          YouTubeUpload.setup(id);
          this.textContent='✓ Saved';
          setTimeout(()=>this.textContent='Save',1500);
        ">Save</button>
      </div>
      <button class="btn" style="width:100%;background:#ef4444" onclick="
        YouTubeUpload.authenticate()
          .then(()=>{this.textContent='✓ Authenticated';this.style.background='#16a34a';})
          .catch(e=>alert('Auth failed: '+e.message));
      ">🔑 Connect YouTube Account</button>
      ${cfg.uploads?.length ? `<div style="font-size:11px;color:#22c55e;margin-top:8px">
        Last upload: <a href="${cfg.uploads[0].url}" target="_blank" style="color:#a78bfa">${cfg.uploads[0].title}</a>
      </div>` : ''}
    </div>`;
  },

  getHistory() {
    return loadCfg().uploads || [];
  },

  reset() { localStorage.removeItem(YT_KEY); }
};

if (typeof module !== 'undefined') module.exports = YouTubeUpload;
root.YouTubeUpload = YouTubeUpload;

})(typeof window !== 'undefined' ? window : global);
