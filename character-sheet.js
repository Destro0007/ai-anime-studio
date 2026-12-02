/* AI Anime Studio V5.80 — Character Sheet Generator
   Generates 11 images per character ONCE via Pollinations, saves to AssetVault.
   5 angles (front/3q/side/back/3qback) + 6 expressions (neutral/happy/sad/angry/shocked/determined)
   Never regenerates if already cached. All free, no API key.
*/
'use strict';

window.CharacterSheet = (() => {

  const ANGLES = [
    { id: 'front',    label: 'Front view',              yaw: 0   },
    { id: 'three_q',  label: 'Three-quarter view',      yaw: 45  },
    { id: 'side',     label: 'Side profile view',       yaw: 90  },
    { id: 'back_q',   label: 'Three-quarter back view', yaw: 135 },
    { id: 'back',     label: 'Back view',               yaw: 180 },
  ];

  const EXPRESSIONS = [
    { id: 'neutral',     label: 'neutral calm expression'    },
    { id: 'happy',       label: 'big smile happy expression' },
    { id: 'sad',         label: 'sad tearful expression'     },
    { id: 'angry',       label: 'fierce angry expression'    },
    { id: 'shocked',     label: 'wide-eyed shocked expression' },
    { id: 'determined',  label: 'serious determined expression' },
  ];

  /* Build Pollinations prompt for one character image */
  function makePrompt(charName, charDesc, type, detail) {
    const base = `90s anime art style, full body character illustration, transparent background, clean linework, cel shading, vibrant colors, no text, no watermark`;
    const charInfo = `Character: ${charName}. ${charDesc || 'anime hero character'}`;
    if (type === 'angle') {
      return `${base}, ${charInfo}, ${detail.label}, standing pose, full character visible head to toe`;
    } else {
      return `${base}, ${charInfo}, front facing, close-up portrait, ${detail.label}, expressive anime face`;
    }
  }

  /* Fetch one image from Pollinations — with retry + model rotation */
  const MODELS = ['flux', 'turbo', 'flux-realism'];
  async function fetchSprite(prompt, maxTries) {
    maxTries = maxTries || 3;
    for (let attempt = 0; attempt < maxTries; attempt++) {
      if (attempt > 0) await new Promise(r => setTimeout(r, 2500 + attempt * 1500));
      const model = MODELS[attempt % MODELS.length];
      const enc   = encodeURIComponent(prompt);
      const seed  = Math.floor(Math.random() * 999999);
      const url   = `https://image.pollinations.ai/prompt/${enc}?width=512&height=768&seed=${seed}&nologo=true&model=${model}`;
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 90000); // 90s — mobile 5G can be slow
        const r = await fetch(url, { signal: controller.signal });
        clearTimeout(timer);
        if (!r.ok) {
          if (r.status === 402) await new Promise(res => setTimeout(res, 3000)); // rate limit
          throw new Error(`HTTP ${r.status}`);
        }
        const blob = await r.blob();
        return await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload  = e => resolve(e.target.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } catch (e) {
        console.warn(`[CharSheet] attempt ${attempt+1} failed: ${e.message}`);
        if (attempt === maxTries - 1) return null; // give up after all retries
      }
    }
    return null;
  }

  /* Generate full 11-image character sheet, save to vault */
  async function generate(charName, charDesc, onProgress) {
    const progress = onProgress || (() => {});

    // Check vault first — never regenerate
    if (window.AssetVault) {
      const cached = await window.AssetVault.getCharacter(charName);
      if (cached && cached.sprites && Object.keys(cached.sprites).length >= 11) {
        progress(`♻️ ${charName} loaded from vault (${Object.keys(cached.sprites).length} sprites)`);
        return cached;
      }
    }

    progress(`🎨 Generating character sheet for ${charName}...`);
    const sprites = {};
    let done = 0;
    const total = ANGLES.length + EXPRESSIONS.length;

    // Generate angle sprites
    for (const angle of ANGLES) {
      const prompt  = makePrompt(charName, charDesc, 'angle', angle);
      progress(`📐 ${charName} — ${angle.label} (${done+1}/${total})`);
      const dataUrl = await fetchSprite(prompt);
      if (dataUrl) sprites[`angle_${angle.id}`] = dataUrl;
      done++;
    }

    // Generate expression sprites (front-facing portraits)
    for (const expr of EXPRESSIONS) {
      const prompt  = makePrompt(charName, charDesc, 'expression', expr);
      progress(`😊 ${charName} — ${expr.label} (${done+1}/${total})`);
      const dataUrl = await fetchSprite(prompt);
      if (dataUrl) sprites[`expr_${expr.id}`] = dataUrl;
      done++;
    }

    const sheet = {
      name:    charName,
      desc:    charDesc,
      sprites,
      angles:  ANGLES.map(a => a.id),
      expressions: EXPRESSIONS.map(e => e.id),
      generatedAt: Date.now()
    };

    // Save to vault forever
    if (window.AssetVault) {
      await window.AssetVault.saveCharacter(charName, sheet);
      progress(`💾 ${charName} saved to vault — ${Object.keys(sprites).length} sprites cached forever`);
    }

    return sheet;
  }

  /* Get sprite for a given angle (0-360 yaw) */
  function getSpriteForYaw(sheet, yaw) {
    if (!sheet || !sheet.sprites) return null;
    const norm = ((yaw % 360) + 360) % 360;
    // Find closest angle
    const map  = { 0:'front', 45:'three_q', 90:'side', 135:'back_q', 180:'back', 225:'back_q', 270:'side', 315:'three_q' };
    let best   = 'front', bestDiff = 999;
    for (const [deg, id] of Object.entries(map)) {
      const diff = Math.abs(norm - Number(deg));
      const d2   = Math.min(diff, 360 - diff);
      if (d2 < bestDiff) { bestDiff = d2; best = id; }
    }
    return sheet.sprites[`angle_${best}`] || null;
  }

  /* Get expression sprite */
  function getSpriteForExpression(sheet, mood) {
    if (!sheet || !sheet.sprites) return null;
    const moodMap = {
      epic: 'determined', tense: 'determined', mysterious: 'neutral',
      happy: 'happy', sad: 'sad', action: 'angry', romance: 'happy',
      horror: 'shocked', angry: 'angry', shocked: 'shocked'
    };
    const exprId = moodMap[mood] || 'neutral';
    return sheet.sprites[`expr_${exprId}`] || sheet.sprites['expr_neutral'] || null;
  }

  /* Generate sheets for all characters in a series */
  async function generateForSeries(characters, onProgress) {
    const progress = onProgress || (() => {});
    const sheets   = {};
    for (const char of (characters || [])) {
      const name = typeof char === 'string' ? char.split(',')[0].trim() : (char.name || String(char));
      const desc = typeof char === 'string' ? char.split(',').slice(1).join(',').trim() : (char.desc || '');
      if (!name) continue;
      sheets[name] = await generate(name, desc, progress);
    }
    return sheets;
  }

  return {
    ANGLES,
    EXPRESSIONS,
    generate,
    generateForSeries,
    getSpriteForYaw,
    getSpriteForExpression
  };
})();
