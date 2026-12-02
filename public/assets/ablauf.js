/*
 * Ablaufplanung: zeichnet Zeitstrahl, Meilensteinzeile und Sphären-Bahnen aus der Planung (JSON im Seitenquelltext),
 * filtert nach Themen und bietet auf der Menüseite die Bearbeitung an. Gespeichert wird über ein normales Formular
 * (ganze Planung als JSON), der Server prüft und bereinigt die Daten (src/ablaufplanung.php).
 */
(() => {
  'use strict';
  const root = document.querySelector('[data-ablauf]');
  if (!root) return;
  const plan = JSON.parse(root.querySelector('[data-ablauf-data]').textContent);
  const editable = root.hasAttribute('data-ablauf-edit');
  const HIDDEN_KEY = 'ablauf-ausgeblendete-themen';
  const EDIT_KEY = 'ablauf-bearbeiten';
  const PALETTE = ['#ee0000', '#2c57d2', '#009864', '#ff8f00', '#9b348e', '#00acd3', '#ffc900', '#444444'];

  const storage = (store, key, value) => {
    try {
      if (value === undefined) return store.getItem(key);
      store.setItem(key, value);
    } catch (e) { /* Speicher gesperrt: Filter gilt dann nur bis zum Neuladen */ }
    return null;
  };
  let hidden = new Set();
  try { hidden = new Set(JSON.parse(storage(localStorage, HIDDEN_KEY) || '[]')); } catch (e) { hidden = new Set(); }
  let editMode = editable && storage(sessionStorage, EDIT_KEY) === '1';
  const ARROWS_KEY = 'ablauf-pfeile';
  let showArrows = storage(localStorage, ARROWS_KEY) !== '0';
  plan.entries.forEach(e => { e.flows = e.flows || []; });

  // ---------- Hilfen ----------
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  };
  const themeById = id => plan.themes.find(t => t.id === id);
  const sphereById = id => plan.spheres.find(s => s.id === id);
  const parse = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
  const isoWeek = date => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const day = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - day);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  };
  const dm = d => `${d.getDate()}.${d.getMonth() + 1}.`;
  const fullDate = iso => { const d = parse(iso); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`; };
  const rangeText = (start, end) => {
    const a = parse(start), b = parse(end || start);
    if (!end || start === end) return dm(a);
    if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) return `${a.getDate()}.–${dm(b)}`;
    return `${dm(a)}–${dm(b)}`;
  };
  const rangeSub = (start, end) => {
    const a = parse(start), b = parse(end || start);
    const days = (b - a) / 86400000;
    const year = a.getFullYear() === b.getFullYear() ? String(a.getFullYear()) : `${a.getFullYear()}/${String(b.getFullYear()).slice(2)}`;
    if (days > 62) return year;
    const wa = isoWeek(a), wb = isoWeek(b);
    return `${wa === wb ? `KW ${wa}` : `KW ${wa}–${wb}`} · ${year}`;
  };
  const textColor = hex => {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#000' : '#fff';
  };
  const isVisible = entry => entry.kind === 'pause' || !hidden.has(entry.theme);

  // Schritte fortlaufend nummerieren (über die ganze Planung, damit sich Nummern beim Filtern nicht ändern)
  const numbers = new Map();
  const renumber = () => { numbers.clear(); let n = 0; plan.entries.forEach(e => { if (e.kind === 'step') numbers.set(e.id, ++n); }); };

  /** Spalten des Zeitstrahls: je Zeitraum eine Spalte; Meilensteine landen im Zeitraum, der ihr Datum enthält. */
  const buildSlots = entries => {
    const slots = new Map();
    const slotFor = (start, end) => {
      const key = `${start}|${end || start}`;
      if (!slots.has(key)) slots.set(key, { start, end: end || start, entries: [] });
      return slots.get(key);
    };
    entries.filter(e => e.kind !== 'milestone').forEach(e => slotFor(e.start, e.end).entries.push(e));
    entries.filter(e => e.kind === 'milestone').forEach(e => {
      const fitting = [...slots.values()].filter(s => s.start <= e.start && e.start <= s.end && s.entries.some(x => x.kind === 'step'))
        .sort((a, b) => b.start.localeCompare(a.start))[0];
      (fitting || slotFor(e.start, '')).entries.push(e);
    });
    const sorted = [...slots.values()].sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
    // Pausen nur zwischen sichtbaren Einträgen zeigen, nicht allein am Anfang oder Ende
    while (sorted.length && isPauseSlot(sorted[0])) sorted.shift();
    while (sorted.length && isPauseSlot(sorted[sorted.length - 1])) sorted.pop();
    return sorted;
  };
  const slotLabel = slot => {
    const labelled = slot.entries.find(e => e.kind === 'step' && e.label) || slot.entries.find(e => e.label);
    const sub = rangeSub(slot.start, slot.end);
    if (!labelled) return { main: rangeText(slot.start, slot.end), sub };
    return { main: labelled.label, sub: labelled.label.includes(sub) ? '' : sub };
  };
  const isPauseSlot = slot => slot.entries.every(e => e.kind === 'pause');

  // ---------- Bausteine ----------
  const card = entry => {
    const theme = themeById(entry.theme) || { color: '#666666', name: '' };
    const node = el('article', 'ablauf-karte');
    node.style.setProperty('--farbe', theme.color);
    node.style.setProperty('--farbe-text', textColor(theme.color));
    const h = el('h3');
    h.append(el('span', 'ablauf-nr', numbers.get(entry.id)), document.createTextNode(entry.title));
    node.append(h);
    const list = (items, cls) => { const ul = el('ul', cls); items.forEach(t => ul.append(el('li', '', t))); return ul; };
    if (entry.points.length) node.append(list(entry.points, 'ablauf-punkte'));
    // Übergaben: beim Absender unter „liefern“, beim Ziel mit demselben Text unter „bekommen“, Abstimmungen auf beiden Karten
    const flowItem = (arrow, other, text, type) => {
      const li = el('li', 'ablauf-uebergabe' + (type === 'aligns' ? ' ist-abstimmung' : ''));
      const otherTheme = themeById(other.theme) || { color: '#666666' };
      const nr = el('span', 'ablauf-nr ablauf-nr-klein', numbers.get(other.id));
      nr.style.setProperty('--farbe', otherTheme.color);
      nr.style.setProperty('--farbe-text', textColor(otherTheme.color));
      const sphere = sphereById(other.sphere);
      li.append(el('span', 'ablauf-uebergabe-art', arrow), nr, el('span', 'ablauf-uebergabe-text', `${sphere ? sphere.name : ''}${text ? `: ${text}` : ''}`));
      li.title = `${numbers.get(other.id)} ${other.title}`;
      return li;
    };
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
    node.dataset.entry = entry.id;
    makeEditable(node, entry);
    return node;
  };
  const milestone = entry => {
    const theme = themeById(entry.theme) || { color: '#666666' };
    const node = el('div', 'ablauf-meilenstein');
    node.style.setProperty('--farbe', theme.color);
    node.style.setProperty('--farbe-text', textColor(theme.color));
    const head = el('div', 'ablauf-meilenstein-kopf');
    head.append(el('span', 'ablauf-raute'), el('b', '', `${entry.label || fullDate(entry.start)} ${entry.title}`));
    node.append(head);
    entry.points.forEach(p => node.append(el('p', '', p)));
    makeEditable(node, entry);
    return node;
  };
  const makeEditable = (node, entry) => {
    if (!editMode) return;
    node.classList.add('ablauf-klickbar');
    node.tabIndex = 0;
    node.title = 'Klicken zum Bearbeiten';
    const open = () => openEntry(entry);
    node.addEventListener('click', open);
    node.addEventListener('keydown', ev => { if (ev.key === 'Enter') open(); });
  };

  // ---------- Zeichnen ----------
  const render = () => {
    renumber();
    root.querySelector('[data-ablauf-title]').textContent = plan.title;
    root.querySelector('[data-ablauf-subtitle]').textContent = plan.subtitle;
    renderChips(root.querySelector('[data-ablauf-filter]'), 'Themen:');
    renderChips(root.querySelector('[data-ablauf-legend]'), 'Legende:');
    renderHints();

    const visible = plan.entries.filter(isVisible);
    const slots = buildSlots(visible);
    const hasContent = visible.some(e => e.kind !== 'pause');
    const grid = root.querySelector('[data-ablauf-grid]');
    grid.replaceChildren();
    root.querySelector('[data-ablauf-empty]').hidden = hasContent || editMode;
    if (!hasContent && !editMode) return;

    const lanes = plan.spheres.filter(s => editMode || visible.some(e => e.kind === 'step' && e.sphere === s.id));
    const hasMilestones = editMode || visible.some(e => e.kind === 'milestone');
    grid.style.gridTemplateColumns = ['var(--ablauf-bahn-breite)', ...slots.map(s => isPauseSlot(s) ? 'minmax(38px,.3fr)' : 'minmax(180px,1fr)')].join(' ');
    const firstLaneRow = hasMilestones ? 3 : 2;
    const place = (node, col, row, rowEnd) => { node.style.gridColumn = String(col); node.style.gridRow = rowEnd ? `${row} / ${rowEnd}` : String(row); grid.append(node); return node; };

    // Zeile 1: Zeitstrahl
    const axisLabel = place(el('div', 'ablauf-achse-titel', 'Zeitraum'), 1, 1);
    axisLabel.setAttribute('aria-hidden', 'true');
    slots.forEach((slot, i) => {
      const cell = el('div', 'ablauf-achse' + (isPauseSlot(slot) ? ' ist-pause' : ''));
      if (!isPauseSlot(slot)) { const l = slotLabel(slot); cell.append(el('b', '', l.main), el('span', '', l.sub)); }
      place(cell, i + 2, 1);
    });
    // Zeile 2: Meilensteine
    if (hasMilestones) {
      place(el('div', 'ablauf-bahn ablauf-bahn-meilensteine', 'Meilensteine'), 1, 2);
      slots.forEach((slot, i) => {
        const cell = place(el('div', 'ablauf-zelle ablauf-zelle-meilensteine'), i + 2, 2);
        slot.entries.filter(e => e.kind === 'milestone').forEach(e => cell.append(milestone(e)));
      });
    }
    // Bahnen je Sphäre
    lanes.forEach((sphere, li) => {
      const row = firstLaneRow + li;
      const label = place(el('div', 'ablauf-bahn'), 1, row);
      label.append(el('b', '', sphere.name));
      if (sphere.detail) label.append(el('span', '', sphere.detail));
      if (editMode) {
        const add = el('button', 'ablauf-bahn-plus', '+ Schritt');
        add.type = 'button';
        add.addEventListener('click', () => openEntry(null, 'step', sphere.id));
        label.append(add);
      }
      slots.forEach((slot, i) => {
        if (isPauseSlot(slot)) return;
        const cell = place(el('div', 'ablauf-zelle'), i + 2, row);
        slot.entries.filter(e => e.kind === 'step' && e.sphere === sphere.id).forEach(e => cell.append(card(e)));
      });
    });
    // Pausen: schraffierte Spalte über Meilensteine und alle Bahnen
    const lastRow = firstLaneRow + lanes.length;
    slots.forEach((slot, i) => {
      if (!isPauseSlot(slot)) return;
      const pause = slot.entries[0];
      const node = place(el('div', 'ablauf-pause'), i + 2, 2, Math.max(lastRow, 3));
      node.append(el('span', '', `${pause.title} ${rangeText(pause.start, pause.end)}`));
      makeEditable(node, pause);
    });
    renderList(slots);
    requestAnimationFrame(drawArrows);
  };

  // ---------- Pfeile zwischen den Schritten (Übergaben) ----------
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs) => { const n = document.createElementNS(SVG_NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  const drawArrows = () => {
    const grid = root.querySelector('[data-ablauf-grid]');
    grid.querySelector('.ablauf-pfeile')?.remove();
    if (!showArrows || !grid.offsetParent || !grid.children.length) return;
    const base = grid.getBoundingClientRect();
    const box = node => { const r = node.getBoundingClientRect(); return { l: r.left - base.left, r: r.right - base.left, t: r.top - base.top, b: r.bottom - base.top, h: r.height, w: r.width }; };
    const svg = svgEl('svg', { class: 'ablauf-pfeile', width: grid.scrollWidth, height: grid.scrollHeight, 'aria-hidden': 'true' });
    const defs = svgEl('defs', {});
    svg.append(defs);
    const markers = new Map();
    const marker = color => {
      if (!markers.has(color)) {
        const id = `ablauf-spitze-${markers.size}`;
        const m = svgEl('marker', { id, viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' });
        m.append(svgEl('path', { d: 'M0,0 L10,5 L0,10 z', fill: color }));
        defs.append(m);
        markers.set(color, id);
      }
      return `url(#${markers.get(color)})`;
    };
    // Mehrere Pfeile an derselben Karte leicht auffächern, damit sie nicht übereinanderliegen
    const drawn = plan.entries.flatMap(src => src.flows.map(f => [src, f])).filter(([src, f]) =>
      grid.querySelector(`[data-entry="${CSS.escape(src.id)}"]`) && grid.querySelector(`[data-entry="${CSS.escape(f.to)}"]`));
    const outCount = new Map(), inCount = new Map(), outSeen = new Map(), inSeen = new Map();
    drawn.forEach(([src, f]) => { outCount.set(src.id, (outCount.get(src.id) || 0) + 1); inCount.set(f.to, (inCount.get(f.to) || 0) + 1); });
    const spread = (counts, seen, id) => { const i = seen.get(id) || 0; seen.set(id, i + 1); return (i - ((counts.get(id) || 1) - 1) / 2) * 10; };
    drawn.forEach(([src, f]) => {
      const outOffset = spread(outCount, outSeen, src.id), inOffset = spread(inCount, inSeen, f.to);
      const a = grid.querySelector(`[data-entry="${CSS.escape(src.id)}"]`);
      const b = grid.querySelector(`[data-entry="${CSS.escape(f.to)}"]`);
      if (!a || !b) return;
      const p = box(a), q = box(b);
      const anchorY = (r, offset) => r.t + Math.min(r.h / 2, 34) + offset;
      let d;
      if (q.l >= p.r - 2 || q.r <= p.l + 2) {
        // Ziel rechts (oder links): von der Seitenkante zur Seitenkante, sanft geschwungen
        const forward = q.l >= p.r - 2;
        const sx = forward ? p.r : p.l, ex = forward ? q.l - 2 : q.r + 2, sy = anchorY(p, outOffset), ey = anchorY(q, inOffset);
        const dx = Math.max(24, Math.abs(ex - sx) / 2) * (forward ? 1 : -1);
        d = `M${sx},${sy} C${sx + dx},${sy} ${ex - dx},${ey} ${ex},${ey}`;
      } else {
        // gleiche Spalte: senkrecht von Kante zu Kante
        const x = (Math.max(p.l, q.l) + Math.min(p.r, q.r)) / 2 + outOffset;
        const down = q.t >= p.b;
        const sy = down ? p.b : p.t, ey = down ? q.t - 2 : q.b + 2;
        d = `M${x},${sy} L${x},${ey}`;
      }
      const color = (themeById(src.theme) || { color: '#666666' }).color;
      const path = svgEl('path', { d, fill: 'none', stroke: color, 'stroke-width': '2', 'marker-end': marker(color) });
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

  /** Schmale Bildschirme: dieselben Einträge chronologisch untereinander. */
  const renderList = slots => {
    let list = root.querySelector('.ablauf-liste');
    if (!list) { list = el('div', 'ablauf-liste'); root.querySelector('.ablauf-scroll').after(list); }
    list.replaceChildren();
    slots.forEach(slot => {
      const l = slotLabel(slot);
      const group = el('section', 'ablauf-liste-gruppe' + (isPauseSlot(slot) ? ' ist-pause' : ''));
      group.append(el('div', 'ablauf-liste-zeit', isPauseSlot(slot) ? `${slot.entries[0].title} ${rangeText(slot.start, slot.end)}` : [l.main, l.sub].filter(Boolean).join(' · ')));
      slot.entries.filter(e => e.kind === 'milestone').forEach(e => group.append(milestone(e)));
      plan.spheres.forEach(s => slot.entries.filter(e => e.kind === 'step' && e.sphere === s.id).forEach(e => {
        const c = card(e);
        c.prepend(el('div', 'ablauf-liste-sphaere', s.name + (s.detail ? ` · ${s.detail}` : '')));
        group.append(c);
      }));
      list.append(group);
    });
  };

  const renderChips = (box, caption) => {
    box.replaceChildren(el('span', 'ablauf-chip-titel', caption));
    plan.themes.forEach(theme => {
      const on = !hidden.has(theme.id);
      const chip = el('button', 'ablauf-chip' + (on ? '' : ' ist-aus'));
      chip.type = 'button';
      chip.setAttribute('aria-pressed', on ? 'true' : 'false');
      chip.title = on ? 'Ausblenden' : 'Einblenden';
      const dot = el('span', 'ablauf-chip-farbe');
      dot.style.background = theme.color;
      chip.append(dot, document.createTextNode(theme.name));
      chip.addEventListener('click', () => { on ? hidden.add(theme.id) : hidden.delete(theme.id); saveFilter(); render(); });
      box.append(chip);
    });
    if (box.matches('[data-ablauf-filter]')) {
      const arrows = el('button', 'ablauf-chip ablauf-chip-pfeile' + (showArrows ? '' : ' ist-aus'), 'Übergaben als Pfeile');
      arrows.type = 'button';
      arrows.setAttribute('aria-pressed', showArrows ? 'true' : 'false');
      arrows.addEventListener('click', () => { showArrows = !showArrows; storage(localStorage, ARROWS_KEY, showArrows ? '1' : '0'); render(); });
      box.append(arrows);
    } else if (plan.entries.some(e => e.flows.length)) {
      box.append(el('span', 'ablauf-legende-pfeil', '→ liefert an'), el('span', 'ablauf-legende-pfeil ist-abstimmung', '↔ stimmt ab mit'));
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
  let editing = null;
  const fillSelect = (select, items, value) => {
    select.replaceChildren(...items.map(item => { const o = el('option', '', item.name); o.value = item.id; return o; }));
    if (value) select.value = value;
  };
  const updateKindFields = () => {
    const kind = entryForm.elements.kind.value;
    entryForm.querySelectorAll('[data-for-kind]').forEach(box => { box.hidden = !box.dataset.forKind.split(',').includes(kind); });
    entryForm.querySelector('[data-start-label]').textContent = kind === 'milestone' ? 'Datum' : 'Von';
  };
  entryForm.elements.kind.addEventListener('change', updateKindFields);
  const flowBox = entryForm.querySelector('[data-ablauf-flows]');
  const flowRow = (flow = { to: '', type: 'delivers', text: '' }) => {
    const row = el('div', 'd-flex flex-wrap gap-2 align-items-center');
    const target = el('select', 'form-select form-select-sm');
    target.style.maxWidth = '22rem';
    plan.entries.filter(e => e.kind === 'step' && (!editing || e.id !== editing.id)).forEach(e => {
      const o = el('option', '', `${numbers.get(e.id)} · ${e.title} (${(sphereById(e.sphere) || { name: '' }).name})`);
      o.value = e.id;
      target.append(o);
    });
    if (flow.to) target.value = flow.to;
    const type = el('select', 'form-select form-select-sm');
    type.style.maxWidth = '11rem';
    [['delivers', '→ liefert an'], ['aligns', '↔ stimmt ab mit']].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; type.append(o); });
    type.value = flow.type;
    const text = el('input', 'form-control form-control-sm');
    text.placeholder = 'Was, z. B. FI-Klasse 1–3';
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
  const openEntry = (entry, kind = 'step', sphere = '') => {
    editing = entry;
    const f = entryForm.elements;
    const e = entry || { kind, sphere: sphere || plan.spheres[0]?.id || '', theme: plan.themes.find(t => !hidden.has(t.id))?.id || plan.themes[0]?.id || '', title: '', start: '', end: '', label: '', points: [], gets: [], delivers: [] };
    entryForm.querySelector('[data-ablauf-entry-heading]').textContent = entry ? 'Eintrag bearbeiten' : 'Neuer Eintrag';
    f.kind.value = e.kind;
    fillSelect(f.sphere, plan.spheres, e.sphere);
    fillSelect(f.theme, plan.themes, e.theme);
    f.title.value = e.title; f.start.value = e.start; f.end.value = e.end; f.label.value = e.label;
    f.points.value = e.points.join('\n'); f.gets.value = e.gets.join('\n'); f.delivers.value = e.delivers.join('\n');
    entryForm.querySelector('[data-ablauf-delete]').hidden = !entry;
    flowBox.replaceChildren();
    (e.flows || []).forEach(f => flowRow(f));
    const incoming = entry ? plan.entries.flatMap(src => src.flows.filter(fl => fl.to === entry.id).map(fl => `${fl.type === 'aligns' ? '↔' : '←'} ${numbers.get(src.id)} ${(sphereById(src.sphere) || { name: '' }).name}${fl.text ? `: ${fl.text}` : ''}`)) : [];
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
    if (f.end.value && kind !== 'milestone' && f.end.value < f.start.value) { alert('„Bis“ liegt vor „Von“.'); return; }
    const data = {
      id: editing ? editing.id : newId('e'), kind,
      sphere: kind === 'step' ? f.sphere.value : '', theme: kind === 'pause' ? '' : f.theme.value,
      title: f.title.value.trim(), start: f.start.value, end: kind === 'milestone' ? '' : f.end.value, label: f.label.value.trim(),
      points: kind === 'pause' ? [] : lines(f.points.value), gets: kind === 'step' ? lines(f.gets.value) : [], delivers: kind === 'step' ? lines(f.delivers.value) : [],
      flows: kind === 'step' ? [...flowBox.querySelectorAll('[data-flow-row]')].map(r => r.flowValue()).filter(x => x.to) : [],
    };
    // Wird ein Schritt zu Meilenstein oder Pause, entfallen Übergaben, die auf ihn zeigen
    if (kind !== 'step') plan.entries.forEach(x => { x.flows = x.flows.filter(fl => fl.to !== data.id); });
    if (editing) plan.entries[plan.entries.indexOf(editing)] = data; else plan.entries.push(data);
    if (data.theme) { hidden.delete(data.theme); saveFilter(); }
    savePlan();
  });
  entryForm.querySelector('[data-ablauf-delete]').addEventListener('click', () => {
    if (!editing || !confirm(`„${editing.title}“ löschen?`)) return;
    plan.entries.splice(plan.entries.indexOf(editing), 1);
    plan.entries.forEach(x => { x.flows = x.flows.filter(fl => fl.to !== editing.id); });
    savePlan();
  });

  // Sphären, Themen, Hinweise, Titel
  const settingsForm = document.querySelector('[data-ablauf-settings-form]');
  let draft = null;
  const inUse = (type, id) => plan.entries.some(e => (type === 'spheres' ? e.sphere : e.theme) === id);
  const input = (value, placeholder, onInput, type = 'text') => {
    const i = el('input', type === 'color' ? 'form-control form-control-color' : 'form-control form-control-sm');
    i.type = type; i.value = value; i.placeholder = placeholder;
    i.addEventListener('input', () => onInput(i.value));
    return i;
  };
  const smallButton = (text, title, onClick) => { const b = el('button', 'btn btn-outline-secondary btn-sm', text); b.type = 'button'; b.title = title; b.addEventListener('click', onClick); return b; };
  const renderLists = () => {
    ['spheres', 'themes', 'hints'].forEach(type => {
      const box = settingsForm.querySelector(`[data-ablauf-list="${type}"]`);
      box.replaceChildren();
      draft[type].forEach((item, index) => {
        const row = el('div', 'd-flex gap-2 align-items-start');
        if (type === 'themes') row.append(input(item.color, '', v => { item.color = v; }, 'color'));
        if (type === 'hints') {
          row.append(input(item.title, 'Überschrift', v => { item.title = v; }));
          const t = el('textarea', 'form-control form-control-sm'); t.rows = 2; t.value = item.text; t.placeholder = 'Text';
          t.addEventListener('input', () => { item.text = t.value; });
          row.firstChild.style.maxWidth = '14rem';
          row.append(t);
        } else {
          row.append(input(item.name, type === 'spheres' ? 'Name, z. B. FI' : 'Thema, z. B. Rolloutreport', v => { item.name = v; }));
          if (type === 'spheres') row.append(input(item.detail, 'Zusatz, z. B. alle Projekte', v => { item.detail = v; }));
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
    if (type === 'spheres') draft.spheres.push({ id: newId('s'), name: '', detail: '' });
    if (type === 'themes') draft.themes.push({ id: newId('t'), name: '', color: PALETTE.find(c => !draft.themes.some(t => t.color === c)) || '#666666' });
    if (type === 'hints') draft.hints.push({ title: '', text: '' });
    renderLists();
  }));
  document.querySelector('[data-ablauf-settings]').addEventListener('click', () => {
    draft = JSON.parse(JSON.stringify({ spheres: plan.spheres, themes: plan.themes, hints: plan.hints }));
    settingsForm.elements.title.value = plan.title;
    settingsForm.elements.subtitle.value = plan.subtitle;
    renderLists();
    modal('ablaufSettingsModal').show();
  });
  settingsForm.addEventListener('submit', ev => {
    ev.preventDefault();
    const spheres = draft.spheres.filter(s => s.name.trim());
    const themes = draft.themes.filter(t => t.name.trim());
    const missing = [...new Set(plan.entries.filter(e => (e.kind === 'step' && !spheres.some(s => s.id === e.sphere)) || (e.kind !== 'pause' && !themes.some(t => t.id === e.theme))).map(e => e.title))];
    if (missing.length) { alert(`Diese Einträge brauchen eine Sphäre bzw. ein Thema mit Namen:\n${missing.join('\n')}`); return; }
    if (!spheres.length || !themes.length) { alert('Bitte mindestens eine Sphäre und ein Thema behalten.'); return; }
    Object.assign(plan, { title: settingsForm.elements.title.value.trim(), subtitle: settingsForm.elements.subtitle.value.trim(), spheres, themes, hints: draft.hints.filter(h => h.title.trim() || h.text.trim()) });
    savePlan();
  });
})();
