/* Merkliste: gemerkte Touren als Karten */
(async () => {
  const list = document.querySelector('[data-favlist]'), empty = document.querySelector('[data-favempty]');
  if (!list) return;
  const T = await fetch('/bergfuehrer-demo/data/tours.json').then(r => r.json());
  const by = Object.fromEntries(T.map(t => [t.s, t]));
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const eur = n => n == null ? 'auf Anfrage' : n.toLocaleString('de-DE') + ' €';
  const dd = iso => { const d = new Date(iso + 'T12:00'); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`; };
  const HEART = document.querySelector('.icobtn svg') ? document.querySelector('.icobtn[href="/bergfuehrer-demo/merkliste/"] svg').outerHTML : '♥';
  function render() {
    const f = (window.__favGet ? window.__favGet() : []).filter(s => by[s]);
    empty.hidden = f.length > 0;
    list.innerHTML = f.map(s => {
      const t = by[s], nx = t.deps.find(d => d.n > 0);
      const seat = nx ? (nx.n <= 3 ? `<span class="seat seat--few">Nur noch ${nx.n} ${nx.n === 1 ? 'Platz' : 'Plätze'}</span>` : `<span class="seat">${nx.n} Plätze frei</span>`) : '<span class="seat seat--none">Wunschtermin anfragen</span>';
      return `<article class="card" data-s="${s}"><div class="card__img"><img src="${t.img}" alt="" loading="lazy"><span class="card__tag">${esc(t.tag)}</span></div>
<button type="button" class="fav" data-fav="${s}" aria-pressed="true" aria-label="${esc(t.t)} von der Merkliste nehmen">${HEART}</button>
<div class="card__body"><h3><a class="card__link" href="/bergfuehrer-demo/touren/${s}/">${esc(t.t)}</a></h3><div class="card__meta"><span>${esc(t.dur)}</span><span>${esc((t.region || '').split(' · ')[0])}</span></div>
<div class="card__foot"><div class="card__next">${nx ? 'Nächster Termin' : 'Termine'}<b>${nx ? dd(nx.a) : 'In Planung'}</b>${seat}</div><div class="price"><small>ab</small>${eur(t.price)}</div></div></div></article>`;
    }).join('');
    window.__favPaint && window.__favPaint();
  }
  document.addEventListener('fav-change', render);
  render();
})();
