/* FProfile - profile dropdown under the navbar profile button (Figma: Menu Profil).
 * One card: header (avatar, name, role) / divider / "Terminologi Tampilan" with
 * Finance and Management / divider / Profile & Akun / Keluar. The lingo choice goes through FLingo.
 */
(function () {
  'use strict';

  var ICON = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>',
    person: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 3.500a3.250 3.250 0 1 1 0 6.500 3.250 3.250 0 0 1 0-6.500Zm0 14.200a8 8 0 0 1-6-2.700c.1-2 4-3.100 6-3.100s5.900 1.100 6 3.100a8 8 0 0 1-6 2.700Z"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>'
  };

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function mount(btn) {
    var avatar = btn.querySelector('.pf-avatar');
    var nameEl = btn.querySelector('.pf-name');
    var initials = avatar ? avatar.textContent : '';
    var name = nameEl ? nameEl.textContent : 'Finance Admin';

    var wrap = el('div', 'pfm');
    btn.parentNode.insertBefore(wrap, btn);
    wrap.appendChild(btn);

    var panel = el('div', 'pfm-panel');
    panel.id = 'pfmPanel';
    panel.setAttribute('role', 'menu');
    panel.setAttribute('aria-label', 'Menu profil');
    panel.setAttribute('data-lingo-skip', '');

    var head = el('div', 'pfm-head',
      '<span class="pfm-avatar" aria-hidden="true">' + initials + '</span>' +
      '<span class="pfm-who"><span class="pfm-name">' + name + '</span><span class="pfm-role">Tim Finance</span></span>');

    var body = el('div', 'pfm-body');
    body.appendChild(head);
    body.appendChild(el('div', 'pfm-div'));
    body.appendChild(el('div', 'pfm-cap', 'Terminologi Tampilan'));
    var group = el('div', 'pfm-group');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'Terminologi Tampilan');
    [['fin', 'Finance'], ['mgt', 'Management']].forEach(function (o) {
      var b = el('button', 'pfm-item pfm-opt', '<span>' + o[1] + '</span>' + ICON.check);
      b.type = 'button';
      b.setAttribute('role', 'menuitemradio');
      b.setAttribute('data-lingo', o[0]);
      group.appendChild(b);
    });
    body.appendChild(group);
    body.appendChild(el('div', 'pfm-div'));
    var prof = el('button', 'pfm-item', ICON.person + '<span>Profile &amp; Akun</span>');
    prof.type = 'button'; prof.setAttribute('role', 'menuitem');
    var out = el('button', 'pfm-item pfm-danger', ICON.out + '<span>Keluar</span>');
    out.type = 'button'; out.setAttribute('role', 'menuitem');
    body.appendChild(prof);
    body.appendChild(out);

    panel.appendChild(body);
    wrap.appendChild(panel);

    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'pfmPanel');

    function sync() {
      var m = window.FLingo ? window.FLingo.get() : 'fin';
      group.querySelectorAll('.pfm-opt').forEach(function (b) {
        b.setAttribute('aria-checked', String(b.getAttribute('data-lingo') === m));
      });
    }
    function setOpen(open) {
      wrap.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
      if (open) { sync(); var first = group.querySelector('.pfm-opt[aria-checked="true"]') || group.querySelector('.pfm-opt'); if (first) first.focus(); }
    }

    btn.addEventListener('click', function (e) { e.stopPropagation(); setOpen(!wrap.classList.contains('open')); });
    group.addEventListener('click', function (e) {
      var b = e.target.closest('.pfm-opt');
      if (!b) return;
      if (window.FLingo) window.FLingo.set(b.getAttribute('data-lingo'));
      sync();
      // like the Figma menu: the choice applies at once and the menu stays open, so both lingos can be compared
    });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (!wrap.classList.contains('open')) return;
      if (e.key === 'Escape') { setOpen(false); btn.focus(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var items = Array.prototype.slice.call(panel.querySelectorAll('.pfm-item'));
        var i = items.indexOf(document.activeElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
        e.preventDefault();
      }
    });
    sync();
  }

  function init() {
    var btn = document.querySelector('.btn-profile');
    if (btn) mount(btn);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
