'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(Array.isArray(Studio.TITLE_CARD_STYLES), 'TITLE_CARD_STYLES exported');
assert.ok(Array.isArray(Studio.END_CARD_STYLES), 'END_CARD_STYLES exported');
assert.ok(typeof Studio.titleCardDescriptor === 'function', 'titleCardDescriptor exported');
assert.ok(typeof Studio.titleCardStateAt === 'function', 'titleCardStateAt exported');
assert.ok(typeof Studio.endCardDescriptor === 'function', 'endCardDescriptor exported');
assert.ok(typeof Studio.creditsRollAt === 'function', 'creditsRollAt exported');

/* TITLE_CARD_STYLES: at least 3 styles */
assert.ok(Studio.TITLE_CARD_STYLES.length >= 3, 'at least 3 title card styles');
assert.ok(Studio.TITLE_CARD_STYLES.includes('fade_in'), 'has fade_in style');

/* END_CARD_STYLES: at least 3 styles */
assert.ok(Studio.END_CARD_STYLES.length >= 3, 'at least 3 end card styles');
assert.ok(Studio.END_CARD_STYLES.includes('fade_out'), 'has fade_out style');

/* titleCardDescriptor: defaults */
const card = Studio.titleCardDescriptor();
assert.ok(typeof card === 'object', 'descriptor is object');
assert.equal(card.type, 'title', 'type = title');
assert.ok(typeof card.text === 'string' && card.text.length > 0, 'has text');
assert.ok(typeof card.style === 'string', 'has style');
assert.ok(Studio.TITLE_CARD_STYLES.includes(card.style), 'style is valid');
assert.ok(typeof card.duration === 'number' && card.duration > 0, 'duration > 0');
assert.ok(typeof card.bgColor === 'string', 'has bgColor');
assert.ok(typeof card.textColor === 'string', 'has textColor');
assert.ok(typeof card.font === 'string', 'has font');
assert.ok(Array.isArray(card.animPhases) && card.animPhases.length > 0, 'has animPhases');

/* titleCardDescriptor: custom options */
const card2 = Studio.titleCardDescriptor({ text: 'My Film', subtitle: 'A Story', duration: 5, style: 'slide_up', bgColor: '#111', textColor: '#fff' });
assert.equal(card2.text, 'My Film', 'text preserved');
assert.equal(card2.subtitle, 'A Story', 'subtitle preserved');
assert.equal(card2.duration, 5, 'duration preserved');
assert.equal(card2.bgColor, '#111', 'bgColor preserved');

/* titleCardDescriptor: duration clamped */
const cardShort = Studio.titleCardDescriptor({ duration: 0 });
assert.ok(cardShort.duration >= 1, 'duration clamped min 1');
const cardLong = Studio.titleCardDescriptor({ duration: 100 });
assert.ok(cardLong.duration <= 10, 'duration clamped max 10');

/* titleCardStateAt: null → all 0 */
const s0 = Studio.titleCardStateAt(null, 1);
assert.equal(s0.alpha, 0, 'null card → alpha 0');

/* titleCardStateAt: at t=0 (before fade in) */
const sStart = Studio.titleCardStateAt(card, 0);
assert.ok(typeof sStart.alpha === 'number', 'alpha is number');
assert.ok(typeof sStart.progress === 'number', 'progress is number');
assert.ok(typeof sStart.textAlpha === 'number', 'textAlpha is number');

/* titleCardStateAt: mid-card → visible */
const sMid = Studio.titleCardStateAt(card, card.duration * 0.5);
assert.ok(sMid.alpha > 0, 'mid-card alpha > 0');

/* titleCardStateAt: beyond duration → faded */
const sEnd = Studio.titleCardStateAt(card, card.duration + 1);
assert.ok(sEnd.alpha <= 0.01, 'past duration → faded');

/* titleCardStateAt: textAlpha <= alpha (subtitle dimmer) */
const sMid2 = Studio.titleCardStateAt(card, card.duration * 0.4);
assert.ok(sMid2.subtitleAlpha <= sMid2.textAlpha + 0.001, 'subtitle <= text alpha');

/* endCardDescriptor: defaults */
const ec = Studio.endCardDescriptor();
assert.equal(ec.type, 'end', 'type = end');
assert.ok(typeof ec.duration === 'number' && ec.duration >= 2, 'end card duration >= 2');
assert.ok(Array.isArray(ec.credits), 'credits is array');

/* endCardDescriptor: with credits */
const ec2 = Studio.endCardDescriptor({
  text: 'Fin', style: 'roll_credits', duration: 8,
  credits: [{ role: 'Director', name: 'Alice' }, { role: 'Music', name: 'Bob' }]
});
assert.equal(ec2.credits.length, 2, 'credits preserved');
assert.equal(ec2.style, 'roll_credits', 'style preserved');

/* creditsRollAt: non-roll card → 0 */
const roll0 = Studio.creditsRollAt(ec, 1);
assert.equal(roll0, 0, 'non-roll card → scrollY 0');

/* creditsRollAt: roll card → scrolls over time */
const rollStart = Studio.creditsRollAt(ec2, 0);
const rollMid   = Studio.creditsRollAt(ec2, ec2.duration * 0.5);
const rollEnd   = Studio.creditsRollAt(ec2, ec2.duration);
assert.ok(typeof rollStart === 'number', 'rollStart is number');
assert.ok(rollMid < rollStart, 'credits scroll down (y decreases)');
assert.ok(rollEnd < rollMid, 'credits continue scrolling');

console.log(`PASS: V5.34 title cards — ${Studio.TITLE_CARD_STYLES.length} styles, animPhases, stateAt, end card, credits roll`);
