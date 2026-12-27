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

test('auto align, totals, clean', () => {
  const t = { rows: [['Item', 'Qty', 'Price'], ['Oil', '2', '12.500'], ['Wiper', '1', '3.75'], ['Note', '', '1,000']] };
  assert.deepEqual(M.autoAlign(t).align, ['', 'right', 'right']);
  assert.deepEqual(M.totals(t).rows[4], ['Total', '3', '1016.250']);
  assert.deepEqual(M.totals({ rows: [['a'], ['x']] }).rows.length, 2);
  assert.deepEqual(M.clean({ rows: [['a', 'b'], [' 1 ', '2'], ['1', '2'], ['', ' ']] }).rows, [['a', 'b'], ['1', '2']]);
});

test('find and replace, insert and remove', () => {
  const r = M.replaceAll({ rows: [['Name'], ['Sohar'], ['sohar port']] }, 'sohar', 'Muscat');
  assert.equal(r.count, 2); assert.deepEqual(r.table.rows.map(x => x[0]), ['Name', 'Muscat', 'Muscat port']);
  let t = M.insertCol({ rows: [['a', 'b'], ['1', '2']] }, 1, 'mid');
  assert.deepEqual(t.rows, [['a', 'mid', 'b'], ['1', '', '2']]);
  t = M.removeCol(t, 0); assert.deepEqual(t.rows[0], ['mid', 'b']);
  t = M.insertRow(t, 1); assert.equal(t.rows.length, 3);
  assert.equal(M.removeRow(t, 0).rows.length, 3); // header stays
  assert.equal(M.removeRow(t, 1).rows.length, 2);
});

test('JSON, LaTeX and share links', () => {
  const t = { rows: [['name', 'price'], ['Oil & filter', '12.5'], ['Code', '007']], align: ['', 'right'] };
  assert.deepEqual(JSON.parse(M.toJson(t)), [{ name: 'Oil & filter', price: 12.5 }, { name: 'Code', price: '007' }]); // leading zeros stay text
  assert.equal(M.toLatex(t), '\\begin{tabular}{lr}\n  \\toprule\n  name & price \\\\\n  \\midrule\n  Oil \\& filter & 12.5 \\\\\n  Code & 007 \\\\\n  \\bottomrule\n\\end{tabular}');
  const u = { rows: [['ഫൈജാസ്', 'سلام'], ['1', '2']], align: ['center', ''] };
  assert.deepEqual(M.unpack('#' + M.pack(u)), u);
  assert.equal(M.unpack('#@@'), null);
});
