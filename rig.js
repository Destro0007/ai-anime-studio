/* AI Anime Studio V5 - reusable 2D character rig helpers.
   Angle views are image swaps, not synthetic 3D geometry. */
(function(root){
'use strict';
const GESTURES=['open','fist','point','grab','hold','wave','palm-up'];
const ANGLES=['front','threeQuarter','side','back'];
const PARTS=['head','torso','upperArm','forearm','hand','thigh','shin','foot'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function defaults(name){
 return {name:name||'Character',height:300,facing:'right',views:{
  front:{head:'',body:'',hands:{}},threeQuarter:{head:'',body:'',hands:{}},
  side:{head:'',body:'',hands:{}},back:{head:'',body:'',hands:{}}
 },parts:{head:'',torso:'',upperArm:'',forearm:'',hand:'',thigh:'',shin:'',foot:''},
 gestures:Object.fromEntries(GESTURES.map(g=>[g,''])),
 grip:{x:.5,y:.5}, pivot:{shoulderX:.62,shoulderY:.28,elbowX:.7,elbowY:.55,wristX:.72,wristY:.78},
 notes:'Keep costume, proportions, line weight, lighting and colors identical in every view.'};
}
function viewFor(yaw){
 const a=Math.abs((((yaw+180)%360)+360)%360-180);
 if(a<22.5)return 'front'; if(a<67.5)return 'threeQuarter';
 if(a<112.5)return 'side'; if(a<157.5)return 'threeQuarter'; return 'back';
}
function prompt(rig,kind,story){
 const base=`Create a clean anime production asset for ${rig.name}. Match the established character design exactly: same face, hairstyle, costume, proportions, palette, line weight and lighting. Transparent background, full subject visible, neutral studio pose, no text, no watermark.`;
 const suffix={
  turnaround:'Turnaround reference sheet with four separate consistent views: front, three-quarter, side profile, and back. Keep scale and alignment identical.',
  hands:'A hand-gesture reference sheet with seven clearly separated hands: open, fist, pointing, grabbing, holding, waving, and palm-up. Same character sleeve, same hand anatomy and style.',
  pieces:'Character cutout parts for 2D puppet animation: head, torso, upper arms, forearms, hands, thighs, shins and feet. Each piece isolated, clean overlap at joints, consistent scale, transparent background.',
  background:'Layered anime background plate split into far, middle, ground and foreground layers. Compose for horizontal parallax and leave clear staging space for actors.',
  background360:'A complete seamless 360-degree spherical environment panorama in exact 2:1 equirectangular projection (4096x2048). Show the full room/location in every horizontal direction and from zenith to nadir. No characters, no camera, no text, no watermark, level horizon, seamless left/right edge, coherent architecture and lighting. This must be an equirectangular environment map, not a normal perspective illustration.',
  prop:'Single reusable anime prop, clean silhouette, transparent background, include a clear grip point suitable for a hand to hold it.'
 }[kind]||'Single production-ready anime asset.';
 return base+' '+suffix+(story?'\nStory context: '+story:'');
}
function drawPreview(canvas,rig,pose){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);
 c.fillStyle='#111827';c.fillRect(0,0,w,h);c.strokeStyle='#334155';c.lineWidth=1;
 for(let x=0;x<w;x+=40){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}
 for(let y=0;y<h;y+=40){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
 const cx=w*.5,ground=h*.82,sc=Math.min(w/500,h/420),g=pose&&pose.gesture||'open',ang=pose&&pose.angle||'side',turn=pose&&pose.turn||0;
 c.save();c.translate(cx,ground);c.scale(sc,sc);
 c.strokeStyle='#e2e8f0';c.fillStyle='#94a3b8';c.lineWidth=16;c.lineCap='round';c.lineJoin='round';
 // silhouette rig preview: pivots are editable proportions; replace with uploaded cutouts in final artwork.
 const facing=ang==='back'?-1:1;
 c.beginPath();c.moveTo(-20,-105);c.lineTo(-23,-48);c.lineTo(-30,0);c.moveTo(20,-105);c.lineTo(23,-48);c.lineTo(30,0);c.stroke();
 c.fillStyle='#64748b';c.fillRect(-31,-225,62,112);
 c.strokeStyle='#cbd5e1';c.lineWidth=14;
 const wave=g==='wave',reach=['point','grab','hold','palm-up'].includes(g);
 c.beginPath();c.moveTo(25,-210);c.lineTo(55,-170);c.lineTo(reach?90:65,reach?-205:-115);c.stroke();
 c.beginPath();c.moveTo(-25,-210);c.lineTo(-55,-170);c.lineTo(-65,-120);c.stroke();
 c.fillStyle='#f1c7a5';c.beginPath();c.arc(0,-258,34,0,Math.PI*2);c.fill();
 c.fillStyle='#0f172a';c.beginPath();c.arc(facing*12,-263,3,0,7);c.fill();
 c.fillStyle='#f1c7a5';c.beginPath();c.arc(reach?90:65,reach?-205:-115,10,0,7);c.fill();
 c.strokeStyle='#f8fafc';c.lineWidth=2;
 if(g==='point'){c.beginPath();c.moveTo(96,-205);c.lineTo(122,-222);c.stroke()}
 if(wave){c.beginPath();c.moveTo(65,-115);c.lineTo(88,-143);c.lineTo(104,-150);c.stroke()}
 if(g==='fist'||g==='grab'){c.beginPath();c.arc(reach?90:65,reach?-205:-115,9,0,7);c.stroke()}
 c.restore();
 c.fillStyle='#e2e8f0';c.font='14px system-ui';c.fillText(`${rig.name||'Character'} · ${ang} · ${g} · yaw ${turn}°`,16,24);
 c.fillStyle='#94a3b8';c.fillText('Preview rig only — upload matching cutout assets for production rendering',16,h-14);
}
root.CharacterRig={GESTURES,ANGLES,PARTS,defaults,viewFor,prompt,drawPreview};
})(typeof self!=='undefined'?self:this);
