/*
 * Ablaufplanung: zeichnet den Zeitstrahl aus der Planung (JSON im Seitenquelltext).
 * - X-Achse: Monatsraster (Startmonat und Anzahl Monate aus der Planung), intern in Halbmonaten.
 * - Zeilen: eine je Prozess, darin auf Wunsch eine Spur je Dienstleister; zeitlich überlappende Kästchen
 *   stehen untereinander, ein Schritt mehrerer Dienstleister reicht über deren Spuren.
 * - Ansicht „Übersicht“: schmale Balken in echter Länge mit Titel, Details per Klick im Fenster;
 *   Ansicht „Details“: volle Karten mit Stichpunkten und Übergaben.
 * - Oben eine Zeile mit Meilensteinen, Pausen schraffiert über alle Zeilen, Linie für „heute“.
 * - Farben je Dienstleister (Balken, Nummer, Kennzeichen, Spur); Meilensteine dunkel mit Raute in Prozessfarbe.
 * - Übergaben: auf jedem Kästchen als „→ Nr.“; Pfeile wahlweise nur für den Schritt unter der Maus
 *   (Vorgabe), für alle (dünn, grau, rechtwinklig; der gewählte Schritt farbig) oder aus.
 * - Filter: Prozesse, Pfeile, Ansicht und Spuren umschalten (je Browser gemerkt).
 * Auf der Menüseite zusätzlich Bearbeitung; gespeichert wird die ganze Planung über ein Formular,
 * der Server prüft und bereinigt sie (src/ablaufplanung.php).
 */
