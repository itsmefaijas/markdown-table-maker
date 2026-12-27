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

  function asNum(v) { var s = String(v == null ? '' : v).replace(/[,\s]/g, '').replace(/^[A-Z]{3}(?=-?\d)/, '').replace(/%$/, ''); return s !== '' && !isNaN(Number(s)) ? Number(s) : null; }
  function isNumCol(t, c) { var body = t.rows.slice(1).map(function (r) { return r[c]; }).filter(function (v) { return String(v).trim() !== ''; }); return body.length > 0 && body.every(function (v) { return asNum(v) != null; }); }
  /** Right-align number columns, leave the rest as they are. */
  function autoAlign(t) { t = normalize(t); return { rows: t.rows, align: t.align.map(function (a, c) { return isNumCol(t, c) ? 'right' : a; }) }; }
  /** Add a total row under number columns, keeping the most decimals used in each column. */
  function totals(t, label) {
    t = normalize(t); var row = t.align.map(function () { return ''; }), any = false;
    t.align.forEach(function (_, c) {
      if (!isNumCol(t, c)) return;
      var dec = 0, sum = t.rows.slice(1).reduce(function (s, r) { var n = asNum(r[c]); var m = /\.(\d+)/.exec(String(r[c])); if (m) dec = Math.max(dec, m[1].length); return s + (n || 0); }, 0);
      row[c] = sum.toFixed(dec); any = true;
    });
    if (!any) return t;
    if (row[0] === '') row[0] = label || 'Total'; else row.unshift(label || 'Total');
    return normalize({ rows: t.rows.concat([row]), align: t.align });
  }
  /** Trim cells, drop empty rows and repeated rows. */
  function clean(t) {
    t = normalize(t); var seen = {}, rows = [];
    t.rows.forEach(function (r, i) {
      var x = r.map(function (c) { return String(c).replace(/\s+/g, ' ').trim(); }), k = JSON.stringify(x);
      if (i > 0 && (x.every(function (c) { return c === ''; }) || seen[k])) return;
      seen[k] = 1; rows.push(x);
    });
    return normalize({ rows: rows, align: t.align });
  }
  function replaceAll(t, find, repl, caseSensitive) {
    t = normalize(t); if (!find) return { table: t, count: 0 };
    var re = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), caseSensitive ? 'g' : 'gi'), count = 0;
    var rows = t.rows.map(function (r) { return r.map(function (c) { return String(c).replace(re, function () { count++; return repl; }); }); });
    return { table: { rows: rows, align: t.align }, count: count };
  }
  function insertCol(t, at, name) { t = normalize(t); var rows = t.rows.map(function (r, i) { var x = r.slice(); x.splice(at, 0, i ? '' : name || 'Column'); return x; }), a = t.align.slice(); a.splice(at, 0, ''); return normalize({ rows: rows, align: a }); }
  function removeCol(t, at) { t = normalize(t); if (t.align.length < 2) return t; var rows = t.rows.map(function (r) { var x = r.slice(); x.splice(at, 1); return x; }), a = t.align.slice(); a.splice(at, 1); return normalize({ rows: rows, align: a }); }
  function insertRow(t, at) { t = normalize(t); var rows = t.rows.slice(); rows.splice(Math.max(1, at), 0, t.align.map(function () { return ''; })); return normalize({ rows: rows, align: t.align }); }
  function removeRow(t, at) { t = normalize(t); if (t.rows.length < 2 || at < 1) return t; var rows = t.rows.slice(); rows.splice(at, 1); return normalize({ rows: rows, align: t.align }); }
  /** Rows as JSON objects keyed by the header. */
  function toJson(t) {
    t = normalize(t); var h = t.rows[0].map(function (x, i) { return x || 'column' + (i + 1); });
    return JSON.stringify(t.rows.slice(1).map(function (r) { var o = {}; h.forEach(function (k, i) { var n = asNum(r[i]); o[k] = n != null && /^-?(0|[1-9]\d*)(\.\d+)?$/.test(String(r[i]).trim()) ? n : r[i]; }); return o; }), null, 2);
  }
  function texEsc(s) { return String(s).replace(/\\/g, '\\textbackslash{}').replace(/([&%$#_{}])/g, '\\$1').replace(/~/g, '\\textasciitilde{}').replace(/\^/g, '\\textasciicircum{}'); }
  /** LaTeX tabular with booktabs rules. */
  function toLatex(t) {
    t = normalize(t); var spec = t.align.map(function (a) { return a === 'right' ? 'r' : a === 'center' ? 'c' : 'l'; }).join('');
    var line = function (r) { return '  ' + r.map(texEsc).join(' & ') + ' \\\\'; };
    return ['\\begin{tabular}{' + spec + '}', '  \\toprule', line(t.rows[0]), '  \\midrule'].concat(t.rows.slice(1).map(line), ['  \\bottomrule', '\\end{tabular}']).join('\n');
  }
  /** Share links: the table packed into the part after #. */
  function pack(t) { var j = JSON.stringify(normalize(t)); var b = typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(j))) : Buffer.from(j).toString('base64'); return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unpack(s) {
    try { var b = String(s).replace(/^#/, '').replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; var j = typeof atob === 'function' ? decodeURIComponent(escape(atob(b))) : Buffer.from(b, 'base64').toString('utf8'); var t = JSON.parse(j); return t && Array.isArray(t.rows) && t.rows.every(Array.isArray) ? normalize({ rows: t.rows.map(function (r) { return r.map(String); }), align: (t.align || []).map(function (a) { return ['left', 'center', 'right'].indexOf(a) >= 0 ? a : ''; }) }) : null; }
    catch (e) { return null; }
  }

  return { autoAlign: autoAlign, totals: totals, clean: clean, replaceAll: replaceAll, insertCol: insertCol, removeCol: removeCol, insertRow: insertRow, removeRow: removeRow, toJson: toJson, toLatex: toLatex, pack: pack, unpack: unpack, toMarkdown: toMarkdown, fromMarkdown: fromMarkdown, fromText: fromText, fromHtmlTable: fromHtmlTable, transpose: transpose, sortBy: sortBy, toHtml: toHtml, normalize: normalize, width: width, toCsv: function (t) { return CSV.stringify(normalize(t).rows); } };
});
