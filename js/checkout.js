/* Eigener Checkout: Termin → Teilnehmende → Prüfen (Formblatt, Zahlplan) → Zahlung. Demo, nichts wird gebucht. */
(async () => {
  const root = document.querySelector('[data-co]');
  if (!root) return;
  const stepsEl = root.querySelector('[data-steps]'), sumEl = root.querySelector('[data-summary]');
  const prog = [...root.querySelectorAll('.progress li')];
  const q = new URLSearchParams(location.search);
  const T = await fetch('/bergfuehrer-demo/data/tours.json').then(r => r.json());
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = n => n == null ? 'auf Anfrage' : n.toLocaleString('de-DE', { maximumFractionDigits: 0 }) + ' €';
  const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const D = iso => new Date(iso + 'T12:00');
  const dd = d => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
  const dl = iso => `${WD[D(iso).getDay()]} ${dd(D(iso))}`;
  const range = (a, b) => a === b ? dl(a) : `${WD[D(a).getDay()]} ${dd(D(a)).slice(0, 6)} – ${dl(b)}`;
  const seat = n => n <= 0 ? ['seat seat--full', 'Ausgebucht · Warteliste'] : n <= 3 ? ['seat seat--few', `Nur noch ${n} ${n === 1 ? 'Platz' : 'Plätze'}`] : ['seat', `${n} Plätze frei`];
  const I_OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#2F7D3B" stroke-width="2.6"/></svg>';
  const I_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="#1D1D1B" stroke-width="2"/><path d="M12 10.5v6M12 7v.5" stroke="#1D1D1B" stroke-width="2.4"/></svg>';
  const ARR = '<svg class="arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';

  // ---- Kundenportal (Demo-Platzhalter)
  if (q.get('portal')) {
    root.querySelector('.progress').hidden = true;
    stepsEl.innerHTML = `<section class="panel is-on"><span class="mark">Kundenportal</span><h2>Meine Buchungen</h2><p class="muted">Buchungsunterlagen, Sicherungsschein, Restzahlung, Packliste und Treffpunkt an einem Ort. Anmeldung ohne Passwort per Link.</p>
      <form class="grid2" data-portal><div class="field"><label for="p-nr">Buchungsnummer</label><input id="p-nr" placeholder="BF-2026-…" required></div><div class="field"><label for="p-m">E-Mail</label><input id="p-m" type="email" required></div><div><button class="btn btn--book">Anmelde-Link senden</button></div></form>
      <p class="ok-msg" data-pok>Demo: Hier käme jetzt der Anmelde-Link per E-Mail.</p></section>`;
    stepsEl.querySelector('[data-portal]').addEventListener('submit', e => { e.preventDefault(); stepsEl.querySelector('[data-pok]').style.display = 'block'; });
    sumEl.innerHTML = `<div class="summary__body"><h3>Im Portal</h3><ul class="incl">${['Buchungsbestätigung & Rechnung', 'Sicherungsschein', 'Restzahlung per Link', 'Packliste & Treffpunkt', 'Teilnehmerdaten nachtragen'].map(x => `<li>${x}</li>`).join('')}</ul></div>`;
    return;
  }

  const t = T.find(x => x.s === q.get('t'));
  if (!t || !t.deps.length) {
    root.querySelector('.progress').hidden = true;
    stepsEl.innerHTML = `<section class="panel is-on"><span class="mark">Buchen</span><h2>${t ? 'Noch keine Termine' : 'Welche Tour?'}</h2><p class="muted">${t ? `Für „${esc(t.t)}“ sind noch keine Termine veröffentlicht. Lass dich benachrichtigen oder frag einen Wunschtermin an.` : 'Wähle zuerst eine Tour und einen Termin.'}</p><p><a class="btn btn--book" href="${t ? `/bergfuehrer-demo/touren/${t.s}/#anfrage` : '/bergfuehrer-demo/touren/?frei=1'}">${t ? 'Zur Tour' : 'Zum Tourfinder'} ${ARR}</a></p></section>`;
    sumEl.hidden = true;
    return;
  }

  // ---- Leihausrüstung je Kategorie (Gebühr laut Preisliste, vor Ort)
  const RENT = {
    Klettersteig: [['ks', 'Klettersteigset & Helm', []]],
    Klettern: [['kl', 'Gurt & Helm', []], ['ksch', 'Kletterschuhe', ['schuh']]],
    Hochtouren: [['ht', 'Gurt, Helm, Steigeisen & Pickel', ['schuh']]],
    Zugspitze: [['ht', 'Gurt, Helm & Klettersteigset', []], ['st', 'Grödel oder Steigeisen', ['schuh']]],
    Winterbergsteigen: [['ht', 'Steigeisen, Pickel & Helm', ['schuh']], ['lvs', 'LVS-Gerät, Schaufel & Sonde', []]],
    Eisklettern: [['ei', 'Eisgeräte, Steigeisen & Helm', ['schuh']]],
    Skitouren: [['lvs', 'LVS-Gerät, Schaufel & Sonde', []], ['ski', 'Tourenski mit Fellen & Schuhen', ['schuh', 'groesse']]],
    Skitourenreisen: [['lvs', 'LVS-Gerät, Schaufel & Sonde', []]],
    Freeride: [['lvs', 'LVS-Gerät, Schaufel & Sonde', []], ['abs', 'Lawinenairbag-Rucksack', []]],
    Lawinenkurs: [['lvs', 'LVS-Gerät, Schaufel & Sonde', []]],
    Schneeschuh: [['ss', 'Schneeschuhe & Stöcke', []], ['lvs', 'LVS-Gerät, Schaufel & Sonde', []]],
  };
  const rentItems = RENT[t.cat] || [];

  // ---- Zustand
  const startDep = t.deps.find(d => d.a === q.get('d') && (!q.get('c') || d.c === q.get('c'))) || t.deps.find(d => d.n > 0) || t.deps[0];
  const S = { step: 0, dep: startDep, pax: 1, ez: 0, rent: {}, persons: [{}], c: { land: 'Deutschland' }, carpool: false, note: '', agb: false, fb: false, pay: 'ueberweisung' };
  const wait = () => S.dep.n <= 0;
  const maxPax = () => Math.max(1, Math.min(wait() ? 8 : S.dep.n, 8));
  const nights = () => Math.max(0, (D(S.dep.b) - D(S.dep.a)) / 864e5);
  const roomsOn = () => t.rooms && nights() > 0;

  function money() {
    const base = t.price * S.pax, ez = roomsOn() && t.ez ? t.ez * S.ez : 0, total = base + ez;
    const restDue = new Date(D(S.dep.a) - 30 * 864e5), now = new Date();
    const late = now >= restDue;
    const dep = late ? total : Math.min(100 * S.pax, total);
    return { base, ez, total, dep, rest: total - dep, restDue, late };
  }

  // ---- Zusammenfassung
  function summary() {
    const m = money(), [cls, lab] = seat(S.dep.n);
    const lines = [`<li><span>${S.pax} × Tourpreis à ${eur(t.price)}</span><span>${eur(m.base)}</span></li>`];
    if (roomsOn() && S.ez) lines.push(`<li><span>${S.ez} × Einzelzimmer</span><span>${t.ez ? eur(m.ez) : 'wird bestätigt'}</span></li>`);
    if (rentItems.some(r => S.rent[r[0]])) lines.push(`<li><span>Leihausrüstung</span><span>vor Ort</span></li>`);
    lines.push(`<li class="total"><span>Gesamt</span><span>${eur(m.total)}</span></li>`);
    if (!wait()) lines.push(`<li class="now"><span>${m.late ? 'Heute fällig (Gesamtbetrag)' : 'Heute fällig: Anzahlung'}</span><span>${eur(m.dep)}</span></li>`);
    sumEl.innerHTML = `<div class="summary__img"><img src="${t.imgL}" alt=""></div><div class="summary__body"><span class="small muted">${esc(t.cat)} · ${esc(t.dur)}</span><h3>${esc(t.t)}</h3>
      <div class="sign"><span class="sign__to">${range(S.dep.a, S.dep.b)}<span class="sign__sub"><span class="${cls}">${lab}</span></span></span></div>
      <ul class="lines">${lines.join('')}</ul>${wait() ? '<p class="small muted" style="margin:.8rem 0 0">Warteliste: Du zahlst erst, wenn ein Platz frei wird.</p>' : `<div class="paybadges"><span>Überweisung</span><span>PayPal</span><span>Kreditkarte</span><span>SEPA</span></div>`}
      ${t.pkg ? `<div class="note" style="margin-top:1rem">${I_OK}<span>Pauschalreise mit Sicherungsschein. Deine Zahlungen sind bei Insolvenz abgesichert.</span></div>` : ''}</div>`;
  }

  // ---- Schritt 1: Termin
  function step1() {
    const deps = t.deps.map((d, i) => {
      const [cls, lab] = seat(d.n);
      const meta = [d.c, d.g && 'mit ' + d.g, d.m && 'Treffpunkt ' + d.m].filter(Boolean).map(esc).join(' · ');
      return `<label class="opt"><input type="radio" name="dep" value="${i}" ${d === S.dep ? 'checked' : ''}><span class="opt__t">${range(d.a, d.b)}<small>${meta}</small></span><span class="${cls}">${lab}</span></label>`;
    }).join('');
    let rooms = '';
    if (roomsOn()) {
      const ezTxt = t.ez ? `+ ${eur(t.ez)} p. P.` : 'Zuschlag wird bestätigt';
      rooms = `<fieldset class="fs"><legend>Zimmer</legend>${S.pax === 1
        ? `<div class="opts"><label class="opt"><input type="radio" name="room" value="0" ${!S.ez ? 'checked' : ''}><span class="opt__t">Halbes Doppelzimmer<small>Wir teilen dir eine Zimmerpartnerin bzw. einen Zimmerpartner zu</small></span><span class="opt__p">inklusive</span></label>
           <label class="opt"><input type="radio" name="room" value="1" ${S.ez ? 'checked' : ''}><span class="opt__t">Einzelzimmer<small>Nach Verfügbarkeit</small></span><span class="opt__p">${ezTxt}</span></label></div>`
        : `<div class="opts"><div class="opt" style="cursor:default"><span></span><span class="opt__t">Davon im Einzelzimmer<small>Alle anderen im Doppelzimmer · ${ezTxt}</small></span><span class="stepper"><button type="button" data-ez="-1" aria-label="weniger" ${S.ez <= 0 ? 'disabled' : ''}>−</button><output>${S.ez}</output><button type="button" data-ez="1" aria-label="mehr" ${S.ez >= S.pax ? 'disabled' : ''}>+</button></span></div></div>`}
        ${t.hut ? `<p class="small muted" style="margin:.7rem 0 0">Auf Hütten wird meist im Lager oder Mehrbettzimmer übernachtet. Der Zimmerwunsch gilt für Hotels und Gasthöfe der Tour.</p>` : ''}</fieldset>`;
    }
    const rent = rentItems.length ? `<fieldset class="fs"><legend>Leihausrüstung</legend><div class="opts">${rentItems.map(([k, l, sz]) => `<label class="opt"><input type="checkbox" name="rent" value="${k}" ${S.rent[k] ? 'checked' : ''}><span class="opt__t">${l}<small>${sz.length ? 'Größen fragen wir im nächsten Schritt ab' : 'Ausgabe am Treffpunkt'}</small></span><span class="opt__p">vor Ort</span></label>`).join('')}</div><p class="small muted" style="margin:.7rem 0 0">Leihgebühr laut Preisliste, Abrechnung beim Bergführer. Eigene Ausrüstung? Dann einfach nichts wählen.</p></fieldset>` : '';
    return `<section class="panel" data-step="0"><span class="mark">Schritt 1 von 4</span><h2>Termin wählen</h2><p class="muted">Alle ${t.deps.length} Termine mit Plätzen aus dem Buchungssystem.</p>
      <fieldset class="fs"><legend>Termin</legend><div class="opts">${deps}</div></fieldset>
      <fieldset class="fs"><legend>Teilnehmende</legend><span class="stepper"><button type="button" data-pax="-1" aria-label="weniger" ${S.pax <= 1 ? 'disabled' : ''}>−</button><output>${S.pax}</output><button type="button" data-pax="1" aria-label="mehr" ${S.pax >= maxPax() ? 'disabled' : ''}>+</button></span> <span class="small muted" style="margin-left:.8rem">${wait() ? 'Warteliste' : `max. ${maxPax()} bei diesem Termin`}</span></fieldset>
      ${rooms}${rent}
      ${wait() ? `<div class="note note--y">${I_I}<span>Dieser Termin ist ausgebucht. Du kannst dich ohne Zahlung auf die Warteliste setzen, wir melden uns, sobald ein Platz frei wird.</span></div>` : ''}
      <div class="navrow"><a class="back" href="/bergfuehrer-demo/touren/${t.s}/">Zur Tour</a><button type="button" class="btn btn--book" data-next>Weiter zu den Daten ${ARR}</button></div></section>`;
  }

  // ---- Schritt 2: Teilnehmende
  const F = (id, label, val, o = {}) => `<div class="field"><label for="${id}">${label}${o.req === false ? ' <i>(freiwillig)</i>' : ''}</label>${o.sel
    ? `<select id="${id}">${o.sel.map(x => `<option ${x === val ? 'selected' : ''}>${x}</option>`).join('')}</select>`
    : `<input id="${id}" type="${o.type || 'text'}" value="${esc(val)}" ${o.req === false ? '' : 'required'} ${o.ac ? `autocomplete="${o.ac}"` : ''}>`}<span class="err">${o.err || 'Bitte ausfüllen'}</span></div>`;
  function step2() {
    const sizes = [...new Set(rentItems.filter(r => S.rent[r[0]]).flatMap(r => r[2]))];
    const ppl = Array.from({ length: S.pax }, (_, i) => {
      const p = S.persons[i] || (S.persons[i] = {});
      const sz = sizes.map(z => z === 'schuh' ? F(`p${i}-schuh`, 'Schuhgröße (EU)', p.schuh, { type: 'number' }) : F(`p${i}-groesse`, 'Körpergröße (cm)', p.groesse, { type: 'number' })).join('');
      return `<div class="person"><h3>Person ${i + 1} <small>${i ? 'reist mit' : 'bucht und reist mit'}</small></h3><div class="grid2">${F(`p${i}-vn`, 'Vorname', p.vn, { ac: i ? '' : 'given-name' })}${F(`p${i}-nn`, 'Nachname', p.nn, { ac: i ? '' : 'family-name' })}${sz}</div></div>`;
    }).join('');
    const c = S.c;
    return `<section class="panel" data-step="1"><span class="mark">Schritt 2 von 4</span><h2>Wer kommt mit?</h2><p class="muted">Nur was wir für den Vertrag und die Tour wirklich brauchen. Keine Ausweisnummer, keine Größen ohne Leihausrüstung.</p>
      ${ppl}
      <fieldset class="fs" style="margin-top:1.6rem"><legend>Kontakt der buchenden Person</legend>
        <div class="grid2">${F('c-mail', 'E-Mail', c.mail, { type: 'email', ac: 'email', err: 'Bitte eine gültige E-Mail eingeben' })}${F('c-tel', 'Telefon für Rückfragen', c.tel, { type: 'tel', ac: 'tel' })}</div>
        <div class="grid3" style="margin-top:.9rem">${F('c-str', 'Straße & Hausnummer', c.str, { ac: 'street-address' })}${F('c-plz', 'PLZ', c.plz, { ac: 'postal-code' })}${F('c-ort', 'Ort', c.ort, { ac: 'address-level2' })}</div>
        <div class="grid2" style="margin-top:.9rem">${F('c-land', 'Land', c.land, { sel: ['Deutschland', 'Österreich', 'Schweiz', 'Italien', 'Niederlande', 'anderes Land'] })}</div></fieldset>
      <details class="optional"${S.carpool || S.note ? ' open' : ''}><summary>Freiwillige Angaben</summary>
        <label class="check"><input type="checkbox" id="o-car" ${S.carpool ? 'checked' : ''}><span>Meine Kontaktdaten dürfen an andere Teilnehmende weitergegeben werden, um Fahrgemeinschaften zu bilden.</span></label>
        <div class="field"><label for="o-note">Nachricht ans Büro <i>(z. B. Ernährung, Vorerfahrung)</i></label><textarea id="o-note" rows="3">${esc(S.note)}</textarea></div></details>
      <div class="note">${I_I}<span>Pass- oder Gesundheitsdaten fragen wir nur ab, wenn eine Reise sie verlangt, und dann sicher im Kundenportal.</span></div>
      <div class="navrow"><button type="button" class="back" data-prev>Termin</button><button type="button" class="btn btn--book" data-next>Weiter zur Übersicht ${ARR}</button></div></section>`;
  }

  // ---- Schritt 3: Prüfen
  const FORMBLATT = `<p>Bei der Ihnen angebotenen Kombination von Reiseleistungen handelt es sich um eine Pauschalreise im Sinne der Richtlinie (EU) 2015/2302. Daher können Sie alle EU-Rechte in Anspruch nehmen, die für Pauschalreisen gelten. Die Bergführer tragen die volle Verantwortung für die ordnungsgemäße Durchführung der gesamten Pauschalreise.</p>
    <p>Zudem verfügen Die Bergführer über die gesetzlich vorgeschriebene Absicherung für die Rückzahlung Ihrer Zahlungen und, falls der Transport in der Pauschalreise inbegriffen ist, zur Sicherstellung Ihrer Rückbeförderung im Fall der Insolvenz.</p>
    <p><strong>Wichtigste Rechte nach der Richtlinie (EU) 2015/2302</strong></p>
    <ul><li>Die Reisenden erhalten alle wesentlichen Informationen über die Pauschalreise vor Abschluss des Pauschalreisevertrags.</li><li>Es haftet immer mindestens ein Unternehmer für die ordnungsgemäße Erbringung aller im Vertrag inbegriffenen Reiseleistungen.</li><li>Die Reisenden erhalten eine Notruftelefonnummer oder Angaben zu einer Kontaktstelle, über die sie sich mit dem Reiseveranstalter in Verbindung setzen können.</li><li>Die Reisenden können die Pauschalreise innerhalb einer angemessenen Frist und unter Umständen unter zusätzlichen Kosten auf eine andere Person übertragen.</li><li>Der Preis der Pauschalreise darf nur erhöht werden, wenn bestimmte Kosten steigen und dies im Vertrag ausdrücklich vorgesehen ist, und in jedem Fall bis spätestens 20 Tage vor Beginn. Übersteigt die Erhöhung 8 %, kann der Reisende vom Vertrag zurücktreten.</li><li>Die Reisenden können ohne Rücktrittsgebühr vom Vertrag zurücktreten, wenn andere wesentliche Bestandteile der Pauschalreise erheblich geändert werden.</li><li>Bei außergewöhnlichen Umständen vor Reisebeginn ist ein Rücktritt ohne Gebühr möglich, sonst jederzeit gegen eine angemessene Rücktrittsgebühr.</li><li>Die Reisenden haben Anspruch auf Preisminderung und/oder Schadenersatz, wenn Reiseleistungen nicht oder nicht ordnungsgemäß erbracht werden.</li><li>Der Reiseveranstalter leistet Beistand, wenn sich der Reisende in Schwierigkeiten befindet.</li><li>Im Fall der Insolvenz des Reiseveranstalters werden Zahlungen zurückerstattet.</li></ul>
    <p class="small muted">Kundengeldabsicherer und Kontaktdaten stehen im Sicherungsschein. (In der Demo ein Platzhalter.)</p>`;
  function step3() {
    const m = money(), d = S.dep;
    const ppl = S.persons.slice(0, S.pax).map(p => esc(`${p.vn} ${p.nn}`)).join(', ');
    const rent = rentItems.filter(r => S.rent[r[0]]).map(r => r[1]).join(', ');
    const rows = [['Tour', esc(t.t)], ['Termin', `${range(d.a, d.b)}${d.c ? ` · ${esc(d.c)}` : ''}`], ['Teilnehmende', `${S.pax} · ${ppl}`]];
    if (d.g) rows.push(['Bergführer', esc(d.g)]);
    if (d.m) rows.push(['Treffpunkt', esc(d.m)]);
    if (roomsOn()) rows.push(['Zimmer', S.ez ? `${S.ez} × Einzelzimmer${S.pax - S.ez ? `, ${S.pax - S.ez} × Doppelzimmer` : ''}` : 'Doppelzimmer']);
    if (rent) rows.push(['Leihausrüstung', esc(rent)]);
    rows.push(['Kontakt', `${esc(S.c.mail)} · ${esc(S.c.tel)}`]);
    const plan = wait() ? '' : `<fieldset class="fs"><legend>Zahlplan</legend><table class="plan"><thead><tr><th>Zahlung</th><th>Fällig</th><th class="r">Betrag</th></tr></thead><tbody>
      ${m.late ? `<tr><td><b>Gesamtbetrag</b><br><span class="small muted">Reisebeginn in weniger als 30 Tagen</span></td><td>nach Vertragsschluss${t.pkg ? ' und Erhalt des Sicherungsscheins' : ''}</td><td class="r"><b>${eur(m.total)}</b></td></tr>`
        : `<tr><td><b>Anzahlung</b><br><span class="small muted">100 € pro Person</span></td><td>nach Vertragsschluss${t.pkg ? ' und Erhalt des Sicherungsscheins' : ''}</td><td class="r"><b>${eur(m.dep)}</b></td></tr>
           <tr><td><b>Restzahlung</b><br><span class="small muted">Zahlungslink per E-Mail</span></td><td>bis ${dd(m.restDue)}<br><span class="small muted">30 Tage vor Beginn</span></td><td class="r"><b>${eur(m.rest)}</b></td></tr>`}
      </tbody></table></fieldset>`;
    const fb = t.pkg && !wait() ? `<div class="formblatt"><div class="formblatt__head"><b>Formblatt zur Unterrichtung bei einer Pauschalreise</b><a class="btn btn--y btn--sm" href="#" data-pdf>PDF</a></div><div class="formblatt__body" tabindex="0">${FORMBLATT}</div></div>` : '';
    return `<section class="panel" data-step="2"><span class="mark">Schritt 3 von 4</span><h2>${wait() ? 'Warteliste prüfen' : 'Alles richtig?'}</h2><p class="muted">${t.pkg && !wait() ? 'Diese Tour ist eine Pauschalreise. Vor dem Vertrag bekommst du das gesetzliche Formblatt, vor der ersten Zahlung den Sicherungsschein.' : 'Bitte prüfe deine Angaben.'}</p>
      <table class="plan"><tbody>${rows.map(([a, b]) => `<tr><th scope="row" style="width:32%">${a}</th><td>${b}</td></tr>`).join('')}</tbody></table>
      <p style="margin:-.6rem 0 1.8rem"><button type="button" class="link" data-goto="1" style="background:none;border:0;cursor:pointer;padding:0;font:inherit">Angaben ändern</button></p>
      ${fb}${plan}
      ${t.pkg && !wait() ? `<label class="check" data-chk="fb"><input type="checkbox" id="k-fb" ${S.fb ? 'checked' : ''}><span>Ich habe das Formblatt zur Unterrichtung bei einer Pauschalreise erhalten.</span></label>` : ''}
      <label class="check" data-chk="agb"><input type="checkbox" id="k-agb" ${S.agb ? 'checked' : ''}><span>Ich akzeptiere die <a class="link" href="https://www.die-bergfuehrer.de/kontakt/agb/" target="_blank" rel="noopener">Reise- und Geschäftsbedingungen</a> und habe die <a class="link" href="https://www.die-bergfuehrer.de/kontakt/datenschutzerklaerung/" target="_blank" rel="noopener">Datenschutzhinweise</a> gelesen.</span></label>
      ${wait() ? '' : `<div class="note">${I_I}<span>Tipp: Eine Reiserücktrittsversicherung schützt dich bei Krankheit vor Stornokosten. Sie ist nicht im Preis enthalten.</span></div>`}
      <div class="navrow"><button type="button" class="back" data-prev>Daten</button><button type="button" class="btn btn--book" data-next>${wait() ? 'Auf die Warteliste' : 'Weiter zur Zahlung'} ${ARR}</button></div></section>`;
  }

  // ---- Schritt 4: Zahlung
  const PAY = { ueberweisung: ['Überweisung', 'Rechnung mit Sicherungsschein kommt per E-Mail'], paypal: ['PayPal', 'Weiterleitung zu PayPal'], karte: ['Kreditkarte', 'Sichere Eingabe beim Zahlungsdienstleister'], sepa: ['SEPA-Lastschrift', 'Mandat beim Zahlungsdienstleister'] };
  function step4() {
    const m = money();
    return `<section class="panel" data-step="3"><span class="mark">Schritt 4 von 4</span><h2>Zahlung</h2><p class="muted">Heute ${m.late ? 'zahlst du den Gesamtbetrag' : 'zahlst du nur die Anzahlung'}: <strong>${eur(m.dep)}</strong>.${m.late ? '' : ` Die Restzahlung von ${eur(m.rest)} ist am ${dd(m.restDue)} fällig, du bekommst vorher einen Zahlungslink.`}</p>
      <fieldset class="fs"><legend>Zahlart</legend><div class="opts">${Object.entries(PAY).map(([k, [l, s]]) => `<label class="opt"><input type="radio" name="pay" value="${k}" ${S.pay === k ? 'checked' : ''}><span class="opt__t">${l}<small>${s}</small></span><span></span></label>`).join('')}</div></fieldset>
      <div class="note note--y">${I_I}<span>Deine Zahlungsdaten gibst du beim Zahlungsanbieter ein, nie auf dieser Seite.${t.pkg ? ' Der Sicherungsschein liegt der Bestätigung bei, bevor die Anzahlung fällig wird.' : ''}</span></div>
      <div class="navrow"><button type="button" class="back" data-prev>Übersicht</button><button type="button" class="btn btn--book" data-next>Zahlungspflichtig buchen</button></div>
      <p class="small muted" style="text-align:right;margin-top:.6rem">Demo: Es wird nichts gebucht und nichts bezahlt.</p></section>`;
  }

  // ---- Fertig
  function done() {
    const nr = 'BF-2026-' + String(4000 + Math.floor(Math.random() * 5000));
    const m = money(), d = S.dep;
    const docs = wait() ? [['Wartelisten-Bestätigung', 'per E-Mail']] : [['Buchungsbestätigung', 'PDF'], ...(t.pkg ? [['Sicherungsschein', 'PDF'], ['Formblatt', 'PDF']] : []), [m.late ? 'Rechnung' : 'Rechnung Anzahlung', 'PDF'], ['Packliste', 'PDF']];
    prog.forEach(li => { li.classList.remove('is-on'); li.classList.add('is-done'); });
    return `<section class="panel done"><span class="mark">${wait() ? 'Warteliste' : 'Gebucht'} · Nr. ${nr}</span><h2>${wait() ? 'Du stehst auf der Warteliste.' : 'Danke! Deine Tour ist gebucht.'}</h2>
      <p class="lead">Die Bestätigung geht an <strong>${esc(S.c.mail)}</strong>. ${wait() ? 'Sobald ein Platz frei wird, melden wir uns. Bezahlt wird erst dann.' : `Heute fällig: ${eur(m.dep)} per ${PAY[S.pay][0]}.`}</p>
      <a class="sign" href="/bergfuehrer-demo/touren/${t.s}/"><span class="sign__to">${esc(t.t)}<span class="sign__sub">${range(d.a, d.b)}${d.m ? ' · Treffpunkt ' + esc(d.m) : ''}</span></span><span class="sign__time"><small>Personen</small>${S.pax}</span></a>
      <div class="docs">${docs.map(([a, b]) => `<a class="doc" href="#" data-pdf><i></i><span>${a}<small>${b}</small></span></a>`).join('')}</div>
      <p>${wait() ? '' : `Restzahlung, Packliste und Treffpunkt findest du jederzeit im <a class="link" href="/bergfuehrer-demo/buchen/?portal=1">Kundenportal</a>. `}Fragen? <a class="link" href="tel:+4988416270852">08841 627 08 52</a></p>
      <p class="small muted" style="margin-top:2rem">Demo-Ende: Es wurde nichts gebucht und keine Daten wurden übertragen.</p></section>`;
  }

  // ---- Validierung & Einlesen
  function validate(panel) {
    let bad = null;
    panel.querySelectorAll('.field').forEach(f => {
      const el = f.querySelector('input[required]'); if (!el) return;
      const ok = el.checkValidity() && el.value.trim() !== '';
      f.classList.toggle('is-err', !ok);
      if (!ok && !bad) bad = el;
    });
    panel.querySelectorAll('[data-chk]').forEach(c => {
      const ok = c.querySelector('input').checked;
      c.classList.toggle('is-err', !ok);
      if (!ok && !bad) bad = c.querySelector('input');
    });
    if (bad) bad.focus();
    return !bad;
  }

  function read(panel) {
    const v = id => { const el = panel.querySelector('#' + id); return el ? el.value : undefined; };
    if (S.step === 1) {
      S.persons = Array.from({ length: S.pax }, (_, i) => { const p = S.persons[i] || {}; return { vn: v(`p${i}-vn`), nn: v(`p${i}-nn`), schuh: v(`p${i}-schuh`) ?? p.schuh, groesse: v(`p${i}-groesse`) ?? p.groesse }; });
      S.c = { mail: v('c-mail'), tel: v('c-tel'), str: v('c-str'), plz: v('c-plz'), ort: v('c-ort'), land: v('c-land') };
      S.carpool = panel.querySelector('#o-car').checked; S.note = v('o-note');
    }
    if (S.step === 2) { S.agb = panel.querySelector('#k-agb').checked; const fb = panel.querySelector('#k-fb'); S.fb = fb ? fb.checked : true; }
  }

  // ---- Rendern
  const VIEWS = [step1, step2, step3, step4];
  function render(scroll) {
    stepsEl.innerHTML = S.step > 3 ? done() : VIEWS[S.step]();
    const panel = stepsEl.querySelector('.panel');
    panel.classList.add('is-on');
    if (S.step <= 3) prog.forEach((li, i) => { li.classList.toggle('is-on', i === S.step); li.classList.toggle('is-done', i < S.step); });
    prog[3].textContent = wait() ? 'Warteliste' : 'Zahlung';
    summary();
    if (scroll) root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    bind(panel);
  }

  function bind(p) {
    p.querySelectorAll('input[name=dep]').forEach(r => r.addEventListener('change', () => {
      S.dep = t.deps[+r.value]; S.pax = Math.min(S.pax, maxPax()); S.ez = Math.min(S.ez, S.pax); render();
    }));
    p.querySelectorAll('[data-pax]').forEach(b => b.addEventListener('click', () => {
      S.pax = Math.max(1, Math.min(maxPax(), S.pax + +b.dataset.pax)); S.ez = Math.min(S.ez, S.pax); render();
    }));
    p.querySelectorAll('[data-ez]').forEach(b => b.addEventListener('click', () => { S.ez = Math.max(0, Math.min(S.pax, S.ez + +b.dataset.ez)); render(); }));
    p.querySelectorAll('input[name=room]').forEach(r => r.addEventListener('change', () => { S.ez = +r.value; summary(); }));
    p.querySelectorAll('input[name=rent]').forEach(r => r.addEventListener('change', () => { S.rent[r.value] = r.checked; summary(); }));
    p.querySelectorAll('input[name=pay]').forEach(r => r.addEventListener('change', () => { S.pay = r.value; }));
    p.querySelectorAll('[data-pdf]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); alert('Demo: Hier öffnet sich das PDF.'); }));
    p.querySelectorAll('.field input, .field select').forEach(el => el.addEventListener('input', () => el.closest('.field').classList.remove('is-err')));
    p.querySelectorAll('[data-chk] input').forEach(el => el.addEventListener('change', () => el.closest('[data-chk]').classList.remove('is-err')));
    const n = p.querySelector('[data-next]');
    if (n) n.addEventListener('click', () => {
      if (S.step === 1 || S.step === 2) { if (!validate(p)) return; read(p); }
      S.step = (wait() && S.step === 2) ? 4 : S.step + 1;
      render(true);
    });
    const b = p.querySelector('[data-prev]');
    if (b) b.addEventListener('click', () => { if (S.step === 1 || S.step === 2) read(p); S.step--; render(true); });
    p.querySelectorAll('[data-goto]').forEach(g => g.addEventListener('click', () => { read(p); S.step = +g.dataset.goto; render(true); }));
  }

  render();
})();
