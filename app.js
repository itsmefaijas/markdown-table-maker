(function () {
  'use strict';
  var M = window.MDT, $ = function (id) { return document.getElementById(id); }, KEY = 'md-table-v1';
  var t = { rows: [['Service', 'Price (OMR)', 'Days'], ['Website', '350', '14'], ['Logo', '60', '3']], align: ['', 'right', 'center'] };
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.rows) t = M.normalize(s); } catch (e) {}
  var shared = location.hash.length > 1 ? M.unpack(location.hash) : null; if (shared) t = shared;
  function el(tag, text) { var e = document.createElement(tag); if (text != null) e.textContent = text; return e; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) {} }
  function grid() {
    t = M.normalize(t); var g = $('grid'); g.textContent = '';
    t.rows.forEach(function (r, i) {
      var tr = el('tr');
      r.forEach(function (c, j) {
        var td = el('td'), inp = el('input'); inp.value = c; inp.setAttribute('aria-label', 'Row ' + (i + 1) + ' column ' + (j + 1));
        inp.dataset.r = i; inp.dataset.c = j;
        inp.addEventListener('input', function () { t.rows[i][j] = inp.value; output(); });
        inp.addEventListener('paste', function (e) {
          var txt = e.clipboardData && e.clipboardData.getData('text/plain');
          if (txt && /[\t\n]/.test(txt)) { e.preventDefault(); var p = M.fromText(txt); if (p) placeAt(i, j, p.table.rows); }
        });
        td.appendChild(inp); tr.appendChild(td);
      });
      var rc = el('td'); rc.className = 'rowctl';
      var addR = el('button', '+'), delR = el('button', '✕'); addR.type = delR.type = 'button';
      addR.title = 'Insert a row below'; addR.setAttribute('aria-label', 'Insert a row below row ' + (i + 1)); addR.onclick = function () { t = M.insertRow(t, i + 1); grid(); };
      delR.title = 'Remove this row'; delR.setAttribute('aria-label', 'Remove row ' + (i + 1)); delR.disabled = i === 0; delR.onclick = function () { t = M.removeRow(t, i); grid(); };
      rc.appendChild(addR); rc.appendChild(delR); tr.appendChild(rc);
      g.appendChild(tr);
    });
    var ctl = el('tr'); ctl.className = 'ctl';
    t.align.forEach(function (a, j) {
      var td = el('td'), sel = el('select'); sel.setAttribute('aria-label', 'Column ' + (j + 1) + ' alignment');
      [['', 'Default'], ['left', 'Left'], ['center', 'Center'], ['right', 'Right']].forEach(function (o) { var op = el('option', o[1]); op.value = o[0]; sel.appendChild(op); });
      sel.value = a; sel.onchange = function () { t.align[j] = sel.value; output(); };
      var up = el('button', '↑'), dn = el('button', '↓'); up.type = dn.type = 'button'; up.title = 'Sort ascending'; dn.title = 'Sort descending';
      up.onclick = function () { t = M.sortBy(t, j, false); grid(); }; dn.onclick = function () { t = M.sortBy(t, j, true); grid(); };
      var ins = el('button', '+'), rm = el('button', '✕'); ins.type = rm.type = 'button';
      ins.title = 'Insert a column to the left'; ins.setAttribute('aria-label', 'Insert a column before column ' + (j + 1)); ins.onclick = function () { t = M.insertCol(t, j, 'Column'); grid(); };
      rm.title = 'Remove this column'; rm.setAttribute('aria-label', 'Remove column ' + (j + 1)); rm.onclick = function () { t = M.removeCol(t, j); grid(); };
      td.appendChild(sel); td.appendChild(up); td.appendChild(dn); td.appendChild(ins); td.appendChild(rm); ctl.appendChild(td);
    });
    g.appendChild(ctl);
    output();
  }
  function placeAt(r0, c0, rows) {
    rows.forEach(function (r, i) { r.forEach(function (v, j) { while (t.rows.length <= r0 + i) t.rows.push([]); t.rows[r0 + i][c0 + j] = v; }); });
    grid();
  }
  function text() { var f = $('outFmt').value; return f === 'html' ? M.toHtml(t) : f === 'csv' ? M.toCsv(t) : f === 'json' ? M.toJson(t) : f === 'latex' ? M.toLatex(t) : M.toMarkdown(t, f === 'md'); }
  var EXT = { md: ['md', 'text/markdown'], mdc: ['md', 'text/markdown'], html: ['html', 'text/html'], csv: ['csv', 'text/csv'], json: ['json', 'application/json'], latex: ['tex', 'text/x-tex'] };
  function output() {
    save(); $('out').textContent = text();
    var p = $('prev'); p.textContent = ''; var tmp = document.createElement('div'); tmp.innerHTML = M.toHtml(t); p.appendChild(tmp.firstChild);
  }
  $('import').onclick = function () {
    var raw = $('paste').value, html = null;
    if (/<table[\s>]/i.test(raw) && window.DOMParser) { var doc = new DOMParser().parseFromString(raw, 'text/html'), tb = doc.querySelector('table'); if (tb) html = M.fromHtmlTable(tb); }
    var r = html ? { format: 'html', table: html } : M.fromText(raw);
    if (!r) { $('fmt').textContent = 'Nothing to import.'; return; }
    t = r.table; $('fmt').textContent = 'Imported ' + (t.rows.length) + ' rows from ' + r.format.toUpperCase(); grid();
  };
  $('addRow').onclick = function () { t.rows.push([]); grid(); };
  $('addCol').onclick = function () { t.rows[0].push('Column ' + (t.align.length + 1)); grid(); };
  $('delRow').onclick = function () { if (t.rows.length > 1) t.rows.pop(); grid(); };
  $('delCol').onclick = function () { if (t.align.length > 1) { t.rows.forEach(function (r) { r.length = t.align.length - 1; }); t.align.pop(); } grid(); };
  $('transpose').onclick = function () { t = M.transpose(t); grid(); };
  $('clear').onclick = function () { t = { rows: [['Column 1', 'Column 2'], ['', '']], align: ['', ''] }; grid(); };
  $('outFmt').onchange = output;
  $('autoAlign').onclick = function () { t = M.autoAlign(t); grid(); };
  $('total').onclick = function () { t = M.totals(t); grid(); };
  $('cleanup').onclick = function () { var n = t.rows.length; t = M.clean(t); grid(); $('replMsg').textContent = 'Removed ' + (n - t.rows.length) + ' empty or repeated row(s) and extra spaces.'; };
  $('doRepl').onclick = function () { var r = M.replaceAll(t, $('find').value, $('repl').value); t = r.table; grid(); $('replMsg').textContent = r.count + ' replaced.'; };
  $('download').onclick = function () { var e = EXT[$('outFmt').value], a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text()], { type: e[1] })); a.download = 'table.' + e[0]; document.body.appendChild(a); a.click(); a.remove(); };
  $('share').onclick = function () {
    var url = location.href.split('#')[0] + '#' + M.pack(t);
    if (url.length > 8000) { $('shareMsg').textContent = 'This table is too big for a link. Download it instead.'; return; }
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { $('shareMsg').textContent = 'Link copied. Anyone with it sees this table.'; });
  };
  $('copy').onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText(text()); $('copy').textContent = 'Copied'; setTimeout(function () { $('copy').textContent = 'Copy'; }, 1200); };
  grid();
})();
