<?php
declare(strict_types=1);

/*
 * Ablaufplanung: Zeitstrahl mit Meilensteinen und Schwimmbahnen je Sphäre (DSGV, FI, TPL/PL, RV …).
 *
 * - Eine Planung besteht aus Titel/Untertitel, Sphären (Bahnen), Themen (Farbe + Name, zugleich Legende
 *   und Filter), Hinweisen und Einträgen. Einträge sind Schritte (in einer Sphäre, mit Stichpunkten,
 *   „bekommen“ und „liefern“), Meilensteine (eigene Zeile oben) oder Pausen (schraffierte Spalte).
 * - Gespeichert als JSON in app_settings unter „ablauf_plan“, damit kein neues Datenbankschema nötig ist.
 *   Die Seite schickt beim Speichern immer die ganze Planung; der Server prüft und bereinigt sie.
 * - Gezeichnet wird im Browser (public/assets/ablauf.js), damit das Wegfiltern von Themen sofort wirkt.
 *   Dieselbe Darstellung nutzt die Präsentationsansicht (?page=ablauf-praesentation) ohne Menü und
 *   ohne Bearbeitung, nur mit Filter.
 */

const ABLAUF_PLAN_KEY = 'ablauf_plan';
const ABLAUF_MAX_ENTRIES = 300;
const ABLAUF_MAX_LINES = 30;

/**
 * Vorbelegung: Erstbefüllung 2027 nach dem Zeitplan des Nutzers (2026-12-02).
 * Vom Nutzer genannt: Portfolio Mitte Dezember; ET3 an die FI bis März, FI-Rolloutplanung März–Juni; FI-Klassen 1–3
 * Juli/August; bankfachliche Planung mit endgültigen ROO und Klasse A–D 2–3 Monate nach dem Portfolio; Schwerpunkte
 * März–Juni; Abfrage der Unterstützungsleistungen bei den TPL nur für die Schwerpunkte. Zeitpunkte mit „offen“ sind
 * Annahmen (TPL-Abfrage, Bereitstellung durch die RV).
 * Regel des Nutzers: Ein Meilenstein zeigt nur einen erreichten Status (z. B. „festgelegt“), nie den Beginn einer
 * Phase oder Aufgabe.
 */
function ablauf_default_plan(): array {
    $plan = ablauf_default_plan_entries();
    // Übergaben zwischen den Schritten: [Ziel, liefert (delivers) oder stimmt ab (aligns), Text]
    $flows = [
        'portfolio' => [['bankfachlich', 'delivers', 'bestätigtes Portfolio'], ['et3', 'delivers', 'bestätigtes Portfolio']],
        'bankfachlich' => [['auswahl', 'delivers', 'Rolloutobjekte mit Klasse A–D'], ['roo-liste', 'delivers', 'endgültige Rolloutobjekte']],
        'et3' => [['fi-planung', 'delivers', 'ET3']],
        'auswahl' => [['fi-leistungen', 'delivers', 'Schwerpunkte'], ['tpl-leistungen', 'delivers', 'Schwerpunkte']],
        'roo-liste' => [['fi-klassen', 'delivers', 'Liste aller Rolloutobjekte']],
        'fi-klassen' => [['fi-leistungen', 'delivers', 'FI-Klasse 1–3'], ['tpl-leistungen', 'delivers', 'FI-Klasse 1–3 je Rolloutobjekt']],
        'fi-leistungen' => [['tpl-leistungen', 'aligns', 'Unterstützungsleistungen der FI']],
        'tpl-leistungen' => [['rv-bereitstellung', 'delivers', 'regional umzusetzende Leistungen']],
    ];
    foreach ($plan['entries'] as &$entry) {
        $entry['flows'] = array_map(static fn(array $f): array => ['to' => $f[0], 'type' => $f[1], 'text' => $f[2]], $flows[$entry['id']] ?? []);
    }
    unset($entry);
    return $plan;
}

