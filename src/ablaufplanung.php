<?php
declare(strict_types=1);

/*
 * Ablaufplanung: Zeitstrahl über ein Monatsraster (Standard 20 Monate) mit einer Zeile je Prozess.
 *
 * - Prozesse (z. B. Rolloutprozess, Rolloutreport) bilden die Zeilen; ihre Farbe dient zugleich als Legende und
 *   als Filter (Zeilen ein-/ausblenden).
 * - Einträge sind Schritte (Kästchen in der Zeile ihres Prozesses, mit einem oder mehreren Dienstleistern wie
 *   DSGV, FI, TPL, RV), Meilensteine (eigene Zeile oben, nur erreichte Status) oder Pausen (schraffiert über alles).
 *   Überschneiden sich Kästchen eines Prozesses zeitlich, stehen sie untereinander in derselben Zeile.
 * - Übergaben (liefert an / stimmt ab mit) verbinden Schritte als Pfeile, auch zwischen Prozessen. Der Text steht
 *   beim Absender unter „liefern“ und beim Ziel unter „bekommen“.
 * - Gespeichert als JSON in app_settings unter „ablauf_plan“ (kein neues Datenbankschema). Ältere Planungen mit
 *   Sphären und Themen werden beim Lesen umgestellt: Themen → Prozesse, Sphären → Dienstleister.
 * - Gezeichnet wird im Browser (public/assets/ablauf.js); dieselbe Darstellung nutzt die Präsentationsansicht.
 */

const ABLAUF_PLAN_KEY = 'ablauf_plan';
const ABLAUF_MAX_ENTRIES = 300;
const ABLAUF_MAX_LINES = 30;
/** Vorgabefarben der Dienstleister (kräftig, gut unterscheidbar) und Palette für weitere. */
const ABLAUF_ACTOR_COLORS = ['dsgv' => '#ee0000', 'tpl' => '#2c57d2', 'fi' => '#009864', 'dsv' => '#ff8f00', 'rv' => '#9b348e', 'inst' => '#00a3c4'];
const ABLAUF_PALETTE = ['#ee0000', '#2c57d2', '#009864', '#ff8f00', '#9b348e', '#00a3c4', '#c9a400', '#6b4e2e', '#444444'];

/**
 * Vorbelegung: Rolloutprozess nach den Angaben des Nutzers (2026-12-03), Zeitraum Juli 2026 bis Dezember 2027.
 * Meilensteine zeigen nur erreichte Status. Der Rolloutreport wird im März und im September aktualisiert.
 */
