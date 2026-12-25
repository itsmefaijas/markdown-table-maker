/* Markdown table model and converters. Browser: window.MDT. Node: require('./mdtable.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./csv.js'));
  else root.MDT = factory(root.CSV);
})(typeof self !== 'undefined' ? self : this, function (CSV) {
  'use strict';
  function width(s) { var w = 0; Array.from(s).forEach(function (ch) { var c = ch.codePointAt(0); if (/\p{M}/u.test(ch) || c === 0x200d || (c >= 0xfe00 && c <= 0xfe0f)) return; w += (c >= 0x1100 && (c <= 0x115f || (c >= 0x2e80 && c <= 0xa4cf) || (c >= 0xac00 && c <= 0xd7a3) || (c >= 0xf900 && c <= 0xfaff) || (c >= 0xff00 && c <= 0xff60) || (c >= 0x1f300 && c <= 0x1faff))) ? 2 : 1; }); return w; }
  function esc(s) { return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>'); }
  function normalize(t) {
    var cols = Math.max(1, t.rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0));
    var rows = t.rows.map(function (r) { var x = r.slice(); while (x.length < cols) x.push(''); return x; });
    var align = (t.align || []).slice(0, cols); while (align.length < cols) align.push('');
    return { rows: rows.length ? rows : [Array(cols).fill('')], align: align };
  }
  /** grid -> GitHub-flavoured Markdown; first row is the header */
  function toMarkdown(t, pretty) {
    t = normalize(t); if (pretty === undefined) pretty = true;
    var cells = t.rows.map(function (r) { return r.map(esc); }), n = t.align.length;
    var w = []; for (var c = 0; c < n; c++) w[c] = Math.max(3, cells.reduce(function (m, r) { return Math.max(m, width(r[c])); }, 0));
    function pad(s, c) { if (!pretty) return s; var gap = w[c] - width(s), a = t.align[c]; if (a === 'right') return ' '.repeat(gap) + s; if (a === 'center') { var l = Math.floor(gap / 2); return ' '.repeat(l) + s + ' '.repeat(gap - l); } return s + ' '.repeat(gap); }
    function line(r) { return '| ' + r.map(pad).join(' | ') + ' |'; }
    var sep = t.align.map(function (a, c) { var d = '-'.repeat(pretty ? w[c] - (a === 'center' ? 2 : a ? 1 : 0) : 3 - (a === 'center' ? 2 : a ? 1 : 0)); return a === 'center' ? ':' + d + ':' : a === 'right' ? d + ':' : a === 'left' ? ':' + d : d; });
    return [line(cells[0]), '| ' + sep.join(' | ') + ' |'].concat(cells.slice(1).map(line)).join('\n');
  }
  function splitRow(line) {
    var s = line.trim(); if (s[0] === '|') s = s.slice(1); if (s.slice(-1) === '|' && s.slice(-2) !== '\\|') s = s.slice(0, -1);
    var out = [], cur = '';
    for (var i = 0; i < s.length; i++) { if (s[i] === '\\' && (s[i + 1] === '|' || s[i + 1] === '\\')) { cur += s[i + 1]; i++; } else if (s[i] === '|') { out.push(cur.trim()); cur = ''; } else cur += s[i]; }
    out.push(cur.trim());
    return out.map(function (c) { return c.replace(/<br\s*\/?>/gi, '\n'); });
  }
  function fromMarkdown(text) {
    var lines = String(text).split(/\r?\n/).filter(function (l) { return l.trim(); }), sepIdx = -1;
    for (var i = 0; i < lines.length; i++) if (/^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/.test(lines[i])) { sepIdx = i; break; }
    if (sepIdx < 1) return null;
    var align = splitRow(lines[sepIdx]).map(function (s) { var l = s[0] === ':', r = s.slice(-1) === ':'; return l && r ? 'center' : r ? 'right' : l ? 'left' : ''; });
    var rows = [splitRow(lines[sepIdx - 1])].concat(lines.slice(sepIdx + 1).map(splitRow));
    return normalize({ rows: rows, align: align });
  }
  /** guess the format of pasted text and return a grid */
  function fromText(text) {
    var s = String(text).replace(/^\uFEFF/, '').trim();
    if (!s) return null;
    var md = fromMarkdown(s); if (md) return { format: 'markdown', table: md };
    if (s.indexOf('\t') >= 0) return { format: 'tsv', table: normalize({ rows: s.split(/\r?\n/).map(function (l) { return l.split('\t'); }) }) };
    var semi = (s.split('\n')[0].match(/;/g) || []).length, comma = (s.split('\n')[0].match(/,/g) || []).length;
    if (semi > comma) return { format: 'csv (;)', table: normalize({ rows: CSV.parse(s.replace(/;/g, ',')) }) };
    return { format: 'csv', table: normalize({ rows: CSV.parse(s) }) };
  }
  /** rows from an HTML <table> element (browser) */
  function fromHtmlTable(tableEl) {
    var rows = []; Array.prototype.forEach.call(tableEl.rows, function (tr) { rows.push(Array.prototype.map.call(tr.cells, function (c) { return c.textContent.trim().replace(/\s+/g, ' '); })); });
    return normalize({ rows: rows });
  }
  function transpose(t) { t = normalize(t); return normalize({ rows: t.align.map(function (_, c) { return t.rows.map(function (r) { return r[c]; }); }) }); }
  function sortBy(t, col, desc) {
    t = normalize(t); var body = t.rows.slice(1), num = body.every(function (r) { return r[col] === '' || !isNaN(Number(String(r[col]).replace(/[, ]/g, ''))); });
    body.sort(function (a, b) { var x = a[col], y = b[col], r = num ? Number(String(x).replace(/[, ]/g, '')) - Number(String(y).replace(/[, ]/g, '')) : String(x).localeCompare(String(y)); return desc ? -r : r; });
    return { rows: [t.rows[0]].concat(body), align: t.align };
  }
  function toHtml(t) {
    t = normalize(t); var e = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }, st = function (c) { return t.align[c] ? ' style="text-align:' + t.align[c] + '"' : ''; };
    return '<table>\n  <thead>\n    <tr>' + t.rows[0].map(function (c, i) { return '<th' + st(i) + '>' + e(c) + '</th>'; }).join('') + '</tr>\n  </thead>\n  <tbody>\n' + t.rows.slice(1).map(function (r) { return '    <tr>' + r.map(function (c, i) { return '<td' + st(i) + '>' + e(c) + '</td>'; }).join('') + '</tr>'; }).join('\n') + '\n  </tbody>\n</table>';
  }
  return { toMarkdown: toMarkdown, fromMarkdown: fromMarkdown, fromText: fromText, fromHtmlTable: fromHtmlTable, transpose: transpose, sortBy: sortBy, toHtml: toHtml, normalize: normalize, width: width, toCsv: function (t) { return CSV.stringify(normalize(t).rows); } };
});