function ablauf_default_plan_entries(): array {
    $step = static fn(string $id, string $sphere, string $theme, string $title, string $start, string $end, string $label, array $points, array $gets, array $delivers): array =>
        compact('id', 'sphere', 'theme', 'title', 'start', 'end', 'label', 'points', 'gets', 'delivers') + ['kind' => 'step'];
    $milestone = static fn(string $id, string $theme, string $title, string $date, string $label, array $points): array =>
        ['id' => $id, 'kind' => 'milestone', 'sphere' => '', 'theme' => $theme, 'title' => $title, 'start' => $date, 'end' => '', 'label' => $label, 'points' => $points, 'gets' => [], 'delivers' => []];
    return [
        'title' => 'Erstbefüllung Rolloutplanung und Schwerpunkte 2028',
        'subtitle' => 'Vom Portfolio Mitte Dezember 2026 bis zu den Unterstützungsleistungen für die Schwerpunkte',
        'spheres' => [
            ['id' => 'dsgv', 'name' => 'Rolloutmanagement', 'detail' => 'DSGV'],
            ['id' => 'tpl', 'name' => 'TPL / PL', 'detail' => 'Projekte, TP-RO'],
            ['id' => 'fi', 'name' => 'FI', 'detail' => ''],
            ['id' => 'dsv', 'name' => 'DSV', 'detail' => ''],
            ['id' => 'vdl', 'name' => 'Weitere VDL', 'detail' => 'S-Rating …'],
            ['id' => 'rv', 'name' => 'Regionalverbände', 'detail' => '12 RV'],
        ],
        'themes' => [
            ['id' => 'report', 'name' => 'Portfolio und bankfachliche Planung', 'color' => '#ee0000'],
            ['id' => 'fi', 'name' => 'FI-Planung', 'color' => '#ff8f00'],
            ['id' => 'schwerpunkte', 'name' => 'Schwerpunkte', 'color' => '#2c57d2'],
            ['id' => 'leistungen', 'name' => 'Unterstützungsleistungen', 'color' => '#9b348e'],
            ['id' => 'roap', 'name' => 'Termine RO-AP', 'color' => '#009864'],
        ],
        'hints' => [
            ['title' => 'Kritischer Punkt', 'text' => 'Die Schwerpunkte werden März bis Juni festgelegt. Zu diesem Zeitpunkt stehen die endgültigen Rolloutobjekte erst ab Mitte März fest, die FI-Planung läuft noch und die FI-Klassen kommen erst im Juli/August. Ausgewählt wird also ohne Planung der Unterstützungsleistungen.'],
            ['title' => 'Mehrjährige Projekte', 'text' => 'Laufende Rolloutobjekte werden fortgeschrieben, nicht neu erfasst. Die Schwerpunkte werden jedes Jahr über alle im Zieljahr aktiven Rolloutobjekte gewählt.'],
            ['title' => 'Annahmen', 'text' => 'Die Termine für die TPL-Abfrage der Unterstützungsleistungen und für die Bereitstellung durch die RV sind noch offen.'],
        ],
        'entries' => [
            $step('portfolio', 'dsgv', 'report', 'Portfolio aus der Mittelfristplanung festlegen', '2026-12-01', '2026-12-15', 'Anfang–Mitte Dez.', [], ['Mittelfristplanung'], ['bestätigtes Projektportfolio']),
            $milestone('portfolio-fest', 'report', 'Portfolio festgelegt', '2026-12-15', 'Mitte Dez. 2026', ['Projektportfolio aus der Mittelfristplanung bestätigt']),
            $step('bankfachlich', 'tpl', 'report', 'Bankfachliche Rolloutplanung', '2026-12-16', '2027-03-15', 'Mitte Dez.–Mitte März', ['2–3 Monate nach Bestätigung des Portfolios'], ['bestätigtes Portfolio'], ['endgültige Rolloutobjekte mit Zeitraum', 'bankfachliche RO-Klasse A–D (wird festgeschrieben)']),
            $step('et3', 'tpl', 'fi', 'ET3 an die FI abgeben', '2026-12-16', '2027-03-15', 'Mitte Dez.–Mitte März', [], [], ['ET3 an die FI']),
            $milestone('roo-fest', 'report', 'Rolloutobjekte und Klasse A–D festgeschrieben', '2027-03-15', 'Mitte März 2027', ['spätestens 3 Monate nach dem Portfolio']),
            $step('fi-planung', 'fi', 'fi', 'Planung des FI-Rollouts', '2027-03-16', '2027-06-30', 'März–Juni 2027', [], ['ET3 der Projekte'], ['FI-Rolloutplanung']),
            $step('auswahl', 'rv', 'schwerpunkte', 'Schwerpunkte auswählen', '2027-03-16', '2027-06-30', 'März–Juni 2027', ['ohne Planung der Unterstützungsleistungen', 'FI-Klassen liegen noch nicht vor'], ['Rolloutobjekte mit Zeitraum und Klasse A–D'], ['Auswahl der Schwerpunkte']),
            $milestone('schwerpunkte-fest', 'schwerpunkte', 'Schwerpunkte 2028 festgelegt', '2027-06-30', 'Ende Juni 2027', []),
            $step('roo-liste', 'dsgv', 'fi', 'Liste aller Rolloutobjekte an die FI', '2027-07-01', '2027-08-31', 'Juli–Aug. 2027', [], [], ['Liste aller Rolloutobjekte']),
            $step('fi-klassen', 'fi', 'fi', 'VDL-Klasse 1–3 je Rolloutobjekt', '2027-07-01', '2027-08-31', 'Juli–Aug. 2027', [], ['Liste aller Rolloutobjekte'], ['FI-Klasse 1–3 je Rolloutobjekt']),
            $milestone('fi-klassen-fest', 'fi', 'FI-Klassen festgelegt', '2027-08-31', 'Ende Aug. 2027', []),
            $step('fi-leistungen', 'fi', 'leistungen', 'Unterstützungsleistungen mit TPL / TP-RO abstimmen', '2027-09-01', '2027-09-30', 'ab Sept. 2027 (offen)', ['nur für die Schwerpunkte'], ['Schwerpunkte mit FI-Klasse 1–3'], ['Unterstützungsleistungen der FI je Rolloutobjekt']),
            $step('tpl-leistungen', 'tpl', 'leistungen', 'Unterstützungsleistungen für die Schwerpunkte festlegen', '2027-09-01', '2027-09-30', 'ab Sept. 2027 (offen)', ['nur für die Schwerpunkte', 'bankfachliche Leistungen wären schon ab Juli möglich'], ['Schwerpunkte mit Klasse A–D und FI-Klasse', 'mit der FI abgestimmte Leistungen'], ['bankfachliche Leistungen (zentral/regional)', 'Leistungen der VDL']),
            $step('rv-bereitstellung', 'rv', 'leistungen', 'Bereitstellung der regionalen Leistungen zusagen', '2027-10-01', '2027-11-30', 'ab Okt. 2027 (offen)', [], ['regional umzusetzende Leistungen der Schwerpunkte'], ['Bereitstellung (selbst, anderer RV, extern, keine), Termin, Ansprechpartner']),
        ],
    ];
}

