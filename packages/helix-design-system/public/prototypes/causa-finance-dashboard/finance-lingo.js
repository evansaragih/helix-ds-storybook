/* FLingo - Finance / Management lingo switch for the Finance Hub prototype.
 *
 * The pages are written in Management lingo (the original wording). In Finance
 * lingo (the default, as requested) this module rewrites the visible words with
 * the Terminology table from the Notion spec. It works on the rendered DOM, so
 * every table, tile, tooltip and note that is built later is covered too.
 * Production should do this with message keys instead of a phrase map; this is
 * the prototype layer.
 *
 * State: user preference, kept in localStorage ('fh-lingo': 'fin' | 'mgt').
 * Event: document 'flingo-change' with detail { mode }.
 * Opt-out: add data-lingo-skip to an element whose words must never change
 * (page names, legal documents). The sidebar is skipped for that reason.
 */
(function () {
  'use strict';

  var KEY = 'fh-lingo';
  var MODES = ['fin', 'mgt'];

  // Longest and most specific first. Each rule is applied to the original text.
  var RULES = [
    [/Nilai [Ss]ebelum PPN/g, 'Gross Revenue (Excl. VAT)'],
    [/RPP \((?:D|d)engan PPN\)/g, 'Gross Revenue (Incl. VAT)'],
    [/\bRPP\b/g, 'Gross Revenue (Incl. VAT)'],
    [/Komisi dan payable/g, 'Discount dan AP to Provider'],
    [/Komisi Lab/g, 'Cost of Service Causa (Excl. VAT)'],
    [/Komisi lab/g, 'Cost of Service Causa'],
    [/komisi lab/g, 'cost of service Causa'],
    [/Komisi Provider/g, 'Discount'],
    [/Komisi provider/g, 'Discount'],
    [/komisi provider/g, 'discount'],
    [/Margin Nusantics/g, 'Net Margin'],
    [/margin Nusantics/g, 'net margin'],
    [/Nusantics Take/g, 'Net Margin'],
    [/Payable periode/g, 'AP to Provider (Excl. VAT)'],
    [/\bPayable\b(?! History)/g, 'AP to Provider (Excl. VAT)'],
    [/= sebelum PPN/g, '= nilai Excl. VAT'],
    [/[Ss]ebelum PPN/g, 'Excl. VAT'],
    [/\(Excl\. VAT\) \(Excl\. VAT\)/g, '(Excl. VAT)']
  ];
  var ATTRS = ['title', 'aria-label', 'placeholder'];
  var SKIP_SEL = '[data-lingo-skip], .sidebar, script, style, textarea';

  var mode = 'fin';
  try { var saved = localStorage.getItem(KEY); if (MODES.indexOf(saved) > -1) mode = saved; } catch (e) { /* storage blocked */ }

  var textStore = new WeakMap();   // text node  -> { orig, out }
  var attrStore = new WeakMap();   // element    -> { attr: { orig, out } }

  function tr(str) {
    if (mode !== 'fin' || !str) return str;
    for (var i = 0; i < RULES.length; i++) str = str.replace(RULES[i][0], RULES[i][1]);
    return str;
  }

  function skipped(node) {
    var el = node.nodeType === 1 ? node : node.parentElement;
    return !el || !!el.closest(SKIP_SEL);
  }

  function doText(n) {
    if (skipped(n)) return;
    var rec = textStore.get(n);
    if (rec && n.nodeValue === rec.out) {          // our own output: re-derive from the original
      var next = tr(rec.orig);
      if (next !== rec.out) { n.nodeValue = next; rec.out = next; }
      return;
    }
    var orig = n.nodeValue, out = tr(orig);        // new or changed by the page: that is the new original
    textStore.set(n, { orig: orig, out: out });
    if (out !== orig) n.nodeValue = out;
  }

  function doAttrs(el) {
    if (el.nodeType !== 1 || skipped(el)) return;
    var rec = attrStore.get(el);
    if (!rec) { rec = {}; attrStore.set(el, rec); }
    ATTRS.forEach(function (a) {
      if (!el.hasAttribute(a)) { delete rec[a]; return; }
      var cur = el.getAttribute(a), r = rec[a];
      if (r && cur === r.out) {
        var next = tr(r.orig);
        if (next !== r.out) { el.setAttribute(a, next); r.out = next; }
        return;
      }
      var out = tr(cur);
      rec[a] = { orig: cur, out: out };
      if (out !== cur) el.setAttribute(a, out);
    });
  }

  function walk(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1) return;
    doAttrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
    var n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }

  var observer = new MutationObserver(function (muts) {
    observer.disconnect();
    muts.forEach(function (m) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttrs(m.target);
      else m.addedNodes.forEach(walk);
    });
    observe();
  });
  function observe() {
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  function set(next) {
    if (MODES.indexOf(next) < 0 || next === mode) return;
    mode = next;
    try { localStorage.setItem(KEY, mode); } catch (e) { /* storage blocked */ }
    document.documentElement.setAttribute('data-lingo', mode);
    observer.disconnect();
    walk(document.body);
    observe();
    document.dispatchEvent(new CustomEvent('flingo-change', { detail: { mode: mode } }));
  }

  function start() {
    document.documentElement.setAttribute('data-lingo', mode);
    walk(document.body);
    observe();
  }

  window.FLingo = { get: function () { return mode; }, set: set, tr: function (s) { return tr(s); } };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
