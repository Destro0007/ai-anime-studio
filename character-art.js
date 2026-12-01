/* AI Anime Studio V5.40 — Consistent Character Art
   Locks each character's visual style across all episodes.
   Generates consistent reference images using style-locked prompts. */

(function(root) {
'use strict';

const ART_KEY = 'aias_char_art_v1';

function loadStore() {
  try { return JSON.parse(localStorage.getItem(ART_KEY) || '{}'); } catch { return {}; }
}
function saveStore(s) { localStorage.setItem(ART_KEY, JSON.stringify(s)); }

// Style presets that lock the art style per series
const ART_STYLES = {
  ghibli:    'studio ghibli style, soft watercolor, warm lighting, hand-drawn feel',
  shonen:    'shonen anime style, bold lines, vibrant colors, dynamic poses, Naruto/Dragon Ball aesthetic',
  shoujo:    'shoujo anime style, delicate lines, sparkles, pastel colors, Sailor Moon aesthetic',
  dark:      'dark fantasy anime, moody lighting, detailed shading, Attack on Titan aesthetic',
  mecha:     'mecha anime style, clean lines, metallic surfaces, Gundam aesthetic',
  slice_of_life: 'slice of life anime, clean simple style, Kyoto Animation aesthetic, natural lighting',
  chibi:     'chibi anime style, big head small body, cute exaggerated expressions',
  realistic: 'semi-realistic anime, detailed anatomy, cinematic lighting, Ghost in the Shell aesthetic'
};

// Expression set for each character
const EXPRESSIONS = ['neutral','happy','sad','angry','surprised','thinking','determined','scared','smug','crying'];

const CharacterArt = {

  styles: ART_STYLES,
  expressions: EXPRESSIONS,

  // Set series art style (call once per series)
  setStyle(styleKey) {
    const s = loadStore();
    s._seriesStyle = styleKey;
    saveStore(s);
  },

  getStyle() {
    const s = loadStore();
    return s._seriesStyle || 'shonen';
  },

  // Build a locked prompt for a character — same seed words every time
  buildPrompt(character, expression, scene) {
    const store  = loadStore();
    const style  = ART_STYLES[store._seriesStyle || 'shonen'];
    const ch     = store[character.id] || character;

    // Lock visual traits so the character looks the same across episodes
    const locked = ch.lockedTraits || CharacterArt._extractTraits(character.description || '');

    const parts = [
      `anime character portrait`,
      character.name,
      locked,
      expression !== 'neutral' ? `${expression} expression` : '',
      scene ? `in ${scene}` : 'white background',
      style,
      'full body visible',
      'consistent character design',
      'high quality'
    ].filter(Boolean);

    return parts.join(', ');
  },

  // Extract visual traits from free-text description and lock them
  _extractTraits(description) {
    // Pull out physical descriptors to lock in the prompt
    const keywords = [];
    const colorWords = description.match(/\b(black|white|brown|blonde|red|blue|green|purple|silver|golden|dark|light)\b/gi) || [];
    const styleWords = description.match(/\b(long|short|spiky|curly|straight|braided|tied|wild)\b/gi) || [];
    const bodyWords  = description.match(/\b(tall|short|muscular|slender|young|old|scarred|masked)\b/gi) || [];
    keywords.push(...colorWords, ...styleWords, ...bodyWords);
    return keywords.slice(0,6).join(' ');
  },

  // Generate all expressions for a character (10 images)
  async generateSheet(character, onProgress) {
    const AI = root.StudioAI;
    if (!AI) throw new Error('StudioAI not loaded');

    const store  = loadStore();
    if (!store[character.id]) store[character.id] = {
      id: character.id, name: character.name,
      lockedTraits: CharacterArt._extractTraits(character.description || ''),
      expressions: {}, sceneImages: {}
    };

    const results = {};
    for (let i = 0; i < EXPRESSIONS.length; i++) {
      const expr = EXPRESSIONS[i];
      onProgress && onProgress(`Generating ${character.name} — ${expr} (${i+1}/${EXPRESSIONS.length})`);
      try {
        const prompt = CharacterArt.buildPrompt(character, expr, null);
        const { result: url } = await AI.generateImage(prompt, () => {});
        results[expr] = url;
        store[character.id].expressions[expr] = url;
        saveStore(store);
      } catch(e) {
        results[expr] = null;
      }
    }
    return results;
  },

  // Generate one image for a character in a specific scene
  async generateSceneImage(character, scene, expression) {
    const AI = root.StudioAI;
    if (!AI) throw new Error('StudioAI not loaded');
    const store = loadStore();
    const cacheKey = `${scene}_${expression||'neutral'}`;
    if (store[character.id]?.sceneImages?.[cacheKey]) {
      return store[character.id].sceneImages[cacheKey]; // cached
    }
    const prompt = CharacterArt.buildPrompt(character, expression || 'neutral', scene);
    const { result: url } = await AI.generateImage(prompt, () => {});
    if (!store[character.id]) store[character.id] = { expressions: {}, sceneImages: {} };
    store[character.id].sceneImages = store[character.id].sceneImages || {};
    store[character.id].sceneImages[cacheKey] = url;
    saveStore(store);
    return url;
  },

  // Get cached expression image
  getExpression(charId, expression) {
    const store = loadStore();
    return store[charId]?.expressions?.[expression || 'neutral'] || null;
  },

  // Get any cached image for character
  getBestImage(charId) {
    const store = loadStore();
    const ch = store[charId];
    if (!ch) return null;
    return ch.expressions?.neutral || Object.values(ch.expressions||{})[0] || null;
  },

  getAll()   { return loadStore(); },
  reset()    { localStorage.removeItem(ART_KEY); }
};

if (typeof module !== 'undefined') module.exports = CharacterArt;
root.CharacterArt = CharacterArt;

})(typeof window !== 'undefined' ? window : global);
