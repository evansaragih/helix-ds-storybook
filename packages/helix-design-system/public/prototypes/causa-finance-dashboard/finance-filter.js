/* Toolbar Filter (Helix component, Notion-style): the row under a table's
   toolbar that shows and edits the active conditions.

     [ Sort chip ]  |  [ Filter chip ] [ Filter chip ] [ + Filter ]            Reset

   - Sort chip: "Sort" when empty, "N sorts" when set. Its panel lists the sort
     rules (a column select, a direction select, remove) and "+ Add sort".
   - Filter chip: one per condition, "Column: value". Its panel has a header with
     the column name and a remove button, a search box and a checkbox list.
   - "+ Filter" lists the columns not filtered yet; picking one adds its chip.
   - Reset clears every filter and sort.

   Stateless: a page passes the state in and re-renders on change.

     FToolbar.markup('tx', {
       fields:     [{ key: 'status', label: 'Status', options: [{ v: 'pending', label: 'Belum' }] }],
       sortFields: [{ key: 'date', label: 'Tanggal' }],
       filters:    { status: ['pending'] },          // key present = chip shown
       sorts:      [{ by: 'date', dir: 'asc' }],
     })
     document.addEventListener('ftoolbar-change', e => e.detail.id, e.detail.filters, e.detail.sorts)

   `FToolbar.open(id, 'add' | 'sort')` opens a panel from elsewhere (the table
   toolbar's filter and sort icon buttons). Needs finance-select.js (FSel). */
