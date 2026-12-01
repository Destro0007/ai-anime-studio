/* AI Anime Studio V5.46 — Auto Camera Director
   AI decides camera angles, cuts, zoom, pan for each scene moment.
   Cinematic rules: 180° rule, shot-reverse-shot, reaction cuts, impact frames. */

(function(root) {
'use strict';

// Shot types with Canvas transform parameters
const SHOTS = {
  wide:         { label: 'Wide Shot',         scale: 0.85, tx: 0,    ty: 20,   desc: 'Establishes scene'         },
  medium:       { label: 'Medium Shot',        scale: 1.0,  tx: 0,    ty: 0,    desc: 'Standard dialogue'          },
  closeup:      { label: 'Close Up',           scale: 1.6,  tx: 0,    ty: -60,  desc: 'Emotion / reaction'         },
  extreme_close:{ label: 'Extreme Close Up',   scale: 2.4,  tx: 0,    ty: -120, desc: 'Intense moment'             },
  low_angle:    { label: 'Low Angle',          scale: 1.1,  tx: 0,    ty: 80,   desc: 'Power / dominance'          },
  high_angle:   { label: 'High Angle',         scale: 1.1,  tx: 0,    ty: -80,  desc: 'Vulnerability / overview'   },
  over_shoulder:{ label: 'Over Shoulder',      scale: 1.2,  tx: -120, ty: 0,    desc: 'Conversation'               },
  two_shot:     { label: 'Two Shot',           scale: 0.95, tx: 0,    ty: 0,    desc: 'Two characters'             },
  pan_right:    { label: 'Pan Right',          scale: 1.0,  tx: 160,  ty: 0,    desc: 'Follow action right'        },
  pan_left:     { label: 'Pan Left',           scale: 1.0,  tx: -160, ty: 0,    desc: 'Follow action left'         },
  dutch_tilt:   { label: 'Dutch Tilt',         scale: 1.1,  tx: 0,    ty: 0, rotate: 0.08, desc: 'Unease/thriller' },
  aerial:       { label: 'Aerial',             scale: 0.6,  tx: 0,    ty: 180,  desc: 'God view / epic moment'     }
};

// Rules: mood → preferred shot sequence
const MOOD_SHOTS = {
  tense:    ['closeup','extreme_close','low_angle','dutch_tilt','medium'],
  peaceful: ['wide','medium','two_shot','pan_right'],
  exciting: ['low_angle','extreme_close','wide','pan_left','pan_right'],
  sad:      ['closeup','medium','high_angle','over_shoulder'],
  funny:    ['medium','two_shot','closeup','wide'],
  dramatic: ['low_angle','extreme_close','dutch_tilt','aerial','closeup'],
  action:   ['low_angle','pan_right','pan_left','extreme_close','wide','closeup']
};

// Rules: dialogue moment → shot
const DIALOGUE_SHOTS = {
  speaking:    'medium',
  reacting:    'closeup',
  shouting:    'extreme_close',
  whispering:  'over_shoulder',
  entering:    'wide',
  fighting:    'low_angle',
  thinking:    'closeup',
  revealing:   'extreme_close'
};

const CameraDirector = {

  shots: SHOTS,

  // Auto-plan camera shots for a full scene
  planScene(scene) {
    const mood   = scene.mood || 'neutral';
    const lines  = scene.dialogue || scene.audioLines || [];
    const chars  = scene.characters || [];
    const shots  = MOOD_SHOTS[mood] || ['medium','closeup','wide'];

    const plan = [];

    // Opening shot — always wide to establish
    plan.push({
      type: 'wide',
      duration: 3,
      reason: 'Establish scene: ' + (scene.setting || '')
    });

    // Shot per dialogue line
    lines.forEach((dl, i) => {
      const emotion = dl.emotion || 'neutral';
      let shotType;

      if (emotion === 'angry' || emotion === 'shouting') shotType = 'extreme_close';
      else if (emotion === 'sad' || emotion === 'whispering') shotType = 'over_shoulder';
      else if (emotion === 'surprised') shotType = 'closeup';
      else if (chars.length >= 2 && i % 2 === 1) shotType = 'over_shoulder'; // shot-reverse-shot
      else shotType = shots[i % shots.length] || 'medium';

      plan.push({
        type: shotType,
        duration: Math.max(2, Math.ceil(dl.line.split(' ').length / 2.5)), // ~2.5 words/sec
        charFocus: dl.character,
        dialogueLine: dl.line,
        emotion,
        reason: `${dl.character} speaking (${emotion})`
      });

      // Reaction shot after long lines
      if (dl.line.split(' ').length > 8 && chars.length >= 2) {
        const reactor = chars.find(c => c !== dl.character) || chars[0];
        plan.push({
          type: 'closeup',
          duration: 1.5,
          charFocus: reactor,
          reason: `${reactor} reacts`
        });
      }
    });

    // Action beats
    if (scene.action) {
      if (scene.action.match(/fight|attack|battle|clash/i)) {
        plan.push({ type: 'low_angle', duration: 2, reason: 'Action: ' + scene.action.slice(0,40) });
        plan.push({ type: 'extreme_close', duration: 1, reason: 'Impact frame' });
        plan.push({ type: 'wide', duration: 2, reason: 'Action aftermath' });
      } else if (scene.action.match(/run|chase|flee|escape/i)) {
        plan.push({ type: 'pan_right', duration: 3, reason: 'Chase / movement' });
      } else if (scene.action.match(/reveal|discover|realize/i)) {
        plan.push({ type: 'extreme_close', duration: 2.5, reason: 'Revelation moment' });
      }
    }

    // Closing shot
    const closingMood = {
      tense: 'extreme_close', peaceful: 'wide', exciting: 'aerial',
      sad: 'high_angle', dramatic: 'dutch_tilt'
    };
    plan.push({
      type: closingMood[mood] || 'wide',
      duration: 3,
      reason: 'Scene close'
    });

    return plan;
  },

  // Apply a shot to a canvas context (call each frame)
  applyShot(ctx, shot, canvasW, canvasH, drawFn) {
    const s = SHOTS[shot.type] || SHOTS.medium;
    const cx = canvasW / 2, cy = canvasH / 2;

    ctx.save();
    ctx.translate(cx, cy);
    if (s.rotate) ctx.rotate(s.rotate);
    ctx.scale(s.scale, s.scale);
    ctx.translate(-cx + (s.tx || 0), -cy + (s.ty || 0));
    drawFn(ctx);
    ctx.restore();
  },

  // Animate shot transition (smooth lerp over N frames)
  lerpShot(fromShot, toShot, t) {
    const a = SHOTS[fromShot] || SHOTS.medium;
    const b = SHOTS[toShot]   || SHOTS.medium;
    const lerp = (x,y,u) => x + (y-x)*u;
    return {
      scale:  lerp(a.scale,  b.scale,  t),
      tx:     lerp(a.tx||0,  b.tx||0,  t),
      ty:     lerp(a.ty||0,  b.ty||0,  t),
      rotate: lerp(a.rotate||0, b.rotate||0, t)
    };
  },

  // Build shot plan summary string for display
  summarizePlan(plan) {
    return plan.map((s,i) =>
      `${i+1}. [${SHOTS[s.type]?.label||s.type}] ${s.duration.toFixed(1)}s — ${s.reason}`
    ).join('\n');
  }
};

if (typeof module !== 'undefined') module.exports = CameraDirector;
root.CameraDirector = CameraDirector;

})(typeof window !== 'undefined' ? window : global);
