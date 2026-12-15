/*!
 * shared/audit-panel.js  ·  AuditPanel — check runner, panel renderer, Markdown export
 *
 * Purpose (three uses of one module):
 *   1. EVALUATE   — run a list of named checks, each returning ok / warn / bad + a detail string.
 *   2. REFERENCE  — render a compact in-app panel and export the same result as Markdown
 *                   (paste into an issue, a PR, or PLAN.md as evidence).
 *   3. ENGINEERING— same checks are runnable headless (node / Playwright) via AuditPanel.run(),
 *                   so CI or a local script can fail on any "bad" result.
 *
 * Contract
 *   check   = { id?, name, fn }          fn() -> { st:'ok'|'warn'|'bad', detail?:string }
 *                                         or  -> [name, st, detail]   (legacy tuple)
 *             A thrown error is reported as { st:'bad', detail:'threw: …' }.
 *   run(checks)            -> results[]  { id, name, st, detail, ms }
 *   summary(results)       -> { ok, warn, bad, total }
 *   render(host, opts)     -> fills host (DOM node). opts: { title, results, footer(html), labels, md }
 *   toMarkdown(results, meta) -> string  (| status | check | detail | table)
 *   fromTuples(rows)       -> results[]  for code that already returns [name, st, detail]
 *
 * Plan (tracked in PLAN.md §Audit module)
 *   v0.1  [done] runner + panel + Markdown export; first consumer: star-globe (v1.19.1).
 *   v0.2  [next] feedback log (namespaced localStorage, via shared/store.js when it exists),
 *                "copy Markdown" and "download .md" buttons in every consumer.
 *   v0.3  Migrate vocab-test (Dev Self-Audit), molecule-library (#v-quality + mol-fb),
 *         solar-orbits (Kepler audit), microbe-modeling-stack (runCheck), selenographic-globe (#audModal).
 *   v0.4  scripts/audit.mjs: Playwright loads each <slug>/ and calls window.__audit() →
 *         one Markdown report for the whole repo; non-zero exit on any "bad".
 *   Rule: checks stay inside each artifact (domain data); only the runner/UI/export are shared.
 *         No dependencies, no build step, plain script (works from file:// and GitHub Pages).
 */
(function (root) {
  'use strict';
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var ST = { ok: 1, warn: 1, bad: 1 };
  var norm = function (r, i) {
    if (Array.isArray(r)) r = { name: r[0], st: r[1], detail: r[2] };
    if (!r || !ST[r.st]) r = { name: (r && r.name) || 'check ' + i, st: 'bad', detail: 'invalid result' };
    return r;
  };

  function fromTuples(rows) {
    return rows.map(function (r, i) { var o = norm(r, i); return { id: o.id || String(i), name: o.name, st: o.st, detail: o.detail || '', ms: 0 }; });
  }

  function run(checks) {
    return checks.map(function (c, i) {
      var t0 = Date.now(), r;
      try { r = norm(c.fn(), i); } catch (e) { r = { st: 'bad', detail: 'threw: ' + (e && e.message || e) }; }
      return { id: c.id || String(i), name: c.name, st: r.st, detail: r.detail || '', ms: Date.now() - t0 };
    });
  }

  function summary(results) {
    var s = { ok: 0, warn: 0, bad: 0, total: results.length };
    results.forEach(function (r) { s[r.st]++; });
    return s;
  }

  var IC = { ok: '✓', warn: '⚠', bad: '✗' };
  var CL = { ok: '#a9a98c', warn: '#ffd36b', bad: '#ff8c8c' };

  function toMarkdown(results, meta) {
    meta = meta || {};
    var s = summary(results), cell = function (x) { return String(x).replace(/\|/g, '\\|').replace(/\n/g, ' '); };
    return '## ' + (meta.title || 'Audit') + (meta.version ? ' · v' + meta.version : '') + '\n\n' +
      s.ok + '/' + s.total + ' ok · ' + s.warn + ' warn · ' + s.bad + ' bad' + (meta.date ? ' · ' + meta.date : '') + '\n\n' +
      '| | check | detail |\n| :-: | :-- | :-- |\n' +
      results.map(function (r) { return '| ' + IC[r.st] + ' | ' + cell(r.name) + ' | ' + cell(r.detail) + ' |'; }).join('\n') + '\n';
  }

  function render(host, o) {
    var R = o.results, s = summary(R), L = o.labels || {};
    host.innerHTML = '<b>' + esc(o.title || 'Audit') + '</b> <span class=mut>' + s.ok + '/' + s.total + ' ' + IC.ok + '</span>' +
      R.map(function (r) {
        return "<div style='margin:6px 0'><span style='color:" + CL[r.st] + "'>" + IC[r.st] + '</span> ' + esc(r.name) +
          "<div class=mut style='font-size:11px;word-break:break-all'>" + esc(r.detail) + '</div></div>';
      }).join('') + (o.md ? "<button data-audit-md style='margin-top:4px;width:100%'>" + esc(L.copy || 'Copy Markdown') + '</button>' : '') + (o.footer || '');
    var b = host.querySelector('[data-audit-md]');
    if (b) b.onclick = function () {
      var md = toMarkdown(R, o.md), done = function () { b.textContent = L.copied || 'Copied'; };
      if (root.navigator && navigator.clipboard) navigator.clipboard.writeText(md).then(done, function () { root.prompt && root.prompt('Markdown', md); });
      else root.prompt && root.prompt('Markdown', md);
    };
  }

  root.AuditPanel = { run: run, summary: summary, render: render, toMarkdown: toMarkdown, fromTuples: fromTuples };
})(typeof window !== 'undefined' ? window : globalThis);