/** Gespeicherte Planung oder die Vorbelegung, immer bereinigt. */
function ablauf_plan(PDO $db): array {
    $stored = app_setting($db, ABLAUF_PLAN_KEY, '');
    $data = $stored === '' ? null : json_decode($stored, true);
    return ablauf_normalize(is_array($data) ? $data : ablauf_default_plan());
}

function ablauf_save(PDO $db, array $raw): array {
    $plan = ablauf_normalize($raw);
    if (!$plan['spheres']) throw new RuntimeException('Die Ablaufplanung braucht mindestens eine Sphäre.');
    if (!$plan['themes']) throw new RuntimeException('Die Ablaufplanung braucht mindestens ein Thema.');
    set_app_setting($db, ABLAUF_PLAN_KEY, json_encode($plan, JSON_UNESCAPED_UNICODE));
    return $plan;
}

function ablauf_text(mixed $value, int $max = 300): string {
    $text = is_scalar($value) ? trim(preg_replace('/\s+/u', ' ', (string)$value) ?? '') : '';
    return mb_substr($text, 0, $max);
}

function ablauf_lines(mixed $value): array {
    if (is_string($value)) $value = preg_split('/\R/u', $value) ?: [];
    if (!is_array($value)) return [];
    $lines = [];
    foreach ($value as $line) {
        $line = ablauf_text($line, 400);
        if ($line !== '') $lines[] = $line;
        if (count($lines) >= ABLAUF_MAX_LINES) break;
    }
    return $lines;
}

function ablauf_id(mixed $value, array &$used, string $prefix): string {
    $id = is_string($value) && preg_match('/^[A-Za-z0-9_-]{1,40}$/', $value) ? $value : '';
    while ($id === '' || isset($used[$id])) $id = $prefix . bin2hex(random_bytes(4));
    $used[$id] = true;
    return $id;
}

function ablauf_date(mixed $value): string {
    if (!is_string($value) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) return '';
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
    return $date && $date->format('Y-m-d') === $value ? $value : '';
}