(function () {
  'use strict';

  var I = {
    sort:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/></svg>',
    filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18"/><path d="M7 12h10"/><path d="M10 18h4"/></svg>',
    chev:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    plus:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
    trash:  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 11a2 2 0 0 1-2 1.800H9a2 2 0 0 1-2-1.800L6 9Z"/></svg>',
    x:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    drag:   '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/></svg>',
  };

  var reg = {};          // id -> last cfg passed to markup()
  var anchor = {};       // id -> header icon button ([data-ftb] value) the open panel hangs from; none = hangs from its chip
  var openState = {};    // id -> 'sort' | 'add' | 'f:<key>' | null  (survives a page re-render)
  var revealed = {};     // id -> the empty row was opened from a toolbar icon (otherwise it stays hidden)

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function field(cfg, key) { return cfg.fields.filter(function (f) { return f.key === key; })[0]; }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }

  function filterLabel(cfg, key) {
    var f = field(cfg, key), vals = cfg.filters[key] || [];
    if (!f) return key;
    if (!vals.length) return f.label;
    var first = f.options.filter(function (o) { return String(o.v) === String(vals[0]); })[0];
    return f.label + ': ' + (vals.length === 1 ? (first ? first.label : vals[0]) : vals.length + ' dipilih');
  }

  function sortPanel(id, cfg) {
    var rows = cfg.sorts.map(function (s, i) {
      var used = cfg.sorts.map(function (x) { return x.by; });
      return '<div class="ftb-srow" data-i="' + i + '"><span class="ftb-drag">' + I.drag + '</span>' +
        FSel.markup('ftb|' + id + '|sf|' + i, cfg.sortFields.filter(function (f) { return f.key === s.by || used.indexOf(f.key) < 0; })
          .map(function (f) { return { v: f.key, label: f.label }; }), s.by, false) +
        FSel.markup('ftb|' + id + '|sd|' + i, [{ v: 'asc', label: 'Naik' }, { v: 'desc', label: 'Turun' }], s.dir, false) +
        '<button type="button" class="ftb-sdel" data-i="' + i + '" aria-label="Hapus urutan">' + I.x + '</button></div>';
    }).join('');
    var canAdd = cfg.sorts.length < cfg.sortFields.length;
    return '<div class="ftb-panel ftb-sortpanel"><div class="ftb-ph"><span>Sort</span></div>' +
      '<div class="ftb-pb">' + rows +
      (canAdd ? '<button type="button" class="ftb-sadd">' + I.plus + 'Add sort</button>' : '') + '</div></div>';
  }

  function filterPanel(cfg, key) {
    var f = field(cfg, key), vals = (cfg.filters[key] || []).map(String);
    return '<div class="ftb-panel" data-key="' + esc(key) + '">' +
      '<div class="ftb-ph"><span>' + esc(f.label) + '</span>' +
        '<button type="button" class="ftb-del" aria-label="Hapus filter">' + I.trash + '</button></div>' +
      '<input class="ftb-search" type="search" placeholder="Search ' + esc(f.label.toLowerCase()) + '" aria-label="Search">' +
      '<div class="ftb-list">' + f.options.map(function (o) {
        return '<label class="ftb-check" data-t="' + esc(String(o.label).toLowerCase()) + '"><input type="checkbox" value="' + esc(o.v) + '"' +
          (vals.indexOf(String(o.v)) >= 0 ? ' checked' : '') + '><span class="ftb-box"></span><span class="ftb-txt">' + esc(o.label) + '</span></label>';
      }).join('') + '</div></div>';
  }

  /* Column picker (the Research Dashboard's "Pilih filter…"): a search box over a
     plain list of columns. Used by "+ Filter" and the filter icon, and by the sort icon. */
  function pickPanel(cls, placeholder, items, itemCls) {
    return '<div class="ftb-panel ftb-menu ' + cls + '" role="menu">' +
      '<input class="ftb-search ftb-pick" type="search" placeholder="' + esc(placeholder) + '" aria-label="' + esc(placeholder) + '">' +
      '<div class="ftb-list">' + items.map(function (f) {
        return '<button type="button" class="' + itemCls + '" data-key="' + esc(f.key) + '" data-t="' + esc(f.label.toLowerCase()) + '" role="menuitem">' + esc(f.label) + '</button>';
      }).join('') + '</div></div>';
  }

  function markup(id, cfg) {
    cfg.filters = cfg.filters || {}; cfg.sorts = cfg.sorts || [];
    reg[id] = cfg;
    var o = openState[id];
    var keys = Object.keys(cfg.filters).filter(function (k) { return field(cfg, k); });
    var rest = cfg.fields.filter(function (f) { return keys.indexOf(f.key) < 0; });
    var n = cfg.sorts.length;
    var empty = !n && !keys.length && !revealed[id];
    if (o) setTimeout(function () { place(id); }, 0);   // markup is a string: place the panel once it is in the DOM
    return '<div class="ftb' + (empty ? ' empty' : '') + '" data-id="' + esc(id) + '">' +
      '<div class="ftb-main">' +
        '<div class="ftb-pop' + (o === 'sort' ? ' open' : '') + '" data-pop="sort">' +
          '<button type="button" class="ftb-chip' + (n ? ' sel' : '') + '" aria-haspopup="dialog">' + I.sort +
            '<span>' + (n ? n + (n === 1 ? ' sort' : ' sorts') : 'Sort') + '</span>' + I.chev + '</button>' + sortPanel(id, cfg) +
          pickPanel('ftb-sortadd', 'Pilih urutan\u2026', cfg.sortFields.filter(function (f) { return !cfg.sorts.some(function (x) { return x.by === f.key; }); }), 'ftb-sortopt') + '</div>' +
        '<span class="ftb-div" aria-hidden="true"></span>' +
        keys.map(function (k) {
          var sel = (cfg.filters[k] || []).length > 0;
          return '<div class="ftb-pop' + (o === 'f:' + k ? ' open' : '') + '" data-pop="f:' + esc(k) + '">' +
            '<button type="button" class="ftb-chip' + (sel ? ' sel' : '') + '" aria-haspopup="dialog">' + I.filter +
              '<span>' + esc(filterLabel(cfg, k)) + '</span>' + I.chev + '</button>' + filterPanel(cfg, k) + '</div>';
        }).join('') +
        (rest.length
          ? '<div class="ftb-pop' + (o === 'add' ? ' open' : '') + '" data-pop="add">' +
              '<button type="button" class="ftb-chip ghost" aria-haspopup="menu">' + I.plus + '<span>Filter</span></button>' +
              pickPanel('', 'Pilih filter\u2026', rest, 'ftb-addopt') + '</div>'
          : '') +
      '</div>' +
      '<button type="button" class="ftb-reset"' + (n || keys.length ? '' : ' disabled') + '>Reset</button>' +
    '</div>';
  }

  function emit(id, filters, sorts) {
    var el = document.querySelector('.ftb[data-id="' + id + '"]') || document;
    el.dispatchEvent(new CustomEvent('ftoolbar-change', { bubbles: true, detail: { id: id, filters: filters, sorts: sorts } }));
  }

  /* No conditions and nothing open: the row goes away again (Reset clears it for good). */
  function hideIfEmpty(id) {
    var cfg = reg[id], root = document.querySelector('.ftb[data-id="' + id + '"]');
    if (!cfg || !root || openState[id]) return;
    if (!cfg.sorts.length && !Object.keys(cfg.filters).length) { revealed[id] = false; root.classList.add('empty'); }
  }

  /* A panel opened from a header icon button hangs under that button (right edges
     aligned), not under its chip. The panel stays absolute inside its .ftb-pop, so
     it scrolls with the page; only its offset is computed. */
  function place(id) {
    var root = document.querySelector('.ftb[data-id="' + id + '"]');
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('.ftb-panel'), function (pn) { pn.style.left = pn.style.top = ''; });
    var btn = anchor[id] && document.querySelector('[data-ftb="' + anchor[id] + '"]');
    var open = openState[id], target = open === 'sortadd' ? root.querySelector('.ftb-sortadd')
      : open === 'sort' ? root.querySelector('.ftb-sortpanel') : root.querySelector('.ftb-pop.open > .ftb-panel');
    if (!btn || !target) return;
    var b = btn.getBoundingClientRect(), pop = target.parentNode.getBoundingClientRect();
    target.style.left = Math.round(b.right - target.offsetWidth - pop.left) + 'px';
    target.style.top = Math.round(b.bottom + 8 - pop.top) + 'px';
  }

  function setOpen(id, which, from) {
    openState[id] = which;
    if (!which || from !== undefined) anchor[id] = from || null;
    var root = document.querySelector('.ftb[data-id="' + id + '"]');
    if (!root) return;
    if (which) { revealed[id] = true; root.classList.remove('empty'); }
    Array.prototype.forEach.call(root.querySelectorAll('.ftb-pop'), function (p) {
      var name = p.getAttribute('data-pop');
      p.classList.toggle('open', which !== null && (name === which || (which === 'sortadd' && name === 'sort')));
      p.classList.toggle('pick', which === 'sortadd' && name === 'sort');
    });
    var first = which && root.querySelector('.ftb-pop.open:not(.pick) .ftb-search, .ftb-pop.open .ftb-pick, .ftb-pop.open .ftb-addopt');
    place(id);
    if (first) first.focus();
    if (!which) hideIfEmpty(id);
  }

  function closeAll() {
    Object.keys(openState).forEach(function (id) { if (openState[id]) setOpen(id, null); });
  }

  document.addEventListener('click', function (e) {
    // header icon buttons: <button data-ftb="tx:add"> / "tx:sort"
    var hb = e.target.closest('[data-ftb]');
    if (hb) {
      var parts = hb.getAttribute('data-ftb').split(':'), id = parts[0], which = parts[1];
      var cfg = reg[id];
      if (cfg) {
        if (which === 'add' && !cfg.fields.some(function (f) { return !(f.key in cfg.filters); })) which = 'sort';
        if (which === 'sort' && !cfg.sorts.length) which = 'sortadd';
        setOpen(id, openState[id] === which ? null : which, hb.getAttribute('data-ftb'));
      }
      e.stopPropagation();
      return;
    }
    var root = e.target.closest('.ftb');
    if (!root) { if (!e.target.closest('.fsel')) closeAll(); return; }
    var id2 = root.getAttribute('data-id'), cfg2 = reg[id2];
    var chip = e.target.closest('.ftb-chip');
    if (chip) {
      var which2 = chip.closest('.ftb-pop').getAttribute('data-pop');
      setOpen(id2, openState[id2] === which2 ? null : which2, null);
      return;
    }
    var addopt = e.target.closest('.ftb-addopt');
    if (addopt) {
      var f2 = copy(cfg2.filters); f2[addopt.getAttribute('data-key')] = [];
      openState[id2] = 'f:' + addopt.getAttribute('data-key');
      emit(id2, f2, cfg2.sorts); return;
    }
    if (e.target.closest('.ftb-del')) {
      var key = e.target.closest('.ftb-panel').getAttribute('data-key');
      var f3 = copy(cfg2.filters); delete f3[key];
      openState[id2] = null; emit(id2, f3, cfg2.sorts); return;
    }
    if (e.target.closest('.ftb-sadd')) {
      var used = cfg2.sorts.map(function (x) { return x.by; });
      var next = cfg2.sortFields.filter(function (f) { return used.indexOf(f.key) < 0; })[0];
      if (!next) return;
      openState[id2] = 'sort';
      emit(id2, cfg2.filters, cfg2.sorts.concat([{ by: next.key, dir: 'asc' }])); return;
    }
    var sopt = e.target.closest('.ftb-sortopt');
    if (sopt) {
      openState[id2] = 'sort';
      emit(id2, cfg2.filters, cfg2.sorts.concat([{ by: sopt.getAttribute('data-key'), dir: 'asc' }])); return;
    }
    var sdel = e.target.closest('.ftb-sdel');
    if (sdel) {
      var s2 = cfg2.sorts.slice(); s2.splice(+sdel.getAttribute('data-i'), 1);
      openState[id2] = 'sort'; emit(id2, cfg2.filters, s2); return;
    }
    if (e.target.closest('.ftb-reset')) { openState[id2] = null; revealed[id2] = false; emit(id2, {}, []); return; }
  });

  document.addEventListener('change', function (e) {
    var cb = e.target.closest && e.target.closest('.ftb-check input');
    if (!cb) return;
    var root = cb.closest('.ftb'), id = root.getAttribute('data-id'), cfg = reg[id];
    var panel = cb.closest('.ftb-panel'), key = panel.getAttribute('data-key');
    var vals = Array.prototype.map.call(panel.querySelectorAll('.ftb-check input:checked'), function (i) { return i.value; });
    var f = copy(cfg.filters); f[key] = vals;
    openState[id] = 'f:' + key;
    emit(id, f, cfg.sorts);
  });

  document.addEventListener('input', function (e) {
    if (!e.target.classList || !e.target.classList.contains('ftb-search')) return;
    var q = e.target.value.trim().toLowerCase();
    Array.prototype.forEach.call(e.target.closest('.ftb-panel').querySelectorAll('.ftb-check, .ftb-addopt, .ftb-sortopt'), function (l) {
      l.style.display = !q || l.getAttribute('data-t').indexOf(q) >= 0 ? '' : 'none';
    });
  });

  // sort rows use FSel: names are 'ftb|<id>|sf|<i>' (column) and 'ftb|<id>|sd|<i>' (direction)
  document.addEventListener('fsel-change', function (e) {
    var p = String(e.detail.name).split('|');
    if (p[0] !== 'ftb') return;
    var id = p[1], kind = p[2], i = +p[3], cfg = reg[id];
    if (!cfg) return;
    var s = copy(cfg.sorts);
    if (kind === 'sf') s[i].by = e.detail.value; else s[i].dir = e.detail.value;
    openState[id] = 'sort';
    emit(id, cfg.filters, s);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeAll();
  });

  /* Helpers so a page does not re-implement the semantics. */
  function test(filters, get) {      // get(row, key) -> the row's value for that column
    var keys = Object.keys(filters).filter(function (k) { return (filters[k] || []).length; });
    return function (row) {
      return keys.every(function (k) { return filters[k].map(String).indexOf(String(get(row, k))) >= 0; });
    };
  }
  function sortList(list, sorts, key, tie) {   // key(row, by) -> comparable; tie(a, b) -> stable fallback
    if (!sorts.length) return list;
    return list.slice().sort(function (a, b) {
      for (var i = 0; i < sorts.length; i++) {
        var k = sorts[i].by, sign = sorts[i].dir === 'desc' ? -1 : 1, x = key(a, k), y = key(b, k);
        var c = (typeof x === 'string' || typeof y === 'string') ? String(x).localeCompare(String(y)) : (x - y);
        if (c) return sign * c;
      }
      return tie ? tie(a, b) : 0;
    });
  }

  window.FToolbar = { markup: markup, open: function (id, which) { setOpen(id, which); }, test: test, sortList: sortList };
})();
