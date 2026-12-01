/* AI Anime Studio V5.2 — reusable sprite-skeleton renderer and keyframe interpolation. */
(function(root){'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const RAD=Math.PI/180;
const SLOTS=['head','torso','leftUpperArm','leftForearm','leftHand','rightUpperArm','rightForearm','rightHand','leftThigh','leftShin','leftFoot','rightThigh','rightShin','rightFoot'];
function point(a,len,deg){const r=deg*RAD;return[a[0]+Math.sin(r)*len,a[1]+Math.cos(r)*len]}
function solve(p,w=640,h=420){
 const hip=[w*.5,h*.57], torso=p.spine+p.hip;
 const chest=point(hip,86,180-torso), neck=point(chest,25,180-torso-p.neck), head=point(neck,31,180-torso-p.neck);
 const shoulders={left:[chest[0]-26,chest[1]+6],right:[chest[0]+26,chest[1]+6]};
 function arm(side){const pre=side==='left'?'left':'right',sgn=side==='left'?-1:1,sh=shoulders[side],upperAngle=p[pre+'Shoulder']+sgn*75-torso,e=point(sh,59,upperAngle),foreAngle=upperAngle+(side==='left'?1:-1)*p[pre+'Elbow'],w=point(e,52,foreAngle),handAngle=foreAngle+p[pre+'Wrist'],hand=point(w,22,handAngle);return{shoulder:sh,elbow:e,wrist:w,hand,upperAngle,foreAngle,handAngle}}
 function leg(side){const pre=side==='left'?'left':'right',sgn=side==='left'?-1:1,root=[hip[0]+sgn*14,hip[1]],upperAngle=p[pre+'Hip']+sgn*8,k=point(root,70,upperAngle),lowerAngle=upperAngle+p[pre+'Knee'],a=point(k,66,lowerAngle),footAngle=lowerAngle+p[pre+'Ankle'],foot=point(a,28,footAngle);return{hip:root,knee:k,ankle:a,foot,upperAngle,lowerAngle,footAngle}}
 return{hip,chest,neck,head,leftArm:arm('left'),rightArm:arm('right'),leftLeg:leg('left'),rightLeg:leg('right'),torsoAngle:torso};
}
function drawImageAlong(ctx,img,a,b,thickness,vertical=true){if(!img||!img.complete||!img.naturalWidth)return;const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),ang=Math.atan2(dx,dy);ctx.save();ctx.translate((a[0]+b[0])/2,(a[1]+b[1])/2);ctx.rotate(ang);ctx.drawImage(img,-thickness/2,-len/2,thickness,len);ctx.restore()}
function drawCentered(ctx,img,x,y,w,h,angle=0){if(!img||!img.complete||!img.naturalWidth)return;ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.drawImage(img,-w/2,-h/2,w,h);ctx.restore()}
function render(canvas,pose,images,opts={}){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#0b1220';ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#1e293b';ctx.lineWidth=1;for(let x=0;x<w;x+=32){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}for(let y=0;y<h;y+=32){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
 const P=solve(pose,w,h),im=images||{},has=Object.values(im).some(Boolean);const scale=opts.scale||1;
 ctx.save();ctx.translate(w*.5*(1-scale),h*.5*(1-scale));ctx.scale(scale,scale);
 if(has){
  // Back limbs first, then torso/head, then front limbs. Sprite PNGs should be isolated cutouts with transparent backgrounds.
  drawImageAlong(ctx,im.rightThigh,P.rightLeg.hip,P.rightLeg.knee,42);drawImageAlong(ctx,im.rightShin,P.rightLeg.knee,P.rightLeg.ankle,32);drawImageAlong(ctx,im.rightFoot,P.rightLeg.ankle,P.rightLeg.foot,38);
  drawImageAlong(ctx,im.leftThigh,P.leftLeg.hip,P.leftLeg.knee,42);drawImageAlong(ctx,im.leftShin,P.leftLeg.knee,P.leftLeg.ankle,32);drawImageAlong(ctx,im.leftFoot,P.leftLeg.ankle,P.leftLeg.foot,38);
  drawImageAlong(ctx,im.rightUpperArm,P.rightArm.shoulder,P.rightArm.elbow,30);drawImageAlong(ctx,im.rightForearm,P.rightArm.elbow,P.rightArm.wrist,25);drawImageAlong(ctx,im.rightHand,P.rightArm.wrist,P.rightArm.hand,25);
  drawCentered(ctx,im.torso,(P.hip[0]+P.chest[0])/2,(P.hip[1]+P.chest[1])/2,92,112,P.torsoAngle*RAD);
  drawCentered(ctx,im.head,P.head[0],P.head[1],68,76,(pose.neck+pose.spine+pose.hip)*RAD);
  drawImageAlong(ctx,im.leftUpperArm,P.leftArm.shoulder,P.leftArm.elbow,30);drawImageAlong(ctx,im.leftForearm,P.leftArm.elbow,P.leftArm.wrist,25);drawImageAlong(ctx,im.leftHand,P.leftArm.wrist,P.leftArm.hand,25);
 }else{
  ctx.strokeStyle='#93c5fd';ctx.lineWidth=16;ctx.lineCap='round';const chains=[[P.leftLeg.hip,P.leftLeg.knee,P.leftLeg.ankle,P.leftLeg.foot],[P.rightLeg.hip,P.rightLeg.knee,P.rightLeg.ankle,P.rightLeg.foot],[P.hip,P.chest,P.neck,P.head],[P.leftArm.shoulder,P.leftArm.elbow,P.leftArm.wrist,P.leftArm.hand],[P.rightArm.shoulder,P.rightArm.elbow,P.rightArm.wrist,P.rightArm.hand]];chains.forEach(ch=>{ctx.beginPath();ch.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.stroke()});ctx.fillStyle='#f8fafc';[P.hip,P.chest,P.neck,P.head,P.leftArm.elbow,P.leftArm.wrist,P.rightArm.elbow,P.rightArm.wrist,P.leftLeg.knee,P.leftLeg.ankle,P.rightLeg.knee,P.rightLeg.ankle].forEach(v=>{ctx.beginPath();ctx.arc(v[0],v[1],7,0,Math.PI*2);ctx.fill()});
 }
 ctx.restore();ctx.fillStyle='#cbd5e1';ctx.font='12px system-ui';ctx.fillText(has?'Sprite-skin preview · uploaded cutouts':'Skeleton guide · upload transparent PNG cutouts to skin the rig',12,20);return P;
}
function interpolate(a,b,t){const out={};for(const k of Object.keys(a))out[k]=Number(a[k]||0)+(Number(b[k]||0)-Number(a[k]||0))*t;return out}
function sampleKeyframes(keys,t){if(!keys.length)return null;const sorted=[...keys].sort((a,b)=>a.t-b.t);if(t<=sorted[0].t)return {...sorted[0].pose};if(t>=sorted[sorted.length-1].t)return {...sorted[sorted.length-1].pose};for(let i=0;i<sorted.length-1;i++){const a=sorted[i],b=sorted[i+1];if(t>=a.t&&t<=b.t)return interpolate(a.pose,b.pose,(t-a.t)/Math.max(.0001,b.t-a.t))}return {...sorted[0].pose}}
root.SkeletonRigEngine={SLOTS,solve,render,sampleKeyframes};
})(typeof self!=='undefined'?self:this);
