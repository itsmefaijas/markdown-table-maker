const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../mdtable.js');

test('to markdown, aligned and escaped', () => {
  const md = M.toMarkdown({ rows: [['Item', 'Price'], ['Oil | 5W30', '12.500'], ['Wiper', '3.750']], align: ['', 'right'] });
  assert.equal(md, '| Item        |  Price |\n| ----------- | -----: |\n| Oil \\| 5W30 | 12.500 |\n| Wiper       |  3.750 |');
  assert.equal(M.toMarkdown({ rows: [['a', 'b'], ['1']], align: ['center'] }, false), '| a | b |\n| :-: | --- |\n| 1 |  |');
});

test('markdown round trip', () => {
  const t = { rows: [['Name', 'Note'], ['Ali', 'a|b'], ['സുഹൃത്ത്', 'line1\nline2']], align: ['left', 'center'] };
  assert.deepEqual(M.fromMarkdown(M.toMarkdown(t)), t);
  assert.equal(M.fromMarkdown('just text'), null);
});

test('paste detection', () => {
  assert.equal(M.fromText('a\tb\n1\t2').format, 'tsv');
  assert.deepEqual(M.fromText('x;y\n1;2').table.rows, [['x', 'y'], ['1', '2']]);
  assert.deepEqual(M.fromText('a,"b,c"\n1,2').table.rows, [['a', 'b,c'], ['1', '2']]);
  assert.equal(M.fromText('| a | b |\n|---|---|\n| 1 | 2 |').format, 'markdown');
});

test('transpose, sort, html, width', () => {
  assert.deepEqual(M.transpose({ rows: [['a', 'b'], ['1', '2']] }).rows, [['a', '1'], ['b', '2']]);
  assert.deepEqual(M.sortBy({ rows: [['n'], ['10'], ['9'], ['1,200']] }, 0).rows.map(r => r[0]), ['n', '9', '10', '1,200']);
  assert.match(M.toHtml({ rows: [['<x>'], ['1']], align: ['right'] }), /<th style="text-align:right">&lt;x&gt;<\/th>/);
  assert.equal(M.width('ab😀'), 4); assert.equal(M.width('കി'), 1);
});