(() => {
  'use strict';
  const root = document.querySelector('[data-ablauf]');
  if (!root) return;
  const plan = JSON.parse(root.querySelector('[data-ablauf-data]').textContent);
  const editable = root.hasAttribute('data-ablauf-edit');
  const HIDDEN_KEY = 'ablauf-ausgeblendete-prozesse';
  const EDIT_KEY = 'ablauf-bearbeiten';
  const ARROWS_KEY = 'ablauf-pfeile';
  const VIEW_KEY = 'ablauf-ansicht';
  const SWIM_KEY = 'ablauf-spuren';
  const PALETTE = ['#ee0000', '#2c57d2', '#009864', '#ff8f00', '#9b348e', '#00acd3', '#ffc900', '#444444'];
  const MIN_SPAN = 4; // Mindestbreite eines Kästchens in Halbmonaten (2 Monate), damit der Text lesbar bleibt
  const MONTHS = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];

  const storage = (store, key, value) => {
    try {
      if (value === undefined) return store.getItem(key);
      store.setItem(key, value);
    } catch (e) { /* Speicher gesperrt: Einstellung gilt dann nur bis zum Neuladen */ }
    return null;
  };
  let hidden = new Set();
  try { hidden = new Set(JSON.parse(storage(localStorage, HIDDEN_KEY) || '[]')); } catch (e) { hidden = new Set(); }
  let editMode = editable && storage(sessionStorage, EDIT_KEY) === '1';
  const storedArrows = storage(localStorage, ARROWS_KEY);
  let arrowMode = storedArrows === '0' || storedArrows === 'aus' ? 'aus' : storedArrows === 'alle' ? 'alle' : 'auswahl';
  let focusId = null; // Schritt unter der Maus bzw. mit Tastaturfokus
  let overview = storage(localStorage, VIEW_KEY) !== 'details';
  let swimlanes = storage(localStorage, SWIM_KEY) !== '0';
  plan.entries.forEach(e => { e.flows = e.flows || []; e.actors = e.actors || []; });

  // ---------- Hilfen ----------
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  };
  const processById = id => plan.processes.find(p => p.id === id);
  const actorById = id => plan.actors.find(a => a.id === id);
  const MILESTONE_COLOR = '#1f1f1f';
  const actorColor = id => (actorById(id) || { color: '#666666' }).color || '#666666';
  const processColor = entry => (processById(entry.process) || { color: '#666666' }).color;
  /** Schritte tragen die Farbe ihres (ersten) Dienstleisters, Meilensteine sind dunkel. */
  const colorOf = entry => (entry.kind === 'step' && entry.actors.length ? actorColor(entry.actors[0]) : entry.kind === 'milestone' ? MILESTONE_COLOR : processColor(entry));
  /** Balken mehrerer Dienstleister: gleich breite Abschnitte in deren Farben. */
  const barPaint = entry => {
    const colors = entry.actors.map(actorColor);
    if (colors.length < 2) return colors[0] || '#666666';
    const w = 100 / colors.length;
    return `linear-gradient(90deg, ${colors.map((c, i) => `${c} ${i * w}% ${(i + 1) * w}%`).join(', ')})`;
  };
  const dlTag = id => {
    const a = actorById(id);
    if (!a) return null;
    const tag = el('span', 'ablauf-dl', a.name);
    tag.title = a.detail || a.name;
    tag.style.background = actorColor(id);
    tag.style.borderColor = actorColor(id);
    tag.style.color = textColor(actorColor(id));
    return tag;
  };
  const parse = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
  const dm = d => `${d.getDate()}.${d.getMonth() + 1}.`;
  const fullDate = iso => { const d = parse(iso); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`; };
  const rangeText = (start, end) => {
    const a = parse(start), b = parse(end || start);
    const year = b.getFullYear();
    if (!end || start === end) return `${dm(a)}${year}`;
    if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) return `${a.getDate()}.–${dm(b)}${year}`;
    if (a.getFullYear() === b.getFullYear()) return `${dm(a)}–${dm(b)}${year}`;
    return `${dm(a)}${a.getFullYear()}–${dm(b)}${year}`;
  };
  const dateText = entry => entry.label || (entry.kind === 'milestone' ? fullDate(entry.start) : rangeText(entry.start, entry.end));
  const textColor = hex => {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#000' : '#fff';
  };
  const actorNames = entry => entry.actors.map(id => (actorById(id) || { name: '' }).name).filter(Boolean).join(' / ');
  const isVisible = entry => entry.kind === 'pause' || !hidden.has(entry.process);

  // Schritte fortlaufend nummerieren (über die ganze Planung, damit sich Nummern beim Filtern nicht ändern)
  const numbers = new Map();
  const renumber = () => { numbers.clear(); let n = 0; plan.entries.forEach(e => { if (e.kind === 'step') numbers.set(e.id, ++n); }); };

  // ---------- Zeitachse ----------
  const axis = () => {
    const [y0, m0] = plan.axis.start.split('-').map(Number);
    const months = plan.axis.months;
    const slot = iso => { const d = parse(iso); return (d.getFullYear() - y0) * 24 + (d.getMonth() + 1 - m0) * 2 + (d.getDate() > 15 ? 1 : 0); };
    return { y0, m0, months, total: months * 2, slot };
  };
  /** Sichtbare Spalten eines Eintrags (Halbmonate), mit Mindestbreite; null, wenn ganz außerhalb. */
  const span = (ax, entry, minSpan = MIN_SPAN) => {
    let s = ax.slot(entry.start), e = ax.slot(entry.end || entry.start) + 1;
    if (e <= 0 || s >= ax.total) return null;
    s = Math.max(0, s); e = Math.min(ax.total, Math.max(e, s + minSpan));
    if (e - s < minSpan) s = Math.max(0, e - minSpan);
    return { s, e };
  };
  /** Kästchen eines Prozesses auf Unterzeilen verteilen, damit sich nichts überlappt. */
  const pack = items => {
    const laneEnds = [];
    items.forEach(item => {
      let lane = laneEnds.findIndex(end => end <= item.s);
      if (lane < 0) { lane = laneEnds.length; laneEnds.push(0); }
      laneEnds[lane] = item.e;
      item.lane = lane;
    });
    return Math.max(1, laneEnds.length);
  };

  // ---------- Bausteine ----------
  const flowItem = (arrow, other, text, type) => {
    const li = el('li', 'ablauf-uebergabe' + (type === 'aligns' ? ' ist-abstimmung' : ''));
    const nr = el('span', 'ablauf-nr ablauf-nr-klein', numbers.get(other.id));
    nr.style.setProperty('--farbe', colorOf(other));
    nr.style.setProperty('--farbe-text', textColor(colorOf(other)));
    li.append(el('span', 'ablauf-uebergabe-art', arrow), nr, el('span', 'ablauf-uebergabe-text', `${actorNames(other)}${text ? `: ${text}` : ''}`));
    li.title = `${numbers.get(other.id)} ${other.title}`;
    return li;
  };
  /** Kompaktes Kästchen der Übersicht: Balken in echter Länge, darunter Nummer, Titel, Datum und DL. */
  const compactCard = (entry, barLeft, barWidth) => {
    const color = colorOf(entry);
    const node = el('article', 'ablauf-karte ist-kompakt');
    node.style.setProperty('--farbe', color);
    node.style.setProperty('--farbe-text', textColor(color));
    const bar = el('div', 'ablauf-balken');
    bar.style.marginLeft = `${barLeft}%`;
    bar.style.width = `${barWidth}%`;
    bar.style.background = barPaint(entry);
    node.append(bar);
    const h = el('h3');
    h.append(el('span', 'ablauf-nr', numbers.get(entry.id)), document.createTextNode(entry.title));
    node.append(h);
    const meta = el('div', 'ablauf-karte-kopf');
    meta.append(el('span', 'ablauf-datum', dateText(entry)));
    entry.actors.forEach(id => { const tag = dlTag(id); if (tag) meta.append(tag); });
    // Übergaben ohne Pfeil lesbar: Nummern der Schritte, an die dieser Schritt liefert bzw. mit denen er abstimmt
    const targets = entry.flows.map(f => [plan.entries.find(x => x.id === f.to), f]).filter(([t]) => t);
    if (targets.length) {
      const refs = el('span', 'ablauf-folge');
      refs.title = targets.map(([t, f]) => `${f.type === 'aligns' ? '↔ stimmt ab mit' : '→ liefert an'} ${numbers.get(t.id)} ${t.title}${f.text ? `: ${f.text}` : ''}`).join('\n');
      targets.forEach(([t, f], i) => {
        if (i === 0 || f.type !== targets[i - 1][1].type) refs.append(el('span', 'ablauf-folge-art', f.type === 'aligns' ? '↔' : '→'));
        const nr = el('span', 'ablauf-nr ablauf-nr-klein', numbers.get(t.id));
        nr.style.setProperty('--farbe', colorOf(t));
        nr.style.setProperty('--farbe-text', textColor(colorOf(t)));
        refs.append(nr);
      });
      meta.append(refs);
    }
    node.append(meta);
    node.dataset.entry = entry.id;
    makeClickable(node, entry, true);
    return node;
  };
  const card = (entry, inDialog = false) => {
    const color = colorOf(entry);
    const node = el('article', 'ablauf-karte');
    node.style.setProperty('--farbe', color);
    node.style.setProperty('--farbe-text', textColor(color));
    const head = el('div', 'ablauf-karte-kopf');
    head.append(el('span', 'ablauf-datum', dateText(entry)));
    entry.actors.forEach(id => { const tag = dlTag(id); if (tag) head.append(tag); });
    node.append(head);
    const h = el('h3');
    h.append(el('span', 'ablauf-nr', numbers.get(entry.id)), document.createTextNode(entry.title));
    node.append(h);
    const list = items => { const ul = el('ul'); items.forEach(t => ul.append(el('li', '', t))); return ul; };
    if (entry.points.length) node.append(list(entry.points));
    // Übergaben: beim Absender unter „liefern“, beim Ziel mit demselben Text unter „bekommen“, Abstimmungen auf beiden Karten
    const incoming = plan.entries.flatMap(src => src.flows.filter(f => f.to === entry.id).map(f => [src, f]));
    const outgoing = entry.flows.map(f => [plan.entries.find(x => x.id === f.to), f]).filter(([t]) => t);
    const section = (caption, manual, flowItems) => {
      if (!manual.length && !flowItems.length) return;
      const ul = list(manual);
      flowItems.forEach(li => ul.append(li));
      node.append(el('div', 'ablauf-rolle', caption), ul);
    };
    section('bekommen', entry.gets, incoming.filter(([, f]) => f.type !== 'aligns').map(([src, f]) => flowItem('←', src, f.text, f.type)));
    section('liefern', entry.delivers, outgoing.filter(([, f]) => f.type !== 'aligns').map(([t, f]) => flowItem('→', t, f.text, f.type)));
    section('stimmt ab mit', [], [
      ...outgoing.filter(([, f]) => f.type === 'aligns').map(([t, f]) => flowItem('↔', t, f.text, f.type)),
      ...incoming.filter(([, f]) => f.type === 'aligns').map(([src, f]) => flowItem('↔', src, f.text, f.type)),
    ]);
    if (!inDialog) { node.dataset.entry = entry.id; makeClickable(node, entry, false); }
    return node;
  };
  const milestone = entry => {
    const color = colorOf(entry);
    const node = el('div', 'ablauf-meilenstein');
    node.style.setProperty('--farbe', color);
    node.style.setProperty('--farbe-text', textColor(color));
    const head = el('div', 'ablauf-meilenstein-kopf');
    head.append(el('span', 'ablauf-raute'), el('span', '', ''));
    head.firstChild.style.background = processColor(entry);
    node.title = (processById(entry.process) || { name: '' }).name;
    head.lastChild.append(el('span', 'ablauf-meilenstein-datum', dateText(entry)), el('b', '', entry.title));
    node.append(head);
    entry.points.forEach(p => node.append(el('p', '', p)));
    makeClickable(node, entry, false);
    return node;
  };
  /** Bearbeitungsmodus: Klick öffnet das Formular; Übersicht: Klick zeigt die Details im Fenster. */
  const makeClickable = (node, entry, details) => {
    if (!editMode && !details) return;
    node.classList.add('ablauf-klickbar');
    node.tabIndex = 0;
    node.title = editMode ? 'Klicken zum Bearbeiten' : 'Klicken für Details';
    const open = () => (editMode ? openEntry(entry) : showDetails(entry));
    node.addEventListener('click', open);
    node.addEventListener('keydown', ev => { if (ev.key === 'Enter') open(); });
  };

  // ---------- Detailfenster (Übersicht) ----------
  let dialog = null;
  const showDetails = entry => {
    if (!dialog) {
      dialog = el('dialog', 'ablauf-dialog');
      dialog.addEventListener('click', ev => { if (ev.target === dialog) dialog.close(); });
      document.body.append(dialog);
    }
    const close = el('button', 'ablauf-dialog-zu', '✕');
    close.type = 'button';
    close.title = 'Schließen';
    close.addEventListener('click', () => dialog.close());
    const process = processById(entry.process);
    dialog.replaceChildren(close, el('div', 'ablauf-dialog-prozess', process ? process.name : ''), card(entry, true));
    dialog.showModal();
  };

  // ---------- Zeilen und Spuren ----------
  const halfPx = () => parseFloat(getComputedStyle(root).getPropertyValue('--ablauf-halbmonat')) || 40;
  /** Platz für Titel und Kennzeichen eines kompakten Kästchens in Halbmonaten. */
  const labelSlots = entry => {
    const title = entry.title.length * 7 + 28;
    const meta = dateText(entry).length * 6 + entry.actors.reduce((w, id) => w + (actorById(id) || { name: '' }).name.length * 6.5 + 16, 0);
    return Math.ceil(Math.min(230, Math.max(120, title * 0.55, meta)) / halfPx());
  };
  /**
   * Verteilt die Kästchen eines Prozesses auf Zeilen. Mit Spuren bekommt jeder beteiligte Dienstleister
   * eigene Zeilen; ein Schritt mehrerer Dienstleister reicht über deren Spuren, solange dort frei ist,
   * sonst steht er in der Spur des ersten.
   */
  const layoutRows = items => {
    if (!swimlanes) {
      const total = pack(items);
      items.forEach(i => { i.r0 = i.lane; i.r1 = i.lane + 1; });
      return { lanes: [], total };
    }
    let used = plan.actors.filter(a => items.some(i => i.entry.actors.includes(a.id)));
    let forced = new Set();
    for (;;) {
      const ends = used.map(() => []);
      const singles = [], multis = [];
      items.forEach(i => {
        const ix = i.entry.actors.map(id => used.findIndex(a => a.id === id)).filter(x => x >= 0).sort((a, b) => a - b);
        i.ix = ix.length ? ix : [0];
        (i.ix.length > 1 && !forced.has(i.entry.id) ? multis : singles).push(i);
      });
      singles.forEach(i => {
        const lanes = ends[i.ix[0]];
        let l = lanes.findIndex(end => end <= i.s);
        if (l < 0) { l = lanes.length; lanes.push(0); }
        lanes[l] = i.e;
        i.sub = l;
      });
      const starts = [];
      let total = 0;
      used.forEach((_, k) => { starts[k] = total; total += Math.max(1, ends[k].length); });
      singles.forEach(i => { i.r0 = starts[i.ix[0]] + i.sub; i.r1 = i.r0 + 1; });
      const placed = [...singles];
      const conflict = multis.find(i => {
        const last = i.ix[i.ix.length - 1];
        i.r0 = starts[i.ix[0]];
        i.r1 = starts[last] + Math.max(1, ends[last].length);
        if (placed.some(p => p.r0 < i.r1 && i.r0 < p.r1 && p.s < i.e && i.s < p.e)) return true;
        placed.push(i);
        return false;
      });
      // Spuren ohne eigenes Kästchen (nur in Schritten anderer Spuren genannt) entfallen; die DL stehen ja am Kästchen
      const hosts = new Set([...singles.map(i => i.ix[0]), ...multis.flatMap(i => i.ix)]);
      if (!conflict && hosts.size < used.length) { used = used.filter((_, k) => hosts.has(k)); forced = new Set(); continue; }
      if (!conflict) return { lanes: used.map((actor, k) => ({ actor, row: starts[k], rows: Math.max(1, ends[k].length) })), total: Math.max(1, total) };
      forced.add(conflict.entry.id);
    }
  };

  // ---------- Zeichnen ----------
  const render = () => {
    renumber();
    root.querySelector('[data-ablauf-title]').textContent = plan.title;
    root.querySelector('[data-ablauf-subtitle]').textContent = plan.subtitle;
    renderChips(root.querySelector('[data-ablauf-filter]'), 'Prozesse:');
    renderChips(root.querySelector('[data-ablauf-legend]'), 'Legende:');
    renderHints();

    const ax = axis();
    const visible = plan.entries.filter(isVisible);
    const placed = visible.map(entry => {
      const compact = overview && entry.kind === 'step';
      const real = span(ax, entry, entry.kind === 'pause' || compact ? 1 : MIN_SPAN);
      if (!real) return { entry, s: -1, e: -1 };
      if (!compact) return { entry, ...real };
      // Übersicht: Balken in echter Länge, das Kästchen ist so breit wie Balken bzw. Beschriftung
      const width = Math.min(ax.total, Math.max(real.e - real.s, labelSlots(entry)));
      const boxStart = Math.min(real.s, ax.total - width);
      return { entry, s: boxStart, e: boxStart + width, barLeft: (real.s - boxStart) / width * 100, barWidth: (real.e - real.s) / width * 100 };
    });
    const inRange = placed.filter(p => p.s >= 0);
    const outside = placed.length - inRange.length;
    const grid = root.querySelector('[data-ablauf-grid]');
    grid.replaceChildren();
    grid.classList.toggle('ist-uebersicht', overview);
    root.classList.toggle('ist-uebersicht', overview);
    const hasContent = inRange.some(p => p.entry.kind !== 'pause');
    root.querySelector('[data-ablauf-empty]').hidden = hasContent || editMode;
    renderOutsideNote(outside);
    renderList(inRange);
    if (!hasContent && !editMode) return;

    const first = swimlanes ? 3 : 2; // Spalte 1 = Prozess, ggf. Spalte 2 = Dienstleister
    grid.style.gridTemplateColumns = `var(--ablauf-bahn-breite) ${swimlanes ? 'var(--ablauf-spur-breite) ' : ''}repeat(${ax.total}, minmax(var(--ablauf-halbmonat), 1fr))`;
    const place = (node, colStart, colEnd, rowStart, rowEnd) => {
      node.style.gridColumn = `${colStart} / ${colEnd}`;
      node.style.gridRow = `${rowStart} / ${rowEnd}`;
      grid.append(node);
      return node;
    };
    const col = s => s + first;

    // Zeile 1 und 2: Jahre und Monate
    for (let i = 0; i < ax.months;) {
      const year = ax.y0 + Math.floor((ax.m0 - 1 + i) / 12);
      const left = 12 - ((ax.m0 - 1 + i) % 12);
      const count = Math.min(left, ax.months - i);
      place(el('div', 'ablauf-jahr', String(year)), col(i * 2), col((i + count) * 2), 1, 2);
      i += count;
    }
    for (let i = 0; i < ax.months; i++) {
      place(el('div', 'ablauf-monat', MONTHS[(ax.m0 - 1 + i) % 12]), col(i * 2), col(i * 2 + 2), 2, 3);
    }
    place(el('div', 'ablauf-ecke'), 1, first, 1, 3);

    let row = 3;
    const bodyStart = row;
    const blocks = [];
    // Meilensteine
    const stones = inRange.filter(p => p.entry.kind === 'milestone');
    if (stones.length || editMode) {
      const lanes = pack(stones);
      blocks.push({ label: 'Meilensteine', cls: 'ist-meilensteine', row, lanes, spurs: [] });
      stones.forEach(p => place(milestone(p.entry), col(p.s), col(p.e), row + p.lane, row + p.lane + 1));
      row += lanes;
    }
    // Prozesse
    plan.processes.forEach(process => {
      if (hidden.has(process.id)) return;
      const steps = inRange.filter(p => p.entry.kind === 'step' && p.entry.process === process.id);
      if (!steps.length && !editMode) return;
      const layout = layoutRows(steps);
      blocks.push({ label: process.name, process, row, lanes: layout.total, spurs: layout.lanes });
      steps.forEach(p => {
        const node = place(p.barWidth === undefined ? card(p.entry) : compactCard(p.entry, p.barLeft, p.barWidth), col(p.s), col(p.e), row + p.r0, row + p.r1);
        if (p.r1 - p.r0 > 1) node.classList.add('ist-mehrspurig'); // reicht über mehrere Spuren
      });
      row += layout.total;
    });
    const bodyEnd = row;

    // Hintergrund: Zeilenbänder, Monatslinien, Beschriftungen
    blocks.forEach(block => {
      const band = place(el('div', 'ablauf-band ' + (block.cls || '')), 2, col(ax.total), block.row, block.row + block.lanes);
      const label = place(el('div', 'ablauf-bahn ' + (block.cls || '')), 1, block.spurs.length ? 2 : first, block.row, block.row + block.lanes);
      block.spurs.forEach((spur, k) => {
        const node = place(el('div', 'ablauf-spur' + (k ? '' : ' ist-erste'), spur.actor.name), 2, 3, block.row + spur.row, block.row + spur.row + spur.rows);
        node.title = spur.actor.detail || spur.actor.name;
        node.style.setProperty('--farbe', actorColor(spur.actor.id));
        node.style.setProperty('--farbe-text', textColor(actorColor(spur.actor.id)));
        place(el('div', 'ablauf-spur-ton'), 3, col(ax.total), block.row + spur.row, block.row + spur.row + spur.rows).style.setProperty('--farbe', actorColor(spur.actor.id));
        if (k) place(el('div', 'ablauf-spur-linie'), 3, col(ax.total), block.row + spur.row, block.row + spur.row + spur.rows);
      });
      label.append(el('b', '', block.label));
      if (block.process) {
        band.style.setProperty('--farbe', block.process.color);
        label.style.setProperty('--farbe', block.process.color);
        if (editMode) {
          const add = el('button', 'ablauf-bahn-plus', '+ Schritt');
          add.type = 'button';
          add.addEventListener('click', () => openEntry(null, 'step', block.process.id));
          label.append(add);
        }
      }
    });
    for (let i = 0; i < ax.months; i++) place(el('div', 'ablauf-monatslinie' + (i % 2 ? ' ist-ungerade' : '')), col(i * 2), col(i * 2 + 2), bodyStart, bodyEnd);
    // Pausen
    inRange.filter(p => p.entry.kind === 'pause').forEach(p => {
      const node = place(el('div', 'ablauf-pause'), col(p.s), col(p.e), bodyStart, bodyEnd);
      node.append(el('span', '', `${p.entry.title} ${rangeText(p.entry.start, p.entry.end)}`));
      makeClickable(node, p.entry, false);
    });
    // Linie „heute“
    const today = new Date();
    const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const ts = ax.slot(todayIso);
    if (ts >= 0 && ts < ax.total) {
      const holder = place(el('div', 'ablauf-heute'), col(ts), col(ts + 1), 2, bodyEnd);
      const frac = ((today.getDate() - 1) % 15) / 15;
      holder.style.setProperty('--anteil', `${Math.min(frac, 1) * 100}%`);
      holder.append(el('span', '', 'heute'));
    }
    grid.querySelectorAll('[data-entry]').forEach(node => {
      const id = node.dataset.entry;
      node.addEventListener('mouseenter', () => setFocus(id));
      node.addEventListener('mouseleave', () => setFocus(null));
      node.addEventListener('focus', () => setFocus(id));
      node.addEventListener('blur', () => setFocus(null));
    });
    focusId = null;
    requestAnimationFrame(drawArrows);
  };
  /** Hebt den Schritt unter der Maus samt seinen Übergabepartnern hervor und zeichnet seine Pfeile. */
  const setFocus = id => {
    if (focusId === id) return;
    focusId = id;
    const grid = root.querySelector('[data-ablauf-grid]');
    const related = new Set();
    if (id) {
      related.add(id);
      plan.entries.forEach(e => e.flows.forEach(f => {
        if (e.id === id) related.add(f.to);
        if (f.to === id) related.add(e.id);
      }));
    }
    const active = id && related.size > 1 && arrowMode !== 'aus';
    grid.classList.toggle('hat-auswahl', !!active);
    grid.querySelectorAll('[data-entry]').forEach(n => n.classList.toggle('ist-verbunden', !!active && related.has(n.dataset.entry)));
    drawArrows();
  };

  const renderOutsideNote = count => {
    let note = root.querySelector('.ablauf-ausserhalb');
    if (!note) { note = el('p', 'ablauf-ausserhalb'); root.querySelector('.ablauf-scroll').after(note); }
    note.hidden = !count;
    note.textContent = count ? `${count} ${count === 1 ? 'Eintrag liegt' : 'Einträge liegen'} außerhalb des gezeigten Zeitraums${editable ? ' (anpassbar unter „Prozesse, Dienstleister, Zeitraum“)' : ''}.` : '';
  };

  /** Schmale Bildschirme: je Prozess die Einträge chronologisch untereinander. */
  const renderList = inRange => {
    let list = root.querySelector('.ablauf-liste');
    if (!list) { list = el('div', 'ablauf-liste'); root.querySelector('.ablauf-scroll').after(list); }
    list.replaceChildren();
    plan.processes.forEach(process => {
      if (hidden.has(process.id)) return;
      const items = inRange.filter(p => p.entry.process === process.id && p.entry.kind !== 'pause').map(p => p.entry);
      if (!items.length) return;
      const group = el('section', 'ablauf-liste-gruppe');
      const heading = el('div', 'ablauf-liste-zeit', process.name);
      heading.style.setProperty('--farbe', process.color);
      group.append(heading);
      items.forEach(e => group.append(e.kind === 'milestone' ? milestone(e) : card(e)));
      list.append(group);
    });
  };

  const renderChips = (box, caption) => {
    box.replaceChildren(el('span', 'ablauf-chip-titel', caption));
    plan.processes.forEach(process => {
      const on = !hidden.has(process.id);
      const chip = el('button', 'ablauf-chip' + (on ? '' : ' ist-aus'));
      chip.type = 'button';
      chip.setAttribute('aria-pressed', on ? 'true' : 'false');
      chip.title = on ? 'Zeile ausblenden' : 'Zeile einblenden';
      const dot = el('span', 'ablauf-chip-farbe');
      dot.style.background = process.color;
      chip.append(dot, document.createTextNode(process.name));
      chip.addEventListener('click', () => { on ? hidden.add(process.id) : hidden.delete(process.id); saveFilter(); render(); });
      box.append(chip);
    });
    if (box.matches('[data-ablauf-filter]')) {
      const toggleChip = (text, on, title, onClick) => {
        const chip = el('button', 'ablauf-chip ablauf-chip-schalter' + (on ? ' ist-an' : ''), text);
        chip.type = 'button';
        chip.title = title;
        chip.setAttribute('aria-pressed', on ? 'true' : 'false');
        chip.addEventListener('click', onClick);
        return chip;
      };
      box.append(el('span', 'ablauf-chip-titel ablauf-chip-titel-abstand', 'Ansicht:'),
        toggleChip('Übersicht', overview, 'Kompakte Balken, Details per Klick', () => { overview = true; storage(localStorage, VIEW_KEY, 'uebersicht'); render(); }),
        toggleChip('Details', !overview, 'Volle Karten mit Stichpunkten und Übergaben', () => { overview = false; storage(localStorage, VIEW_KEY, 'details'); render(); }),
        toggleChip('Spuren je Dienstleister', swimlanes, 'Innerhalb jedes Prozesses eine Zeile je Dienstleister', () => { swimlanes = !swimlanes; storage(localStorage, SWIM_KEY, swimlanes ? '1' : '0'); render(); }));
      const setArrows = mode => { arrowMode = mode; storage(localStorage, ARROWS_KEY, mode); render(); };
      box.append(el('span', 'ablauf-chip-titel ablauf-chip-titel-abstand', 'Pfeile:'),
        toggleChip('beim Zeigen', arrowMode === 'auswahl', 'Pfeile nur für den Schritt unter der Maus', () => setArrows('auswahl')),
        toggleChip('alle', arrowMode === 'alle', 'Alle Übergaben als dünne Pfeile, der Schritt unter der Maus farbig', () => setArrows('alle')),
        toggleChip('aus', arrowMode === 'aus', 'Keine Pfeile, Übergaben stehen als Nummern an den Kästchen', () => setArrows('aus')));
    } else {
      const usedActors = plan.actors.filter(a => plan.entries.some(e => e.actors.includes(a.id)));
      if (usedActors.length) {
        box.append(el('span', 'ablauf-chip-titel ablauf-chip-titel-abstand', 'Dienstleister:'));
        usedActors.forEach(a => { const tag = dlTag(a.id); tag.classList.add('ablauf-dl-legende'); box.append(tag); });
      }
    }
    if (!box.matches('[data-ablauf-filter]') && plan.entries.some(e => e.flows.length)) {
      box.append(el('span', 'ablauf-legende-pfeil', '→ 4 liefert an Schritt 4'), el('span', 'ablauf-legende-pfeil ist-abstimmung', '↔ stimmt ab mit'), el('span', 'ablauf-legende-pfeil', '◆ Meilenstein = erreichter Status'));
    }
    if (hidden.size) {
      const all = el('button', 'ablauf-chip ablauf-chip-alle', 'Alle einblenden');
      all.type = 'button';
      all.addEventListener('click', () => { hidden.clear(); saveFilter(); render(); });
      box.append(all);
    }
  };
  const saveFilter = () => storage(localStorage, HIDDEN_KEY, JSON.stringify([...hidden]));

  const renderHints = () => {
    const box = root.querySelector('[data-ablauf-hints]');
    box.replaceChildren();
    plan.hints.forEach(h => {
      const d = el('div');
      if (h.title) d.append(el('b', '', `${h.title}: `));
      d.append(document.createTextNode(h.text));
      box.append(d);
    });
  };

  // ---------- Pfeile zwischen den Kästchen (Übergaben) ----------
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs) => { const n = document.createElementNS(SVG_NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  const drawArrows = () => {
    const grid = root.querySelector('[data-ablauf-grid]');
    grid.querySelector('.ablauf-pfeile')?.remove();
    if (arrowMode === 'aus' || (arrowMode === 'auswahl' && !focusId) || !grid.offsetParent || !grid.children.length) return;
    const base = grid.getBoundingClientRect();
    const box = node => { const r = node.getBoundingClientRect(); return { l: r.left - base.left, r: r.right - base.left, t: r.top - base.top, b: r.bottom - base.top, h: r.height }; };
    const svg = svgEl('svg', { class: 'ablauf-pfeile' + (focusId ? ' ist-vorne' : ''), width: grid.scrollWidth, height: grid.scrollHeight, 'aria-hidden': 'true' });
    const defs = svgEl('defs', {});
    svg.append(defs);
    const markers = new Map();
    const marker = color => {
      if (!markers.has(color)) {
        const id = `ablauf-spitze-${markers.size}`;
        const m = svgEl('marker', { id, viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
        m.append(svgEl('path', { d: 'M0,0 L10,5 L0,10 z', fill: color }));
        defs.append(m);
        markers.set(color, id);
      }
      return `url(#${markers.get(color)})`;
    };
    const find = id => grid.querySelector(`[data-entry="${CSS.escape(id)}"]`);
    const anchor = node => node.querySelector('.ablauf-balken') || node;
    const touches = (src, f) => focusId && (src.id === focusId || f.to === focusId);
    const drawn = plan.entries.flatMap(src => src.flows.map(f => [src, f]))
      .filter(([src, f]) => find(src.id) && find(f.to) && (arrowMode === 'alle' || touches(src, f)))
      .sort(([a, fa], [b, fb]) => Number(touches(a, fa)) - Number(touches(b, fb))); // hervorgehobene zuletzt, also obenauf
    // Mehrere Pfeile an derselben Karte leicht versetzen
    const outCount = new Map(), inCount = new Map(), outSeen = new Map(), inSeen = new Map();
    drawn.forEach(([src, f]) => { outCount.set(src.id, (outCount.get(src.id) || 0) + 1); inCount.set(f.to, (inCount.get(f.to) || 0) + 1); });
    const spread = (counts, seen, id) => { const i = seen.get(id) || 0; seen.set(id, i + 1); return (i - ((counts.get(id) || 1) - 1) / 2) * 6; };
    drawn.forEach(([src, f]) => {
      const outOffset = spread(outCount, outSeen, src.id), inOffset = spread(inCount, inSeen, f.to);
      const p = box(anchor(find(src.id))), q = box(anchor(find(f.to)));
      const midY = r => r.t + Math.min(r.h / 2, 30);
      let d;
      if (q.l >= p.r - 2) {
        // Ziel rechts: waagerecht aus dem Balken, senkrecht kurz vor dem Ziel, waagerecht hinein (rechtwinklig)
        const sx = p.r, sy = midY(p), ex = q.l - 2, ey = midY(q);
        const mx = Math.max(sx + 6, ex - 10 + inOffset);
        d = Math.abs(sy - ey) < 2 ? `M${sx},${sy} H${ex}` : `M${sx},${sy} H${mx} V${ey} H${ex}`;
      } else if (q.r <= p.l + 2) {
        // Ziel links (zurück in der Zeit): unten herum
        const sx = p.l, sy = midY(p), ex = q.r + 2, ey = midY(q);
        d = `M${sx},${sy} H${sx - 8} V${ey} H${ex}`;
      } else {
        // zeitlich überlappend: senkrecht links am Ziel vorbei, dann waagerecht in dessen Balken
        const pc = box(find(src.id)), qc = box(find(f.to));
        const x = qc.l - 5 + inOffset, ey = midY(q);
        const down = qc.t >= pc.b - 2;
        const start = x < pc.l + 4 ? `M${pc.l},${midY(p)} H${x}` : `M${x},${down ? pc.b : pc.t}`;
        d = `${start} V${ey} H${q.l - 1}`;
      }
      const strong = touches(src, f);
      const color = strong ? colorOf(src) : '#9a9a9a';
      const path = svgEl('path', { d, fill: 'none', stroke: color, 'stroke-width': strong ? '2.5' : '1.2', 'stroke-linejoin': 'round', 'marker-end': marker(color) });
      if (!strong) path.setAttribute('opacity', focusId ? '.25' : '.7');
      if (f.type === 'aligns') { path.setAttribute('stroke-dasharray', '6 4'); path.setAttribute('marker-start', marker(color)); }
      const target = plan.entries.find(x => x.id === f.to);
      const title = svgEl('title', {});
      title.textContent = `${numbers.get(src.id)} ${src.title} ${f.type === 'aligns' ? '↔ stimmt ab mit' : '→ liefert an'} ${numbers.get(f.to)} ${target ? target.title : ''}${f.text ? `: ${f.text}` : ''}`;
      path.append(title);
      svg.append(path);
    });
    grid.prepend(svg);
  };
  let arrowTimer = 0;
  const redrawSoon = () => { clearTimeout(arrowTimer); arrowTimer = setTimeout(drawArrows, 60); };
  window.addEventListener('resize', redrawSoon);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redrawSoon);
  window.addEventListener('beforeprint', drawArrows);

  render();
  if (!editable) return;

  // ---------- Bearbeitung (nur Menüseite) ----------
  const toggle = document.querySelector('[data-ablauf-edit-toggle]');
  const editButtons = document.querySelectorAll('[data-ablauf-add],[data-ablauf-settings]');
  const applyEditMode = () => {
    toggle.checked = editMode;
    editButtons.forEach(b => { b.hidden = !editMode; });
    root.classList.toggle('ist-bearbeitung', editMode);
    render();
  };
  toggle.addEventListener('change', () => { editMode = toggle.checked; storage(sessionStorage, EDIT_KEY, editMode ? '1' : '0'); applyEditMode(); });
  applyEditMode();

  const modal = id => window.bootstrap.Modal.getOrCreateInstance(document.getElementById(id));
  const lines = text => text.split(/\r?\n/).map(t => t.trim()).filter(Boolean);
  const newId = prefix => prefix + Math.random().toString(36).slice(2, 10);
  const savePlan = () => {
    const form = document.querySelector('[data-ablauf-save-form]');
    form.elements.plan_json.value = JSON.stringify(plan);
    form.submit();
  };

  // Eintrag
  const entryForm = document.querySelector('[data-ablauf-entry-form]');
  const actorBox = entryForm.querySelector('[data-ablauf-actors]');
  const flowBox = entryForm.querySelector('[data-ablauf-flows]');
  let editing = null;
  const updateKindFields = () => {
    const kind = entryForm.elements.kind.value;
    entryForm.querySelectorAll('[data-for-kind]').forEach(box => { box.hidden = !box.dataset.forKind.split(',').includes(kind); });
    entryForm.querySelector('[data-start-label]').textContent = kind === 'milestone' ? 'Datum' : 'Von';
  };
  entryForm.elements.kind.addEventListener('change', updateKindFields);
  const flowRow = (flow = { to: '', type: 'delivers', text: '' }) => {
    const row = el('div', 'd-flex flex-wrap gap-2 align-items-center');
    const type = el('select', 'form-select form-select-sm');
    type.style.maxWidth = '11rem';
    [['delivers', '→ liefert an'], ['aligns', '↔ stimmt ab mit']].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; type.append(o); });
    type.value = flow.type;
    const target = el('select', 'form-select form-select-sm');
    target.style.maxWidth = '24rem';
    plan.entries.filter(e => e.kind === 'step' && (!editing || e.id !== editing.id)).forEach(e => {
      const o = el('option', '', `${numbers.get(e.id)} · ${e.title} (${actorNames(e)})`);
      o.value = e.id;
      target.append(o);
    });
    if (flow.to) target.value = flow.to;
    const text = el('input', 'form-control form-control-sm');
    text.placeholder = 'Was, z. B. RO-Klassen VDL';
    text.maxLength = 120;
    text.value = flow.text;
    text.style.flex = '1 1 12rem';
    const remove = el('button', 'btn btn-outline-secondary btn-sm', '✕');
    remove.type = 'button';
    remove.title = 'Übergabe entfernen';
    remove.addEventListener('click', () => row.remove());
    row.dataset.flowRow = '';
    row.append(type, target, text, remove);
    row.flowValue = () => ({ to: target.value, type: type.value, text: text.value.trim() });
    flowBox.append(row);
  };
  entryForm.querySelector('[data-ablauf-flow-add]').addEventListener('click', () => flowRow());
  const openEntry = (entry, kind = 'step', process = '') => {
    editing = entry;
    const f = entryForm.elements;
    const firstVisible = plan.processes.find(p => !hidden.has(p.id)) || plan.processes[0] || { id: '' };
    const e = entry || { kind, process: process || firstVisible.id, actors: [], title: '', start: '', end: '', label: '', points: [], gets: [], delivers: [], flows: [] };
    entryForm.querySelector('[data-ablauf-entry-heading]').textContent = entry ? 'Eintrag bearbeiten' : 'Neuer Eintrag';
    f.kind.value = e.kind;
    f.process.replaceChildren(...plan.processes.map(p => { const o = el('option', '', p.name); o.value = p.id; return o; }));
    if (e.process) f.process.value = e.process;
    actorBox.replaceChildren(...plan.actors.map(a => {
      const label = el('label', 'form-check mb-0');
      const input = el('input', 'form-check-input');
      input.type = 'checkbox'; input.value = a.id; input.checked = e.actors.includes(a.id);
      label.append(input, el('span', 'form-check-label', a.name + (a.detail ? ` (${a.detail})` : '')));
      return label;
    }));
    f.title.value = e.title; f.start.value = e.start; f.end.value = e.end; f.label.value = e.label;
    f.points.value = e.points.join('\n'); f.gets.value = e.gets.join('\n'); f.delivers.value = e.delivers.join('\n');
    entryForm.querySelector('[data-ablauf-delete]').hidden = !entry;
    flowBox.replaceChildren();
    e.flows.forEach(fl => flowRow(fl));
    const incoming = entry ? plan.entries.flatMap(src => src.flows.filter(fl => fl.to === entry.id).map(fl => `${fl.type === 'aligns' ? '↔' : '←'} ${numbers.get(src.id)} ${actorNames(src)}${fl.text ? `: ${fl.text}` : ''}`)) : [];
    entryForm.querySelector('[data-ablauf-incoming]').textContent = incoming.length
      ? `Kommt per Übergabe dazu (beim Absender gepflegt): ${incoming.join(' · ')}` : 'Übergaben anderer Schritte an diesen erscheinen hier automatisch.';
    updateKindFields();
    modal('ablaufEntryModal').show();
  };
  document.querySelectorAll('[data-ablauf-add]').forEach(b => b.addEventListener('click', () => openEntry(null, b.dataset.ablaufAdd)));
  entryForm.addEventListener('submit', ev => {
    ev.preventDefault();
    const f = entryForm.elements;
    const kind = f.kind.value;
    const actors = [...actorBox.querySelectorAll('input:checked')].map(i => i.value);
    if (kind === 'step' && !actors.length) { alert('Bitte mindestens einen Dienstleister wählen.'); return; }
    if (f.end.value && kind !== 'milestone' && f.end.value < f.start.value) { alert('„Bis“ liegt vor „Von“.'); return; }
    const data = {
      id: editing ? editing.id : newId('e'), kind,
      process: kind === 'pause' ? '' : f.process.value, actors: kind === 'step' ? actors : [],
      title: f.title.value.trim(), start: f.start.value, end: kind === 'milestone' ? '' : f.end.value, label: f.label.value.trim(),
      points: kind === 'pause' ? [] : lines(f.points.value), gets: kind === 'step' ? lines(f.gets.value) : [], delivers: kind === 'step' ? lines(f.delivers.value) : [],
      flows: kind === 'step' ? [...flowBox.querySelectorAll('[data-flow-row]')].map(r => r.flowValue()).filter(x => x.to) : [],
    };
    // Wird ein Schritt zu Meilenstein oder Pause, entfallen Übergaben, die auf ihn zeigen
    if (kind !== 'step') plan.entries.forEach(x => { x.flows = x.flows.filter(fl => fl.to !== data.id); });
    if (editing) plan.entries[plan.entries.indexOf(editing)] = data; else plan.entries.push(data);
    if (data.process) { hidden.delete(data.process); saveFilter(); }
    savePlan();
  });
  entryForm.querySelector('[data-ablauf-delete]').addEventListener('click', () => {
    if (!editing || !confirm(`„${editing.title}“ löschen?`)) return;
    plan.entries.splice(plan.entries.indexOf(editing), 1);
    plan.entries.forEach(x => { x.flows = x.flows.filter(fl => fl.to !== editing.id); });
    savePlan();
  });

  // Prozesse, Dienstleister, Hinweise, Zeitraum, Titel
  const settingsForm = document.querySelector('[data-ablauf-settings-form]');
  let draft = null;
  const inUse = (type, id) => plan.entries.some(e => (type === 'processes' ? e.process === id : e.actors.includes(id)));
  const input = (value, placeholder, onInput, type = 'text') => {
    const i = el('input', type === 'color' ? 'form-control form-control-color' : 'form-control form-control-sm');
    i.type = type; i.value = value; i.placeholder = placeholder;
    i.addEventListener('input', () => onInput(i.value));
    return i;
  };
  const smallButton = (text, title, onClick) => { const b = el('button', 'btn btn-outline-secondary btn-sm', text); b.type = 'button'; b.title = title; b.addEventListener('click', onClick); return b; };
  const renderLists = () => {
    ['processes', 'actors', 'hints'].forEach(type => {
      const box = settingsForm.querySelector(`[data-ablauf-list="${type}"]`);
      box.replaceChildren();
      draft[type].forEach((item, index) => {
        const row = el('div', 'd-flex gap-2 align-items-start');
        if (type === 'processes') row.append(input(item.color, '', v => { item.color = v; }, 'color'), input(item.name, 'Prozess, z. B. Rolloutreport', v => { item.name = v; }));
        if (type === 'actors') row.append(input(item.color || '#666666', '', v => { item.color = v; }, 'color'), input(item.name, 'Name, z. B. FI', v => { item.name = v; }), input(item.detail, 'Zusatz, z. B. TP-RO', v => { item.detail = v; }));
        if (type === 'hints') {
          const t = input(item.title, 'Überschrift', v => { item.title = v; });
          t.style.maxWidth = '14rem';
          const text = el('textarea', 'form-control form-control-sm'); text.rows = 2; text.value = item.text; text.placeholder = 'Text';
          text.addEventListener('input', () => { item.text = text.value; });
          row.append(t, text);
        }
        const move = delta => { const target = index + delta; if (target < 0 || target >= draft[type].length) return; [draft[type][index], draft[type][target]] = [draft[type][target], draft[type][index]]; renderLists(); };
        row.append(smallButton('↑', 'Nach oben', () => move(-1)), smallButton('↓', 'Nach unten', () => move(1)), smallButton('✕', 'Löschen', () => {
          if (type !== 'hints' && inUse(type, item.id)) { alert(`„${item.name}“ wird noch von Einträgen genutzt. Bitte diese Einträge zuerst ändern oder löschen.`); return; }
          draft[type].splice(index, 1); renderLists();
        }));
        box.append(row);
      });
    });
  };
  settingsForm.querySelectorAll('[data-ablauf-list-add]').forEach(b => b.addEventListener('click', () => {
    const type = b.dataset.ablaufListAdd;
    if (type === 'processes') draft.processes.push({ id: newId('p'), name: '', color: PALETTE.find(c => !draft.processes.some(p => p.color === c)) || '#666666' });
    if (type === 'actors') draft.actors.push({ id: newId('a'), name: '', detail: '', color: PALETTE.find(c => !draft.actors.some(a => a.color === c)) || '#666666' });
    if (type === 'hints') draft.hints.push({ title: '', text: '' });
    renderLists();
  }));
  document.querySelector('[data-ablauf-settings]').addEventListener('click', () => {
    draft = JSON.parse(JSON.stringify({ processes: plan.processes, actors: plan.actors, hints: plan.hints }));
    const f = settingsForm.elements;
    f.title.value = plan.title; f.subtitle.value = plan.subtitle;
    f.axis_start.value = plan.axis.start; f.axis_months.value = plan.axis.months;
    renderLists();
    modal('ablaufSettingsModal').show();
  });
  settingsForm.addEventListener('submit', ev => {
    ev.preventDefault();
    const f = settingsForm.elements;
    const processes = draft.processes.filter(p => p.name.trim());
    const actors = draft.actors.filter(a => a.name.trim());
    const missing = [...new Set(plan.entries.filter(e => (e.kind !== 'pause' && !processes.some(p => p.id === e.process)) || e.actors.some(id => !actors.some(a => a.id === id))).map(e => e.title))];
    if (missing.length) { alert(`Diese Einträge brauchen einen Prozess bzw. Dienstleister mit Namen:\n${missing.join('\n')}`); return; }
    if (!processes.length || !actors.length) { alert('Bitte mindestens einen Prozess und einen Dienstleister behalten.'); return; }
    Object.assign(plan, {
      title: f.title.value.trim(), subtitle: f.subtitle.value.trim(),
      axis: { start: f.axis_start.value || plan.axis.start, months: Math.max(6, Math.min(36, Number(f.axis_months.value) || 20)) },
      processes, actors, hints: draft.hints.filter(h => h.title.trim() || h.text.trim()),
    });
    savePlan();
  });
})();
