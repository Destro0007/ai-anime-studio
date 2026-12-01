'use strict';
const assert = require('node:assert/strict');
const Studio = require('../studio.js');

assert.ok(Array.isArray(Studio.EXPRESSION_NAMES), 'EXPRESSION_NAMES exported');
assert.ok(Studio.EXPRESSION_GRID && typeof Studio.EXPRESSION_GRID === 'object', 'EXPRESSION_GRID exported');
assert.ok(typeof Studio.expressionCell === 'function', 'expressionCell exported');
assert.ok(typeof Studio.mapEmotionToExpression === 'function', 'mapEmotionToExpression exported');

/* 4×3 grid = 12 expressions */
assert.equal(Studio.EXPRESSION_NAMES.length, 12, '12 expressions');
assert.equal(Studio.EXPRESSION_GRID.cols, 4, 'grid 4 cols');
assert.equal(Studio.EXPRESSION_GRID.rows, 3, 'grid 3 rows');
assert.equal(Studio.EXPRESSION_GRID.cols * Studio.EXPRESSION_GRID.rows, Studio.EXPRESSION_NAMES.length, 'cols×rows = 12');

/* required expression names present */
const required = ['neutral','happy','sad','angry','surprised','thinking'];
required.forEach(name => assert.ok(Studio.EXPRESSION_NAMES.includes(name), `'${name}' in EXPRESSION_NAMES`));

/* expressionCell: valid names return { col, row, idx } */
Studio.EXPRESSION_NAMES.forEach((name, idx) => {
  const cell = Studio.expressionCell(name);
  assert.ok(cell !== null, `expressionCell('${name}') is not null`);
  assert.ok(typeof cell.col === 'number', `cell.col is number for ${name}`);
  assert.ok(typeof cell.row === 'number', `cell.row is number for ${name}`);
  assert.equal(cell.idx, idx, `cell.idx = ${idx} for ${name}`);
  assert.ok(cell.col >= 0 && cell.col < Studio.EXPRESSION_GRID.cols, `col in [0,${Studio.EXPRESSION_GRID.cols-1}] for ${name}`);
  assert.ok(cell.row >= 0 && cell.row < Studio.EXPRESSION_GRID.rows, `row in [0,${Studio.EXPRESSION_GRID.rows-1}] for ${name}`);
});

/* expressionCell: each expression has unique position */
const positions = new Set(Studio.EXPRESSION_NAMES.map(n => { const c = Studio.expressionCell(n); return `${c.col},${c.row}`; }));
assert.equal(positions.size, 12, 'all 12 expressions have unique grid positions');

/* expressionCell: unknown name → null */
assert.equal(Studio.expressionCell('nonexistent'), null, 'unknown name → null');
assert.equal(Studio.expressionCell(''), null, 'empty string → null');

/* mapEmotionToExpression */
assert.equal(Studio.mapEmotionToExpression('happy'), 'happy', 'happy→happy');
assert.equal(Studio.mapEmotionToExpression('sad'), 'sad', 'sad→sad');
assert.equal(Studio.mapEmotionToExpression('angry'), 'angry', 'angry→angry');
assert.equal(Studio.mapEmotionToExpression('surprise'), 'surprised', 'surprise→surprised');
assert.equal(Studio.mapEmotionToExpression('think'), 'thinking', 'think→thinking');
assert.equal(Studio.mapEmotionToExpression('neutral'), 'neutral', 'neutral→neutral');
assert.equal(Studio.mapEmotionToExpression(null), 'neutral', 'null→neutral');
assert.equal(Studio.mapEmotionToExpression(undefined), 'neutral', 'undefined→neutral');
assert.equal(Studio.mapEmotionToExpression(''), 'neutral', 'empty→neutral');
assert.equal(Studio.mapEmotionToExpression('unknown_xyz'), 'neutral', 'unknown→neutral');

/* mapEmotionToExpression result is always in EXPRESSION_NAMES */
['happy','sad','angry','surprise','think','fear','embarrass','excite','tire','laugh'].forEach(e => {
  const result = Studio.mapEmotionToExpression(e);
  assert.ok(Studio.EXPRESSION_NAMES.includes(result), `${e} → valid expression name`);
});

console.log('PASS: V5.23 expression sprites — 4×3 grid, 12 expressions, unique positions, emotion mapping');
