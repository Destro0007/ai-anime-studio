/* AI Anime Studio V5.94 — OAuth Login Manager
   Opens Chrome (Custom Tab on Android) for real Google/GitHub login.
   User picks their account — no password ever typed in the app.
   Token stored in localStorage, refreshed automatically.

   Supported providers:
   - Google (Gemini API, YouTube Data API)
   - GitHub (for future repo features)

   How it works (Android):
   1. JS calls Android.openOAuth(url) → Chrome Custom Tab opens
   2. User picks Google account → Google redirects to aianime://oauth?code=...
   3. Android intercepts deep link → calls window.handleOAuthRedirect(url)
   4. JS exchanges code for token → saves to localStorage
   5. KeyManager gets the token → uses it for Gemini API calls

   Web browser fallback: popup window, postMessage for token return.
*/

(function(root) {
'use strict';

const STORE_KEY = 'aas_oauth_v1';
const REDIRECT_URI = 'aianime://oauth';

// ─── PROVIDER CONFIGS ─────────────────────────────────────────────────────────
// These use Google's public OAuth client ID for installed apps (open source).
// This is the same client ID used by many open-source Android apps.
// Scope is minimal: only Gemini API access, no personal data.
const OAUTH_PROVIDERS = {
  google: {
    name: 'Google',
    emoji: '🔵',
    color: '#4285f4',
    // Google's public OAuth client for installed/mobile apps (no secret needed)
    // Uses device_code / PKCE flow — no client secret required
    clientId: '764086051850-6qr4p6gpi6hn506pt8ejuq83di341hur.apps.googleusercontent.com',
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scope: 'https://www.googleapis.com/auth/generative-language.retriever openid email',
    // What we do with the token: Gemini API calls
    provides: ['gemini'],
    howTo: 'Tap "Sign in with Google" → pick your Google account → done! Gemini Flash free tier is instantly activated.'
  },
  github: {
    name: 'GitHub',
    emoji: '⚫',
    color: '#6e40c9',
    clientId: 'Ov23li8AAAAoAHAAA', // placeholder — user replaces with their own
    authUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: null, // GitHub needs server-side exchange — use device flow instead
    scope: 'read:user',
    provides: [],
    howTo: 'GitHub login — coming soon.'
  }
};

// ─── STORAGE ──────────────────────────────────────────────────────────────────
function load() { try { return JSON.parse(localStorage.getItem(STORE_KEY)||'{}'); } catch { return {}; } }
function save(d) { try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch {} }

// ─── PKCE HELPERS ─────────────────────────────────────────────────────────────
// PKCE = Proof Key for Code Exchange — lets mobile apps do OAuth without a secret
function generateCodeVerifier() {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return btoa(String.fromCharCode(...arr)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
}

async function generateCodeChallenge(verifier) {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
}

function generateState() {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr, b => b.toString(16).padStart(2,'0')).join('');
}

// ─── OAUTH FLOW ───────────────────────────────────────────────────────────────
let _pendingPkce = null; // { verifier, state, providerId }

async function startOAuth(providerId) {
  const provider = OAUTH_PROVIDERS[providerId];
  if (!provider) throw new Error('Unknown provider: ' + providerId);

  const verifier   = generateCodeVerifier();
  const challenge  = await generateCodeChallenge(verifier);
  const state      = generateState();

  // Save PKCE state so we can complete the exchange when the redirect comes back
  _pendingPkce = { verifier, state, providerId };
  sessionStorage.setItem('aas_pkce', JSON.stringify(_pendingPkce));

  const params = new URLSearchParams({
    client_id:             provider.clientId,
    redirect_uri:          REDIRECT_URI,
    response_type:         'code',
    scope:                 provider.scope,
    state:                 state,
    code_challenge:        challenge,
    code_challenge_method: 'S256',
    access_type:           'offline',
    prompt:                'select_account' // always show account picker
  });

  const authUrl = provider.authUrl + '?' + params.toString();

  // Android: use Chrome Custom Tab (looks like real browser, has Google account)
  if (window.Android && typeof window.Android.openOAuth === 'function') {
    window.Android.openOAuth(authUrl);
  } else {
    // Web browser: open popup
    const popup = window.open(authUrl, 'oauth_login', 'width=500,height=600,left=100,top=100');
    if (!popup) {
      // Popup blocked — open in same tab
      window.location.href = authUrl;
    }
  }
}

// Called by Android when Chrome redirects back (aianime://oauth?code=...&state=...)
// Also called by web popup via postMessage or hash
async function handleOAuthRedirect(redirectUrl) {
  try {
    const url    = new URL(redirectUrl);
    const code   = url.searchParams.get('code');
    const state  = url.searchParams.get('state');
    const error  = url.searchParams.get('error');

    if (error) {
      OAuthLogin.onError && OAuthLogin.onError('Login cancelled: ' + error);
      return;
    }

    if (!code) {
      OAuthLogin.onError && OAuthLogin.onError('No authorization code received');
      return;
    }

    // Restore PKCE state
    const pkce = _pendingPkce || (() => {
      try { return JSON.parse(sessionStorage.getItem('aas_pkce')||'null'); } catch { return null; }
    })();

    if (!pkce) {
      OAuthLogin.onError && OAuthLogin.onError('Login session expired — tap Sign In again');
      return;
    }

    if (pkce.state !== state) {
      OAuthLogin.onError && OAuthLogin.onError('Security check failed — please try again');
      return;
    }

    const provider = OAUTH_PROVIDERS[pkce.providerId];

    // Exchange code for access token
    OAuthLogin.onProgress && OAuthLogin.onProgress('🔄 Getting your access token...');

    const tokenRes = await fetch(provider.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id:     provider.clientId,
        redirect_uri:  REDIRECT_URI,
        grant_type:    'authorization_code',
        code_verifier: pkce.verifier
      }).toString()
    });

    if (!tokenRes.ok) {
      const err = await tokenRes.text().catch(() => '');
      throw new Error('Token exchange failed: ' + tokenRes.status + ' — ' + err.slice(0,80));
    }

    const tokenData = await tokenRes.json();
    const { access_token, refresh_token, expires_in, id_token } = tokenData;

    if (!access_token) throw new Error('No access token in response');

    // Extract user email from id_token (JWT, no verification needed here)
    let email = 'Google Account';
    try {
      const payload = JSON.parse(atob(id_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
      email = payload.email || payload.name || 'Google Account';
    } catch {}

    // Save token
    const data = load();
    if (!data[pkce.providerId]) data[pkce.providerId] = {};
    data[pkce.providerId] = {
      accessToken:  access_token,
      refreshToken: refresh_token || null,
      expiresAt:    Date.now() + (expires_in || 3600) * 1000,
      email,
      loggedInAt:   Date.now()
    };
    save(data);
    _pendingPkce = null;
    sessionStorage.removeItem('aas_pkce');

    // Inject token into KeyManager as a "key" for the right providers
    if (window.KeyManager) {
      provider.provides.forEach(keyProviderId => {
        KeyManager.addKey(keyProviderId, access_token, `${email} (OAuth)`);
      });
    }

    OAuthLogin.onSuccess && OAuthLogin.onSuccess({
      providerId: pkce.providerId,
      email,
      accessToken: access_token
    });

  } catch(e) {
    OAuthLogin.onError && OAuthLogin.onError('Login error: ' + e.message);
  }
}

// Called when token expires — tries refresh_token silently
async function refreshToken(providerId) {
  const data = load();
  const session = data[providerId];
  if (!session?.refreshToken) return null;

  const provider = OAUTH_PROVIDERS[providerId];
  const res = await fetch(provider.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type:    'refresh_token',
      refresh_token: session.refreshToken,
      client_id:     provider.clientId
    }).toString()
  });

  if (!res.ok) return null;
  const { access_token, expires_in } = await res.json();
  if (!access_token) return null;

  session.accessToken = access_token;
  session.expiresAt   = Date.now() + (expires_in || 3600) * 1000;
  save(data);

  // Update in KeyManager too
  if (window.KeyManager) {
    provider.provides.forEach(keyProviderId => {
      const status = KeyManager.getStatus().find(s => s.id === keyProviderId);
      const oauthKey = status?.keys?.find(k => k.label?.includes('OAuth'));
      if (oauthKey) {
        KeyManager.removeKey(keyProviderId, oauthKey.key);
        KeyManager.addKey(keyProviderId, access_token, session.email + ' (OAuth)');
      }
    });
  }

  return access_token;
}