function ablauf_default_plan(): array {
    $step = static fn(string $id, string $process, array $actors, string $title, string $start, string $end, string $label, array $points = [], array $flows = [], array $delivers = []): array =>
        ['id' => $id, 'kind' => 'step', 'process' => $process, 'actors' => $actors, 'title' => $title, 'start' => $start, 'end' => $end, 'label' => $label,
         'points' => $points, 'gets' => [], 'delivers' => $delivers,
         'flows' => array_map(static fn(array $f): array => ['to' => $f[0], 'type' => $f[2] ?? 'delivers', 'text' => $f[1]], $flows)];
    $milestone = static fn(string $id, string $process, string $title, string $date, string $label): array =>
        ['id' => $id, 'kind' => 'milestone', 'process' => $process, 'actors' => [], 'title' => $title, 'start' => $date, 'end' => '', 'label' => $label, 'points' => [], 'gets' => [], 'delivers' => [], 'flows' => []];
    return [
        'title' => 'Rolloutprozess und Rolloutreport',
        'subtitle' => 'Vom Portfolio im Dezember 2026 bis zum Abgleich der Unterstützungsleistungen im Oktober 2027',
        'axis' => ['start' => '2026-07', 'months' => 20],
        'processes' => [
            ['id' => 'rollout', 'name' => 'Rolloutprozess', 'color' => '#ee0000'],
            ['id' => 'report', 'name' => 'Rolloutreport', 'color' => '#2c57d2'],
            ['id' => 'roap', 'name' => 'Termine RO-AP', 'color' => '#009864'],
        ],
        'actors' => [
            ['id' => 'dsgv', 'color' => '#ee0000', 'name' => 'DSGV', 'detail' => 'GVOR, Umsetzungsmanagement'],
            ['id' => 'tpl', 'color' => '#2c57d2', 'name' => 'TPL / PL', 'detail' => 'TP-RO'],
            ['id' => 'fi', 'color' => '#009864', 'name' => 'FI', 'detail' => ''],
            ['id' => 'dsv', 'color' => '#ff8f00', 'name' => 'DSV', 'detail' => ''],
            ['id' => 'rv', 'color' => '#9b348e', 'name' => 'RV', 'detail' => 'Regionalverbände'],
            ['id' => 'inst', 'color' => '#00a3c4', 'name' => 'Institute', 'detail' => 'Sparkassen'],
        ],
        'hints' => [
            ['title' => 'Rolloutreport', 'text' => 'Aktualisierung im März (gemeldete Rolloutobjekte mit Klasse A–D) und im September (veröffentlichte Schwerpunkte und synchronisierte U-Leistungen).'],
            ['title' => 'Kritische Stellen', 'text' => 'Die RV wählen die Schwerpunkte (Ende Juni bis Anfang August), bevor die RO-Unterstützungsliste der FI vorliegt (August, nach APA). Die Meldung der ROO hat nur zwei Wochen Frist. Die Abfrage bei den TPL-RO und die Weitergabe an die Institute fallen teils in die Sommerferien.'],
            ['title' => 'Abkürzungen', 'text' => 'GVOR = Geschäftsführender Vorstand des DSGV, SKB = Sparkassenboard, APA = Anwendungs- und Planungsausschuss, ROO = Rolloutobjekte, VDL = Verbunddienstleister, RV = Regionalverbände, TPL / PL = Teilprojekt- / Projektleitung, TP-RO = Teilprojekt Rollout.'],
            ['title' => 'Mehrjährige Projekte', 'text' => 'Laufende Rolloutobjekte werden in ZIP fortgeschrieben, nicht neu erfasst.'],
        ],
        'entries' => [
            $step('portfolio', 'rollout', ['dsgv'], 'Portfolio verabschieden', '2026-12-01', '2026-12-15', 'Dez. 2026', ['Verabschiedung durch den GVOR'], [['roo-abfrage', 'verabschiedetes Portfolio']]),
            $milestone('portfolio-ok', 'rollout', 'Portfolio verabschiedet', '2026-12-15', 'Dez. 2026'),
            $step('roo-abfrage', 'rollout', ['dsgv'], 'ROO bei PL und TPL abfragen', '2027-02-01', '2027-02-05', 'Anfang Feb.', ['durch das Umsetzungsmanagement', 'Hinweis: FI und DSV benötigen die Angaben u. a. für ihre Rolloutplanung'], [['roo-meldung', 'Abfrage der ROO namentlich mit bankfachlicher Klasse A–D']]),
            $step('roo-meldung', 'rollout', ['tpl'], 'ROO melden über ZIP', '2027-02-01', '2027-02-15', 'Feb., Frist 2 Wochen', ['Eintragung bzw. Aktualisierung in ZIP'], [['roo-fi', 'ROO mit bankfachlicher RO-Klasse A–D'], ['report-maerz', 'ROO mit Klasse A–D']]),
            $milestone('roo-ok', 'rollout', 'ROO mit Klasse A–D gemeldet', '2027-02-15', 'Mitte Feb.'),
            $step('roo-fi', 'rollout', ['dsgv'], 'Lieferung der ROO an FI und DSV', '2027-02-22', '2027-02-26', 'Ende Feb.', [], [['fi-planung', 'ROO mit bankfachlicher RO-Klasse']]),
            $step('report-maerz', 'report', ['dsgv'], 'Aktualisierung des Rolloutreports', '2027-03-01', '2027-03-19', 'März', ['Stand: gemeldete ROO mit Klasse A–D']),
            $step('fi-planung', 'rollout', ['fi', 'dsv'], 'Planung der RO-Unterstützung', '2027-03-01', '2027-06-18', 'März–Juni', [], [], ['Planung der RO-Unterstützung']),
            $step('vdl-klassen', 'rollout', ['fi'], 'Versand der RO-Klassen VDL an den DSGV', '2027-06-21', '2027-06-30', 'Ende Juni', ['nach der Juni-SKB'], [['sp-abfrage', 'RO-Klassen VDL je ROO']]),
            $step('sp-abfrage', 'rollout', ['dsgv'], 'Abfrage der RO-Schwerpunkte bei den RV', '2027-06-28', '2027-07-02', 'Ende Juni', [], [['sp-meldung', 'gesamte Liste der ROO mit RO-Klasse bankfachlich und VDL']]),
            $step('sp-meldung', 'rollout', ['rv'], 'RO-Schwerpunkte melden', '2027-06-28', '2027-08-06', 'Ende Juni–Anfang Aug.', [], [['sp-veroeff', 'gemeldete RO-Schwerpunkte']]),
            $step('fi-liste', 'rollout', ['fi'], 'Versand der RO-Unterstützungsliste an den DSGV', '2027-08-09', '2027-08-20', 'Aug.', ['nach der APA'], [['u-meldung', 'RO-Unterstützungsliste der FI']]),
            $step('sp-veroeff', 'rollout', ['dsgv'], 'Veröffentlichung der RO-Schwerpunkte an die RV', '2027-08-23', '2027-08-31', 'Ende Aug.', [], [['sp-weitergabe', 'veröffentlichte RO-Schwerpunkte'], ['u-meldung', 'RO-Schwerpunkte mit Abfrage der U-Leistungen']]),
            $milestone('sp-ok', 'rollout', 'RO-Schwerpunkte veröffentlicht', '2027-08-31', 'Ende Aug.'),
            $step('u-meldung', 'rollout', ['tpl'], 'U-Leistungen für die Schwerpunkte melden', '2027-08-30', '2027-09-17', '3 Wochen ab Ende Aug.', ['Abfrage bei den TPL-RO', '3 Wochen Zeit zu antworten'], [['sync', 'gemeldete U-Leistungen']]),
            $step('sp-weitergabe', 'rollout', ['rv', 'inst'], 'Weitergabe der Schwerpunkte an die Institute', '2027-08-30', '2027-09-17', 'gleichzeitig', ['nach Eingang der Schwerpunkte']),
            $step('sync', 'rollout', ['dsgv', 'tpl', 'fi', 'dsv', 'rv'], 'Synchronisation der U-Leistungen', '2027-09-13', '2027-09-17', 'Mitte Sept.', [], [['luecken', 'synchronisierte U-Leistungen'], ['report-sept', 'Schwerpunkte und U-Leistungen']]),
            $milestone('sync-ok', 'rollout', 'U-Leistungen synchronisiert', '2027-09-17', 'Mitte Sept.'),
            $step('report-sept', 'report', ['dsgv'], 'Aktualisierung des Rolloutreports', '2027-09-20', '2027-09-30', 'Ende Sept.', ['Stand: RO-Schwerpunkte und U-Leistungen']),
            $step('luecken', 'rollout', ['dsgv'], 'Abgleich auf Lücken', '2027-10-01', '2027-10-29', 'Okt.', ['Gibt es Schwerpunkte ohne Unterstützung?']),
            $milestone('luecken-ok', 'rollout', 'Lückenabgleich abgeschlossen', '2027-10-29', 'Ende Okt.'),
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
    if (!$plan['processes']) throw new RuntimeException('Die Ablaufplanung braucht mindestens einen Prozess.');
    if (!$plan['actors']) throw new RuntimeException('Die Ablaufplanung braucht mindestens einen Dienstleister.');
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

/** Ältere Planung (Sphären als Zeilen, Themen als Farben) auf Prozesse und Dienstleister umstellen. */
function ablauf_migrate(array $raw): array {
    if (isset($raw['processes']) || !isset($raw['themes'])) return $raw;
    $raw['processes'] = $raw['themes'];
    $raw['actors'] = $raw['spheres'] ?? [];
    foreach ((array)($raw['entries'] ?? []) as $i => $entry) {
        if (!is_array($entry)) continue;
        $raw['entries'][$i]['process'] = $entry['theme'] ?? '';
        $raw['entries'][$i]['actors'] = ($entry['sphere'] ?? '') !== '' ? [$entry['sphere']] : [];
    }
    return $raw;
}

/** Prüft und bereinigt eine Planung (aus der Datenbank oder vom Browser). */
function ablauf_normalize(array $raw): array {
    $raw = ablauf_migrate($raw);
    // Kennungen müssen nur innerhalb ihrer Art eindeutig sein (Dienstleister „fi“ und Prozess „fi“ dürfen gleich heißen)
    $used = ['actors' => [], 'processes' => [], 'entries' => []];
    $actors = [];
    foreach (array_slice((array)($raw['actors'] ?? []), 0, 40) as $actor) {
        if (!is_array($actor) || ($name = ablauf_text($actor['name'] ?? '', 80)) === '') continue;
        $id = ablauf_id($actor['id'] ?? '', $used['actors'], 'a');
        $color = strtolower((string)($actor['color'] ?? ''));
        if (!preg_match('/^#[0-9a-f]{6}$/', $color)) {
            // Ältere Planungen ohne Farbe: bekannte Dienstleister erhalten ihre Vorgabefarbe, sonst reihum aus der Palette
            $color = ABLAUF_ACTOR_COLORS[$id] ?? ABLAUF_PALETTE[count($actors) % count(ABLAUF_PALETTE)];
        }
        $actors[] = ['id' => $id, 'name' => $name, 'detail' => ablauf_text($actor['detail'] ?? '', 120), 'color' => $color];
    }
    $processes = [];
    foreach (array_slice((array)($raw['processes'] ?? []), 0, 30) as $process) {
        if (!is_array($process) || ($name = ablauf_text($process['name'] ?? '', 80)) === '') continue;
        $color = strtolower((string)($process['color'] ?? ''));
        $processes[] = ['id' => ablauf_id($process['id'] ?? '', $used['processes'], 'p'), 'name' => $name, 'color' => preg_match('/^#[0-9a-f]{6}$/', $color) ? $color : '#666666'];
    }
    $hints = [];
    foreach (array_slice((array)($raw['hints'] ?? []), 0, 10) as $hint) {
        if (!is_array($hint)) continue;
        $title = ablauf_text($hint['title'] ?? '', 120); $text = ablauf_text($hint['text'] ?? '', 1000);
        if ($title !== '' || $text !== '') $hints[] = ['title' => $title, 'text' => $text];
    }
    $axisStart = (string)($raw['axis']['start'] ?? '');
    if (!preg_match('/^(\d{4})-(0[1-9]|1[0-2])$/', $axisStart)) $axisStart = '';
    $months = (int)($raw['axis']['months'] ?? 20);
    $actorIds = array_column($actors, 'id');
    $processIds = array_column($processes, 'id');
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
        $process = (string)($entry['process'] ?? '');
        if ($kind === 'pause') $process = '';
        elseif (!in_array($process, $processIds, true)) $process = $processIds[0] ?? '';
        $entryActors = $kind === 'step' ? array_values(array_unique(array_intersect(array_map('strval', (array)($entry['actors'] ?? [])), $actorIds))) : [];
        $entries[] = [
            'id' => ablauf_id($entry['id'] ?? '', $used['entries'], 'e'), 'kind' => $kind, 'process' => $process, 'actors' => $entryActors,
            'title' => $title, 'start' => $start, 'end' => $end, 'label' => ablauf_text($entry['label'] ?? '', 60),
            'points' => $kind === 'pause' ? [] : ablauf_lines($entry['points'] ?? []),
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
    // Ohne Startmonat: Juli vor dem ersten Eintrag (bzw. des laufenden Jahres)
    if ($axisStart === '') {
        $first = $entries[0]['start'] ?? date('Y-m-d');
        $year = (int)substr($first, 0, 4); if ((int)substr($first, 5, 2) < 7) $year--;
        $axisStart = sprintf('%04d-07', $year);
    }
    return [
        'title' => ablauf_text($raw['title'] ?? '', 160) ?: 'Ablaufplanung',
        'subtitle' => ablauf_text($raw['subtitle'] ?? '', 240),
        'axis' => ['start' => $axisStart, 'months' => max(6, min(36, $months))],
        'processes' => $processes, 'actors' => $actors, 'hints' => $hints, 'entries' => $entries,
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
    <h1 class="ablauf-titel" data-ablauf-title><?= e($plan['title']) ?></h1>
    <p class="ablauf-untertitel" data-ablauf-subtitle><?= e($plan['subtitle']) ?></p>
  </div>
  <div class="ablauf-filter" data-ablauf-filter aria-label="Prozesse ein- und ausblenden"></div>
  <div class="ablauf-scroll"><div class="ablauf-raster" data-ablauf-grid></div></div>
  <p class="ablauf-leer" data-ablauf-empty hidden>Keine Einträge sichtbar. Bitte im Filter oben Prozesse einblenden.</p>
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
  <button type="button" class="btn btn-outline-secondary btn-sm" data-ablauf-settings hidden>Prozesse, Dienstleister, Zeitraum</button>
  <a class="btn btn-primary btn-sm" href="?page=ablauf-praesentation" target="_blank" rel="noopener">Export: Präsentationsansicht</a>
</div>
<div class="card"><div class="card-body p-3 p-lg-4"><?php render_ablauf_board($plan, true); ?></div></div>

<form method="post" data-ablauf-save-form hidden><?= csrf_field() ?><input type="hidden" name="action" value="save_ablauf_plan"><input type="hidden" name="plan_json" value=""></form>

<div class="modal fade" id="ablaufEntryModal" tabindex="-1" aria-hidden="true"><div class="modal-dialog modal-lg modal-dialog-scrollable"><form class="modal-content" data-ablauf-entry-form>
  <div class="modal-header"><h2 class="modal-title h5" data-ablauf-entry-heading>Eintrag</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Schließen"></button></div>
  <div class="modal-body"><div class="row g-3">
    <div class="col-md-4"><label class="form-label">Art</label><select class="form-select" name="kind"><option value="step">Schritt</option><option value="milestone">Meilenstein</option><option value="pause">Pause (über alle Prozesse)</option></select></div>
    <div class="col-md-8" data-for-kind="step,milestone"><label class="form-label">Prozess (Zeile und Farbe)</label><select class="form-select" name="process"></select></div>
    <div class="col-12" data-for-kind="step"><label class="form-label">Dienstleister <span class="text-secondary small">(einer oder mehrere)</span></label><div class="d-flex flex-wrap gap-3" data-ablauf-actors></div></div>
    <div class="col-12"><label class="form-label">Überschrift</label><input class="form-control" name="title" maxlength="160" required></div>
    <div class="col-12" data-for-kind="milestone"><div class="alert alert-light border small mb-0">Ein Meilenstein zeigt einen <strong>erreichten Status</strong> (z. B. „Portfolio verabschiedet“), nicht den Beginn einer Phase oder Aufgabe. Was beginnt, gehört als Schritt in den passenden Prozess.</div></div>
    <div class="col-md-4"><label class="form-label" data-start-label>Von</label><input type="date" class="form-control" name="start" required></div>
    <div class="col-md-4" data-for-kind="step,pause"><label class="form-label">Bis <span class="text-secondary small">(leer = ein Tag)</span></label><input type="date" class="form-control" name="end"></div>
    <div class="col-md-4"><label class="form-label">Zeitangabe <span class="text-secondary small">(optional)</span></label><input class="form-control" name="label" maxlength="60" placeholder="z. B. Ende Feb."><div class="form-text">Ersetzt das Datum auf dem Kästchen.</div></div>
    <div class="col-12" data-for-kind="step,milestone"><label class="form-label">Beschreibung in Stichpunkten <span class="text-secondary small">(eine Zeile je Punkt)</span></label><textarea class="form-control" name="points" rows="3"></textarea></div>
    <div class="col-md-6" data-for-kind="step"><label class="form-label">bekommen <span class="text-secondary small">(was nicht per Übergabe ankommt)</span></label><textarea class="form-control" name="gets" rows="3"></textarea><div class="form-text" data-ablauf-incoming></div></div>
    <div class="col-md-6" data-for-kind="step"><label class="form-label">liefern <span class="text-secondary small">(was an keinen Schritt geht)</span></label><textarea class="form-control" name="delivers" rows="3"></textarea><div class="form-text">Übergaben unten erscheinen hier automatisch unter „liefern“ und beim Ziel mit demselben Text unter „bekommen“.</div></div>
    <div class="col-12" data-for-kind="step"><label class="form-label mb-1">Übergaben an andere Schritte</label><div class="form-text mt-0 mb-2">Erscheinen als Pfeil im Zeitstrahl, auch zwischen Prozessen: „liefert an“ als Pfeil, „stimmt ab mit“ als gestrichelter Doppelpfeil.</div><div class="vstack gap-2" data-ablauf-flows></div><button type="button" class="btn btn-outline-secondary btn-sm mt-2" data-ablauf-flow-add>+ Übergabe</button></div>
  </div></div>
  <div class="modal-footer"><button type="button" class="btn btn-outline-danger me-auto" data-ablauf-delete>Löschen</button><button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Abbrechen</button><button class="btn btn-primary">Übernehmen und speichern</button></div>
</form></div></div>

<div class="modal fade" id="ablaufSettingsModal" tabindex="-1" aria-hidden="true"><div class="modal-dialog modal-xl modal-dialog-scrollable"><form class="modal-content" data-ablauf-settings-form>
  <div class="modal-header"><h2 class="modal-title h5">Prozesse, Dienstleister, Zeitraum und Titel</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Schließen"></button></div>
  <div class="modal-body">
    <div class="row g-3 mb-4">
      <div class="col-md-6"><label class="form-label">Titel</label><input class="form-control" name="title" maxlength="160"></div>
      <div class="col-md-6"><label class="form-label">Untertitel</label><input class="form-control" name="subtitle" maxlength="240"></div>
      <div class="col-md-3"><label class="form-label">Zeitstrahl ab</label><input type="month" class="form-control" name="axis_start" required></div>
      <div class="col-md-3"><label class="form-label">Anzahl Monate</label><input type="number" class="form-control" name="axis_months" min="6" max="36" required></div>
    </div>
    <div class="row g-4">
      <div class="col-lg-6"><h3 class="h6">Prozesse <span class="text-secondary fw-normal small">(Zeilen von oben nach unten, Farbe, Legende und Filter)</span></h3><div class="vstack gap-2" data-ablauf-list="processes"></div><button type="button" class="btn btn-outline-secondary btn-sm mt-2" data-ablauf-list-add="processes">+ Prozess</button></div>
      <div class="col-lg-6"><h3 class="h6">Dienstleister <span class="text-secondary fw-normal small">(Etiketten auf den Kästchen)</span></h3><div class="vstack gap-2" data-ablauf-list="actors"></div><button type="button" class="btn btn-outline-secondary btn-sm mt-2" data-ablauf-list-add="actors">+ Dienstleister</button></div>
      <div class="col-12"><h3 class="h6">Hinweise unter dem Zeitstrahl</h3><div class="vstack gap-2" data-ablauf-list="hints"></div><button type="button" class="btn btn-outline-secondary btn-sm mt-2" data-ablauf-list-add="hints">+ Hinweis</button></div>
    </div>
    <p class="small text-secondary mt-3 mb-0">Prozesse und Dienstleister lassen sich nur löschen, wenn kein Eintrag sie mehr nutzt.</p>
  </div>
  <div class="modal-footer"><button type="submit" form="ablaufResetForm" class="btn btn-outline-danger me-auto" data-confirm="Die aktuelle Planung wird vollständig durch die Vorbelegung (Rolloutprozess) ersetzt. Fortfahren?">Vorbelegung laden</button><button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Abbrechen</button><button class="btn btn-primary">Übernehmen und speichern</button></div>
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
