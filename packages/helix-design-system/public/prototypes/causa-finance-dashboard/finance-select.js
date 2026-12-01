/* Select (Helix Select / Dropdown): a button trigger + a floating list, not the
   browser's <select>. One document-level handler drives every instance, so the
   pages can re-render their markup freely.

     FSel.markup('rows', [10, 50, 100], 50, true)   // name, options, value, opens upward

   Choosing an option dispatches a bubbling `fsel-change` event on the control:
     document.addEventListener('fsel-change', e => e.detail.name, e.detail.value)
   Keys: Enter / Space / ArrowDown open, ArrowUp / ArrowDown move, Esc closes. */
(function () {
  'use strict';

  var CHEV = '<svg class="fsel-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  var CHECK = '<svg class="fsel-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  /* Options are values, or { v, label }. opts: { pill: true } draws the trigger
     as a filter pill; { prefix: 'Status: ' } is written before the chosen label. */
  function markup(name, options, value, up, opts) {
    opts = opts || {};
    var prefix = opts.prefix || '';
    var list = options.map(function (o) { return (o !== null && typeof o === 'object') ? o : { v: o, label: o }; });
    var cur = list.filter(function (o) { return String(o.v) === String(value); })[0] || list[0];
    return '<div class="fsel' + (up ? ' fsel-up' : '') + (opts.pill ? ' fsel-pill' : '') + '" data-name="' + name + '" data-value="' + value + '" data-prefix="' + prefix + '">' +
      '<button type="button" class="fsel-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="' + name + '">' +
        '<span class="fsel-v">' + prefix + cur.label + '</span>' + CHEV + '</button>' +
      '<div class="fsel-menu" role="listbox">' +
        list.map(function (o) {
          return '<button type="button" role="option" class="fsel-opt" data-v="' + o.v + '" aria-selected="' +
            (String(o.v) === String(value)) + '"><span>' + o.label + '</span>' + CHECK + '</button>';
        }).join('') +
      '</div></div>';
  }

  function closeAll(except) {
    Array.prototype.forEach.call(document.querySelectorAll('.fsel.open'), function (f) {
      if (f === except) return;
      f.classList.remove('open');
      f.querySelector('.fsel-btn').setAttribute('aria-expanded', 'false');
    });
  }

  function open(f) {
    closeAll(f);
    f.classList.add('open');
    f.querySelector('.fsel-btn').setAttribute('aria-expanded', 'true');
    var cur = f.querySelector('.fsel-opt[aria-selected="true"]') || f.querySelector('.fsel-opt');
    if (cur) cur.focus();
  }

  function choose(opt) {
    var f = opt.closest('.fsel'), v = opt.getAttribute('data-v');
    var changed = f.getAttribute('data-value') !== v;
    f.setAttribute('data-value', v);
    f.querySelector('.fsel-v').textContent = (f.getAttribute('data-prefix') || '') + opt.querySelector('span').textContent;
    Array.prototype.forEach.call(f.querySelectorAll('.fsel-opt'), function (o) {
      o.setAttribute('aria-selected', String(o === opt));
    });
    closeAll();
    f.querySelector('.fsel-btn').focus();
    if (changed) {
      f.dispatchEvent(new CustomEvent('fsel-change', { bubbles: true, detail: { name: f.getAttribute('data-name'), value: v } }));
    }
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.fsel-btn');
    if (btn) {
      var f = btn.closest('.fsel');
      if (f.classList.contains('open')) closeAll(); else open(f);
      return;
    }
    var opt = e.target.closest('.fsel-opt');
    if (opt) { choose(opt); return; }
    closeAll();
  });

  document.addEventListener('keydown', function (e) {
    var f = e.target.closest && e.target.closest('.fsel');
    if (e.key === 'Escape') {
      var openOne = document.querySelector('.fsel.open');
      if (openOne) { closeAll(); openOne.querySelector('.fsel-btn').focus(); }
      return;
    }
    if (!f) return;
    if (e.target.classList.contains('fsel-btn') && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault(); open(f); return;
    }
    if (e.target.classList.contains('fsel-opt') && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      var opts = Array.prototype.slice.call(f.querySelectorAll('.fsel-opt'));
      var i = opts.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1);
      if (opts[i]) opts[i].focus();
    }
  });

  window.FSel = { markup: markup };
})();