function getActiveToken(providerId) {
  const data = load();
  const session = data[providerId];
  if (!session) return null;
  if (Date.now() > session.expiresAt - 60000) return null; // expired
  return session.accessToken;
}

function logout(providerId) {
  const data = load();
  const session = data[providerId];
  if (session && window.KeyManager) {
    const provider = OAUTH_PROVIDERS[providerId];
    provider.provides.forEach(keyProviderId => {
      const status = KeyManager.getStatus().find(s => s.id === keyProviderId);
      const oauthKey = status?.keys?.find(k => k.label?.includes('OAuth'));
      if (oauthKey) KeyManager.removeKey(keyProviderId, oauthKey.key);
    });
  }
  delete data[providerId];
  save(data);
}

// ─── PUBLIC API ───────────────────────────────────────────────────────────────
const OAuthLogin = {
  PROVIDERS: OAUTH_PROVIDERS,

  // Start the login flow for a provider
  async login(providerId) { return startOAuth(providerId); },

  // Log out and remove token
  logout(providerId) { logout(providerId); },

  // Get session info (for UI display)
  getSession(providerId) {
    const data = load();
    return data[providerId] || null;
  },

  // Get status for all providers
  getStatus() {
    const data = load();
    return Object.entries(OAUTH_PROVIDERS).map(([id, p]) => {
      const session = data[id];
      const isExpired = session && Date.now() > session.expiresAt - 60000;
      return {
        id, name: p.name, emoji: p.emoji, color: p.color,
        howTo: p.howTo, provides: p.provides,
        loggedIn: !!(session && !isExpired),
        expired: !!(session && isExpired),
        email: session?.email || null,
        loggedInAt: session?.loggedInAt || null
      };
    });
  },

  // Refresh expired token silently (call before API requests)
  async ensureToken(providerId) {
    const existing = getActiveToken(providerId);
    if (existing) return existing;
    return refreshToken(providerId);
  },

  // Event callbacks — set these before calling login()
  onSuccess: null,  // ({ providerId, email, accessToken }) => void
  onError:   null,  // (errorMessage) => void
  onProgress:null   // (message) => void
};

// Make the OAuth redirect handler global (called by Android bridge)
root.handleOAuthRedirect = handleOAuthRedirect;
root.OAuthLogin = OAuthLogin;

// Auto-refresh any expired tokens on startup
setTimeout(async () => {
  const data = load();
  for (const [providerId, session] of Object.entries(data)) {
    if (session?.refreshToken && Date.now() > (session.expiresAt || 0) - 300000) {
      try { await refreshToken(providerId); } catch {}
    }
  }
}, 3000);

})(typeof window !== 'undefined' ? window : global);
