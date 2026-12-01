/* AI Anime Studio V5.36 - compiler + timeline + auto director + expression system + 360 yaw + face overlay compositing + phoneme lip-sync + walk cycle + parallax + transitions + audio sync + AI script gen + asset prompts + prop system + expression sprites + background builder + timeline editor + chapter manager + subtitle/SRT export + voice recorder + lip-sync auto-fit + audio mixer + colour grading + animation baking + crowd system + title cards + WebM merge + phoneme bank synthesis */
(function (root) {
'use strict';
const VW = 960, VH = 540;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const BUILTIN_SFX = ['step', 'whoosh', 'hit', 'bounce', 'notice', 'chime', 'sparkle', 'blip'];
const EMOTE_SFX = { surprise: 'notice', happy: 'sparkle', think: null, sad: null, angry: null };
const LIGHT_PRESETS = { neutral:'#ffffff', warm:'#ffb36b', cool:'#79aaff', night:'#5267a8', sunset:'#ff805a', dawn:'#f6c58a', candle:'#ff9b42', moon:'#6d83c7' };
function lightColor(value){return LIGHT_PRESETS[value]||(/^#[0-9a-f]{6}$/i.test(String(value||''))?String(value):'#ffffff')}
function hexMix(a,b,u){const n=x=>parseInt(x,16),aa=a.slice(1),bb=b.slice(1);return '#'+[0,2,4].map(i=>Math.round(n(aa.slice(i,i+2))+(n(bb.slice(i,i+2))-n(aa.slice(i,i+2)))*u).toString(16).padStart(2,'0')).join('')}
function lightAt(S,t){const keys=(S.lightKeys&&S.lightKeys.length?S.lightKeys:[{t:0,color:'#ffffff',intensity:0}]).slice().sort((a,b)=>a.t-b.t);let i=0;while(i+1<keys.length&&t>=keys[i+1].t)i++;const a=keys[i];if(i>=keys.length-1||t<a.t)return {color:a.color,intensity:a.intensity};const b=keys[i+1],u=clamp((t-a.t)/Math.max(.0001,b.t-a.t),0,1);return {color:hexMix(a.color,b.color,u),intensity:lerp(a.intensity,b.intensity,u)}}
const POSE_PRESETS = {
 standing:{neck:0,spine:0,hip:0,leftShoulder:8,leftElbow:18,leftWrist:0,rightShoulder:-8,rightElbow:-18,rightWrist:0,leftHip:4,leftKnee:2,leftAnkle:0,rightHip:-4,rightKnee:-2,rightAnkle:0},
 sitting:{neck:0,spine:12,hip:82,leftShoulder:5,leftElbow:65,leftWrist:0,rightShoulder:-5,rightElbow:65,rightWrist:0,leftHip:88,leftKnee:-88,leftAnkle:0,rightHip:88,rightKnee:-88,rightAnkle:0},
 bending:{neck:10,spine:48,hip:35,leftShoulder:28,leftElbow:45,leftWrist:0,rightShoulder:-28,rightElbow:45,rightWrist:0,leftHip:15,leftKnee:18,leftAnkle:0,rightHip:-15,rightKnee:18,rightAnkle:0},
 reaching:{neck:0,spine:-5,hip:0,leftShoulder:-110,leftElbow:-20,leftWrist:0,rightShoulder:12,rightElbow:10,rightWrist:0,leftHip:0,leftKnee:0,leftAnkle:0,rightHip:0,rightKnee:0,rightAnkle:0},
 kneeling:{neck:0,spine:5,hip:20,leftShoulder:10,leftElbow:30,leftWrist:0,rightShoulder:-10,rightElbow:30,rightWrist:0,leftHip:75,leftKnee:-115,leftAnkle:15,rightHip:10,rightKnee:-90,rightAnkle:0}
};
function poseForEvent(ev){const base=POSE_PRESETS[ev.preset||ev.poseName||'standing']||POSE_PRESETS.standing;return Object.assign({},base,ev.joints||((ev.pose&&typeof ev.pose==='object')?ev.pose:{}))}
function initialCameraFov(sc){
  if(sc.camera&&Number(sc.camera.fov)>0)return clamp(Number(sc.camera.fov),45,140);
  const bg=sc.background,layers=Array.isArray(bg)?bg:(bg&&bg.layers)||[bg];
  const pano=layers.find(l=>l&&typeof l==='object'&&l.fov!==undefined);
  return pano?clamp(Number(pano.fov)||90,45,140):90;
}
function samplePoseKeys(keys,t){if(!keys||!keys.length)return null;const a=keys.slice().sort((x,y)=>x.t-y.t);if(t<=a[0].t)return Object.assign({},a[0].pose);if(t>=a[a.length-1].t)return Object.assign({},a[a.length-1].pose);for(let i=0;i<a.length-1;i++){const x=a[i],y=a[i+1];if(t>=x.t&&t<=y.t){const u=(t-x.t)/Math.max(.0001,y.t-x.t),o={};Object.keys(x.pose).forEach(k=>o[k]=Number(x.pose[k]||0)+(Number(y.pose[k]||0)-Number(x.pose[k]||0))*u);return o}}return Object.assign({},a[0].pose)}

const SAMPLE = {
  title: 'Sample: The Lost Lantern',
  characters: {
    aiko: { name: 'Aiko', color: '#f472b6', height: 300 },
    ren: { name: 'Ren', color: '#60a5fa', height: 280 }
  },
  scenes: [
    { id: 'forest', background: 'builtin:night-forest', music: 'builtin', transition: 'fade',
      actors: [{ char: 'aiko', x: 200 }, { char: 'ren', x: 1500, facing: -1 }],
      timeline: [
        { do: 'narration', text: 'Deep in the forest, a lantern lies forgotten.', dur: 3 },
        { do: 'walk', actor: 'aiko', to: 760, speed: 120 },
        { do: 'emote', actor: 'aiko', type: 'surprise' },
        { do: 'say', actor: 'aiko', text: 'Is that... a lantern? Who left it here?' },
        { do: 'walk', actor: 'ren', toward: 'aiko', speed: 150 },
        { do: 'say', actor: 'ren', text: 'It is mine! I have been searching all night.' },
        { do: 'emote', actor: 'aiko', type: 'happy' },
        { do: 'say', actor: 'aiko', text: 'Then let us carry it home together.' },
        { do: 'wait', dur: 1 }
      ] },
    { id: 'meadow', background: 'builtin:day-meadow', music: 'builtin', transition: 'fade',
      actors: [{ char: 'aiko', x: 300 }, { char: 'ren', x: 140 }],
      timeline: [
        { do: 'say', actor: 'ren', text: 'Thank you for helping me find it.' },
        { do: 'walk', actor: 'aiko', to: 1400, speed: 130 },
        { do: 'say', actor: 'aiko', text: 'Come on, the morning is waiting!', with: true },
        { do: 'walk', actor: 'ren', to: 1300, speed: 130, with: true },
        { do: 'wait', dur: 1.5 }
      ] }
  ]
};

const words = s => String(s || '').trim().split(/\s+/).filter(Boolean).length;

/* A = { has(name), size(name)->{w,h}|null, dur(name)->sec|null } */
function compile(script, A) {
  A = A || { has: () => false, size: () => null, dur: () => null };
  const issues = [], warn = (code, msg, scene) => issues.push({ code, msg, scene });
  const chars = (script && script.characters) || {};
  const out = { title: (script && script.title) || 'Untitled', scenes: [], issues, cues: [], music: [], T: 0, chars, used: [] };
  const used = new Set(), missing = new Set();
  const use = n => { if (!n || String(n).startsWith('builtin')) return; used.add(n); if (!A.has(n)) missing.add(n); };
  for (const cid in chars) {
    const c = chars[cid];
    use(c.image); (c.mouths || []).forEach(use); (c.walk || []).forEach(use); use(c.blink); use(c.talk);
    if (c.voice !== undefined) {}
    // Pre-declare overlay assets so they appear in the used/missing lists
    FACE_OVERLAY_MOUTH_NAMES.forEach(n => { const k = cid + '_' + n; if (A.has(k)) use(k); });
    FACE_OVERLAY_EYE_NAMES.forEach(n => { const k = cid + '_' + n; if (A.has(k)) use(k); });
  }
  let T0 = 0;
  const carryActors = new Map();
  let previousLocation = null, previousObjects = [], carryLighting = null;
  (script && script.scenes || []).forEach((sc, si) => {
    const id = sc.id || 'scene' + (si + 1);
    const locationKey = sc.location || sc.set || null;
    const inheritContinuity = sc.continuity !== false;
    const S = { id, T0, groundY: sc.groundY || 470, location: locationKey, continuity: { actors: [], objects: [] }, layers: [], environment: [], actors: {}, order: [], props: [], subs: [], shots: [], explicit: [], transition: sc.transition === 'cut' ? 0 : (typeof sc.transition === 'number' ? sc.transition : .5), music: sc.music || null, cameraKeys: [{t:0,yaw:Number(sc.camera&&sc.camera.yaw||0),pitch:clamp(Number(sc.camera&&sc.camera.pitch||0),-45,45),fov:initialCameraFov(sc)}], lightKeys: [] };
    const sceneLight = sc.lighting || ((inheritContinuity && locationKey && locationKey===previousLocation && carryLighting) ? carryLighting : null);
    const initialLight = typeof sceneLight==='string' ? {preset:sceneLight} : (sceneLight||{});
    S.lightKeys.push({t:0,color:lightColor(initialLight.color||initialLight.preset||'neutral'),intensity:clamp(Number(initialLight.intensity||0),0,0.8)});
    /* background layers */
    let bg = sc.background;
    if (!bg) bg = 'builtin:night-forest';
    let raw = Array.isArray(bg) ? bg : (bg.layers ? bg.layers : [bg]);
    const nb = raw.filter(l => !(l && l.fg)).length;
    let bi = 0;
    S.layers = raw.map(l => {
      const o = typeof l === 'string' ? { asset: l } : Object.assign({}, l);
      if (String(o.asset || '').startsWith('builtin:')) { o.builtin = o.asset.slice(8); delete o.asset; }
      if (o.asset) use(o.asset);
      if (o.speed === undefined) o.speed = o.fg ? 1.25 : (nb <= 1 ? 1 : lerp(.05, 1, bi / (nb - 1)));
      if (!o.fg) bi++;
      return o;
    });
    let sw = 0;
    S.layers.forEach(l => { if (l.asset && !l.fg) { const z = A.size(l.asset); sw = Math.max(sw, z ? z.w * VH / z.h : 1920) } else if (l.builtin) sw = Math.max(sw, 1920) });
    S.sceneW = Math.max(VW, sw || 1920);
    /* scene objects: reusable furniture/doors/surfaces with named interaction anchors */
    const incomingObjects = Array.isArray(sc.objects) ? sc.objects : [];
    const canInheritObjects = inheritContinuity && locationKey && locationKey === previousLocation;
    const mergedObjects = canInheritObjects ? previousObjects.map(o => Object.assign({}, o)) : [];
    incomingObjects.forEach((o, oi) => {
      const oid = o.id || ('object' + (oi + 1)), at = mergedObjects.findIndex(x => x.id === oid);
      const base = at >= 0 ? mergedObjects[at] : { id: oid, x: 0, y: S.groundY, h: 160, kind: 'prop' };
      const obj = Object.assign({}, base, o, { id: oid });
      if (at >= 0) mergedObjects[at] = obj; else mergedObjects.push(obj);
    });
    mergedObjects.forEach(obj => { if (obj.asset) use(obj.asset); S.environment.push(obj); });
    S.continuity.objects = canInheritObjects ? mergedObjects.map(o => o.id) : [];

    /* actors */
    let n = 0;
    const ensure = (cid, x, f, depth) => {
      if (!cid) return null;
      if (!S.actors[cid]) {
        if (!chars[cid]) warn('UNKNOWN_CHARACTER', 'Character "' + cid + '" is not declared in "characters"; a placeholder is used.', id);
        const prior = inheritContinuity ? carryActors.get(cid) : null;
        const startX = x !== undefined ? x : (prior ? prior.x : clamp(260 + n * 380, 80, S.sceneW - 80));
        const startFace = f || (prior && prior.face) || 1;
        const startDepth = depth === undefined ? (prior ? prior.depth : 0.5) : depth;
        S.actors[cid] = { id: cid, cur: startX, startX, face0: startFace, moves: [], overlays: [], faces: [], blinks: [], poseKeys: [], yKeys: [], depth: clamp(Number(startDepth),0,1), depthKeys: [], yawKeys: [], expressionKeys: [] };
        if (prior && x === undefined) {
          if (prior.y) S.actors[cid].yKeys.push({t:0,y:prior.y});
          if (prior.pose) S.actors[cid].poseKeys.push({t:0,pose:Object.assign({},prior.pose)});
          S.continuity.actors.push(cid);
        }
        S.actors[cid].curF = S.actors[cid].face0; S.order.push(cid); n++;
      }
      return S.actors[cid];
    };
    (sc.actors || []).forEach(a => { const o = ensure(a.char, a.x, a.facing, a.depth); if (o && a.facing) o.face0 = a.facing; });
    /* timeline */
    let cursor = 0, lastT0 = 0, maxEnd = 0;
    const facePush = (a, f, t) => { if (f !== a.curF) { a.faces.push({ t, f }); a.curF = f } };
    const nearest = a => { let best = null, bd = 1e9; S.order.forEach(k => { if (k === a.id) return; const d = Math.abs(S.actors[k].cur - a.cur); if (d < bd) { bd = d; best = S.actors[k] } }); return best };
    const cueG = (t, type, extra) => out.cues.push(Object.assign({ t: T0 + t, type }, extra || {}));
    (sc.timeline || []).forEach((ev, ei) => {
      const kind = ev.do || ev.type;
      let t0 = ev.t !== undefined ? +ev.t : (ev.with ? lastT0 : cursor), dur = 0;
      const a = ev.actor ? ensure(ev.actor) : null;
      switch (kind) {
        case 'walk': case 'run': {
          if (!a) { warn('MISSING_ACTOR', 'walk needs "actor"', id); break }
          let to = ev.to;
          if (ev.toward && S.actors[ev.toward]) { const o = S.actors[ev.toward]; to = o.cur + (a.cur < o.cur ? -150 : 150) }
          if (ev.toObject) { const obj = S.environment.find(o => o.id === ev.toObject); const anchor = obj && obj.anchors && (obj.anchors[ev.anchor || 'approach'] || obj.anchors.approach); if (anchor) to = obj.x + Number(anchor.x || 0); }
          if (to === undefined) { warn('MISSING_TARGET', 'walk needs "to", "toward", or a valid "toObject" anchor', id); break }
          const points = (Array.isArray(ev.via) ? ev.via.map(v => Number(typeof v === 'object' ? v.x : v)) : []).concat([Number(to)]).map(v => clamp(v, 20, S.sceneW - 20));
          const speed = ev.speed || (kind === 'run' ? 280 : 130); let px = a.cur, pt = t0;
          for (const target of points) { const dist = Math.abs(target - px), segment = dist / speed; if (dist > 1) { facePush(a, target > px ? 1 : -1, pt); a.moves.push({ t0: pt, t1: pt + segment, x0: px, x1: target, speed }); pt += segment; } px = target; }
          dur = pt - t0;
          if (dur > 0) { const ch = chars[a.id] || {}; if (ch.silent !== true) { const sps = Math.max(1.2, speed / 55); for (let st = 0; st < dur * sps - .1; st++) cueG(t0 + (st + .5) / sps, 'step', { v: clamp(speed / 150, .4, 1) }) } }
          a.cur = px; break;
        }
        case 'dialogue': {
          if(!a){warn('MISSING_ACTOR','dialogue needs \"actor\"',id);break}
          const tgt=ev.to&&S.actors[ev.to]?S.actors[ev.to]:nearest(a);
          dur=ev.dur|| (words(ev.text)*.36+.5);
          if(ev.audio)use(ev.audio);
          if(tgt){facePush(a,tgt.cur>=a.cur?1:-1,t0);facePush(tgt,a.cur>=tgt.cur?1:-1,t0+.15);}
          a.overlays.push({t0,t1:t0+dur,kind:'say',text:ev.text||'',emotion:ev.emotion});S.subs.push({t0,t1:t0+dur,text:ev.text||'',who:a.id});
          const cut=clamp(Number(ev.reverseAt===undefined?.55:ev.reverseAt),.25,.8);
          S.explicit.push({t0,t1:t0+dur*cut,type:'medium',focus:a.id},{t0:t0+dur*cut,t1:t0+dur,type:'over-shoulder',focus:tgt?tgt.id:a.id});
          if(ev.audio&&A.has(ev.audio))cueG(t0,'voice',{name:ev.audio,dur});
          break;
        }
        case 'say': {
          if (!a) { warn('MISSING_ACTOR', 'say needs "actor"', id); break }
          if (ev.audio) use(ev.audio);
          const ad = ev.audio ? A.dur(ev.audio) : null;
          dur = ad || ev.dur || (words(ev.text) * .36 + .5);
          const tgt = ev.to && S.actors[ev.to] ? S.actors[ev.to] : nearest(a);
          if (tgt) { facePush(a, tgt.cur >= a.cur ? 1 : -1, t0); facePush(tgt, a.cur >= tgt.cur ? 1 : -1, t0 + .25) }
          a.overlays.push({ t0, t1: t0 + dur, kind: 'say', text: ev.text || '', emotion: ev.emotion });
          S.subs.push({ t0, t1: t0 + dur, text: ev.text || '', who: a.id });
          if (ev.audio && A.has(ev.audio)) cueG(t0, 'voice', { name: ev.audio, dur });
          else if ((chars[a.id] || {}).quiet !== true) { /* no recorded voice: synthesized speech blips, pitch per character */
            let hs = 0; for (const ch of a.id) hs = (hs * 31 + ch.charCodeAt(0)) % 100;
            const pitch = (chars[a.id] && chars[a.id].pitch) || (.8 + hs / 200);
            for (let k = 0; k < dur * 10 - 1; k++) { const sh = mouthAt(t0 + k / 10); if (sh > 0 && sh < 5) cueG(t0 + k / 10, 'blip', { v: sh, p: pitch }) }
          }
          break;
        }
        case 'look': case 'face': {
          if (!a) break;
          let at = ev.at; if (typeof at === 'string' && S.actors[at]) at = S.actors[at].cur;
          if (typeof at === 'number') facePush(a, at >= a.cur ? 1 : -1, t0);
          break;
        }
        case 'turn': {
          /* Explicit yaw rotation: sets character head+body yaw in degrees.
             yaw 0=front, 90=right/side, 180=back, negative=left.
             "spin" does a full 360 over dur seconds.
             Named shorthands: front=0, back=180, left=-90, right=90 */
          if (!a) { warn('MISSING_ACTOR', 'turn needs "actor"', id); break }
          const named = { front: 0, back: 180, left: -90, right: 90, side: 90 };
          let targetYaw = ev.yaw !== undefined ? Number(ev.yaw) : (named[ev.to] !== undefined ? named[ev.to] : 90);
          dur = Math.max(0, Number(ev.dur || 0.3));
          const spin = ev.spin === true;
          // Find current yaw at t0
          let curYaw = 90; // default side
          for (const k of a.yawKeys) { if (k.t <= t0) curYaw = k.yaw; else break }
          if (spin) {
            a.yawKeys.push({ t: t0, yaw: curYaw }, { t: t0 + dur, yaw: curYaw + 360 * (ev.dir === 'ccw' ? -1 : 1) });
          } else {
            if (dur > 0) a.yawKeys.push({ t: t0, yaw: curYaw }, { t: t0 + dur, yaw: targetYaw });
            else a.yawKeys.push({ t: t0, yaw: targetYaw });
          }
          a.yawKeys.sort((x, y) => x.t - y.t);
          break;
        }
        case 'express': {
          /* Set a character's facial expression explicitly.
             eye: 'open'|'half'|'closed'|'blink', mouth: 0-4 (0=closed,1=small,2=medium,3=wide,4=o),
             emotion: 'neutral'|'happy'|'sad'|'angry'|'surprise'|'think'|'wink' */
          if (!a) { warn('MISSING_ACTOR', 'express needs "actor"', id); break }
          dur = Math.max(0, Number(ev.dur || 0));
          const expr = { eye: ev.eye || 'open', mouth: ev.mouth !== undefined ? clamp(Number(ev.mouth), 0, 4) : -1, emotion: ev.emotion || 'neutral' };
          a.expressionKeys.push({ t: t0, expr });
          if (dur > 0) a.expressionKeys.push({ t: t0 + dur, expr: { eye: 'open', mouth: -1, emotion: 'neutral' } });
          a.expressionKeys.sort((x, y) => x.t - y.t);
          break;
        }
        case 'fit': {
          /* Store per-character face overlay fit data.
             mx/my = mouth centre as fraction of head image (0-1). mw = mouth width fraction.
             ex/ey = eye centre fraction. ew = eye width fraction.
             Example: { "do":"fit","actor":"hero","mx":0.5,"my":0.74,"mw":0.40 } */
          if (!a) { warn('MISSING_ACTOR', 'fit needs "actor"', id); break }
          const ch2 = chars[a.id] || (chars[a.id] = {});
          const fitPatch = {};
          if (ev.mx !== undefined) fitPatch.mx = Number(ev.mx);
          if (ev.my !== undefined) fitPatch.my = Number(ev.my);
          if (ev.mw !== undefined) fitPatch.mw = Number(ev.mw);
          if (ev.ex !== undefined) fitPatch.ex = Number(ev.ex);
          if (ev.ey !== undefined) fitPatch.ey = Number(ev.ey);
          if (ev.ew !== undefined) fitPatch.ew = Number(ev.ew);
          ch2.overlayFit = Object.assign({}, ch2.overlayFit || {}, fitPatch);
          dur = 0; break;
        }
        case 'emote': {
          if (!a) break;
          dur = ev.dur || 1.3;
          const et = ev.type === 'emote' ? (ev.emote || 'surprise') : (ev.type || ev.emote || 'surprise');
          a.overlays.push({ t0, t1: t0 + dur, kind: 'emote', emote: et });
          const es = EMOTE_SFX[et]; if (ev.sfx !== false && es) cueG(t0, es); break;
        }
        case 'wait': dur = ev.dur || 1; break;
        case 'narration': dur = ev.dur || (words(ev.text) * .33 + .6); if (ev.audio) { use(ev.audio); if (A.has(ev.audio)) { dur = A.dur(ev.audio) || dur; cueG(t0, 'voice', { name: ev.audio, dur }) } } S.subs.push({ t0, t1: t0 + dur, text: ev.text || '', who: null }); break;
        case 'shot': S.explicit.push({ t0, t1: ev.dur ? t0 + ev.dur : null, type: ev.shot || ev.style || 'medium', focus: ev.focus, zoom: ev.zoom }); break;
        case 'sfx': {
          const nm = ev.name || ev.sfx; if (!nm) break;
          if (BUILTIN_SFX.includes(nm)) cueG(t0, nm, { v: ev.volume || 1 }); else { use(nm); if (A.has(nm)) cueG(t0, 'asset', { name: nm, dur: A.dur(nm) || 2 }) } break;
        }
        case 'light': {
          const from=lightAt(S,t0), preset=ev.preset||'neutral', color=lightColor(ev.color||preset), intensity=clamp(Number(ev.intensity===undefined?0.22:ev.intensity),0,0.8);
          dur=Math.max(0,Number(ev.dur||0));
          if(dur>0)S.lightKeys.push({t:t0,color:from.color,intensity:from.intensity},{t:t0+dur,color,intensity});
          else S.lightKeys.push({t:t0,color,intensity});
          S.lightKeys.sort((x,y)=>x.t-y.t);break;
        }
        case 'camera': {
          const prev=S.cameraKeys[S.cameraKeys.length-1]||{t:0,yaw:0,pitch:0,fov:90};
          const yaw=Number(ev.yaw!==undefined?ev.yaw:prev.yaw),pitch=clamp(Number(ev.pitch!==undefined?ev.pitch:prev.pitch||0),-45,45),fov=clamp(Number(ev.fov!==undefined?ev.fov:prev.fov),45,140);
          const key={t:t0,yaw:((yaw%360)+360)%360,pitch,fov};
          dur=Math.max(0,Number(ev.dur||0));
          if(dur>0)S.cameraKeys.push({t:t0+dur,yaw:key.yaw,pitch:key.pitch,fov:key.fov});
          else S.cameraKeys.push(key);
          break;
        }
        case 'depth': {
          if(!a){warn('MISSING_ACTOR','depth needs "actor"',id);break}
          const value=clamp(Number(ev.value!==undefined?ev.value:ev.depth),0,1);
          let from=a.depth===undefined?0.5:a.depth;
          for(const k of a.depthKeys){if(k.t<=t0)from=k.value;else break}
          dur=Math.max(0,Number(ev.dur||0));
          if(dur>0)a.depthKeys.push({t:t0,value:from},{t:t0+dur,value});
          else a.depthKeys.push({t:t0,value});
          a.depthKeys.sort((x,y)=>x.t-y.t);
          break;
        }
        case 'pose': {
          if (!a) { warn('MISSING_ACTOR', 'pose needs "actor"', id); break }
          const target=poseForEvent(ev); a.poseKeys.push({t:t0,pose:target});
          if(ev.dur&&ev.fromPreset){a.poseKeys.push({t:t0+ev.dur,pose:Object.assign({},POSE_PRESETS[ev.fromPreset]||POSE_PRESETS.standing)})}
          dur=ev.dur||0; break;
        }
        case 'sit': case 'stand': {
          if (!a) { warn('MISSING_ACTOR', kind + ' needs "actor"', id); break }
          if (kind === 'sit') {
            const obj=S.environment.find(o=>o.id===ev.object); const anchor=obj&&obj.anchors&&obj.anchors.seat;
            if(!anchor){warn('MISSING_SEAT_ANCHOR','sit needs an object with anchors.seat',id);break}
            const seatX=Number(obj.x||0)+Number(anchor.x||0), seatY=Number(obj.y||S.groundY)+Number(anchor.y||0);
            if(Math.abs(seatX-a.cur)>2){const speed=ev.speed||130,dd=Math.abs(seatX-a.cur);dur=dd/speed;a.moves.push({t0,t1:t0+dur,x0:a.cur,x1:seatX,speed});facePush(a,seatX>a.cur?1:-1,t0);a.cur=seatX}
            a.yKeys.push({t:t0+dur,y:seatY-S.groundY});a.poseKeys.push({t:t0+dur,pose:Object.assign({},POSE_PRESETS.sitting)});
          } else {a.yKeys.push({t:t0,y:0});a.poseKeys.push({t:t0,pose:Object.assign({},POSE_PRESETS.standing)})}
          dur=Math.max(dur,ev.dur||0);break;
        }
        case 'prop': {
          use(ev.asset); dur = ev.dur || 0;
          if(ev.attachTo&&!S.actors[ev.attachTo])ensure(ev.attachTo);
          S.props.push({ id:ev.id||('prop'+(S.props.length+1)), asset: ev.asset, x: ev.x !== undefined ? ev.x : 900, y: ev.y, h: ev.h || 140, t0, t1: ev.dur ? t0 + ev.dur : 1e9, toX: ev.toX, toY: ev.toY, label: ev.label, attachTo: ev.attachTo || null, hand: ev.hand==='left'?'left':'right', gripX: ev.gripX||0, gripY: ev.gripY||0, offsetX: ev.offsetX || 24, offsetY: ev.offsetY || -110, depth: clamp(Number(ev.depth===undefined?0.5:ev.depth),0,1) });
          break;
        }
        case 'pickup': {
          if(!a){warn('MISSING_ACTOR','pickup needs "actor"',id);break}
          const held=S.props.find(p=>!p.attachTo&&p.t0<=t0&&p.t1>t0&&((ev.id&&p.id===ev.id)||(ev.object&&p.id===ev.object)||(ev.asset&&p.asset===ev.asset))); 
          if(!held){warn('PROP_NOT_AVAILABLE','pickup could not find a placed prop by id/object/asset',id);break}
          held.t1=t0;S.props.push(Object.assign({},held,{t0,t1:1e9,attachTo:a.id,hand:ev.hand==='left'?'left':'right',gripX:Number(ev.gripX||0),gripY:Number(ev.gripY||0),h:ev.h||held.h}));dur=ev.dur||0;break;
        }
        case 'putdown': {
          if(!a){warn('MISSING_ACTOR','putdown needs "actor"',id);break}
          const held=S.props.find(p=>p.attachTo===a.id&&(!ev.id||p.id===ev.id||p.asset===ev.id)&&p.t0<=t0&&p.t1>t0);
          if(!held){warn('PROP_NOT_HELD','putdown could not find a prop held by this actor',id);break}
          held.t1=t0;S.props.push(Object.assign({},held,{t0,t1:1e9,attachTo:null,x:ev.x!==undefined?Number(ev.x):a.cur,y:ev.y!==undefined?Number(ev.y):S.groundY,h:ev.h||held.h}));dur=ev.dur||0;break;
        }
        default: warn('UNKNOWN_EVENT', 'Event #' + (ei + 1) + ' has unknown "do": ' + kind, id);
      }
      lastT0 = t0; cursor = Math.max(ev.with ? cursor : 0, t0 + dur); if (!ev.with) cursor = t0 + dur; maxEnd = Math.max(maxEnd, t0 + dur);
    });
    S.duration = sc.duration || Math.max(2, maxEnd + (sc.tail !== undefined ? sc.tail : 1));
    if (sc.duration && maxEnd > sc.duration + .5) warn('EVENTS_PAST_END', 'Events run until ' + maxEnd.toFixed(1) + 's but scene lasts ' + sc.duration + 's.', id);
    /* blinks (deterministic) */
    S.order.forEach((k, i) => { let t = 1 + i * .7; while (t < S.duration) { S.actors[k].blinks.push(t); t += 2.5 + ((Math.imul(Math.floor(t * 97) + i * 13, 2654435761) >>> 0) % 350) / 100 } });
    S.faceT = .15;
    /* shots */
    S.shots = planShots(S, chars);
    /* music */
    if (S.music) {
      if (S.music === 'builtin') out.music.push({ t0: T0, t1: T0 + S.duration, builtin: true });
      else { use(S.music); if (A.has(S.music)) out.music.push({ t0: T0, t1: T0 + S.duration, name: S.music }) }
    }
    // Save end-of-scene actor state for the next scene; explicit x/facing/depth values override it.
    S.order.forEach(cid => { const st = actorAt(S, cid, S.duration); carryActors.set(cid, { x: st.x, face: st.face, depth: st.depth, y: st.y, pose: st.pose }); });
    if (locationKey) { previousLocation = locationKey; previousObjects = S.environment.map(o => Object.assign({}, o)); carryLighting=lightAt(S,S.duration); }
    else { previousLocation = null; previousObjects = []; carryLighting=null; }
    S.T1 = T0 + S.duration; T0 = S.T1; out.scenes.push(S);
  });
  out.T = T0;
  out.cues.sort((a, b) => a.t - b.t);
  out.used = [...used];
  out.missing = [...missing];
  if (!out.scenes.length) warn('NO_SCENES', 'The script has no scenes.');
  if (out.T > 1800) warn('TOO_LONG', 'Total length ' + (out.T / 60).toFixed(1) + ' min is over the 30-minute target.');
  if (missing.size) warn('MISSING_ASSETS', 'Not uploaded yet (placeholders/silence used): ' + [...missing].join(', '));
  out.scenes.forEach(S => { S.shots.forEach(q => { if (q.t1 - q.t0 < 1 && S.duration > 3) warn('SHOT_TOO_SHORT', q.type + ' ' + (q.t1 - q.t0).toFixed(2) + 's', S.id) }) });
  return out;
}

/* ---------- state of an actor at scene-local time t ---------- */
function actorAt(S, id, t) {
  const a = S.actors[id]; let x = a.moves.length ? a.moves[0].x0 : a.cur, walking = false, speed = 0;
  if (!a.moves.length) x = a.startX !== undefined ? a.startX : a.cur;
  for (const m of a.moves) {
    if (t < m.t0) { x = m.x0; break }
    if (t < m.t1) { x = lerp(m.x0, m.x1, (t - m.t0) / (m.t1 - m.t0)); walking = true; speed = m.speed; break }
    x = m.x1;
  }
  let face = a.face0, since = -9;
  for (const f of a.faces) { if (f.t <= t) { face = f.f; since = f.t } else break }
  let say = null, emote = null;
  for (const o of a.overlays) { if (t >= o.t0 && t < o.t1) { if (o.kind === 'say') say = o; else emote = o } }
  let y=0; for(const k of a.yKeys||[]){if(k.t<=t)y=k.y;else break}
  let depth=a.depth===undefined?0.5:a.depth,dk=a.depthKeys||[]; if(dk.length&&t>=dk[0].t){if(t>=dk[dk.length-1].t)depth=dk[dk.length-1].value;else for(let i=0;i<dk.length-1;i++){const x=dk[i],y=dk[i+1];if(t>=x.t&&t<=y.t){const u=clamp((t-x.t)/Math.max(.0001,y.t-x.t),0,1);depth=lerp(x.value,y.value,u);break}}}
  return { x, y, depth, walking, speed, face, since, say, emote, pose: samplePoseKeys(a.poseKeys,t) };
}

/* ---------- 360° character yaw at scene-local time t ----------
   Returns yaw in degrees: 0=front, 90=right, 180=back, -90=left.
   When no explicit turn keys exist, yaw is derived from facing direction
   (face=1 → 90°/side-right, face=-1 → -90°/side-left). */
function charYawAt(S, id, t) {
  const a = S.actors[id]; if (!a) return 90;
  const yk = a.yawKeys || [];
  if (!yk.length) {
    // No explicit yaw keys; derive from facing at time t
    const st = actorAt(S, id, t);
    return st.face >= 0 ? 90 : -90;
  }
  if (t <= yk[0].t) return yk[0].yaw;
  if (t >= yk[yk.length - 1].t) return yk[yk.length - 1].yaw;
  for (let i = 0; i < yk.length - 1; i++) {
    const a2 = yk[i], b = yk[i + 1];
    if (t >= a2.t && t <= b.t) {
      const u = clamp((t - a2.t) / Math.max(0.0001, b.t - a2.t), 0, 1);
      return a2.yaw + (b.yaw - a2.yaw) * u;
    }
  }
  return yk[yk.length - 1].yaw;
}

/* ---------- expression at scene-local time t ----------
   Returns { eye:'open'|'half'|'closed'|'blink', mouth:0-4|-1, emotion:'neutral'|... }
   mouth -1 means "use the hash-based animation from mouthAt()". */
function expressionAt(S, id, t) {
  const a = S.actors[id];
  const defaults = { eye: 'open', mouth: -1, emotion: 'neutral' };
  if (!a || !a.expressionKeys || !a.expressionKeys.length) return defaults;
  const ek = a.expressionKeys;
  let last = defaults;
  for (const k of ek) { if (k.t <= t) last = k.expr; else break }
  return last;
}

/* ---------- viewFor: nearest available asset view for a yaw ----------
   yaw in degrees (0=front, 90=side-right, 180=back, negative=left).
   Returns one of: 'front', 'threeQuarter', 'side', 'back'.
   Pass available set to restrict to uploaded views. */
function viewFor(yaw, available) {
  // Fold yaw to 0–180 (symmetric: left and right sides are the same slot, mirrored in renderer)
  const a = Math.abs((((yaw % 360) + 360) % 360 + 180) % 360 - 180); // 0=front, 180=back
  const all = ['front', 'threeQuarter', 'side', 'back'];
  const candidates = available && available.length ? available : all;
  // Named canonical angles
  const angles = { front: 0, threeQuarter: 45, side: 90, back: 180 };
  let best = candidates[0], bd = 999;
  for (const v of candidates) {
    const d = Math.abs(a - (angles[v] !== undefined ? angles[v] : 90));
    if (d < bd) { bd = d; best = v; }
  }
  return best;
}

/* ---------- face overlay compositing helpers ----------
   Mouth and eye overlays are separate PNGs placed on top of the head image.
   Asset naming:
     char_<id>_mouth_closed.png   (shape 0)
     char_<id>_mouth_small.png    (shape 1)
     char_<id>_mouth_mid.png      (shape 2)
     char_<id>_mouth_wide.png     (shape 3)
     char_<id>_mouth_o.png        (shape 4)
     char_<id>_eye_open.png       (optional; default = head already drawn with eyes)
     char_<id>_eye_half.png
     char_<id>_eye_closed.png
     char_<id>_eye_blink.png
   Fit data: { mx, my, mw, ex, ey, ew } — all as fraction of head image width (0–1).
   mx/my = mouth overlay centre X/Y relative to head top-left corner (fraction of head w/h).
   mw = mouth overlay draw width as fraction of head width.
   ex/ey = eye overlay centre, ew = width fraction.
   Defaults give a reasonable starting point for a typical anime head. */
const FACE_OVERLAY_MOUTH_NAMES = ['mouth_closed','mouth_small','mouth_mid','mouth_wide','mouth_o'];
const FACE_OVERLAY_EYE_NAMES   = ['eye_open','eye_half','eye_closed','eye_blink'];
const DEFAULT_FIT = { mx:.5, my:.72, mw:.42, ex:.5, ey:.38, ew:.70 };

function overlayFitFor(chars, id) {
  const ch = chars[id] || {};
  return Object.assign({}, DEFAULT_FIT, ch.overlayFit || {});
}

/* Return overlay slot names (mouth + eye) for the current expression/time.
   phonemeShape: pre-computed shape from phonemeAt() — used when expr.mouth is -1 (animated).
   Priority: express override (mouth 0-4) > phoneme lip-sync > hash fallback (mouthAt). */
function overlaySlots(chars, id, expr, t, phonemeShape) {
  let mShape;
  if (expr.mouth >= 0) {
    mShape = expr.mouth; // express event locked a specific shape
  } else if (phonemeShape !== undefined && phonemeShape >= 0) {
    mShape = phonemeShape; // phoneme lip-sync from dialogue text
  } else {
    mShape = mouthAt(t); // legacy hash-based fallback
  }
  const mSlot = FACE_OVERLAY_MOUTH_NAMES[clamp(Math.round(mShape), 0, 4)];
  let eSlot = null;
  if (expr.eye && expr.eye !== 'open') eSlot = 'eye_' + expr.eye;
  return { mSlot, eSlot };
}

/* ═══════════════════════════════════════════════════════════════
   PHONEME LIP-SYNC SYSTEM (V5.13)
   Maps English text → viseme (mouth shape 0-4) timeline so the
   face overlay compositing produces accurate lip-sync automatically.

   Viseme groups:
     0 closed   — silence gaps, M / B / P (lips pressed)
     1 small    — F / V (teeth-lip), N / D / T / L / S / Z (tongue tip)
     2 mid      — E / I vowels, SH / CH, schwa syllables
     3 wide     — A (cat) / AH / AY / R-coloured vowels
     4 o        — O / U / W / OO (rounded)

   lipSyncKeys(text, t0, dur) → [{t, shape}] keyframe array
   phonemeAt(S, id, tl)       → shape 0-4 (or -1 if no active dialogue)
   visemeFor(ch)              → shape 0-4 for one character
═══════════════════════════════════════════════════════════════ */

/* Map single letters → rough viseme shape.
   Digraphs are handled by pre-substitution in lipSyncKeys. */
const VISEME_MAP = {
  // silence / stop → closed
  ' ':0, '.':0, ',':0, '!':0, '?':0, '-':0, "'":0, '"':0,
  m:0, b:0, p:0,
  // teeth / tongue tip → small
  f:1, v:1, n:1, d:1, t:1, l:1, s:1, z:1,
  // mid-open → mid
  e:2, i:2, y:2, j:2, c:2, k:2, g:2, x:2, q:2,
  // wide-open → wide
  a:3, r:3, h:3,
  // rounded → o
  o:4, u:4, w:4,
};

/* visemeFor: map one character to a shape (default 1 for unknown) */
function visemeFor(ch) {
  const v = VISEME_MAP[ch.toLowerCase()];
  return v !== undefined ? v : 1;
}

/* lipSyncKeys: break text into phoneme beats and distribute across [t0, t0+dur].
   Returns [{t, shape}] sorted by t.  The last keyframe is always shape 0 (mouth closes). */
function lipSyncKeys(text, t0, dur) {
  if (!text || dur <= 0) return [{ t: t0, shape: 0 }];

  // Digraph substitutions → proxy single chars (before per-char mapping)
  const digraphs = [
    [/sh|ch|zh/gi, 'i'],  // → mid (2)
    [/th/gi,       'l'],  // → small (1)
    [/wh/gi,       'w'],  // → o (4)
    [/ph/gi,       'f'],  // → small (1)
    [/oo|ou|ow/gi, 'u'],  // → o (4)
    [/ay|ai|ae/gi, 'a'],  // → wide (3)
    [/ee|ea|ie/gi, 'e'],  // → mid (2)
    [/er|ar|or/gi, 'r'],  // → wide (3)
  ];
  let t = text;
  for (const [pat, sub] of digraphs) t = t.replace(pat, sub);

  // Build phoneme sequence: only voiced chars (skip spaces which become closures)
  // We insert a brief closure (0) between words to give breathing room
  const beats = [];
  const words = t.trim().split(/\s+/);
  for (let wi = 0; wi < words.length; wi++) {
    const w = words[wi];
    for (const ch of w) beats.push(visemeFor(ch));
    if (wi < words.length - 1) beats.push(0); // inter-word closure
  }
  if (!beats.length) return [{ t: t0, shape: 0 }];

  // Merge consecutive identical shapes (deduplicate runs) for a cleaner timeline
  const merged = [beats[0]];
  for (let i = 1; i < beats.length; i++) {
    if (beats[i] !== beats[i - 1]) merged.push(beats[i]);
  }
  merged.push(0); // final mouth-close

  // Distribute merged beats evenly across dur
  // Leave ~15% at the end as silence after the last word
  const speakDur = dur * 0.85;
  const step = speakDur / merged.length;
  const keys = merged.map((shape, i) => ({ t: t0 + i * step, shape }));
  // Ensure final closure at end of dur
  keys.push({ t: t0 + dur, shape: 0 });
  return keys;
}

/* phonemeAt: return the current mouth shape (0-4) for an actor at scene-local time tl.
   Returns -1 if the actor has no active say event (falls back to mouthAt() in renderer). */
function phonemeAt(S, id, tl) {
  if (!S || !S.subs) return -1;
  // Find the active subtitle/say event for this actor at tl
  const sayEv = S.subs.find(s => s.who === id && tl >= s.t0 && tl < s.t1);
  if (!sayEv) return -1;
  const dur = sayEv.t1 - sayEv.t0;
  const keys = lipSyncKeys(sayEv.text || '', sayEv.t0, dur);
  // Find the most recent key at or before tl
  let shape = 0;
  for (const k of keys) { if (k.t <= tl) shape = k.shape; else break; }
  return shape;
}

function initActors(S) { // remember starting x so actorAt works before first move
  S.order.forEach(k => { const a = S.actors[k]; a.startX = a.moves.length ? a.moves[0].x0 : a.cur });
}

/* ---------- auto director ---------- */
function planShots(S, chars) {
  const T = S.duration, step = .1, cand = [];
  initActors(S);
  const hOf = id => (chars[id] && chars[id].height) || 300;
  const spread = t => { const xs = S.order.map(k => actorAt(S, k, t).x); return xs.length ? [Math.min(...xs), Math.max(...xs)] : [S.sceneW / 2, S.sceneW / 2] };
  for (let t = 0; t < T - 1e-6; t += step) {
    let c = null;
    for (const e of S.explicit) { if (t >= e.t0 && (e.t1 === null || t < e.t1)) c = { p: 4, type: e.type, focus: e.focus, zoom: e.zoom } }
    if (S.explicit.some(e => e.t1 === null && e.t0 <= t)) { const last = S.explicit.filter(e => e.t0 <= t).pop(); if (last && last.t1 === null) c = { p: 4, type: last.type, focus: last.focus, zoom: last.zoom } }
    if (!c) for (const k of S.order) { const st = actorAt(S, k, t); if (st.say) { c = { p: 3, type: 'medium', focus: k } } }
    if (!c) for (const k of S.order) { const st = actorAt(S, k, t); if (st.emote) { c = { p: 2, type: 'close', focus: k } } }
    if (!c) for (const k of S.order) { const st = actorAt(S, k, t); if (st.walking && !c) { c = { p: 1, type: 'follow', focus: k } } }
    if (!c) c = { p: 0, type: 'wide', focus: 'all' };
    cand.push(c);
  }
  const shots = [];
  cand.forEach((c, i) => {
    const key = c.type + '|' + (typeof c.focus === 'object' ? JSON.stringify(c.focus) : c.focus) + '|' + (c.zoom || '');
    const last = shots[shots.length - 1];
    if (last && last.key === key) last.t1 = (i + 1) * step;
    else shots.push({ key, t0: i * step, t1: (i + 1) * step, type: c.type, focus: c.focus, zoom: c.zoom, explicit: c.p === 4 });
  });
  /* enforce minimum shot length 1.2s by absorbing short shots into the previous one */
  const merged = [];
  shots.forEach(s => { const last = merged[merged.length - 1]; if (last && !s.explicit && s.t1 - s.t0 < 1.2) last.t1 = s.t1; else merged.push(s) });
  if (merged.length > 1 && merged[0].t1 - merged[0].t0 < 1.2 && !merged[0].explicit) { merged[1].t0 = 0; merged.shift() }
  merged.forEach(s => {
    s.rate = s.type === 'follow' ? 3.5 : 99;
    if (!s.zoom) { s.zoom = { wide: 1.0, follow: 1.25, medium: 1.7, close: 2.2, insert: 2.4 }[s.type] || 1.4 }
    if (s.type === 'wide' && s.focus === 'all') { const mid = (s.t0 + s.t1) / 2, sp = spread(mid), w = sp[1] - sp[0]; s.zoom = clamp(VW * .7 / Math.max(w, 1), 1.0, 1.5) }
  });
  merged.forEach(s => { s.why = { wide: 'Establish location and positions', follow: 'Follow movement', medium: 'Dialogue on speaker', close: 'Emotional reaction', insert: 'Important object', 'two-shot': 'Keep both characters in the composition', 'over-shoulder': 'Frame dialogue from behind the focused character' }[s.type] || 'Director shot' });
  S._hOf = hOf;
  return merged;
}

function focusPoint(S, q, t, chars) {
  const h = (id) => (chars[id] && chars[id].height) || 300;
  let fx, fy;
  if (q.focus && typeof q.focus === 'object') { fx = q.focus.x; fy = q.focus.y !== undefined ? q.focus.y : S.groundY - 150 }
  else if (q.focus && S.actors[q.focus]) {
    const st = actorAt(S, q.focus, t), hh = h(q.focus);
    const offset = q.type === 'over-shoulder' ? -st.face * 95 : st.face * (q.type === 'close' ? 25 : 55);
    fx = st.x + offset;
    fy = S.groundY - hh * (q.type === 'close' ? .8 : q.type === 'follow' ? .5 : .62);
  } else { const xs = S.order.map(k => actorAt(S, k, t).x); fx = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : S.sceneW / 2; fy = S.groundY - 140 }
  return [fx, fy];
}

/* ---------- baked camera (60 Hz per scene, built lazily) ---------- */
function camAt(S, chars, t) {
  if (!S._cam) {
    const N = Math.ceil(S.duration * 60) + 1, cam = new Float32Array(N * 3); let cur = null, si = -1;
    for (let i = 0; i < N; i++) {
      const tt = i / 60; let k = S.shots.findIndex(q => tt >= q.t0 && tt < q.t1); if (k < 0) k = S.shots.length - 1;
      const q = S.shots[k], [fx, fy] = focusPoint(S, q, tt, chars);
      if (k !== si) { si = k; if (q.rate >= 99 || !cur) cur = { x: fx, y: fy, z: q.zoom } }
      const a = q.rate >= 99 ? 1 : 1 - Math.exp(-q.rate / 60);
      cur.x += (fx - cur.x) * a; cur.y += (fy - cur.y) * a; cur.z += (q.zoom - cur.z) * (q.rate >= 99 ? 1 : 1 - Math.exp(-2 / 60));
      const w = VW / cur.z, hh = VH / cur.z;
      cam[i * 3] = clamp(cur.x - w / 2, 0, S.sceneW - w); cam[i * 3 + 1] = clamp(cur.y - hh / 2, 0, VH - hh); cam[i * 3 + 2] = cur.z;
    }
    S._cam = cam;
  }
  const i = clamp(Math.round(t * 60), 0, S._cam.length / 3 - 1);
  return { left: S._cam[i * 3], top: S._cam[i * 3 + 1], zoom: S._cam[i * 3 + 2] };
}

function cameraAt(S,t) {
  const keys=(S.cameraKeys&&S.cameraKeys.length?S.cameraKeys:[{t:0,yaw:0,pitch:0,fov:90}]).slice().sort((a,b)=>a.t-b.t);
  const pack=k=>({yaw:k.yaw,pitch:clamp(Number(k.pitch||0),-45,45),fov:k.fov});
  if(t<=keys[0].t)return pack(keys[0]);
  for(let i=0;i<keys.length-1;i++){
    const a=keys[i],b=keys[i+1];
    if(t<=b.t){const u=clamp((t-a.t)/Math.max(.0001,b.t-a.t),0,1);let d=((b.yaw-a.yaw+540)%360)-180;return {yaw:((a.yaw+d*u)%360+360)%360,pitch:lerp(Number(a.pitch||0),Number(b.pitch||0),u),fov:lerp(a.fov,b.fov,u)}}
  }
  return pack(keys[keys.length-1]);
}

function sceneAt(C, t) {
  for (let i = 0; i < C.scenes.length; i++) { const S = C.scenes[i]; if (t < S.T1 || i === C.scenes.length - 1) return { S, i, local: clamp(t - S.T0, 0, S.duration) } }
  return null;
}

/* mouth shape 0..4 at time t for a speaking actor (10 changes/sec) */
function mouthAt(t) { const h = (Math.imul(Math.floor(t * 10) + 7, 2654435761) >>> 0) % 100; return h < 18 ? 0 : h < 45 ? 1 : h < 75 ? 2 : h < 90 ? 3 : 4 }
function blinkAmt(a, t) { for (const b of a.blinks) { if (t >= b && t < b + .14) return Math.sin(Math.PI * (t - b) / .14); if (b > t) break } return 0 }

/* the prompt a user pastes into any AI along with their story idea */
function aiPrompt(assetList, minutes) {
  const list = assetList.length ? assetList.map(a => '- ' + a).join('\n') : '- (none uploaded yet: use only builtin backgrounds and placeholder characters)';
  return `You are a script writer for an animation tool. Output ONLY valid JSON (no commentary, no markdown fences) that follows this format exactly.

GOAL: a ${minutes || 5}-minute animated story. Split it into scenes of 20-90 seconds each. Preserve character and set continuity between consecutive scenes unless the story explicitly changes location.

AVAILABLE UPLOADED ASSETS (use these exact names, no extension):
${list}
Backgrounds can also be "builtin:night-forest" or "builtin:day-meadow". For a 360 equirectangular room panorama use: {"asset":"bg_living_room_360_equirect","projection":"equirectangular","yaw":0,"fov":90}. The panorama must be 2:1 aspect ratio. You can set yaw to any angle from 0 to 359 degrees.

FORMAT:
{
 "title": "Story title",
 "characters": {
   "hero": { "name": "Hero", "image": "<uploaded image name>", "height": 300, "mouths": ["<closed mouth>", "<small mouth>", "<wide mouth>"], "walk": ["<frame1>", "<frame2>"], "blink": "<eyes closed image>", "facesLeft": false }
 },
 "scenes": [
   { "id": "s1", "background": "<name>" or ["<far layer>", "<mid layer>", "<ground layer>"], "music": "<audio name>" or "builtin",
     "transition": "fade", "groundY": 470, "location": "living-room", "camera": { "yaw": 0, "fov": 90 },
     "actors": [ { "char": "hero", "x": 200 } ],
     "timeline": [
       { "do": "narration", "text": "..." },
       { "do": "dialogue", "actor": "hero", "to": "friend", "text": "A line with automatic speaker and reverse shots." },
       { "do": "light", "preset": "warm", "intensity": 0.22, "dur": 2 },
       { "do": "walk", "actor": "hero", "to": 800, "speed": 130 },
       { "do": "say", "actor": "hero", "text": "Hello!", "audio": "<voice file name, optional>" },
       { "do": "emote", "actor": "hero", "type": "surprise" },
       { "do": "walk", "actor": "villain", "toward": "hero" },
       { "do": "look", "actor": "hero", "at": "villain" },
       { "do": "sfx", "name": "whoosh" },
       { "do": "camera", "yaw": 180, "fov": 70, "dur": 3 },
       { "do": "pose", "actor": "hero", "preset": "sitting" },\n       { "do": "pose", "actor": "hero", "preset": "reaching", "with": true },\n       { "do": "prop", "asset": "<image name>", "x": 900, "h": 140, "dur": 5 },\n       { "do": "prop", "asset": "<held prop image>", "attachTo": "hero", "hand": "right", "gripX": 0, "gripY": 0, "h": 70, "dur": 4 },
       { "do": "wait", "dur": 1.5 }
     ] }
 ]
}

RULES:
- Events run one after another automatically. Add "with": true to start an event together with the previous one.
- Positions are pixels along the scene (0 to about 1920). Characters are placed on the ground.
- For continuity, reuse the same "location" value in adjacent scenes. Actors keep their last position, facing, depth and pose when their next scene entry omits x/facing/depth. Set "continuity": false to reset inheritance. Scene objects with matching ids carry their position and anchors forward only when the location value matches; define an object again to override its properties.
- Use dialogue events for automatic shot/reverse-shot coverage: { "do": "dialogue", "actor": "hero", "to": "friend", "text": "...", "reverseAt": 0.55 }. It creates a speaker medium shot followed by a listener over-shoulder shot.
- Lighting presets: neutral, warm, cool, night, sunset, dawn, candle and moon. Use { "do": "light", "preset": "warm", "intensity": 0.22, "dur": 2 }. Lighting carries between scenes sharing the same location unless overridden; intensity is 0 to 0.8.
- Supported explicit shot styles include wide, follow, medium, close, insert, two-shot and over-shoulder. Use { "do": "shot", "shot": "two-shot" } to frame the group or { "do": "shot", "shot": "over-shoulder", "focus": "hero" } for dialogue coverage.
- Character 360° yaw: { "do": "turn", "actor": "hero", "to": "front", "dur": 0.4 }. Named shorthands: front (0°), back (180°), left (−90°), right/side (90°). Use "yaw": 45 for exact angles. Add "spin": true for a full 360° spin over dur seconds.
- Facial expression override: { "do": "express", "actor": "hero", "eye": "half", "mouth": 2, "emotion": "happy", "dur": 1.5 }. Eye: open/half/closed/blink. Mouth: 0=closed, 1=small, 2=medium, 3=wide, 4=O-shape. Dur resets expression to neutral after the given seconds. Omit to hold.
- Face overlay compositing: upload separate mouth/eye PNGs named char_<id>_mouth_closed.png, char_<id>_mouth_small.png, char_<id>_mouth_mid.png, char_<id>_mouth_wide.png, char_<id>_mouth_o.png, char_<id>_eye_half.png, char_<id>_eye_closed.png, char_<id>_eye_blink.png. These are drawn on top of the head image automatically. Tune placement with: { "do": "fit", "actor": "hero", "mx": 0.5, "my": 0.74, "mw": 0.40 } where mx/my is the mouth centre as a fraction of head size (0–1) and mw is the mouth width fraction. Use "ex","ey","ew" for eye overlays.
- Phoneme lip-sync: when mouth overlay PNGs are uploaded, dialogue text from "say" and "dialogue" events is automatically analysed and mapped to the correct mouth shape frame by frame (closed/small/mid/wide/o). No extra event is needed — it works automatically. The "express" event mouth value (0-4) overrides phoneme sync for that duration. Viseme groups: 0=closed (M/B/P/silence), 1=small (F/V/N/D/T/L/S/Z), 2=mid (E/I/SH/CH), 3=wide (A/AH/R), 4=o (O/U/W/OO).
- emote types: surprise, happy, sad, angry, think. Built-in sfx: step, whoosh, hit, bounce, notice, chime, sparkle.
- "mouths", "walk" and "blink" images are COMPLETE character images, identical to the base image except for the mouth, the walking pose, or closed eyes. They are swapped in place like classic hand-drawn cels.
- Use a camera event to animate 360° panorama yaw and field of view: { "do": "camera", "yaw": 180, "fov": 70, "dur": 3 }. The camera turns by the shortest angular path. Scene-level camera settings use "camera": { "yaw": 0, "fov": 90 }.
- Use a pose event to animate the rig: { "do": "pose", "actor": "hero", "preset": "sitting" }. Supported presets: standing, sitting, bending, reaching, kneeling. You can also supply a joints object with joint angles.\n- For a held prop, use { "do": "prop", "asset": "prop_asset", "attachTo": "hero", "hand": "right", "h": 70 }. The prop follows the selected rig hand; this is a 2D grip anchor, not full inverse kinematics.\n- Keep each character's image, mouths, walk and blink names exactly as uploaded. Omit any field you do not have an asset for.
- Do not invent asset names that are not in the list above.`;
}

/* ═══════════════════════════════════════════════════════════════
   STORYBOARD PANELS (V5.13)
   storyboardPanels(C) → flat array of panel descriptors, one per
   director shot across all scenes.  Pure data — no DOM/canvas.

   Each panel:
   { sceneId, sceneIdx, shotIdx, shotType, focus, tLocal, tGlobal,
     duration, dialogue, speakerName, sceneTitle }

   tLocal  = scene-local time at the midpoint of the shot
   tGlobal = global film time at that same midpoint
   dialogue = subtitle text active during this shot (first line only)
   speakerName = character name of the speaker, or null
═══════════════════════════════════════════════════════════════ */
function storyboardPanels(C) {
  if (!C || !C.scenes) return [];
  const panels = [];
  C.scenes.forEach((S, sceneIdx) => {
    const shots = S.shots || [];
    shots.forEach((shot, shotIdx) => {
      const tLocal = (shot.t0 + shot.t1) / 2;        // midpoint of shot
      const tGlobal = S.T0 + tLocal;                  // global film time
      // Find the first subtitle active during this shot
      const sub = (S.subs || []).find(s => s.t0 < shot.t1 && s.t1 > shot.t0);
      const speakerId = sub ? sub.who : null;
      const speakerName = speakerId && C.chars[speakerId] ? C.chars[speakerId].name : speakerId;
      const dialogue = sub ? sub.text : null;
      panels.push({
        sceneId:     S.id,
        sceneIdx,
        shotIdx,
        shotType:    shot.type,
        focus:       typeof shot.focus === 'string' ? shot.focus : null,
        tLocal,
        tGlobal,
        duration:    shot.t1 - shot.t0,
        dialogue,
        speakerName,
        sceneTitle:  C.title || ''
      });
    });
  });
  return panels;
}

/* ═══════════════════════════════════════════════════════════════
   CHARACTER TURNAROUND SYSTEM (V5.14)
   turnaroundPanels(chars, assetNames) → per-character view inventory
   turnaroundPrompt(charId, charName, existingViews, missingView, style) → AI prompt string

   TURNAROUND_VIEWS: the canonical 360° view sequence for a reference sheet.
   Each view has: id, label, angle (degrees), mirrorOf (optional — left views
   mirror a right-side view).
═══════════════════════════════════════════════════════════════ */
const TURNAROUND_VIEWS = [
  { id: 'front',        label: 'Front',         angle:   0 },
  { id: 'threeQuarter', label: '¾ Right',        angle:  45 },
  { id: 'side',         label: 'Side Right',     angle:  90 },
  { id: 'back',         label: 'Back',           angle: 180 },
  { id: 'sideLeft',     label: 'Side Left',      angle: 270, mirrorOf: 'side' },
  { id: 'threeQuarterLeft', label: '¾ Left',    angle: 315, mirrorOf: 'threeQuarter' },
];

/* turnaroundPanels: given a chars map and an iterable of uploaded asset names,
   return one entry per character with view inventory.
   assetNames: iterable of strings (asset keys without extension).
   Returns [{ charId, charName, views: [{ id, label, angle, assetKey, present, mirrorOf }] }] */
function turnaroundPanels(chars, assetNames) {
  const nameSet = new Set(assetNames || []);
  return Object.keys(chars || {}).map(charId => {
    const ch = chars[charId] || {};
    const slug = charId.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    const views = TURNAROUND_VIEWS.map(v => {
      const key = 'char_' + slug + '_' + v.id.toLowerCase();
      // Also check the canonical short names used by viewFor
      const keyAlt = v.id === 'threeQuarter' ? 'char_' + slug + '_threequarter' : null;
      const present = !!(nameSet.has(key) || (keyAlt && nameSet.has(keyAlt)));
      const resolvedKey = present ? (nameSet.has(key) ? key : keyAlt) : null;
      return { id: v.id, label: v.label, angle: v.angle,
               assetKey: resolvedKey, present, mirrorOf: v.mirrorOf || null };
    });
    return { charId, charName: ch.name || charId, views };
  });
}

/* turnaroundPrompt: generate an AI image prompt for one missing view.
   existingViews: array of view ids already uploaded (e.g. ['front','side']).
   missingView: one of TURNAROUND_VIEWS[].id.
   style: string description of art style (e.g. '90s anime cel animation'). */
function turnaroundPrompt(charId, charName, existingViews, missingView, style) {
  const v = TURNAROUND_VIEWS.find(x => x.id === missingView);
  if (!v) return '';
  const angleDesc = { front:'directly facing the camera', threeQuarter:'at a 45-degree three-quarter angle facing right', side:'in full profile facing right', back:'with their back to the camera, facing away', sideLeft:'in full profile facing left', threeQuarterLeft:'at a 45-degree three-quarter angle facing left' }[missingView] || v.label;
  const existing = existingViews.length ? 'The character is already drawn from these angles: ' + existingViews.join(', ') + '. ' : '';
  const filename = 'char_' + charId.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'') + '_' + missingView.toLowerCase() + '.png';
  return `Create a ${style||'90s anime cel animation'} character illustration of "${charName}" ${angleDesc}. ${existing}Match the exact same character design, clothing, colours, proportions and line art style as the existing views. Full body, standing pose, transparent background PNG, no shadow outside the character silhouette, no text, no watermark, clean lines. This is a turnaround reference sheet view.\nFilename: ${filename}`;
}

/* ═══════════════════════════════════════════════════════════════
   V5.15 — VIDEO EXPORT helpers
   buildExportManifest(compiled) → { scenes, totalDuration, fps }
   Provides metadata for the client-side MediaRecorder export pipeline.
══════════════════════════════════════════════════════════════════ */
function buildExportManifest(compiled) {
  if (!compiled || !compiled.scenes) return { scenes: [], totalDuration: 0, fps: 24 };
  return {
    scenes: compiled.scenes.map((S, i) => ({
      index: i, id: S.id, t0: S.T0 !== undefined ? S.T0 : 0, t1: S.T1 !== undefined ? S.T1 : S.T0 + S.duration,
      duration: S.duration, transition: S.transition, hasMusic: !!S.music
    })),
    totalDuration: compiled.T || 0,
    fps: 24,
    width: VW, height: VH
  };
}

/* ═══════════════════════════════════════════════════════════════
   V5.16 — WALK CYCLE
   walkCycleFrame(t, speed, phase) → { hipSwing, shoulderSwing, leftLegAngle, rightLegAngle, bobY }
   8-frame cel cycle at 24fps (animates on twos = 12 unique frames/sec)
   Foot grounding: returns left/right foot contact booleans.
══════════════════════════════════════════════════════════════════ */
function walkCycleFrame(t, speed, phase) {
  speed = Math.abs(speed || 130);
  phase = phase || 0;
  // Cycle period: faster walk = shorter period
  const period = clamp(1.4 - speed / 500, 0.4, 1.2);
  const cycle = ((t + phase) % period) / period; // 0–1
  // Snap to 8 frames (animates on twos)
  const frame8 = Math.floor(cycle * 8) / 8;
  const theta = frame8 * Math.PI * 2;
  const hipSwing = Math.sin(theta) * 6;        // degrees, hip sway
  const shoulderSwing = -Math.sin(theta) * 8;  // counter-rotation
  const leftLegAngle  = Math.sin(theta) * 28;
  const rightLegAngle = Math.sin(theta + Math.PI) * 28;
  const bobY = Math.abs(Math.sin(theta)) * -4; // slight vertical bob
  const leftContact  = frame8 < 0.5;           // foot grounded
  const rightContact = frame8 >= 0.5;
  return { hipSwing, shoulderSwing, leftLegAngle, rightLegAngle, bobY, leftContact, rightContact, frame: Math.floor(cycle * 8) };
}

/* ═══════════════════════════════════════════════════════════════
   V5.17 — PARALLAX BACKGROUND
   parallaxOffset(layerSpeed, cameraX, sceneW) → pixelOffsetX
   Multi-layer depth scroll: speed 0=fixed sky, 1=ground.
══════════════════════════════════════════════════════════════════ */
function parallaxOffset(layerSpeed, cameraX, sceneW) {
  const maxScroll = Math.max(0, sceneW - VW);
  const camFraction = sceneW > VW ? clamp(cameraX / sceneW, 0, 1) : 0.5;
  return -camFraction * maxScroll * clamp(layerSpeed, 0, 2);
}

/* parallaxLayers(scene, cameraX) → array of { asset, builtin, x, speed, fg }
   Returns sorted layer list with computed x offsets for rendering. */
function parallaxLayers(scene, cameraX) {
  if (!scene || !scene.layers) return [];
  return scene.layers.map(l => ({
    ...l,
    x: parallaxOffset(l.speed !== undefined ? l.speed : 1, cameraX, scene.sceneW || VW)
  })).sort((a, b) => (a.fg ? 1 : 0) - (b.fg ? 1 : 0));
}

/* ═══════════════════════════════════════════════════════════════
   V5.18 — SCENE TRANSITIONS
   transitionAlpha(type, progress) → { alpha, scale, irisR }
   progress: 0=start, 1=end of transition.
   types: 'fade' | 'iris' | 'cut' | 'wipe' | 'dissolve'
══════════════════════════════════════════════════════════════════ */
function transitionAlpha(type, progress) {
  const p = clamp(progress, 0, 1);
  switch (type) {
    case 'fade':     return { alpha: p, scale: 1, irisR: 1 };
    case 'iris':     return { alpha: 1, scale: 1, irisR: 1 - p }; // irisR=0 → closed
    case 'wipe':     return { alpha: 1, scale: 1, irisR: 1, wipeX: p }; // wipeX: 0→1 left-to-right
    case 'dissolve': return { alpha: p * 0.85 + 0.15 * Math.random(), scale: 1, irisR: 1 };
    case 'cut':
    default:         return { alpha: p < 0.5 ? 0 : 1, scale: 1, irisR: 1 };
  }
}

/* transitionPhase(compiled, globalT) → { inScene, outScene, type, progress } | null
   Given global playback time, returns active transition data or null. */
function transitionPhase(compiled, globalT) {
  if (!compiled || !compiled.scenes) return null;
  for (let i = 1; i < compiled.scenes.length; i++) {
    const prev = compiled.scenes[i - 1], curr = compiled.scenes[i];
    const dur = curr.transition !== undefined ? curr.transition : 0.5;
    if (dur <= 0) continue;
    const start = curr.T0 - dur / 2, end = curr.T0 + dur / 2;
    if (globalT >= start && globalT <= end) {
      return { inScene: i, outScene: i - 1, type: prev.transition === 0 ? 'cut' : (typeof prev.transition === 'string' ? prev.transition : 'fade'), progress: (globalT - start) / dur };
    }
  }
  return null;
}

/* ═══════════════════════════════════════════════════════════════
   V5.19 — AUDIO SYNC
   audioSyncCues(compiled) → array of { t, type, name, dur, volume }
   Merges voice, sfx, bgm into a flat sorted cue list for the mixer.
══════════════════════════════════════════════════════════════════ */
function audioSyncCues(compiled) {
  if (!compiled) return [];
  const cues = [];
  // Voice / SFX cues from compiler
  (compiled.cues || []).forEach(c => cues.push({ t: c.t, type: c.type, name: c.name || null, dur: c.dur || 0.1, volume: clamp(c.v || 1, 0, 1) }));
  // BGM segments
  (compiled.music || []).forEach(m => cues.push({ t: m.t0, type: 'bgm', name: m.name || null, dur: m.t1 - m.t0, volume: 0.35, builtin: m.builtin }));
  cues.sort((a, b) => a.t - b.t);
  return cues;
}

/* dialogueCueAt(compiled, t) → { who, text } | null
   Returns the active dialogue/narration line at global time t. */
function dialogueCueAt(compiled, t) {
  if (!compiled || !compiled.scenes) return null;
  for (const S of compiled.scenes) {
    for (const sub of (S.subs || [])) {
      const gt = S.T0 + sub.t0;
      if (t >= gt && t < gt + (sub.t1 - sub.t0)) return { who: sub.who, text: sub.text };
    }
  }
  return null;
}

/* ═══════════════════════════════════════════════════════════════
   V5.20 — AI SCRIPT GENERATOR
   generateScriptPrompt(idea, minutes, style, characters) → string
   Produces a structured prompt for an LLM to output a valid script JSON.
══════════════════════════════════════════════════════════════════ */
function generateScriptPrompt(idea, minutes, style, characters) {
  const numScenes = Math.max(2, Math.min(20, Math.ceil((minutes || 2) * 1.5)));
  const charList = Array.isArray(characters) && characters.length ? characters.map(c => `"${c}"`).join(', ') : '"hero", "friend"';
  const styleStr = style || '90s anime cel animation';
  return `You are a scriptwriter for a ${styleStr} short film.

Write a complete anime script in valid JSON matching this schema exactly:
{
  "title": "string",
  "characters": {
    "<id>": { "name": "string", "color": "#hexcolor", "height": 280 }
  },
  "scenes": [
    {
      "id": "string (slug)",
      "background": "builtin:night-forest",
      "music": "builtin",
      "transition": "fade",
      "actors": [{ "char": "<id>", "x": 300 }],
      "timeline": [
        { "do": "narration", "text": "...", "dur": 3 },
        { "do": "say", "actor": "<id>", "text": "..." },
        { "do": "walk", "actor": "<id>", "to": 600 },
        { "do": "emote", "actor": "<id>", "type": "happy" },
        { "do": "wait", "dur": 1 }
      ]
    }
  ]
}

Rules:
- Include exactly ${numScenes} scenes
- Characters: ${charList}
- Story premise: "${idea || 'An unexpected encounter changes two lives forever'}"
- Style: ${styleStr}
- Each scene must have at least 3 timeline events
- Use only these "do" values: narration, say, walk, emote, wait, run, look, light, sfx
- Use only these "emote" types: surprise, happy, sad, angry, think
- Builtin backgrounds: builtin:night-forest, builtin:day-meadow, builtin:day-city, builtin:sunset-beach, builtin:classroom, builtin:rooftop
- Output ONLY the JSON object, no markdown, no explanation.`;
}

/* parseScriptJSON(raw) → { ok, script, error }
   Safely parses LLM output into a script object. */
function parseScriptJSON(raw) {
  try {
    const str = String(raw || '').trim().replace(/^```json?\s*/i, '').replace(/```\s*$/, '').trim();
    const script = JSON.parse(str);
    if (!script.scenes || !Array.isArray(script.scenes)) return { ok: false, error: 'No scenes array found' };
    return { ok: true, script };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

/* ═══════════════════════════════════════════════════════════════
   V5.21 — FULL ASSET AI PROMPTS
   assetPrompts(type, context) → string
   Generates detailed AI image prompts for all asset categories.
══════════════════════════════════════════════════════════════════ */
function assetPrompts(type, context) {
  const ctx = context || {};
  const style = ctx.style || '90s anime cel animation';
  const char = ctx.charName || 'the main character';
  const location = ctx.location || 'the story location';
  const prop = ctx.prop || 'a story prop';

  const templates = {
    character: `Full-body character illustration of ${char} in ${style}. Front-facing, standing pose, transparent PNG background, clean cel-shaded line art, consistent proportions, no shadow outside silhouette, no watermark, no text. Suitable as a game/animation sprite.`,
    background: `Widescreen 16:9 environment painting of ${location} in ${style}. 1920×1080, painterly background art style, no characters, no text, no UI, correct perspective, rich colour, atmospheric lighting.`,
    background360: `Seamless 360° equirectangular panorama of ${location} in ${style}. Exact 2:1 aspect ratio (e.g. 4096×2048). Full spherical coverage, horizon level, no characters, no text, correct distortion, coherent lighting, seamless left/right edge wrap.`,
    prop: `Isolated object illustration of ${prop} in ${style}. Transparent background PNG, three-quarter view, clean silhouette, no other objects, no text, no watermark, consistent scale.`,
    expression: `Expression sprite sheet for ${char} in ${style}. 4 columns × 3 rows = 12 expressions on a transparent background. Expressions (left to right, top to bottom): neutral, happy, sad, angry, surprised, thinking, embarrassed, excited, tired, determined, scared, laughing. Consistent head size and position across all cells. No labels, no grid lines, no watermark.`,
    hands: `Hand gesture reference sheet for ${char} in ${style}. 8 hand poses on transparent background in a 4×2 grid: open, fist, pointing, grabbing, holding, waving, palm-up, thumbs-up. Consistent proportions, clean line art, no watermark.`,
    turnaround: `Character turnaround sheet for ${char} in ${style}. 6 views evenly spaced: front, 3/4 right, side right, back, side left, 3/4 left. Transparent background, consistent scale and proportions, clean cel line art, no text, no watermark.`,
    parallaxLayer: `Parallax depth layer for ${location} in ${style}. Transparent PNG, only mid-distance objects visible, clean cut-out silhouette, no sky, no ground plane unless requested, no characters, no text.`,
    ui: `Anime-style UI overlay asset in ${style}. Transparent PNG, decorative frame or panel element, clean vector-like lines, matching the film's colour palette, no text content, no watermark.`
  };
  return templates[type] || templates.character;
}

/* ═══════════════════════════════════════════════════════════════
   V5.22 — PROP SYSTEM ENHANCEMENTS
   propAt(scene, propId, t) → { x, y, h, depth, visible, attachedTo } | null
   Returns interpolated prop state at scene-local time t.
   Also: propZOrder(props, t) → sorted prop array by depth for painter's algo.
══════════════════════════════════════════════════════════════════ */
function propAt(scene, propId, t) {
  if (!scene || !scene.props) return null;
  const p = scene.props.find(pr => pr.id === propId);
  if (!p) return null;
  if (t < p.t0 || t >= p.t1) return null;
  const visible = true;
  let x = p.x, y = p.y !== undefined ? p.y : scene.groundY;
  // Simple linear move support
  if (p.toX !== undefined) { const frac = p.t1 > p.t0 ? clamp((t - p.t0) / (p.t1 - p.t0), 0, 1) : 0; x = lerp(p.x, p.toX, frac); }
  if (p.toY !== undefined) { const frac = p.t1 > p.t0 ? clamp((t - p.t0) / (p.t1 - p.t0), 0, 1) : 0; y = lerp(p.y, p.toY, frac); }
  return { x, y, h: p.h || 140, depth: p.depth !== undefined ? p.depth : 0.5, visible, asset: p.asset, label: p.label, attachTo: p.attachTo || null, hand: p.hand || 'right', gripX: p.gripX || 0, gripY: p.gripY || 0, offsetX: p.offsetX || 24, offsetY: p.offsetY || -110 };
}

function propZOrder(scene, t) {
  if (!scene || !scene.props) return [];
  return scene.props.filter(p => t >= p.t0 && t < p.t1).map(p => ({ ...p, _state: propAt(scene, p.id, t) })).filter(p => p._state).sort((a, b) => a._state.depth - b._state.depth);
}

/* ═══════════════════════════════════════════════════════════════
   V5.23 — EXPRESSION SPRITE SHEET
   EXPRESSION_GRID: 4 columns × 3 rows = 12 named expressions
   expressionCell(name) → { col, row } for UV mapping into sprite sheet
══════════════════════════════════════════════════════════════════ */
const EXPRESSION_NAMES = [
  'neutral','happy','sad','angry','surprised','thinking',
  'embarrassed','excited','tired','determined','scared','laughing'
];
const EXPRESSION_GRID = { cols: 4, rows: 3 };

function expressionCell(name) {
  const idx = EXPRESSION_NAMES.indexOf(name);
  if (idx < 0) return null;
  return { col: idx % EXPRESSION_GRID.cols, row: Math.floor(idx / EXPRESSION_GRID.cols), idx };
}

/* mapEmotionToExpression(emotion) → EXPRESSION_NAMES entry
   Maps compile-time emotion strings to sprite sheet expression names. */
function mapEmotionToExpression(emotion) {
  const map = { happy:'happy', sad:'sad', angry:'angry', surprise:'surprised', think:'thinking', fear:'scared', neutral:'neutral', embarrass:'embarrassed', excite:'excited', tire:'tired', laugh:'laughing' };
  if (!emotion) return 'neutral';
  const lower = emotion.toLowerCase();
  for (const [k, v] of Object.entries(map)) { if (lower.startsWith(k)) return v; }
  return 'neutral';
}

/* ═══════════════════════════════════════════════════════════════
   V5.24 — BACKGROUND BUILDER
   slicePanorama(imageW, imageH, fov, numLayers) → array of { x, w, speed, label }
   Auto-slices a panoramic image into parallax layers.
══════════════════════════════════════════════════════════════════ */
function slicePanorama(imageW, imageH, fov, numLayers) {
  fov = clamp(fov || 90, 45, 180);
  numLayers = clamp(numLayers || 4, 2, 8);
  const totalW = imageW || 3840;
  const sliceW = Math.floor(totalW / numLayers);
  const speedStep = 1 / (numLayers - 1);
  const labels = ['Sky/Far Background', 'Far Background', 'Mid Background', 'Near Background', 'Ground Layer', 'Foreground', 'Near Foreground', 'UI Layer'];
  return Array.from({ length: numLayers }, (_, i) => ({
    index: i, x: i * sliceW, w: sliceW, speed: lerp(0.05, 1.0, i * speedStep),
    label: labels[Math.min(i, labels.length - 1)], fg: i === numLayers - 1
  }));
}

/* panoramaPrompt(location, style, layer) → string
   AI prompt for generating one parallax layer. */
function panoramaPrompt(location, style, layer) {
  const layerDesc = { 'Sky/Far Background': 'sky and distant atmosphere, clouds, stars or sun', 'Far Background': 'distant landscape or city skyline, mountain range or horizon', 'Mid Background': 'middle-distance buildings, trees, hills or structures', 'Near Background': 'nearby environmental elements, walls, rocks or foliage', 'Ground Layer': 'ground plane, path, floor or grass', 'Foreground': 'close foreground elements, leaves, pillars or railings', 'Near Foreground': 'extreme close foreground, blurred vignette elements', 'UI Layer': 'decorative frame or atmospheric overlay' };
  const desc = layerDesc[layer] || layer;
  return `Create a ${style || '90s anime cel animation'} parallax background layer showing only the ${desc} for "${location}". Wide panoramic format (3:1 aspect ratio, e.g. 3840×1280), transparent PNG wherever this layer has no content, clean cut-out edges, consistent lighting and colour palette matching the other layers. No characters, no text, no watermark.`;
}

/* ═══════════════════════════════════════════════════════════════
   V5.25 — TIMELINE EDITOR
   timelineBlocks(compiled) → flat array of draggable block descriptors
   Each block: { id, type, sceneId, t0, t1, label, color, actor }
══════════════════════════════════════════════════════════════════ */
function timelineBlocks(compiled) {
  if (!compiled || !compiled.scenes) return [];
  const COLORS = { say:'#60a5fa', walk:'#34d399', emote:'#f472b6', narration:'#a78bfa', wait:'#94a3b8', sfx:'#fbbf24', light:'#fb923c', camera:'#38bdf8', bgm:'#4ade80', shot:'#e879f9' };
  const blocks = [];
  compiled.scenes.forEach((S, si) => {
    // Scene header block
    blocks.push({ id:'scene_'+si, type:'scene', sceneId:S.id, t0:S.T0, t1:S.T0+S.duration, label:S.id, color:'#1e3a5f', actor:null, sceneIdx:si });
    // Shot blocks
    (S.shots||[]).forEach((q,qi) => blocks.push({ id:'shot_'+si+'_'+qi, type:'shot', sceneId:S.id, t0:S.T0+q.t0, t1:S.T0+q.t1, label:q.type, color:COLORS.shot, actor:null }));
    // Sub/dialogue blocks
    (S.subs||[]).forEach((sub,subi) => blocks.push({ id:'sub_'+si+'_'+subi, type:'sub', sceneId:S.id, t0:S.T0+sub.t0, t1:S.T0+(sub.t1||sub.t0+1), label:(sub.who?sub.who+': ':'')+String(sub.text||'').slice(0,30), color:COLORS.say, actor:sub.who||null }));
    // BGM blocks
    compiled.music.filter(m=>m.t0>=S.T0&&m.t0<S.T1).forEach((m,mi) => blocks.push({ id:'bgm_'+si+'_'+mi, type:'bgm', sceneId:S.id, t0:m.t0, t1:m.t1, label:'BGM', color:COLORS.bgm, actor:null }));
  });
  blocks.sort((a,b)=>a.t0-b.t0);
  return blocks;
}

/* snapToGrid(t, gridSec) → snapped time */
function snapToGrid(t, gridSec) {
  gridSec = gridSec || 0.5;
  return Math.round(t / gridSec) * gridSec;
}

/* ═══════════════════════════════════════════════════════════════
   V5.26 — CHAPTER / EPISODE MANAGER
   chapterList(compiled) → array of chapter descriptors
   Chapters are derived from scene groupings or explicit chapter markers.
══════════════════════════════════════════════════════════════════ */
function chapterList(compiled) {
  if (!compiled || !compiled.scenes) return [];
  // Group scenes into chapters of ~3 scenes or by explicit chapter field
  const chapters = [];
  let chIdx = 0, chStart = 0;
  compiled.scenes.forEach((S, i) => {
    const isChapterStart = S.chapter !== undefined || i % 3 === 0;
    if (isChapterStart && i > 0) chIdx++;
    if (!chapters[chIdx]) chapters[chIdx] = { index:chIdx, scenes:[], t0:S.T0, t1:S.T0+S.duration, label: S.chapter || ('Chapter ' + (chIdx+1)), renderStatus:'pending', renderProgress:0 };
    chapters[chIdx].scenes.push(S.id);
    chapters[chIdx].t1 = S.T0 + S.duration;
  });
  return chapters;
}

/* episodeManifest(title, chapters) → JSON-serialisable episode manifest */
function episodeManifest(title, chapters) {
  return {
    schema: 'anime-studio.episode.v1',
    title: title || 'Untitled Episode',
    created: new Date().toISOString(),
    chapters: chapters.map(ch => ({
      index: ch.index, label: ch.label,
      t0: ch.t0, t1: ch.t1, duration: ch.t1 - ch.t0,
      scenes: ch.scenes, renderStatus: ch.renderStatus || 'pending'
    })),
    totalDuration: chapters.reduce((s, c) => Math.max(s, c.t1), 0)
  };
}

/* ═══════════════════════════════════════════════════════════════
   V5.27 — SUBTITLE / SRT EXPORT
   buildSRT(compiled) → SRT string ready to save as .srt
   Also: buildVTT(compiled) → WebVTT string
         burnInSubtitleCmd(srtPath, videoPath) → ffmpeg command string
══════════════════════════════════════════════════════════════════ */
function _srtTime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.round((seconds % 1) * 1000);
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')},${String(ms).padStart(3,'0')}`;
}

function buildSRT(compiled) {
  if (!compiled || !compiled.scenes) return '';
  const lines = [];
  let idx = 1;
  compiled.scenes.forEach(S => {
    (S.subs || []).forEach(sub => {
      const t0g = S.T0 + sub.t0, t1g = S.T0 + (sub.t1 || sub.t0 + 1);
      const speaker = sub.who ? (compiled.chars && compiled.chars[sub.who] ? compiled.chars[sub.who].name : sub.who) : null;
      const text = speaker ? `[${speaker}] ${sub.text}` : (sub.text || '');
      if (!text.trim()) return;
      lines.push(String(idx++));
      lines.push(`${_srtTime(t0g)} --> ${_srtTime(t1g)}`);
      lines.push(text);
      lines.push('');
    });
  });
  return lines.join('\n');
}

function buildVTT(compiled) {
  if (!compiled || !compiled.scenes) return 'WEBVTT\n\n';
  const lines = ['WEBVTT', ''];
  let idx = 1;
  compiled.scenes.forEach(S => {
    (S.subs || []).forEach(sub => {
      const t0g = S.T0 + sub.t0, t1g = S.T0 + (sub.t1 || sub.t0 + 1);
      const speaker = sub.who ? (compiled.chars && compiled.chars[sub.who] ? compiled.chars[sub.who].name : sub.who) : null;
      const text = speaker ? `<v ${speaker}>${sub.text}` : (sub.text || '');
      if (!text.trim()) return;
      const vttTime = s => _srtTime(s).replace(',', '.');
      lines.push(String(idx++));
      lines.push(`${vttTime(t0g)} --> ${vttTime(t1g)}`);
      lines.push(text);
      lines.push('');
    });
  });
  return lines.join('\n');
}

/* burnInSubtitleCmd(srtPath, videoPath, outputPath) → ffmpeg command string
   Returns the ffmpeg command to hard-burn subtitles into the exported video. */
function burnInSubtitleCmd(srtPath, videoPath, outputPath) {
  const out = outputPath || videoPath.replace(/(\.[^.]+)$/, '_subtitled$1');
  return `ffmpeg -i "${videoPath}" -vf "subtitles='${srtPath}':force_style='FontName=Arial,FontSize=18,PrimaryColour=&Hffffff&,OutlineColour=&H000000&,BorderStyle=1,Outline=2'" -c:a copy "${out}"`;
}

/* subtitleStats(compiled) → { lineCount, totalWords, avgDuration, speakers }
   Quick stats for the subtitle export dialog. */
function subtitleStats(compiled) {
  if (!compiled || !compiled.scenes) return { lineCount:0, totalWords:0, avgDuration:0, speakers:[] };
  let lineCount=0, totalWords=0, totalDur=0;
  const speakerSet = new Set();
  compiled.scenes.forEach(S => {
    (S.subs||[]).forEach(sub => {
      lineCount++;
      totalWords += (sub.text||'').trim().split(/\s+/).filter(Boolean).length;
      totalDur += (sub.t1||sub.t0+1) - sub.t0;
      if (sub.who) speakerSet.add(sub.who);
    });
  });
  return { lineCount, totalWords, avgDuration: lineCount ? totalDur/lineCount : 0, speakers: [...speakerSet] };
}

/* ── V5.28  VOICE ACTING RECORDER ───────────────────────────────────────────
   Metadata helpers for per-line voice recording workflow.
   Actual capture uses the browser's MediaRecorder; these functions manage
   the recording session descriptor and sync logic.
─────────────────────────────────────────────────────────────────────────────*/

/* voiceLineDescriptors(compiled) → [{id,sceneId,who,text,t0,t1,duration,recorded}]
   Flat list of every dialogue line needing a voice recording. */
function voiceLineDescriptors(compiled) {
  if (!compiled || !compiled.scenes) return [];
  const lines = [];
  compiled.scenes.forEach(S => {
    (S.subs || []).forEach((sub, i) => {
      if (!sub.text || !sub.text.trim()) return;
      const t0 = S.T0 + sub.t0;
      const t1 = S.T0 + (sub.t1 || sub.t0 + 1);
      lines.push({
        id: `${S.id}_sub${i}`,
        sceneId: S.id,
        who: sub.who || 'narrator',
        text: sub.text.trim(),
        t0, t1,
        duration: Math.max(0.1, t1 - t0),
        recorded: false,
        audioUrl: null,
        take: 1
      });
    });
  });
  return lines;
}

/* voiceSessionState(descriptors, recordings) → { total, recorded, missing, byActor }
   recordings: { [lineId]: { url, duration, take } } from IndexedDB or memory */
function voiceSessionState(descriptors, recordings) {
  recordings = recordings || {};
  const byActor = {};
  let recorded = 0;
  descriptors.forEach(d => {
    const rec = recordings[d.id];
    const done = !!(rec && rec.url);
    if (done) recorded++;
    if (!byActor[d.who]) byActor[d.who] = { total: 0, recorded: 0, lines: [] };
    byActor[d.who].total++;
    if (done) byActor[d.who].recorded++;
    byActor[d.who].lines.push({ id: d.id, done, text: d.text });
  });
  return { total: descriptors.length, recorded, missing: descriptors.length - recorded, byActor };
}

/* voiceRecordingPrompt(line) → string   AI direction note for the actor */
function voiceRecordingPrompt(line) {
  const who = line.who || 'narrator';
  const dur = line.duration || 1;
  const pacing = dur < 1.5 ? 'punchy and quick' : dur > 4 ? 'measured, with pauses' : 'natural conversational';
  return `Recording direction for ${who}:\n"${line.text}"\n\nTarget duration: ${dur.toFixed(1)}s — aim for ${pacing} delivery.\nRecord 2–3 takes for best selection. Slate each take aloud before speaking.`;
}

/* voiceAutoSync(descriptors, recordings) → [{lineId,audioUrl,t0,t1,offset,stretch}]
   Computes per-line playback parameters to fit recordings into script timing. */
function voiceAutoSync(descriptors, recordings) {
  recordings = recordings || {};
  return descriptors.map(d => {
    const rec = recordings[d.id];
    if (!rec || !rec.url) return null;
    const recDur = rec.duration || d.duration;
    const targetDur = d.duration;
    const stretch = clamp(targetDur / Math.max(0.01, recDur), 0.5, 2.0);
    return { lineId: d.id, audioUrl: rec.url, t0: d.t0, t1: d.t1, offset: 0, stretch };
  }).filter(Boolean);
}

/* ── V5.29  LIP-SYNC AUTO-FIT ───────────────────────────────────────────────
   Analyses audio amplitude envelope to drive mouth shapes.
   In-browser: use Web Audio AnalyserNode; these helpers operate on the
   pre-computed amplitude array (Float32Array or plain array, normalised 0–1).
─────────────────────────────────────────────────────────────────────────────*/

const LIP_SYNC_SHAPES = ['closed','almost_closed','small_open','medium_open','wide_open','rounded'];

/* amplitudeToMouth(amp) → shape name   Simple 6-shape mapper */
function amplitudeToMouth(amp) {
  const a = clamp(amp, 0, 1);
  if (a < 0.05) return 'closed';
  if (a < 0.15) return 'almost_closed';
  if (a < 0.35) return 'small_open';
  if (a < 0.55) return 'medium_open';
  if (a < 0.80) return 'wide_open';
  return 'rounded';
}

/* envelopeToLipKeys(envelope, startT, fps) → [{t, shape, amp}]
   envelope: array of amplitude samples at the given fps, startT in seconds.
   Returns keyframes suitable for driving the mouth overlay. */
function envelopeToLipKeys(envelope, startT, fps) {
  fps = fps || 24;
  startT = startT || 0;
  if (!envelope || !envelope.length) return [];
  const keys = [];
  let lastShape = '';
  for (let i = 0; i < envelope.length; i++) {
    const amp = clamp(Number(envelope[i]) || 0, 0, 1);
    const shape = amplitudeToMouth(amp);
    const t = startT + i / fps;
    if (shape !== lastShape) {
      keys.push({ t, shape, amp });
      lastShape = shape;
    }
  }
  // Always close at the end
  if (keys.length && keys[keys.length-1].shape !== 'closed') {
    keys.push({ t: startT + envelope.length / fps, shape: 'closed', amp: 0 });
  }
  return keys;
}

/* lipSyncAutoFit(voiceSyncItems, envelopes) → [{lineId, lipKeys}]
   voiceSyncItems: output of voiceAutoSync
   envelopes: { [lineId]: Float32Array }  pre-computed amplitude envelopes */
function lipSyncAutoFit(voiceSyncItems, envelopes) {
  envelopes = envelopes || {};
  return voiceSyncItems.map(item => {
    const env = envelopes[item.lineId];
    const lipKeys = env ? envelopeToLipKeys(env, item.t0, 24) : [];
    return { lineId: item.lineId, lipKeys };
  });
}

/* lipSyncShapeAt(lipKeys, t) → { shape, amp }   interpolated mouth state */
function lipSyncShapeAt(lipKeys, t) {
  if (!lipKeys || !lipKeys.length) return { shape: 'closed', amp: 0 };
  const sorted = lipKeys.slice().sort((a,b) => a.t - b.t);
  if (t <= sorted[0].t) return { shape: sorted[0].shape, amp: sorted[0].amp };
  if (t >= sorted[sorted.length-1].t) return { shape: sorted[sorted.length-1].shape, amp: sorted[sorted.length-1].amp };
  for (let i = 0; i < sorted.length - 1; i++) {
    if (t >= sorted[i].t && t < sorted[i+1].t) {
      // Use the current keyframe shape (discrete mouth shapes don't interpolate smoothly)
      return { shape: sorted[i].shape, amp: sorted[i].amp };
    }
  }
  return { shape: 'closed', amp: 0 };
}

/* ── V5.30  MULTI-TRACK AUDIO MIXER ────────────────────────────────────────
   Descriptor-based mixer: volumes, ducking, per-channel export commands.
─────────────────────────────────────────────────────────────────────────────*/

const MIXER_CHANNELS = ['dialogue','bgm','sfx','ambient','voice_over'];
const MIXER_DEFAULTS = { dialogue:1.0, bgm:0.4, sfx:0.8, ambient:0.3, voice_over:1.0 };

/* mixerState(overrides) → { channels: { [name]: { volume, mute, solo } } }
   Merge user overrides with defaults. */
function mixerState(overrides) {
  overrides = overrides || {};
  const channels = {};
  MIXER_CHANNELS.forEach(ch => {
    channels[ch] = {
      volume: clamp(overrides[ch] !== undefined ? Number(overrides[ch]) : MIXER_DEFAULTS[ch], 0, 1),
      mute: !!(overrides[ch+'_mute']),
      solo: !!(overrides[ch+'_solo'])
    };
  });
  return { channels };
}

/* duckingGain(compiled, t, mixState) → { [channel]: effectiveGain }
   BGM ducks when dialogue is active; returns per-channel effective gain at t. */
function duckingGain(compiled, t, mixState) {
  mixState = mixState || mixerState();
  const chs = mixState.channels;
  const hasSolo = MIXER_CHANNELS.some(c => chs[c] && chs[c].solo);
  const dialogue = dialogueCueAt(compiled, t);
  const isDialogue = !!dialogue;
  const gain = {};
  MIXER_CHANNELS.forEach(ch => {
    const c = chs[ch];
    if (!c) { gain[ch] = 0; return; }
    if (c.mute) { gain[ch] = 0; return; }
    if (hasSolo && !c.solo) { gain[ch] = 0; return; }
    let v = c.volume;
    // Duck BGM and ambient during dialogue
    if ((ch === 'bgm' || ch === 'ambient') && isDialogue) v *= 0.25;
    gain[ch] = clamp(v, 0, 1);
  });
  return gain;
}

/* mixerExportCmd(tracks, outputPath) → string   ffmpeg amix command */
function mixerExportCmd(tracks, outputPath) {
  // tracks: [{file, channel, volume}]
  if (!tracks || !tracks.length) return '';
  const inputs = tracks.map(t => `-i "${t.file}"`).join(' ');
  const filters = tracks.map((t, i) => `[${i}:a]volume=${(t.volume||1).toFixed(2)}[a${i}]`).join(';');
  const mix = tracks.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${tracks.length}:duration=longest[aout]`;
  const out = outputPath || 'mixed_audio.webm';
  return `ffmpeg ${inputs} -filter_complex "${filters};${mix}" -map "[aout]" "${out}"`;
}

/* ── V5.31  SCENE COLOUR GRADING ────────────────────────────────────────────
   Per-scene LUT/tint/contrast parameters baked into the Canvas renderer.
─────────────────────────────────────────────────────────────────────────────*/

const GRADE_PRESETS = {
  neutral:    { tint:'#ffffff', tintStrength:0, brightness:1, contrast:1, saturation:1, vignette:0 },
  warm:       { tint:'#ff9955', tintStrength:0.18, brightness:1.05, contrast:1.05, saturation:1.1, vignette:0.15 },
  cool:       { tint:'#5588ff', tintStrength:0.15, brightness:0.98, contrast:1.08, saturation:0.9, vignette:0.1 },
  night:      { tint:'#2244aa', tintStrength:0.35, brightness:0.6, contrast:1.2, saturation:0.5, vignette:0.4 },
  golden:     { tint:'#ffcc44', tintStrength:0.25, brightness:1.1, contrast:1.1, saturation:1.3, vignette:0.2 },
  desaturated:{ tint:'#aaaaaa', tintStrength:0.1, brightness:1, contrast:1.15, saturation:0.2, vignette:0.05 },
  vivid:      { tint:'#ffffff', tintStrength:0, brightness:1.05, contrast:1.1, saturation:1.5, vignette:0 },
  dramatic:   { tint:'#110022', tintStrength:0.2, brightness:0.85, contrast:1.4, saturation:0.8, vignette:0.5 }
};

/* gradeAt(scene, t) → grade object   Interpolates grade keys or returns preset */
function gradeAt(scene, t) {
  if (!scene) return Object.assign({}, GRADE_PRESETS.neutral);
  const keys = scene.gradeKeys;
  const preset = scene.grade;
  if (!keys || !keys.length) {
    return Object.assign({}, GRADE_PRESETS[preset] || GRADE_PRESETS.neutral, scene.gradeOverride || {});
  }
  const sorted = keys.slice().sort((a,b) => a.t - b.t);
  if (t <= sorted[0].t) return Object.assign({}, GRADE_PRESETS.neutral, sorted[0].grade || {});
  if (t >= sorted[sorted.length-1].t) return Object.assign({}, GRADE_PRESETS.neutral, sorted[sorted.length-1].grade || {});
  for (let i = 0; i < sorted.length - 1; i++) {
    if (t >= sorted[i].t && t < sorted[i+1].t) {
      const u = (t - sorted[i].t) / Math.max(0.0001, sorted[i+1].t - sorted[i].t);
      const a = Object.assign({}, GRADE_PRESETS.neutral, sorted[i].grade || {});
      const b = Object.assign({}, GRADE_PRESETS.neutral, sorted[i+1].grade || {});
      return {
        tint: a.tint,
        tintStrength: lerp(a.tintStrength, b.tintStrength, u),
        brightness: lerp(a.brightness, b.brightness, u),
        contrast: lerp(a.contrast, b.contrast, u),
        saturation: lerp(a.saturation, b.saturation, u),
        vignette: lerp(a.vignette, b.vignette, u)
      };
    }
  }
  return Object.assign({}, GRADE_PRESETS.neutral);
}

/* gradeCanvasFilter(grade) → CSS filter string for canvas globalCompositeOperation trick */
function gradeCanvasFilter(grade) {
  const g = grade || GRADE_PRESETS.neutral;
  const brightness = clamp(g.brightness || 1, 0, 3);
  const contrast = clamp(g.contrast || 1, 0, 3);
  const saturate = clamp(g.saturation || 1, 0, 5);
  return `brightness(${brightness.toFixed(2)}) contrast(${contrast.toFixed(2)}) saturate(${saturate.toFixed(2)})`;
}

/* ── V5.32  CHARACTER ANIMATION BAKING ──────────────────────────────────────
   Compute sprite-sheet layout and per-frame pose data for a character's
   animation in a scene. Actual PNG rendering is done by the browser canvas.
─────────────────────────────────────────────────────────────────────────────*/

/* bakeSheetLayout(frameCount, frameW, frameH) → { cols, rows, sheetW, sheetH, frames }
   Optimal sprite-sheet dimensions for the given frames. */
function bakeSheetLayout(frameCount, frameW, frameH) {
  frameW = frameW || 128;
  frameH = frameH || 192;
  const cols = Math.ceil(Math.sqrt(frameCount));
  const rows = Math.ceil(frameCount / cols);
  return {
    cols, rows,
    sheetW: cols * frameW,
    sheetH: rows * frameH,
    frameW, frameH,
    frames: Array.from({ length: frameCount }, (_, i) => ({
      index: i,
      col: i % cols,
      row: Math.floor(i / cols),
      x: (i % cols) * frameW,
      y: Math.floor(i / cols) * frameH
    }))
  };
}

/* bakeAnimPlan(compiled, sceneId, charId, fps) → { layout, poseSamples }
   poseSamples: array of pose objects, one per frame, for rendering */
function bakeAnimPlan(compiled, sceneId, charId, fps) {
  fps = fps || 12; // bake at 12fps for sprite sheets
  if (!compiled || !compiled.scenes) return null;
  const scene = compiled.scenes.find(s => s.id === sceneId);
  if (!scene) return null;
  const duration = (scene.T1 || 0) - (scene.T0 || 0);
  const frameCount = Math.max(1, Math.round(duration * fps));
  const layout = bakeSheetLayout(frameCount, 128, 192);
  const poseSamples = [];
  for (let i = 0; i < frameCount; i++) {
    const t = (scene.T0 || 0) + i / fps;
    let actor = null;
    try { actor = actorAt(scene, t, charId); } catch(e) { /* char not in scene */ }
    poseSamples.push({ frame: i, t, pose: actor ? actor.pose : null, expression: actor ? actor.expression : 'neutral' });
  }
  return { sceneId, charId, fps, duration, frameCount, layout, poseSamples };
}

/* bakeSpriteCSS(layout, sheetUrl, frame) → CSS background-position string */
function bakeSpriteCSS(layout, sheetUrl, frame) {
  const f = layout.frames[frame] || layout.frames[0];
  return `background-image:url('${sheetUrl}');background-position:-${f.x}px -${f.y}px;background-size:${layout.sheetW}px ${layout.sheetH}px;width:${layout.frameW}px;height:${layout.frameH}px;`;
}

/* ── V5.33  CROWD / BACKGROUND CHARACTER SYSTEM ─────────────────────────────
   NPC silhouettes with idle cycles for filling crowd scenes.
─────────────────────────────────────────────────────────────────────────────*/

const CROWD_SILHOUETTE_TYPES = ['adult_m','adult_f','teen_m','teen_f','child','elder_m','elder_f'];
const CROWD_IDLE_CYCLES = {
  sway:    { period: 3.0, ampY: 2, ampX: 0 },
  breathe: { period: 2.5, ampY: 1, ampX: 0 },
  shift:   { period: 4.0, ampY: 0, ampX: 3 },
  nod:     { period: 2.0, ampY: 1, ampX: 0 },
  still:   { period: 0,   ampY: 0, ampX: 0 }
};

/* crowdLayout(config) → [{id, type, x, y, z, scale, cycle, cyclePhase, tint}]
   config: { count, spread, depth, types, seed } */
function crowdLayout(config) {
  config = config || {};
  const count = clamp(config.count || 8, 1, 64);
  const spread = config.spread || VW;
  const depth = config.depth || 1;
  const types = config.types || CROWD_SILHOUETTE_TYPES;
  const seed = config.seed || 42;
  const cycleNames = Object.keys(CROWD_IDLE_CYCLES);
  const npc = [];
  // Simple deterministic pseudo-random based on seed
  const rng = (i, s) => ((Math.sin(seed * 9301 + i * 49297 + s * 233) * 0.5 + 0.5));
  for (let i = 0; i < count; i++) {
    const z = rng(i, 0);
    const scale = lerp(0.5, 1.0, 1 - z * depth);
    npc.push({
      id: `npc_${i}`,
      type: types[Math.floor(rng(i, 1) * types.length)],
      x: rng(i, 2) * spread - spread / 2,
      y: 0,
      z: z,
      scale,
      cycle: cycleNames[Math.floor(rng(i, 3) * cycleNames.length)],
      cyclePhase: rng(i, 4) * Math.PI * 2,
      tint: null
    });
  }
  return npc.sort((a, b) => a.z - b.z); // back to front
}

/* crowdNpcOffset(npc, t) → { dx, dy }   Per-NPC idle offset at time t */
function crowdNpcOffset(npc, t) {
  const cyc = CROWD_IDLE_CYCLES[npc.cycle] || CROWD_IDLE_CYCLES.still;
  if (!cyc.period) return { dx: 0, dy: 0 };
  const phase = npc.cyclePhase || 0;
  const theta = (t / cyc.period) * Math.PI * 2 + phase;
  return {
    dx: Math.sin(theta) * cyc.ampX,
    dy: Math.sin(theta * 2) * cyc.ampY
  };
}

/* crowdPrompt(scene, style) → string   AI prompt for a crowd background image */
function crowdPrompt(scene, style) {
  const loc = (scene && scene.location) || 'city street';
  const st = style || 'anime';
  return `${st} style crowd of silhouetted background characters at ${loc}, diverse ages and builds, soft depth-of-field blur, desaturated muted tones so they don't compete with foreground characters, various idle poses, transparent or plain background behind them so they can be composited`;
}

/* ── V5.34  TITLE CARD & END CARD BUILDER ───────────────────────────────────
   Animated intro / outro card descriptors and Canvas draw plans.
─────────────────────────────────────────────────────────────────────────────*/

const TITLE_CARD_STYLES = ['fade_in','slide_up','iris_open','typewriter','zoom_in','glitch'];
const END_CARD_STYLES   = ['fade_out','slide_down','iris_close','roll_credits','zoom_out','dissolve'];

/* titleCardDescriptor(opts) → { type, duration, text, subtitle, style, colors, font, animPhases }
   opts: { text, subtitle, duration, style, bgColor, textColor, accentColor, font } */
function titleCardDescriptor(opts) {
  opts = opts || {};
  const style = opts.style || 'fade_in';
  const dur = clamp(opts.duration || 3, 1, 10);
  return {
    type: 'title',
    text: opts.text || 'Title',
    subtitle: opts.subtitle || '',
    style,
    duration: dur,
    bgColor: opts.bgColor || '#000000',
    textColor: opts.textColor || '#ffffff',
    accentColor: opts.accentColor || '#ffcc44',
    font: opts.font || 'bold 64px sans-serif',
    subtitleFont: opts.subtitleFont || '28px sans-serif',
    animPhases: _titleAnimPhases(style, dur)
  };
}

function _titleAnimPhases(style, dur) {
  if (style === 'typewriter') {
    return [
      { t: 0, alpha: 1, progress: 0 },
      { t: dur * 0.1, alpha: 1, progress: 0 },
      { t: dur * 0.7, alpha: 1, progress: 1 },
      { t: dur, alpha: 0, progress: 1 }
    ];
  }
  return [
    { t: 0, alpha: 0, progress: 0 },
    { t: dur * 0.3, alpha: 1, progress: 1 },
    { t: dur * 0.8, alpha: 1, progress: 1 },
    { t: dur, alpha: 0, progress: 0 }
  ];
}

/* titleCardStateAt(card, t) → { alpha, progress, textAlpha, subtitleAlpha }
   For use by the Canvas renderer to draw the title card at time t. */
function titleCardStateAt(card, t) {
  if (!card || !card.animPhases) return { alpha: 0, progress: 0, textAlpha: 0, subtitleAlpha: 0 };
  const phases = card.animPhases;
  const sorted = phases.slice().sort((a, b) => a.t - b.t);
  if (t <= sorted[0].t) return { alpha: sorted[0].alpha, progress: sorted[0].progress, textAlpha: sorted[0].alpha, subtitleAlpha: sorted[0].alpha * 0.8 };
  if (t >= sorted[sorted.length-1].t) return { alpha: 0, progress: sorted[sorted.length-1].progress, textAlpha: 0, subtitleAlpha: 0 };
  for (let i = 0; i < sorted.length - 1; i++) {
    if (t >= sorted[i].t && t < sorted[i+1].t) {
      const u = (t - sorted[i].t) / Math.max(0.0001, sorted[i+1].t - sorted[i].t);
      const alpha = lerp(sorted[i].alpha, sorted[i+1].alpha, u);
      const progress = lerp(sorted[i].progress, sorted[i+1].progress, u);
      return { alpha, progress, textAlpha: alpha, subtitleAlpha: alpha * 0.8 };
    }
  }
  return { alpha: 0, progress: 0, textAlpha: 0, subtitleAlpha: 0 };
}

/* endCardDescriptor(opts) → descriptor for end card / credits */
function endCardDescriptor(opts) {
  opts = opts || {};
  const style = opts.style || 'fade_out';
  const dur = clamp(opts.duration || 5, 2, 20);
  const credits = Array.isArray(opts.credits) ? opts.credits : [];
  return {
    type: 'end',
    text: opts.text || 'The End',
    style,
    duration: dur,
    bgColor: opts.bgColor || '#000000',
    textColor: opts.textColor || '#ffffff',
    accentColor: opts.accentColor || '#ffcc44',
    font: opts.font || 'bold 48px sans-serif',
    credits,
    animPhases: _titleAnimPhases(style === 'roll_credits' ? 'fade_in' : style, dur)
  };
}

/* creditsRollAt(endCard, t) → scrollY offset for credits roll */
function creditsRollAt(endCard, t) {
  if (!endCard || endCard.style !== 'roll_credits') return 0;
  const dur = endCard.duration || 5;
  const totalH = (endCard.credits || []).length * 36 + VH;
  return lerp(VH, -totalH, clamp(t / dur, 0, 1));
}

/* ── V5.35  FULL WEBM MERGE + AUDIO MIX ────────────────────────────────────
   Helpers for stitching chapter WebMs and mixing all audio tracks in-browser
   using MediaSource + AudioContext, and for generating the ffmpeg pipeline.
─────────────────────────────────────────────────────────────────────────────*/

/* webmMergePlan(chapters, audioTracks) → { videoInputs, audioInputs, ffmpegCmd }
   chapters: [{index, webmUrl, duration}]
   audioTracks: [{channel, file, volume, startT}] */
function webmMergePlan(chapters, audioTracks) {
  if (!chapters || !chapters.length) return { videoInputs: [], audioInputs: [], ffmpegCmd: '' };
  audioTracks = audioTracks || [];
  const videoInputs = chapters.map((c, i) => ({ index: i, url: c.webmUrl || c.url, duration: c.duration || 0 }));
  const audioInputs = audioTracks.map((a, i) => ({ index: i, channel: a.channel, file: a.file, volume: a.volume || 1, startT: a.startT || 0 }));

  // Build ffmpeg concat + amix command
  const vFiles = chapters.map(c => `-i "${c.webmUrl || c.url}"`).join(' ');
  const aFiles = audioTracks.map(a => `-i "${a.file}"`).join(' ');
  const nV = chapters.length;
  const concatFilter = Array.from({ length: nV }, (_, i) => `[${i}:v][${i}:a]`).join('') + `concat=n=${nV}:v=1:a=1[vout][aout0]`;

  let mixFilter = '';
  let ffmpegCmd = '';
  if (audioTracks.length) {
    const aIdx = audioTracks.map((a, i) => `[${nV + i}:a]volume=${(a.volume||1).toFixed(2)}[aa${i}]`).join(';');
    const aMix = audioTracks.map((_, i) => `[aa${i}]`).join('') + `[aout0]amix=inputs=${audioTracks.length + 1}:duration=first[aout]`;
    mixFilter = `;${aIdx};${aMix}`;
    ffmpegCmd = `ffmpeg ${vFiles} ${aFiles} -filter_complex "${concatFilter}${mixFilter}" -map "[vout]" -map "[aout]" -c:v libvpx-vp9 -crf 30 -b:v 0 -c:a libopus "final_export.webm"`;
  } else {
    ffmpegCmd = `ffmpeg ${vFiles} -filter_complex "${concatFilter}" -map "[vout]" -map "[aout0]" -c:v libvpx-vp9 -crf 30 -b:v 0 -c:a libopus "final_export.webm"`;
  }

  return { videoInputs, audioInputs, ffmpegCmd };
}

/* inBrowserMergePlan(chapters) → MediaSource concat sequence descriptor
   For use with MSE (Media Source Extensions) stitching logic in the app. */
function inBrowserMergePlan(chapters) {
  if (!chapters || !chapters.length) return { segments: [], totalDuration: 0 };
  let t = 0;
  const segments = chapters.map(c => {
    const dur = c.duration || 0;
    const seg = { chapterIndex: c.index, url: c.webmUrl || c.url, startT: t, duration: dur };
    t += dur;
    return seg;
  });
  return { segments, totalDuration: t };
}

/* exportReadinessCheck(compiled, chapters, voiceState) → { ready, issues[] }
   Gate check before triggering the final export merge. */
function exportReadinessCheck(compiled, chapters, voiceState) {
  const issues = [];
  if (!compiled || !compiled.scenes || !compiled.scenes.length) issues.push('No scenes compiled');
  if (!chapters || !chapters.length) issues.push('No chapters rendered');
  const unrendered = (chapters || []).filter(c => c.renderStatus !== 'done');
  if (unrendered.length) issues.push(`${unrendered.length} chapter(s) not yet rendered`);
  if (voiceState && voiceState.missing > 0) issues.push(`${voiceState.missing} voice line(s) not recorded`);
  return { ready: issues.length === 0, issues };
}

/* ── V5.36  PHONEME BANK SYNTHESIS ──────────────────────────────────────────
   Audio-puzzle system: a small bank of phoneme/diphone clips (one per voice)
   can speak any dialogue line by stitching atoms together.

   Phoneme set: ARPAbet (44 symbols), the same standard used by CMU Pronouncing
   Dictionary and the studio's existing visemeFor() / VISEME_MAP.

   Workflow:
     1. Record (or AI-generate) one clip per phoneme per character voice.
     2. Store clips in a bankMap: { [charId]: { [phoneme]: audioUrl } }
     3. Call textToPhonemes(text) → ARPAbet sequence
     4. Call stitchPlan(phonemes, bankMap[charId]) → timed clip list
     5. Play clips via Web Audio API with overlap crossfades for smooth speech
     6. bankCoverage() tells you which atoms are still missing
─────────────────────────────────────────────────────────────────────────────*/

/* PHONEME_BANK — the 44 ARPAbet phonemes with metadata
   Each entry: { symbol, type, example, viseme, duration, desc }
   duration: suggested clip length in ms for a natural isolated sound
   viseme:   mouth shape (links to existing VISEME_MAP) */
const PHONEME_BANK = [
  /* ── Vowels (15) ── */
  { symbol:'AA', type:'vowel',     example:'f[a]ther',    viseme:'aa',   duration:220, desc:'Open back unrounded' },
  { symbol:'AE', type:'vowel',     example:'c[a]t',       viseme:'aa',   duration:200, desc:'Near-open front unrounded' },
  { symbol:'AH', type:'vowel',     example:'b[u]t',       viseme:'aa',   duration:180, desc:'Mid central (schwa stressed)' },
  { symbol:'AO', type:'vowel',     example:'th[ou]ght',   viseme:'oh',   duration:220, desc:'Open-mid back rounded' },
  { symbol:'AW', type:'diphthong', example:'c[ow]',       viseme:'oh',   duration:280, desc:'Diphthong ow' },
  { symbol:'AY', type:'diphthong', example:'r[i]de',      viseme:'aa',   duration:280, desc:'Diphthong ay' },
  { symbol:'EH', type:'vowel',     example:'b[e]d',       viseme:'E',    duration:180, desc:'Open-mid front unrounded' },
  { symbol:'ER', type:'vowel',     example:'b[ir]d',      viseme:'E',    duration:220, desc:'R-colored mid central' },
  { symbol:'EY', type:'diphthong', example:'s[ay]',       viseme:'E',    duration:260, desc:'Diphthong ey' },
  { symbol:'IH', type:'vowel',     example:'b[i]t',       viseme:'I',    duration:160, desc:'Near-close front unrounded' },
  { symbol:'IY', type:'vowel',     example:'b[ea]t',      viseme:'I',    duration:200, desc:'Close front unrounded' },
  { symbol:'OW', type:'diphthong', example:'b[oa]t',      viseme:'oh',   duration:280, desc:'Diphthong ow' },
  { symbol:'OY', type:'diphthong', example:'b[oy]',       viseme:'oh',   duration:280, desc:'Diphthong oy' },
  { symbol:'UH', type:'vowel',     example:'b[oo]k',      viseme:'U',    duration:160, desc:'Near-close back rounded' },
  { symbol:'UW', type:'vowel',     example:'b[oo]t',      viseme:'U',    duration:200, desc:'Close back rounded' },
  /* ── Consonants — stops (6) ── */
  { symbol:'B',  type:'stop',      example:'[b]at',       viseme:'BMP',  duration:100, desc:'Voiced bilabial stop' },
  { symbol:'D',  type:'stop',      example:'[d]ig',       viseme:'dental',duration:100,desc:'Voiced alveolar stop' },
  { symbol:'G',  type:'stop',      example:'[g]ive',      viseme:'dental',duration:100,desc:'Voiced velar stop' },
  { symbol:'K',  type:'stop',      example:'[k]ite',      viseme:'dental',duration:100,desc:'Voiceless velar stop' },
  { symbol:'P',  type:'stop',      example:'[p]at',       viseme:'BMP',  duration:100, desc:'Voiceless bilabial stop' },
  { symbol:'T',  type:'stop',      example:'[t]op',       viseme:'dental',duration:100,desc:'Voiceless alveolar stop' },
  /* ── Consonants — fricatives (9) ── */
  { symbol:'CH', type:'affricate', example:'[ch]air',     viseme:'CH',   duration:160, desc:'Voiceless palato-alveolar affricate' },
  { symbol:'DH', type:'fricative', example:'[th]e',       viseme:'TH',   duration:120, desc:'Voiced dental fricative' },
  { symbol:'F',  type:'fricative', example:'[f]ish',      viseme:'FV',   duration:140, desc:'Voiceless labiodental fricative' },
  { symbol:'HH', type:'fricative', example:'[h]at',       viseme:'dental',duration:100,desc:'Voiceless glottal fricative' },
  { symbol:'JH', type:'affricate', example:'[j]oy',       viseme:'CH',   duration:160, desc:'Voiced palato-alveolar affricate' },
  { symbol:'S',  type:'fricative', example:'[s]at',       viseme:'dental',duration:140,desc:'Voiceless alveolar sibilant' },
  { symbol:'SH', type:'fricative', example:'[sh]e',       viseme:'CH',   duration:160, desc:'Voiceless palato-alveolar sibilant' },
  { symbol:'TH', type:'fricative', example:'[th]ink',     viseme:'TH',   duration:140, desc:'Voiceless dental fricative' },
  { symbol:'V',  type:'fricative', example:'[v]at',       viseme:'FV',   duration:140, desc:'Voiced labiodental fricative' },
  { symbol:'Z',  type:'fricative', example:'[z]oo',       viseme:'dental',duration:140,desc:'Voiced alveolar sibilant' },
  { symbol:'ZH', type:'fricative', example:'mea[s]ure',   viseme:'CH',   duration:140, desc:'Voiced palato-alveolar sibilant' },
  /* ── Consonants — nasals (3) ── */
  { symbol:'M',  type:'nasal',     example:'[m]at',       viseme:'BMP',  duration:120, desc:'Voiced bilabial nasal' },
  { symbol:'N',  type:'nasal',     example:'[n]at',       viseme:'dental',duration:120,desc:'Voiced alveolar nasal' },
  { symbol:'NG', type:'nasal',     example:'si[ng]',      viseme:'dental',duration:140,desc:'Voiced velar nasal' },
  /* ── Consonants — approximants / liquids (4) ── */
  { symbol:'L',  type:'liquid',    example:'[l]et',       viseme:'dental',duration:120,desc:'Voiced alveolar lateral' },
  { symbol:'R',  type:'liquid',    example:'[r]ed',       viseme:'dental',duration:120,desc:'Voiced alveolar approximant' },
  { symbol:'W',  type:'glide',     example:'[w]et',       viseme:'U',    duration:120, desc:'Voiced labio-velar approximant' },
  { symbol:'Y',  type:'glide',     example:'[y]et',       viseme:'I',    duration:100, desc:'Voiced palatal approximant' },
  /* ── Special ── */
  { symbol:'SIL',type:'silence',   example:'[pause]',     viseme:'rest', duration:200, desc:'Silence / breath pause' },
  { symbol:'BR', type:'breath',    example:'[breath]',    viseme:'rest', duration:300, desc:'Audible inhale between sentences' }
];

/* PHONEME_GROUPS — logical groupings for the recording session UI */
const PHONEME_GROUPS = {
  vowels:      PHONEME_BANK.filter(p => p.type === 'vowel'),
  diphthongs:  PHONEME_BANK.filter(p => p.type === 'diphthong'),
  stops:       PHONEME_BANK.filter(p => p.type === 'stop'),
  fricatives:  PHONEME_BANK.filter(p => p.type === 'fricative' || p.type === 'affricate'),
  nasals:      PHONEME_BANK.filter(p => p.type === 'nasal'),
  liquids:     PHONEME_BANK.filter(p => p.type === 'liquid' || p.type === 'glide'),
  special:     PHONEME_BANK.filter(p => p.type === 'silence' || p.type === 'breath')
};

/* CMU_DICT_MINI — small pronunciation dictionary for the most common English
   words (200 words covering ~65% of normal dialogue).
   Each entry: word (lowercase) → ARPAbet phoneme array.
   Full CUP Pronouncing Dictionary has 134,000 entries; this mini set handles
   common dialogue and falls back to grapheme-to-phoneme rules for the rest. */
const CMU_DICT_MINI = {
  'a':['AH'],'the':['DH','AH'],'and':['AE','N','D'],'is':['IH','Z'],
  'it':['IH','T'],'in':['IH','N'],'to':['T','UW'],'of':['AH','V'],
  'i':['AY'],'you':['Y','UW'],'we':['W','IY'],'he':['HH','IY'],
  'she':['SH','IY'],'they':['DH','EY'],'be':['B','IY'],'have':['HH','AE','V'],
  'do':['D','UW'],'not':['N','AA','T'],"don't":['D','OW','N','T'],
  'that':['DH','AE','T'],'this':['DH','IH','S'],'with':['W','IH','DH'],
  'for':['F','AO','R'],'on':['AA','N'],'are':['AA','R'],'at':['AE','T'],
  'was':['W','AH','Z'],'but':['B','AH','T'],'be':['B','IY'],
  'from':['F','R','AH','M'],'or':['AO','R'],'an':['AE','N'],
  'will':['W','IH','L'],'all':['AO','L'],'would':['W','UH','D'],
  'there':['DH','EH','R'],'their':['DH','EH','R'],'what':['W','AH','T'],
  'so':['S','OW'],'if':['IH','F'],'about':['AH','B','AW','T'],
  'up':['AH','P'],'out':['AW','T'],'who':['HH','UW'],'get':['G','EH','T'],
  'which':['W','IH','CH'],'go':['G','OW'],'me':['M','IY'],
  'when':['W','EH','N'],'make':['M','EY','K'],'can':['K','AE','N'],
  'like':['L','AY','K'],'time':['T','AY','M'],'no':['N','OW'],
  'just':['JH','AH','S','T'],'him':['HH','IH','M'],'know':['N','OW'],
  'take':['T','EY','K'],'people':['P','IY','P','AH','L'],
  'into':['IH','N','T','UW'],'year':['Y','IH','R'],'your':['Y','AO','R'],
  'good':['G','UH','D'],'some':['S','AH','M'],'could':['K','UH','D'],
  'them':['DH','EH','M'],'see':['S','IY'],'other':['AH','DH','ER'],
  'than':['DH','AE','N'],'then':['DH','EH','N'],'now':['N','AW'],
  'look':['L','UH','K'],'only':['OW','N','L','IY'],'come':['K','AH','M'],
  'its':['IH','T','S'],'over':['OW','V','ER'],'think':['TH','IH','NG','K'],
  'also':['AO','L','S','OW'],'back':['B','AE','K'],'after':['AE','F','T','ER'],
  'use':['Y','UW','Z'],'two':['T','UW'],'how':['HH','AW'],
  'our':['AW','ER'],'work':['W','ER','K'],'first':['F','ER','S','T'],
  'well':['W','EH','L'],'way':['W','EY'],'even':['IY','V','AH','N'],
  'new':['N','UW'],'want':['W','AA','N','T'],'because':['B','IH','K','AO','Z'],
  'any':['EH','N','IY'],'these':['DH','IY','Z'],'give':['G','IH','V'],
  'day':['D','EY'],'most':['M','OW','S','T'],'us':['AH','S'],
  'great':['G','R','EY','T'],'between':['B','IH','T','W','IY','N'],
  'need':['N','IY','D'],'large':['L','AA','R','JH'],'often':['AO','F','AH','N'],
  'hand':['HH','AE','N','D'],'high':['HH','AY'],'place':['P','L','EY','S'],
  'hold':['HH','OW','L','D'],'yes':['Y','EH','S'],'am':['AE','M'],
  'very':['V','EH','R','IY'],'my':['M','AY'],'here':['HH','IH','R'],
  'never':['N','EH','V','ER'],'always':['AO','L','W','EY','Z'],
  'right':['R','AY','T'],'please':['P','L','IY','Z'],'thank':['TH','AE','NG','K'],
  'sorry':['S','AO','R','IY'],'help':['HH','EH','L','P'],
  'wait':['W','EY','T'],'stop':['S','T','AA','P'],'run':['R','AH','N'],
  'love':['L','AH','V'],'friend':['F','R','EH','N','D'],
  'really':['R','IY','L','IY'],'too':['T','UW'],'been':['B','IH','N'],
  'long':['L','AO','NG'],'down':['D','AW','N'],'night':['N','AY','T'],
  'find':['F','AY','N','D'],'change':['CH','EY','N','JH'],
  'off':['AO','F'],'show':['SH','OW'],'again':['AH','G','EH','N'],
  'try':['T','R','AY'],'tell':['T','EH','L'],'let':['L','EH','T'],
  'why':['W','AY'],'every':['EH','V','R','IY'],'home':['HH','OW','M'],
  'old':['OW','L','D'],'big':['B','IH','G'],'must':['M','AH','S','T'],
  'thing':['TH','IH','NG'],'same':['S','EY','M'],'far':['F','AA','R'],
  'move':['M','UW','V'],'world':['W','ER','L','D'],'still':['S','T','IH','L'],
  'own':['OW','N'],'turn':['T','ER','N'],'put':['P','UH','T'],
  'end':['EH','N','D'],'does':['D','AH','Z'],'another':['AH','N','AH','DH','ER'],
  'much':['M','AH','CH'],'before':['B','IH','F','AO','R'],
  'mean':['M','IY','N'],'keep':['K','IY','P'],'child':['CH','AY','L','D'],
  'open':['OW','P','AH','N'],'seem':['S','IY','M'],'together':['T','AH','G','EH','DH','ER'],
  'next':['N','EH','K','S','T'],'white':['W','AY','T'],'late':['L','EY','T'],
  'city':['S','IH','T','IY'],'below':['B','IH','L','OW'],
  'around':['AH','R','AW','N','D'],'name':['N','EY','M'],
  'light':['L','AY','T'],'face':['F','EY','S'],'set':['S','EH','T'],
  'stand':['S','T','AE','N','D'],'let':['L','EH','T']
};

/* _g2pRules — Grapheme-to-Phoneme fallback rules (English).
   Applied left-to-right as regex substitutions when a word isn't in CMU_DICT_MINI.
   Returns an ARPAbet array (approximate — good enough for stitching demos). */
const _G2P_RULES = [
  [/tion$/,  ['SH','AH','N']],  [/sion$/,  ['ZH','AH','N']],
  [/ing$/,   ['IH','NG']],      [/ed$/,    ['D']],
  [/er$/,    ['ER']],           [/est$/,   ['AH','S','T']],
  [/ness$/,  ['N','AH','S']],   [/ment$/,  ['M','AH','N','T']],
  [/ly$/,    ['L','IY']],       [/ful$/,   ['F','AH','L']],
  [/less$/,  ['L','AH','S']],   [/able$/,  ['AH','B','AH','L']],
  [/ible$/,  ['AH','B','AH','L']],[/ical$/,['IH','K','AH','L']],
  [/ous$/,   ['AH','S']],       [/ive$/,   ['IH','V']],
  [/ise$|ize$/,['AY','Z']],     [/ise$/,  ['AY','Z']],
  [/ate$/,   ['EY','T']],       [/ure$/,   ['Y','UH','R']],
  [/tion/,   ['SH','AH','N']],
];

/* _charToPhoneme — single-letter approximate ARPAbet for G2P fallback */
const _CHAR_MAP = {
  a:'AE',b:'B',c:'K',d:'D',e:'EH',f:'F',g:'G',h:'HH',i:'IH',j:'JH',
  k:'K',l:'L',m:'M',n:'N',o:'AO',p:'P',q:'K',r:'R',s:'S',t:'T',
  u:'AH',v:'V',w:'W',x:'K',y:'Y',z:'Z'
};

/* textToPhonemes(text) → [{word, phonemes:[]}]
   Converts a dialogue string to per-word ARPAbet sequences.
   Uses CMU_DICT_MINI for known words; falls back to G2P rules + char map. */
function textToPhonemes(text) {
  if (!text || !text.trim()) return [];
  // Tokenise: strip punctuation, lowercase, split on whitespace
  const words = text.toLowerCase()
    .replace(/[^a-z'\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return words.map(raw => {
    const word = raw.replace(/^'+|'+$/g, ''); // strip surrounding apostrophes
    if (!word) return null;

    // 1. CMU dictionary lookup
    if (CMU_DICT_MINI[word]) {
      return { word, phonemes: CMU_DICT_MINI[word].slice(), source: 'dict' };
    }

    // 2. G2P suffix rules — strip suffix, convert remainder, append suffix phonemes
    let phonemes = null;
    for (const [pat, sfxPhones] of _G2P_RULES) {
      if (pat.test(word)) {
        const stem = word.replace(pat, '');
        const stemPhones = stem ? _simpleG2P(stem) : [];
        phonemes = [...stemPhones, ...sfxPhones];
        break;
      }
    }

    // 3. Pure character map fallback
    if (!phonemes) phonemes = _simpleG2P(word);

    return { word, phonemes, source: 'g2p' };
  }).filter(Boolean);
}

/* _simpleG2P(word) — character-by-character ARPAbet approximation */
function _simpleG2P(word) {
  const phones = [];
  let i = 0;
  while (i < word.length) {
    const two = word.slice(i, i+2);
    // Digraphs first
    if (two === 'sh') { phones.push('SH'); i+=2; continue; }
    if (two === 'ch') { phones.push('CH'); i+=2; continue; }
    if (two === 'th') { phones.push('TH'); i+=2; continue; }
    if (two === 'ng') { phones.push('NG'); i+=2; continue; }
    if (two === 'wh') { phones.push('W');  i+=2; continue; }
    if (two === 'ph') { phones.push('F');  i+=2; continue; }
    if (two === 'ck') { phones.push('K');  i+=2; continue; }
    if (two === 'qu') { phones.push('K','W'); i+=2; continue; }
    if (two === 'ee') { phones.push('IY'); i+=2; continue; }
    if (two === 'ea') { phones.push('IY'); i+=2; continue; }
    if (two === 'oa') { phones.push('OW'); i+=2; continue; }
    if (two === 'oo') { phones.push('UW'); i+=2; continue; }
    if (two === 'ou') { phones.push('AW'); i+=2; continue; }
    if (two === 'ow') { phones.push('OW'); i+=2; continue; }
    if (two === 'oi') { phones.push('OY'); i+=2; continue; }
    if (two === 'ai') { phones.push('EY'); i+=2; continue; }
    if (two === 'ay') { phones.push('EY'); i+=2; continue; }
    if (two === 'ie') { phones.push('IY'); i+=2; continue; }
    if (two === 'ue') { phones.push('UW'); i+=2; continue; }
    // Single char
    const c = word[i];
    // Final-e rule: 'e' at end of word (len>2) → silent
    if (c === 'e' && i === word.length-1 && word.length > 2) { i++; continue; }
    const p = _CHAR_MAP[c];
    if (p) phones.push(p);
    i++;
  }
  return phones.length ? phones : ['SIL'];
}

/* syllabify(phonemes) → [[phoneme, ...], ...]
   Groups an ARPAbet sequence into rough syllable clusters.
   Each syllable contains exactly one vowel nucleus (or diphthong). */
function syllabify(phonemes) {
  if (!phonemes || !phonemes.length) return [];
  const VOWELS = new Set(['AA','AE','AH','AO','AW','AY','EH','ER','EY','IH','IY','OW','OY','UH','UW']);
  const syllables = [];
  let current = [];
  for (let i = 0; i < phonemes.length; i++) {
    const p = phonemes[i];
    current.push(p);
    if (VOWELS.has(p)) {
      // Grab trailing consonants up to (but not including) the next vowel
      let j = i + 1;
      while (j < phonemes.length && !VOWELS.has(phonemes[j]) && j < i + 3) {
        current.push(phonemes[j]);
        j++;
      }
      syllables.push(current);
      current = [];
      i = j - 1;
    }
  }
  if (current.length) {
    if (syllables.length) syllables[syllables.length-1].push(...current);
    else syllables.push(current);
  }
  return syllables;
}

/* phonemeBankPrompts(charName, voiceStyle, opts) → { recording: [], tts: [] }
   Returns prompts / instructions for recording each phoneme atom for a character.
   recording: verbal cue cards for a voice actor
   tts: text strings to feed a TTS engine (like Google TTS / ElevenLabs)
   opts: { group } — optional PHONEME_GROUPS key to limit output */
function phonemeBankPrompts(charName, voiceStyle, opts) {
  charName = charName || 'Character';
  voiceStyle = voiceStyle || 'natural';
  const group = (opts && opts.group) ? PHONEME_GROUPS[opts.group] : PHONEME_BANK;
  const recording = group.map(p => ({
    phoneme: p.symbol,
    type: p.type,
    cue: `Say "${p.example}" and isolate just the [${p.symbol}] sound. Hold it for ${p.duration}ms. ${p.desc}.`,
    carrier: `"Say [${p.symbol}] as in ${p.example}"`,
    duration: p.duration
  }));
  const tts = group.map(p => ({
    phoneme: p.symbol,
    text: p.example,          // feed this word to TTS, then trim to the phoneme
    arpa: `{${p.symbol}}`,    // ARPAbet notation for TTS engines that accept it
    duration: p.duration
  }));
  return {
    charName, voiceStyle,
    totalPhonemes: group.length,
    estimatedRecordingMinutes: Math.ceil(group.length * 0.5),
    recording, tts,
    sessionNote: `Record each phoneme in isolation, in a neutral carrier context. Keep ${voiceStyle} voice consistent throughout. These ${group.length} atoms will power all of ${charName}'s dialogue in the film.`
  };
}

/* stitchPlan(wordPhonemes, bankMap, opts) → [{phoneme, clipUrl, startT, dur, overlapNext}]
   wordPhonemes: output of textToPhonemes()
   bankMap: { [phoneme]: audioUrl }   — the character's recorded atom set
   opts: { overlapMs, pauseBetweenWords, speed }
   Returns a timed sequence of clips ready for Web Audio stitching.
   Missing phonemes are flagged with clipUrl=null and isMissing=true. */
function stitchPlan(wordPhonemes, bankMap, opts) {
  bankMap = bankMap || {};
  opts = opts || {};
  const overlapMs  = clamp(opts.overlapMs  || 20,   0, 100);  // crossfade ms
  const wordPauseMs= clamp(opts.pauseBetweenWords || 60, 0, 400);
  const speed      = clamp(opts.speed || 1, 0.5, 2);

  const clips = [];
  let cursor = 0; // ms

  wordPhonemes.forEach((entry, wi) => {
    const phones = entry.phonemes || [];
    phones.forEach((ph, pi) => {
      const def = PHONEME_BANK.find(x => x.symbol === ph);
      const dur = Math.round(((def ? def.duration : 150) / speed));
      const url = bankMap[ph] || null;
      const isLast = pi === phones.length - 1;
      clips.push({
        phoneme: ph,
        word: entry.word,
        clipUrl: url,
        isMissing: !url,
        startT: cursor / 1000,     // seconds
        dur: dur / 1000,           // seconds
        overlapNext: isLast ? 0 : overlapMs / 1000
      });
      cursor += dur - (isLast ? 0 : overlapMs);
    });
    // Inter-word pause
    if (wi < wordPhonemes.length - 1) {
      clips.push({
        phoneme: 'SIL', word: entry.word,
        clipUrl: bankMap['SIL'] || null,
        isMissing: !bankMap['SIL'],
        startT: cursor / 1000,
        dur: wordPauseMs / 1000,
        overlapNext: 0,
        isPause: true
      });
      cursor += wordPauseMs;
    }
  });

  return clips;
}

/* stitchDuration(stitchClips) → total duration in seconds */
function stitchDuration(stitchClips) {
  if (!stitchClips || !stitchClips.length) return 0;
  const last = stitchClips[stitchClips.length - 1];
  return last.startT + last.dur;
}

/* bankCoverage(bankMap) → { total, recorded, missing, pct, missingList, groupSummary }
   Analyses which phonemes in the bank have clips recorded. */
function bankCoverage(bankMap) {
  bankMap = bankMap || {};
  const total = PHONEME_BANK.length;
  const recorded = PHONEME_BANK.filter(p => !!bankMap[p.symbol]).length;
  const missingList = PHONEME_BANK.filter(p => !bankMap[p.symbol]).map(p => p.symbol);
  const groupSummary = {};
  Object.entries(PHONEME_GROUPS).forEach(([grp, phones]) => {
    const done = phones.filter(p => !!bankMap[p.symbol]).length;
    groupSummary[grp] = { total: phones.length, recorded: done, missing: phones.length - done };
  });
  return {
    total, recorded,
    missing: total - recorded,
    pct: Math.round((recorded / total) * 100),
    missingList,
    groupSummary,
    isComplete: recorded === total
  };
}

/* phonemeVariants(phoneme, bankMap) → { standard, variants[] }
   For a given phoneme, returns the standard clip plus any variant takes stored
   in bankMap under "[PHONEME]_v2", "[PHONEME]_v3" etc.
   Useful for randomly selecting a take to add natural variation. */
function phonemeVariants(phoneme, bankMap) {
  bankMap = bankMap || {};
  const standard = bankMap[phoneme] || null;
  const variants = [];
  for (let i = 2; i <= 5; i++) {
    const url = bankMap[`${phoneme}_v${i}`];
    if (url) variants.push({ take: i, url });
  }
  return { phoneme, standard, variants, totalTakes: 1 + variants.length };
}

const API = { VW, VH, SAMPLE, compile, actorAt, charYawAt, expressionAt, viewFor, overlayFitFor, overlaySlots, FACE_OVERLAY_MOUTH_NAMES, FACE_OVERLAY_EYE_NAMES, DEFAULT_FIT, phonemeAt, lipSyncKeys, visemeFor, VISEME_MAP, storyboardPanels, turnaroundPanels, turnaroundPrompt, TURNAROUND_VIEWS, camAt, cameraAt, lightAt, sceneAt, mouthAt, blinkAmt, aiPrompt, BUILTIN_SFX, POSE_PRESETS, samplePoseKeys, clamp, lerp, LIGHT_PRESETS,
  /* V5.15 */ buildExportManifest,
  /* V5.16 */ walkCycleFrame,
  /* V5.17 */ parallaxOffset, parallaxLayers,
  /* V5.18 */ transitionAlpha, transitionPhase,
  /* V5.19 */ audioSyncCues, dialogueCueAt,
  /* V5.20 */ generateScriptPrompt, parseScriptJSON,
  /* V5.21 */ assetPrompts,
  /* V5.22 */ propAt, propZOrder,
  /* V5.23 */ EXPRESSION_NAMES, EXPRESSION_GRID, expressionCell, mapEmotionToExpression,
  /* V5.24 */ slicePanorama, panoramaPrompt,
  /* V5.25 */ timelineBlocks, snapToGrid,
  /* V5.26 */ chapterList, episodeManifest,
  /* V5.27 */ buildSRT, buildVTT, burnInSubtitleCmd, subtitleStats,
  /* V5.28 */ voiceLineDescriptors, voiceSessionState, voiceRecordingPrompt, voiceAutoSync,
  /* V5.29 */ LIP_SYNC_SHAPES, amplitudeToMouth, envelopeToLipKeys, lipSyncAutoFit, lipSyncShapeAt,
  /* V5.30 */ MIXER_CHANNELS, MIXER_DEFAULTS, mixerState, duckingGain, mixerExportCmd,
  /* V5.31 */ GRADE_PRESETS, gradeAt, gradeCanvasFilter,
  /* V5.32 */ bakeSheetLayout, bakeAnimPlan, bakeSpriteCSS,
  /* V5.33 */ CROWD_SILHOUETTE_TYPES, CROWD_IDLE_CYCLES, crowdLayout, crowdNpcOffset, crowdPrompt,
  /* V5.34 */ TITLE_CARD_STYLES, END_CARD_STYLES, titleCardDescriptor, titleCardStateAt, endCardDescriptor, creditsRollAt,
  /* V5.35 */ webmMergePlan, inBrowserMergePlan, exportReadinessCheck,
  /* V5.36 */ PHONEME_BANK, PHONEME_GROUPS, CMU_DICT_MINI, textToPhonemes, syllabify,
              phonemeBankPrompts, stitchPlan, bankCoverage, stitchDuration, phonemeVariants
};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Studio = API;
})(typeof self !== 'undefined' ? self : this);
