/* Suche über Touren, Kategorien, Seiten und Blog – lokal im Browser, ohne Fremddienst */
(() => {
  const box = document.querySelector('[data-search]');
  if (!box) return;
  const input = box.querySelector('[data-search-input]'), res = box.querySelector('[data-search-res]');
  let IDX = null, sel = -1, last = null;
  const norm = s => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  async function load() { if (!IDX) IDX = await fetch('/bergfuehrer-demo/data/search.json').then(r => r.json()); return IDX; }
  function open(q) {
    last = document.activeElement;
    box.hidden = false; document.body.classList.add('search-open'); document.body.classList.remove('nav-open');
    input.value = q || ''; input.focus(); load().then(run);
  }
  function close() { box.hidden = true; document.body.classList.remove('search-open'); if (last && last.focus) last.focus(); }
  function hl(t, toks) {
    let s = esc(t);
    toks.forEach(k => { if (k.length < 2) return; const i = norm(t).indexOf(k); if (i >= 0) { const raw = t.substr(i, k.length); s = s.replace(esc(raw), '<mark>' + esc(raw) + '</mark>'); } });
    return s;
  }
  function run() {
    const q = norm(input.value.trim());
    sel = -1;
    if (!q) { res.innerHTML = ''; return; }
    const toks = q.split(/\s+/).filter(Boolean);
    const scored = [];
    for (const e of IDX) {
      const tt = norm(e.t);
      let sc = 0, ok = true;
      for (const k of toks) {
        const st = k.length > 5 ? k.slice(0, -1) : k;
        if (tt.startsWith(k)) sc += 6; else if (tt.includes(' ' + k)) sc += 5; else if (tt.includes(k)) sc += 4;
        else if (st !== k && tt.includes(st)) sc += 3.5;
        else if (e.x.includes(k)) sc += 1; else { ok = false; break; }
      }
      if (!ok) continue;
      sc += { Kategorie: 2.5, Seite: 2, Tour: 1, Blog: 0 }[e.k] || 0;
      scored.push([sc, e]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    const groups = {};
    scored.forEach(([, e]) => (groups[e.k] = groups[e.k] || []).push(e));
    const order = ['Kategorie', 'Tour', 'Seite', 'Blog'], lim = { Kategorie: 4, Tour: 8, Seite: 4, Blog: 3 };
    let html = '';
    order.forEach(k => {
      if (!groups[k]) return;
      const label = { Kategorie: 'Kategorien', Tour: `Touren (${groups[k].length})`, Seite: 'Seiten', Blog: 'Blog' }[k];
      html += `<div class="sres__grp">${label}</div>` + groups[k].slice(0, lim[k]).map(e =>
        `<a class="sres" href="${e.u}">${e.i ? `<img src="${e.i}" alt="" loading="lazy">` : '<span class="sres__ph"></span>'}<span><b>${hl(e.t, toks)}</b><span>${esc(e.m)}</span></span>${e.n ? `<span class="sres__n">${esc(e.n)}</span>` : ''}</a>`).join('');
    });
    if (groups.Tour && groups.Tour.length > lim.Tour) html += `<a class="sres" href="/bergfuehrer-demo/touren/"><span class="sres__ph"></span><span><b>Alle Touren im Tourfinder</b><span>Weitere Treffer mit Filtern eingrenzen</span></span></a>`;
    res.innerHTML = html || `<p class="sres__none">Nichts gefunden zu „${esc(input.value)}“. Ruf uns an, wir beraten dich gern: <a class="link" href="tel:+4988416270852">08841 627 08 52</a></p>`;
  }
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-search-open]'); if (o) { e.preventDefault(); open(); return; }
    if (e.target.closest('[data-search-close]') || e.target === box) close();
    const h = e.target.closest('[data-q]'); if (h && box.contains(h)) { input.value = h.dataset.q; run(); input.focus(); }
  });
  input.addEventListener('input', run);
  addEventListener('keydown', e => {
    if (!box.hidden) {
      const items = [...res.querySelectorAll('.sres')];
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); if (!items.length) return;
        sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach((x, i) => x.classList.toggle('is-sel', i === sel)); items[sel].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter' && document.activeElement === input) { const t = items[sel] || items[0]; if (t) location.href = t.getAttribute('href'); }
    } else if ((e.key === '/' || (e.key === 'k' && (e.ctrlKey || e.metaKey))) && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); open(); }
  });
})();