/** Prüft und bereinigt eine Planung (aus der Datenbank oder vom Browser). */
function ablauf_normalize(array $raw): array {
    // Kennungen müssen nur innerhalb ihrer Art eindeutig sein (Sphäre „fi“ und Thema „fi“ dürfen gleich heißen)
    $used = ['spheres' => [], 'themes' => [], 'entries' => []];
    $spheres = [];
    foreach (array_slice((array)($raw['spheres'] ?? []), 0, 40) as $sphere) {
        if (!is_array($sphere) || ($name = ablauf_text($sphere['name'] ?? '', 80)) === '') continue;
        $spheres[] = ['id' => ablauf_id($sphere['id'] ?? '', $used['spheres'], 's'), 'name' => $name, 'detail' => ablauf_text($sphere['detail'] ?? '', 120)];
    }
    $themes = [];
    foreach (array_slice((array)($raw['themes'] ?? []), 0, 30) as $theme) {
        if (!is_array($theme) || ($name = ablauf_text($theme['name'] ?? '', 80)) === '') continue;
        $color = strtolower((string)($theme['color'] ?? ''));
        $themes[] = ['id' => ablauf_id($theme['id'] ?? '', $used['themes'], 't'), 'name' => $name, 'color' => preg_match('/^#[0-9a-f]{6}$/', $color) ? $color : '#666666'];
    }
    $hints = [];
    foreach (array_slice((array)($raw['hints'] ?? []), 0, 10) as $hint) {
        if (!is_array($hint)) continue;
        $title = ablauf_text($hint['title'] ?? '', 120); $text = ablauf_text($hint['text'] ?? '', 1000);
        if ($title !== '' || $text !== '') $hints[] = ['title' => $title, 'text' => $text];
    }
    $sphereIds = array_column($spheres, 'id');
    $themeIds = array_column($themes, 'id');
    $entries = [];
    foreach (array_slice((array)($raw['entries'] ?? []), 0, ABLAUF_MAX_ENTRIES) as $entry) {
        if (!is_array($entry)) continue;
        $kind = in_array($entry['kind'] ?? '', ['step', 'milestone', 'pause'], true) ? $entry['kind'] : 'step';
        $start = ablauf_date($entry['start'] ?? '');
        $title = ablauf_text($entry['title'] ?? '', 160);
        if ($start === '' || $title === '') continue;
        $end = $kind === 'milestone' ? '' : ablauf_date($entry['end'] ?? '');
        if ($end !== '' && $end < $start) [$start, $end] = [$end, $start];
        if ($end === $start) $end = '';
        $sphere = (string)($entry['sphere'] ?? '');
        $theme = (string)($entry['theme'] ?? '');
        if ($kind === 'step' && !in_array($sphere, $sphereIds, true)) $sphere = $sphereIds[0] ?? '';
        if ($kind !== 'step') $sphere = '';
        if ($kind === 'pause') $theme = '';
        elseif (!in_array($theme, $themeIds, true)) $theme = $themeIds[0] ?? '';
        $entries[] = [
            'id' => ablauf_id($entry['id'] ?? '', $used['entries'], 'e'), 'kind' => $kind, 'sphere' => $sphere, 'theme' => $theme,
            'title' => $title, 'start' => $start, 'end' => $end, 'label' => ablauf_text($entry['label'] ?? '', 60),
            'points' => ablauf_lines($entry['points'] ?? []),
            'gets' => $kind === 'step' ? ablauf_lines($entry['gets'] ?? []) : [],
            'delivers' => $kind === 'step' ? ablauf_lines($entry['delivers'] ?? []) : [],
            'flows' => $kind === 'step' && is_array($entry['flows'] ?? null) ? $entry['flows'] : [],
        ];
    }
    // Übergaben nur zwischen vorhandenen Schritten, ohne Bezug auf sich selbst und ohne Doppelungen
    $stepIds = array_flip(array_column(array_filter($entries, static fn(array $e): bool => $e['kind'] === 'step'), 'id'));
    foreach ($entries as &$entry) {
        $flows = [];
        foreach (array_slice($entry['flows'], 0, 12) as $flow) {
            $to = is_array($flow) ? (string)($flow['to'] ?? '') : '';
            if (!isset($stepIds[$to]) || $to === $entry['id'] || isset($flows[$to])) continue;
            $flows[$to] = ['to' => $to, 'type' => ($flow['type'] ?? '') === 'aligns' ? 'aligns' : 'delivers', 'text' => ablauf_text($flow['text'] ?? '', 120)];
        }
        $entry['flows'] = array_values($flows);
    }
    unset($entry);
    usort($entries, static fn(array $a, array $b): int => [$a['start'], $a['end'] ?: $a['start']] <=> [$b['start'], $b['end'] ?: $b['start']]);
    return [
        'title' => ablauf_text($raw['title'] ?? '', 160) ?: 'Ablaufplanung',
        'subtitle' => ablauf_text($raw['subtitle'] ?? '', 240),
        'spheres' => $spheres, 'themes' => $themes, 'hints' => $hints, 'entries' => $entries,
    ];
}

