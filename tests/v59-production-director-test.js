'use strict';
const assert=require('node:assert/strict');
const Studio=require('../studio.js');
const script={characters:{hero:{name:'Hero'},friend:{name:'Friend'}},scenes:[
 {id:'room-a',location:'living-room',lighting:{preset:'warm',intensity:.2},actors:[{char:'hero',x:200},{char:'friend',x:600}],timeline:[
  {do:'dialogue',actor:'hero',to:'friend',text:'Hello there',dur:4,reverseAt:.5},
  {do:'light',preset:'cool',intensity:.4,dur:2}
 ]},
 {id:'room-b',location:'living-room',actors:[{char:'hero'}],timeline:[{do:'wait',dur:1}]},
 {id:'street',location:'street',actors:[{char:'hero'}],timeline:[{do:'wait',dur:1}]}
]};
const C=Studio.compile(script);
const a=C.scenes[0],b=C.scenes[1],c=C.scenes[2];
assert.equal(a.explicit.length,2,'dialogue creates two coverage shots');
assert.equal(a.explicit[0].type,'medium');
assert.equal(a.explicit[1].type,'over-shoulder');
assert.equal(a.explicit[1].focus,'friend');
let l=Studio.lightAt(a,0);assert.equal(l.color,'#ffb36b');assert.equal(l.intensity,.2);
l=Studio.lightAt(a,6);assert.equal(l.color,'#79aaff');assert.equal(l.intensity,.4);
l=Studio.lightAt(b,0);assert.equal(l.color,'#79aaff','lighting carries within same location');assert.equal(l.intensity,.4);
l=Studio.lightAt(c,0);assert.equal(l.color,'#ffffff','lighting resets after location change');assert.equal(l.intensity,0);
const prompt=Studio.aiPrompt([],2);assert.match(prompt,/"do": "dialogue"/);assert.match(prompt,/"do": "light"/);
console.log('PASS: dialogue shot/reverse-shot, lighting interpolation, same-location continuity, location reset and AI prompt guidance');