/** Daten für den Browser, sicher in ein <script> eingebettet. */
function ablauf_json(array $plan): string {
    return json_encode($plan, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
}

/** S-Logo aus der Vorlage „Synchronisation Rollout“ (weiß). */
function ablauf_logo_svg(): string {
    return '<svg viewBox="0 0 56.7 73.7" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M0.7 67.9C1.2 69 1.9 70 2.7 70.9 3.6 71.8 4.6 72.4 5.7 72.9 6.8 73.4 8.1 73.6 9.4 73.6L47.3 73.6C48.6 73.6 49.8 73.4 51 72.9 52.2 72.4 53.2 71.7 54 70.9 54.8 70 55.5 69 56 67.9 56.5 66.8 56.7 65.5 56.7 64.2L56.7 43.4 13.2 43.4 13.2 37.7 56.7 37.7 56.7 34C56.7 32.7 56.5 31.5 56 30.3 55.5 29.2 54.8 28.2 54 27.3 53.2 26.4 52.2 25.8 51 25.3 49.8 24.8 48.6 24.6 47.3 24.6L9.4 24.6C8.1 24.6 6.9 24.8 5.7 25.3 4.6 25.8 3.6 26.5 2.7 27.3 1.8 28.2 1.2 29.2 0.7 30.3 0.2 31.4 0 32.7 0 34L0 54.8 43.4 54.8 43.4 60.5 0 60.5 0 64.3C0 65.5 0.2 66.7 0.7 67.9" fill="#fff"/><path d="M19.6 13.1C20.1 14.2 20.8 15.2 21.6 16.1 22.4 17 23.4 17.6 24.6 18.1 25.8 18.6 27 18.8 28.3 18.8 29.6 18.8 30.8 18.6 32 18.1 33.1 17.6 34.1 16.9 35 16.1 35.9 15.2 36.5 14.2 37 13.1 37.5 12 37.7 10.7 37.7 9.4 37.7 8.1 37.5 6.9 37 5.8 36.5 4.7 35.8 3.7 35 2.8 34.1 1.9 33.1 1.3 32 0.8 30.8 0.3 29.6 0 28.3 0 27 0 25.8 0.2 24.6 0.7 23.4 1.2 22.4 1.9 21.6 2.7 20.8 3.6 20.1 4.6 19.6 5.7 19.1 6.8 18.8 8.1 18.8 9.4 18.8 10.7 19.1 12 19.6 13.1" fill="#fff"/></svg>';
}

/** Gemeinsamer Inhalt beider Ansichten: Kopf, Filter, Zeitstrahl, Legende, Hinweise. */
function render_ablauf_board(array $plan, bool $editable): void { ?>
<div class="ablauf" data-ablauf<?= $editable ? ' data-ablauf-edit' : '' ?>>
  <div class="ablauf-kopf">
    <div>
      <h1 class="ablauf-titel" data-ablauf-title><?= e($plan['title']) ?></h1>
      <p class="ablauf-untertitel" data-ablauf-subtitle><?= e($plan['subtitle']) ?></p>
    </div>
  </div>
  <div class="ablauf-filter" data-ablauf-filter aria-label="Themen ein- und ausblenden"></div>
  <div class="ablauf-scroll"><div class="ablauf-raster" data-ablauf-grid></div></div>
  <p class="ablauf-leer" data-ablauf-empty hidden>Keine Einträge sichtbar. Bitte im Filter oben Themen einblenden.</p>
  <div class="ablauf-legende" data-ablauf-legend></div>
  <div class="ablauf-hinweise" data-ablauf-hints></div>
  <script type="application/json" data-ablauf-data><?= ablauf_json($plan) ?></script>
</div>
<?php }

/** Seite „Ablaufplanung“ im Menü: Ansicht, Bearbeitung und Knopf zur Präsentationsansicht. */
function render_ablauf(PDO $db, array $config): void {
    $plan = ablauf_plan($db); ?>
<link href="assets/ablauf.css?v=<?= rawurlencode((string)$config['app_version']) ?>" rel="stylesheet">
<div class="d-flex flex-wrap align-items-center gap-2 mb-3">
  <div class="me-auto"><div class="small text-secondary text-uppercase fw-semibold">Ablaufplanung</div></div>
  <div class="form-check form-switch mb-0 me-2"><input class="form-check-input" type="checkbox" id="ablaufEditToggle" data-ablauf-edit-toggle><label class="form-check-label" for="ablaufEditToggle">Bearbeiten</label></div>
  <button type="button" class="btn btn-outline-primary btn-sm" data-ablauf-add="step" hidden>+ Schritt</button>
  <button type="button" class="btn btn-outline-primary btn-sm" data-ablauf-add="milestone" hidden>+ Meilenstein</button>
  <button type="button" class="btn btn-outline-secondary btn-sm" data-ablauf-add="pause" hidden>+ Pause</button>
  <button type="button" class="btn btn-outline-secondary btn-sm" data-ablauf-settings hidden>Sphären, Themen, Titel</button>
  <a class="btn btn-primary btn-sm" href="?page=ablauf-praesentation" target="_blank" rel="noopener">Export: Präsentationsansicht</a>
</div>
<div class="card"><div class="card-body p-3 p-lg-4"><?php render_ablauf_board($plan, true); ?></div></div>

<form method="post" data-ablauf-save-form hidden><?= csrf_field() ?><input type="hidden" name="action" value="save_ablauf_plan"><input type="hidden" name="plan_json" value=""></form>

<div class="modal fade" id="ablaufEntryModal" tabindex="-1" aria-hidden="true"><div class="modal-dialog modal-lg modal-dialog-scrollable"><form class="modal-content" data-ablauf-entry-form>
  <div class="modal-header"><h2 class="modal-title h5" data-ablauf-entry-heading>Eintrag</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Schließen"></button></div>
  <div class="modal-body"><div class="row g-3">
    <div class="col-md-4"><label class="form-label">Art</label><select class="form-select" name="kind"><option value="step">Schritt</option><option value="milestone">Meilenstein</option><option value="pause">Pause (über alle Sphären)</option></select></div>
    <div class="col-md-4" data-for-kind="step"><label class="form-label">Sphäre</label><select class="form-select" name="sphere"></select></div>
    <div class="col-md-4" data-for-kind="step,milestone"><label class="form-label">Thema (Farbe)</label><select class="form-select" name="theme"></select></div>
    <div class="col-12"><label class="form-label">Überschrift</label><input class="form-control" name="title" maxlength="160" required></div>
    <div class="col-12" data-for-kind="milestone"><div class="alert alert-light border small mb-0">Ein Meilenstein zeigt einen <strong>erreichten Status</strong> (z. B. „Portfolio festgelegt“), nicht den Beginn einer Phase oder Aufgabe. Was beginnt, gehört als Schritt in die passende Sphäre.</div></div>
    <div class="col-md-4"><label class="form-label" data-start-label>Von</label><input type="date" class="form-control" name="start" required></div>
    <div class="col-md-4" data-for-kind="step,pause"><label class="form-label">Bis <span class="text-secondary small">(leer = ein Tag)</span></label><input type="date" class="form-control" name="end"></div>
    <div class="col-md-4"><label class="form-label">Zeitangabe <span class="text-secondary small">(optional)</span></label><input class="form-control" name="label" maxlength="60" placeholder="z. B. Mitte 2027"><div class="form-text">Ersetzt das Datum in der Zeitleiste.</div></div>
    <div class="col-12" data-for-kind="step,milestone"><label class="form-label">Beschreibung in Stichpunkten <span class="text-secondary small">(eine Zeile je Punkt)</span></label><textarea class="form-control" name="points" rows="3"></textarea></div>
    <div class="col-md-6" data-for-kind="step"><label class="form-label">bekommen</label><textarea class="form-control" name="gets" rows="4"></textarea></div>
    <div class="col-md-6" data-for-kind="step"><label class="form-label">liefern</label><textarea class="form-control" name="delivers" rows="4"></textarea></div>
    <div class="col-12" data-for-kind="step"><label class="form-label mb-1">Übergaben an andere Schritte</label><div class="form-text mt-0 mb-2">Erscheinen als Pfeil im Zeitstrahl: „liefert an“ als Pfeil, „stimmt ab mit“ als gestrichelter Doppelpfeil.</div><div class="vstack gap-2" data-ablauf-flows></div><button type="button" class="btn btn-outline-secondary btn-sm mt-2" data-ablauf-flow-add>+ Übergabe</button></div>
  </div></div>
  <div class="modal-footer"><button type="button" class="btn btn-outline-danger me-auto" data-ablauf-delete>Löschen</button><button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Abbrechen</button><button class="btn btn-primary">Übernehmen und speichern</button></div>
</form></div></div>

<div class="modal fade" id="ablaufSettingsModal" tabindex="-1" aria-hidden="true"><div class="modal-dialog modal-xl modal-dialog-scrollable"><form class="modal-content" data-ablauf-settings-form>
  <div class="modal-header"><h2 class="modal-title h5">Sphären, Themen und Titel</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Schließen"></button></div>
  <div class="modal-body">
    <div class="row g-3 mb-4"><div class="col-md-6"><label class="form-label">Titel</label><input class="form-control" name="title" maxlength="160"></div><div class="col-md-6"><label class="form-label">Untertitel</label><input class="form-control" name="subtitle" maxlength="240"></div></div>
    <div class="row g-4">
      <div class="col-lg-6"><h3 class="h6">Sphären <span class="text-secondary fw-normal small">(Bahnen, von oben nach unten)</span></h3><div class="vstack gap-2" data-ablauf-list="spheres"></div><button type="button" class="btn btn-outline-secondary btn-sm mt-2" data-ablauf-list-add="spheres">+ Sphäre</button></div>
      <div class="col-lg-6"><h3 class="h6">Themen <span class="text-secondary fw-normal small">(Farbe, Legende und Filter)</span></h3><div class="vstack gap-2" data-ablauf-list="themes"></div><button type="button" class="btn btn-outline-secondary btn-sm mt-2" data-ablauf-list-add="themes">+ Thema</button></div>
      <div class="col-12"><h3 class="h6">Hinweise unter dem Zeitstrahl</h3><div class="vstack gap-2" data-ablauf-list="hints"></div><button type="button" class="btn btn-outline-secondary btn-sm mt-2" data-ablauf-list-add="hints">+ Hinweis</button></div>
    </div>
    <p class="small text-secondary mt-3 mb-0">Sphären und Themen lassen sich nur löschen, wenn kein Eintrag sie mehr nutzt.</p>
  </div>
  <div class="modal-footer"><button type="submit" form="ablaufResetForm" class="btn btn-outline-danger me-auto" data-confirm="Die aktuelle Planung wird vollständig durch die Vorbelegung (Erstbefüllung) ersetzt. Fortfahren?">Vorbelegung laden</button><button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Abbrechen</button><button class="btn btn-primary">Übernehmen und speichern</button></div>
</form></div></div>
<form method="post" id="ablaufResetForm" hidden><?= csrf_field() ?><input type="hidden" name="action" value="reset_ablauf_plan"></form>
<script src="assets/ablauf.js?v=<?= rawurlencode((string)$config['app_version']) ?>"></script>
<?php }

/** Präsentationsansicht: nur Zeitstrahl, Legende und Filter im Design der Vorlage „Synchronisation Rollout“. */
function render_ablauf_presentation(PDO $db, array $config): never {
    $plan = ablauf_plan($db);
    $version = rawurlencode((string)$config['app_version']); ?>
<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title><?= e($plan['title']) ?></title><link href="assets/ablauf.css?v=<?= $version ?>" rel="stylesheet"></head>
<body class="ablauf-praesentation">
<main class="ablauf-folie">
  <aside class="ablauf-rand"><?= ablauf_logo_svg() ?><span>Deutscher Sparkassen- und Giroverband</span></aside>
  <section class="ablauf-folie-inhalt">
    <?php render_ablauf_board($plan, false); ?>
    <footer class="ablauf-fuss"><span>Synchronisation Rollout | <?= e($plan['title']) ?></span><span>Stand <?= e(date('d.m.Y')) ?></span></footer>
  </section>
</main>
<script src="assets/ablauf.js?v=<?= $version ?>"></script>
</body></html>
<?php exit; }
