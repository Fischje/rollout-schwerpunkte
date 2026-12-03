# Rollout-Schwerpunkte 0.1.91

Geschützte PHP-/SQLite-Webanwendung zur Planung von Schwerpunkt-Projekten,
Rolloutobjekten und Unterstützungsleistungen durch FI, DSV und zwölf
Regionalverbände.

## Fachliches Zielmodell

- Unterstützungsleistungen werden ausschließlich Projekten zugeordnet.
- Im Projekt wird separat angehakt, bei welchen Rolloutobjekten eine
  Rolloutleistung genutzt wird.
- Im zentralen Standardkatalog gibt es keine Projekt- oder
  Rolloutobjekt-Ebene mehr.
- Zusätzliche, nicht standardisierte Leistungen gehören genau zu einem Projekt.
- A–D bezeichnet die Rolloutklasse Bankfachlich und steuert Leistungen der
  Regionalverbände kumulativ: C umfasst A, B und C.
- FI und DSV verwenden je ein eigenes, unter „Einstellungen →
  Klassenschema“ konfigurierbares, kumulatives Klassenschema (zwei bis acht Stufen, Standard
  1–3). Die feste Klasse 0 kennzeichnet Rolloutobjekte, bei denen keine
  Unterstützungsleistung des jeweiligen Verbunddienstleisters erforderlich ist.
- Der DSV verwendet ein eigenes, unter „Einstellungen → Klassenschema“
  konfigurierbares Klassenschema. Möglich sind 1–3, A–D oder zwei bis acht frei benannte,
  kumulativ geordnete Klassen. Auch beim DSV ist die vorgelagerte Klasse 0 fest
  für Rolloutobjekte ohne erforderliche DSV-Unterstützungsleistung reserviert.
- Es gibt drei getrennte Kataloge: Bankfachlich (Regionalverbände bzw.
  Projekt), FI und DSV. Jede Leistung gehört genau einem Katalog; derselbe Name
  darf in verschiedenen Katalogen vorkommen (z. B. „Kickoff“ bankfachlich und
  bei der FI), innerhalb eines Katalogs nicht.
- Erbringung: Bankfachliche Leistungen werden regional (durch die
  Regionalverbände, die dazu befragt werden) oder zentral (durch das Projekt)
  erbracht. Der Katalog gibt die Erbringung vor; je Rolloutobjekt kann sie in
  der Projektmatrix oder über die TPL-/PL-Datei geändert werden. FI- und
  DSV-Leistungen sind immer zentral.
- „Immer enthalten“ ist ein eigenes Flag: Die Leistung wird jedem Rolloutobjekt
  zugeordnet, dessen Klasse passt (kumulativ), auch neuen Objekten, und kann
  weder in der Projektmatrix noch per Import abgewählt werden (z. B. ROLF;
  praktisch darf ein ROLF für das ganze Projekt geschrieben werden).
- Je Leistung wird festgelegt, ob ein
  Termin/Zeitraum relevant ist.
- Je Projekt und Leistungserbringer wird genau ein Ansprechpartner gepflegt.
  Unabhängig davon hat jeder Leistungserbringer unter „Einstellungen →
  Leistungserbringer“ beliebig viele feste Rollout-Ansprechpartner mit
  E-Mail-Adresse. Sie lassen sich auch per Excel pflegen (Export/Import →
  Stammdaten „Rollout-Ansprechpartner“): Für jeden Leistungserbringer in der
  Datei ersetzt sie die bisherige Liste, nicht enthaltene bleiben unverändert.
- Regionalverbände erfassen bei B–D die Bereitstellungsart: selbst, anderer
  Regionalverband, externer Dienstleister oder keine Bereitstellung.

## Menü

- **Übersicht** (Startseite, auch über das Logo): Leistungserbringung je Projekt.
- **Projektanpassung**: Projektliste mit Rolloutobjekten, Projektformular und
  Projektmatrix.
- **RV-Sicht**: je Regionalverband alle Rolloutleistungen, zu denen er gefragt
  wird, über alle Projekte (siehe „RV-Sicht und Stand der Rückmeldungen“).
- **Ablaufplanung**: Zeitstrahl des Jahresprozesses (siehe „Ablaufplanung“).
- **Einstellungen** mit den Reitern Standard-Leistungskatalog,
  Leistungserbringer (Abschnitte „Regionalverbände“ und „Dienstleister“),
  Klassenschema (FI, DSV, Kombinationsmöglichkeiten) und Strategische
  Themenfelder (Namen der neun Felder, Anzahl zugeordneter Projekte).
- **Import/Export** mit den Reitern Export und Import. Beide sind gleich
  gegliedert: Phase 1 TPL/PL, Phase 2 FI und DSV (auslaufend), Phase 3
  Regionalverbände, beim Export zusätzlich Phase 4 „Auswertung und
  Präsentation“, darunter jeweils die Stammdaten (Leistungskataloge). Beim
  Import hat jede Phase ein eigenes Upload-Feld; die Importart ergibt sich
  daraus.

## Ablaufplanung

Die Seite **Ablaufplanung** zeigt den Jahresprozess als Monatsraster: oben die
Jahre und Monate (Startmonat und Anzahl Monate einstellbar, Vorgabe 20 Monate
ab Juli 2026), darunter eine Zeile mit den Meilensteinen und danach **je
Prozess eine Zeile** (z. B. Rolloutprozess, Rolloutreport, Termine RO-AP). Ein
Kästchen steht vom Monat seines Beginns bis zu seinem Ende (mindestens zwei
Monate breit, damit es lesbar bleibt); überschneiden sich Kästchen eines
Prozesses, stehen sie untereinander. Pausen erscheinen schraffiert über alle
Zeilen, eine rote Linie markiert „heute“.

- **Schritt**: Prozess, ein oder mehrere Dienstleister (DL, z. B. DSGV,
  TPL / PL, FI, DSV, RV, Institute; als Kennzeichen auf dem Kästchen),
  Überschrift, Zeitraum, eigene Zeitangabe (z. B. „Ende Feb.“), Stichpunkte
  sowie „bekommen“ und „liefern“. Schritte werden in zeitlicher Reihenfolge
  durchnummeriert.
- **Übergaben** verbinden Schritte, auch zwischen Prozessen: „liefert an“ als
  Pfeil, „stimmt ab mit“ als gestrichelter Doppelpfeil, jeweils mit kurzem
  Text. Gepflegt wird eine Übergabe nur beim Absender. Derselbe Text steht dort
  unter „liefern“ (→) und beim Ziel unter „bekommen“ (←), jeweils mit den DL
  des anderen Kästchens; Abstimmungen auf beiden Karten unter „stimmt ab mit“
  (↔).
- **Meilensteine** gehören zu einem Prozess und zeigen nur einen erreichten
  Status (z. B. „Portfolio verabschiedet“), nie den Beginn einer Phase.
- **Ansicht**: „Übersicht“ (Vorgabe) zeigt je Schritt einen Balken in echter
  Länge mit Nummer, Titel, Zeitangabe und Dienstleistern; ein Klick öffnet die
  Details in einem Fenster, beim Drucken folgen sie als Anhang. „Details“ zeigt
  die vollen Karten (mindestens zwei Monate breit). „Spuren je Dienstleister“
  teilt jeden Prozess in eine Spur je Dienstleister; ein Schritt mehrerer
  Dienstleister reicht über deren Spuren, wenn dort Platz ist, sonst steht er in
  der Spur des ersten. Ansicht und Spuren werden je Browser gemerkt.
- **Farben**: Jeder Dienstleister hat eine eigene Farbe (einstellbar); Balken,
  Nummern, Kennzeichen und Spuren tragen sie, Schritte mehrerer Dienstleister
  einen mehrfarbigen Balken. Meilensteine sind dunkel mit einer Raute in der
  Prozessfarbe; die Prozessfarbe steht außerdem am Zeilenanfang und im Filter.
- **Pfeile**: Übergaben stehen in der Übersicht als „→ Nummer“ am Kästchen.
  „beim Zeigen“ (Vorgabe) zeichnet nur die Übergaben des Schritts unter der Maus
  und blendet nicht beteiligte Schritte ab, „alle“ zeigt alle Pfeile dünn und
  grau (der gewählte Schritt farbig), „aus“ keine.
- **Filter**: Die Prozesse oben (und in der Legende) blenden ganze Zeilen samt
  ihrer Meilensteine aus und ein. Der Filter wird je Browser gemerkt.
- **Bearbeiten**: Schalter oben rechts. Ein Klick auf einen Eintrag öffnet ihn,
  „+ Schritt“ (auch je Zeile), „+ Meilenstein“ und „+ Pause“ legen neue an.
  Unter „Prozesse, Dienstleister, Zeitraum“ werden Prozesse (mit Farbe),
  Dienstleister, Reihenfolge, Titel, Zeitraum der Achse und die Hinweise
  gepflegt. Prozesse und Dienstleister lassen sich nur löschen, wenn kein
  Eintrag sie nutzt. Einträge außerhalb des gezeigten Zeitraums werden gezählt.
- **Export: Präsentationsansicht** öffnet in einem neuen Tab nur das Raster im
  Design „Synchronisation Rollout“, ohne Menü und Bearbeitung, mit Filter und
  Legende. Gedruckt wird im Querformat.

Gespeichert wird die ganze Planung als JSON in `app_settings` (Schlüssel
`ablauf_plan`); das Datenbankschema bleibt unverändert. Ältere Planungen
(Sphären und Themen) werden beim Laden umgewandelt: Themen werden Prozesse,
Sphären Dienstleister. Ohne gespeicherte Planung erscheint die Vorbelegung: der
Rolloutprozess vom Portfolio-Beschluss im Dezember 2026 bis zum Lückenabgleich
im Oktober 2027, dazu die Aktualisierungen des Rolloutreports im März und
September. „Vorbelegung laden“ ersetzt die gespeicherte Planung nach Rückfrage
durch diese Vorbelegung. Code: `src/ablaufplanung.php`,
`public/assets/ablauf.js`, `public/assets/ablauf.css`.

## E-Mail-Entwürfe für die RV-Abfrage

Unter „Import/Export → Export“, Phase 3, entstehen je Regionalverband
E-Mail-Entwürfe im Format `.eml` (Kennzeichen `X-Unsent`). Outlook öffnet sie
per Doppelklick als ungesendete E-Mail. Empfänger sind alle
Rollout-Ansprechpartner des Regionalverbands mit E-Mail-Adresse, im Anhang
liegt die RV-Abfragedatei. Betreff und Text sind vorher bearbeitbar und werden
gespeichert (Tabelle `app_settings`) und lassen sich auf die Vorgabe zurücksetzen.
Die Vorgabe fragt die Bereitstellung der nicht zentral bereitgestellten
Unterstützungsleistungen ab,
weist auf das Ergänzen eigener Leistungen in den Zeilen „Neue Rolloutleistung“
hin und beginnt mit „Sehr geehrte Kolleginnen und Kollegen“. Platzhalter: `{Regionalverband}`,
`{Ansprechpartner}` (Anrede „Vorname Nachname“, mehrere mit „und“; ohne
Personennamen „zusammen“), `{Jahr}` (Folgejahr) und `{Datum}`.

## RV-Sicht und Stand der Rückmeldungen

Die **RV-Sicht** zeigt für einen Regionalverband dieselben Eingabezeilen wie seine
RV-Datei, aber über alle Projekte auf einer Seite: Bereitstellungsart, anderer
RV bzw. externer Dienstleister, Termin, Bemerkung und Ansprechpartner je
Projekt. Gedacht für Antworten aus Terminen oder pauschale Antworten, ohne die
Excel-Datei zu befüllen. Gespeichert wird in dieselben Tabellen wie beim Import
der RV-Datei („letzter gilt“, Herkunftsvermerk „RV-Sicht <RV>“). Je Projekt
lassen sich weitere Leistungen ergänzen – eine passende Katalogleistung oder
eine eigene Leistung mit Beschreibung, jeweils für die angehakten
Rolloutobjekte (keins angehakt = alle passenden). Eine eigene Leistung erhält
die niedrigste Klasse der gewählten Rolloutobjekte. „Pauschale Antwort“ füllt
alle angezeigten, noch offenen Leistungen auf einmal.

Der **Stand der Rückmeldungen** (Import, Phase 3) hält je Regionalverband fest,
ob seine Rückmeldung übernommen ist: Häkchen, Datum, erhalten von, Weg,
Bemerkung. Der Import einer RV-Rückmeldedatei und auf Wunsch das Speichern der
RV-Sicht setzen den Eintrag automatisch. Die Liste liegt in `app_settings`
(Schlüssel `rv_import_status`); das Datenbankschema bleibt unverändert.

## Dreiphasiger Excel-Ablauf

1. Für jedes Projekt wird eine TPL-/PL-Datei erzeugt. Jedes Rolloutobjekt steht
   genau einmal als Stammdatenzeile mit Zeitraum und bankfachlicher Klasse in
   der Datei. Vor dem Export kann gewählt werden, ob zusätzlich die
   Verbunddienstleisterklasse und die dazugehörigen Katalogleistungen enthalten
   sein sollen. Ohne Auswahl fehlen diese beiden Spalten vollständig und ein
   Rückimport verändert vorhandene Verbunddienstleisterangaben nicht. Darunter
   wählen TPL/PL die vorgesehenen Katalogleistungen aus: Bankfachlich kumulativ
   nach A–D und bei zugeschalteten Verbunddienstleisterangaben kumulativ nach
   1–3. Zusätzlich
   steht ein Freitextfeld für Leistungen außerhalb des Katalogs zur Verfügung.
   In dieser Phase werden Angebot und Bereitstellung noch nicht abgefragt.
2. FI und DSV erhalten getrennte Dateien. Jedes Rolloutobjekt hat dort ein
   eigenes Klassen-Dropdown. Die darunterliegenden Leistungs-Dropdowns zeigen
   kumulativ nur die zum Leistungserbringer und zur Klasse dieses konkreten
   Rolloutobjekts passenden Katalogleistungen. Klasse 0 steht in beiden
   Klassen-Dropdowns zur Verfügung und liefert konsequent eine leere
   Leistungsauswahl. Freie Ergänzungen (FI, DSV, Regionalverbände und TPL/PL)
   werden beim Import über „Als neue Leistung anlegen“ direkt angelegt, auf
   Wunsch als Standardleistung im zentralen Katalog. Die Auswahl
   oder freie Erfassung einer Leistung gilt unmittelbar als Planung; deshalb
   enthalten diese Dateien keine zusätzliche Spalte `Angeboten`. Die Zuordnung
   zu FI beziehungsweise DSV erfolgt über die Datei und ist nicht als sichtbare
   Spalte erforderlich.
3. Die Regionalverbände erhalten danach getrennte Dateien. Die zuvor
   importierten FI-/DSV-Angaben werden je Rolloutleistung zur Information
   angezeigt.

Alle Arbeitsblätter sind ungeschützt. Gelbe Zellen kennzeichnen die vorgesehenen
Eingaben. Je Rolloutobjekt sind acht vorbereitete Auswahlzeilen enthalten;
zusätzliche Zeilen dürfen beliebig eingefügt oder kopiert werden.
Alle Arbeitsdateien enthalten außerdem ein Blatt `Legende` mit einer passenden
Arbeitsanleitung, Klassenlogik und dem nach Regionalverbänden, FI und DSV
strukturierten Leistungskatalog. Projektleitung und TPL Rollout werden nicht exportiert, da sie
in diesem Ablauf nicht verändert werden.
Neue oder unklare Leistungen werden nicht ungeprüft angelegt: Beim Rückimport
fragt der Importassistent, ob eine bestehende Leistung zugeordnet, eine neue
nicht standardisierte Leistung für das Projekt angelegt oder der Wert ausgelassen werden
soll.

Im Prüfschritt zeigt die Spalte „Bisher → neu“ je Zeile den aktuellen Datenbankwert
neben dem neuen Wert. Jede Zeile kann einzeln übernommen oder nicht übernommen
und vorher bearbeitet werden. Neue Leistungen lassen sich dort auch als
Standardleistung in den zentralen Katalog aufnehmen. Beim TPL-/PL-Import kann
zusätzlich „Datei ist maßgeblich“ gewählt werden: Nicht mehr genannte Leistungen
werden dann am Rolloutobjekt entfernt, Leistungen mit „Immer enthalten“
bleiben aber erhalten.
Durchgestrichene Leistungen in TPL-/PL-Excel-Dateien werden als Streichung
vorbelegt (Aktion „Streichen“ je Zeile); Leistungen mit „Immer enthalten“
bleiben auch dann erhalten.

Der Gesamtimport ist transaktional. Bei einem Fehler wird die gesamte Datei
zurückgerollt. Rückmeldungen eines Leistungserbringers verändern keine Angaben
anderer Leistungserbringer.

Jeder Import besitzt vor dem Schreiben eine verbindliche Änderungsvorschau.
Der Assistent simuliert den vollständigen Import und zeigt neue Datensätze,
geänderte Felder mit Alt-/Neuwert, geleerte Felder sowie entfernte Datensätze
oder Zuordnungen. Erst eine gesonderte Bestätigung übernimmt die angezeigten
Änderungen. Ändert sich die Datenbank zwischen Vorschau und Bestätigung, wird
der Import aus Sicherheitsgründen abgebrochen und muss neu geprüft werden.

Zusätzlich können die drei Standardkataloge für Regionalverbände, FI und DSV
als getrennte Excel-Dateien exportiert, bearbeitet und wieder importiert werden.
Jede Klasse besitzt eine eigene Ja-/Nein-Spalte. Die wirksame kumulative
Verfügbarkeit wird dabei vollständig ausgeschrieben: Eine Leistung ab A steht
auch in B, C und D auf `Ja`, eine Leistung ab 1 auch in 2 und 3. Beim Rückimport
wird die niedrigste mit `Ja` markierte Ausgangsklasse gespeichert. Weitere Spalten steuern die Erbringung
(„Zentral erbracht“), „Immer enthalten“,
Terminrelevanz und Aktivstatus; freie Zeilen dienen zum Anlegen neuer
Katalogleistungen. Klasse 0 erscheint absichtlich nicht in den
Katalogpflegedateien, weil ihr keine Leistung zugeordnet werden darf.

## Installation

Benötigt werden PHP 8.1 oder neuer, PHP-FPM sowie `pdo_sqlite`, `mbstring`,
`simplexml` und `zlib`. Der Caddy-Dokumentenstamm ist der Ordner `public/`.
Der PHP-FPM-Benutzer benötigt Schreibrecht auf `data/`. Für den gemeinsamen
Rückimport sollten `max_file_uploads`, `upload_max_filesize` und
`post_max_size` ausreichend groß konfiguriert sein.

Das ZIP enthält keine Datenbank. Eine Neuinstallation erzeugt direkt das
aktuelle Schema 24 und fragt anschließend nach dem Administrationskonto.
Das Passwort benötigt mindestens neun beliebige Zeichen.

Beispiel für Caddy:

```caddyfile
rollout.example.de {
    root * /var/www/rollout-schwerpunkte/public
    encode zstd gzip
    php_fastcgi unix//run/php/php8.3-fpm.sock
    file_server
}
```

## Update einer bestehenden Datenbank

Ab Version 0.1.71 gilt Schema 24 ohne Altlasten. Eine Datenbank aus Version
0.1.30 bis 0.1.70 (Schema 23) wird einmalig umgestellt, während niemand die
Anwendung nutzt:

```bash
cd /var/www/rollout-schwerpunkte
php tools/datenbank-bereinigen.php
```

Vorher müssen in 0.1.70 offene Katalogvorschläge und mehrfach zugeordnete
Leistungen erledigt sein; das Skript prüft das und bricht sonst ohne Änderung
ab. Es legt eine Sicherung `rollout.sqlite.vor-bereinigung-…` an, baut die
Datenbank nach `src/schema.sql` neu auf, übernimmt alle Daten, entfernt alte
Spalten und Tabellen sowie verwaiste Datensätze, prüft Fremdschlüssel und
Integrität und meldet die Zeilen je Tabelle. Details stehen in
`tools/ANLEITUNG-DATENBANK-BEREINIGUNG.txt`.

Der normale Anwendungsstart enthält keine Migrationsroutinen. Eine Datenbank mit
einer anderen Schema-Version wird mit einem Wartungshinweis abgewiesen, der den
Befehl nennt.

## Übersicht Leistungserbringung

Die Seite „Übersicht“ wird oben in drei Schritten eingegrenzt: Projekt,
Rolloutobjekt (oder alle) und Bereich (alle, Bankfachlich, FI oder DSV). Die
Darstellung ist in vier Blöcke gegliedert: **Projekt (zentral)** – bankfachliche
Leistungen, die zentral durch das Projekt erbracht werden; **Regionalverbände
(regional)** – welcher Regionalverband selbst, über einen anderen Verband oder
einen externen Dienstleister bereitstellt; **FI** und **DSV** – die geplanten
Leistungen je Rolloutobjekt. Offene Punkte (keine Angabe oder keine
Bereitstellung) erscheinen zusätzlich je Rolloutobjekt und lassen sich als Excel
exportieren. RV-Abfragedateien und Gesamtexport enthalten die Spalte „Block“
und sind nach Block, Klasse und Name sortiert (in der RV-Abfragedatei steht der
Block „Regionalverbände (regional)“ mit den abzufragenden Leistungen oben); zentral erbrachte bankfachliche
Leistungen stehen im Gesamtexport einmal mit „Projekt“ als Erbringer statt je
Regionalverband.

## PowerPoint-Export

Auf der Seite „Import/Export → Export“ (Phase 4) erzeugt „Projektübersicht als PowerPoint“ für das gewählte Projekt eine
Präsentation auf Basis der Vorlage `resources/powerpoint/synchronisation-rollout-vorlage.pptx`
(Master, Schriften, Titel- und Schlussfolie bleiben erhalten). Inhaltsfolien:
„Status und Überblick“, „Bankfachliche Leistungen“ und „Leistungen von FI und DSV“,
alle auf dem Layout „Text-Folie #1“. Passt eine Tabelle nicht auf eine Folie,
folgen Fortsetzungsfolien. Wird die Vorlage ausgetauscht, müssen die Platzhaltertexte
„Projektname, Datum“ (Titelfolie) und „Titel der Präsentation | Name | Ort, Datum“
(Schlussfolie) sowie das Layout „Text-Folie #1“ (`slideLayout18.xml`) erhalten bleiben.

„Offene Punkte aller Projekte als PowerPoint“ nutzt dieselbe Vorlage für alle Projekte auf einmal:
Eine Folie „Gesamtstatistik und Meldungen“ mit Kennzahlen (Projekte, Rolloutobjekte,
zugesagter Anteil der RV-Angaben, offene Angaben, fehlende Bereitstellungen, eingegangene
RV-Rückmeldungen), einer Tabelle je Projekt mit Verweis auf die Projektfolie und dem Stand
der Rückmeldungen je Regionalverband. Danach folgt je Projekt mit offenen Punkten eine Folie
mit nur den Leistungen, bei denen eine RV-Angabe offen ist oder keine Bereitstellung zugesagt
wurde (RV-Matrix mit Symbolen). Leistungen von FI und DSV werden zentral erbracht und gelten
als eingeplant, sobald sie an einem Rolloutobjekt vorgesehen sind – sie sind nie „offen“.
Vollständige Projekte erhalten keine eigene Folie.

Unter „Import/Export → Export“ (Phase 4) erzeugt „Projekttabelle als PowerPoint“ die Tabelle
aller Projekte mit Rolloutobjekten, Rollout-Klasse (bankfachlich), Rollout-Beginn
und -Ende im Format der Vorlage
`resources/powerpoint/rolloutschwerpunkte-tabelle-vorlage.pptx` (Musterfolie 2,
Layout „Text-/Bild-Folie #9“) mit Themenfeld-Spalte, Subline „nach strategischen
Themenfeldern“ und den neun Themenfeld-Bildern. Sortiert wird nach dem
strategischen Themenfeld des Projekts (im Projektformular; die neun Namen unter
„Einstellungen → Strategische Themenfelder“ pflegbar), dann nach Projektname. Titel und Fußzeile
sind vor dem Export änderbar; die Tabelle endet 2 cm über dem unteren Rand, die
Projekte werden gleichmäßig auf die Folien verteilt.

## Anmeldung

Angemeldet bleibt man, bis 12 Stunden lang nichts aufgerufen wurde; ein Neustart
des Browsers meldet nicht ab. Die Dauer lässt sich in `config.php` mit
`'session_lifetime_hours' => 12` ändern. Sitzungen werden in `data/sessions`
gespeichert (wird automatisch angelegt).

## Zusatzangebote einzelner Regionalverbände

Bietet ein Regionalverband über seine Rückmeldung (Zeilen „Neue Rolloutleistung“) oder
die RV-Sicht eine zusätzliche Leistung an, gilt sie im Projekt als Zusatzangebot dieses
Regionalverbands. Die übrigen Regionalverbände werden dazu nicht gefragt: Übersicht,
Auswertungen und PowerPoints zeigen bei ihnen „Nicht abgefragt“ statt „Offen“, sie zählt
nicht als offener Punkt und erscheint weder in ihrer RV-Datei noch in ihrer RV-Sicht.
Erkannt wird das am Herkunftsvermerk: Stammen alle Zuordnungen der Leistung zu
Rolloutobjekten aus RV-Rückmeldungen oder der RV-Sicht, ist sie ein Zusatzangebot.
Sobald der TPL-/PL-Import oder die Projektmatrix sie an einem Rolloutobjekt festlegt
(oder sie aus Altbestand ohne Vermerk stammt), werden wieder alle Regionalverbände gefragt.

Ein Zusatzangebot darf unterhalb der Leistungsklasse liegen (der Katalog legt nur fest,
wonach gefragt wird). Solche Zuordnungen werden beim Aufräumen nach Klassen nicht entfernt,
ebenso wenig durch einen TPL-/PL-Import mit „Datei ist maßgeblich“.
Erfassen lässt sich das im Importassistenten (Leistung zuordnen oder als neue Leistung mit
Klasse anlegen) und in der RV-Sicht: Dort bietet „+ Weitere Leistung ergänzen“ auch die
Katalogleistungen oberhalb der Projektklasse an.

### Angaben der Regionalverbände zurücksetzen

Unter Import → „Stand der Rückmeldungen“ → „Angaben der Regionalverbände zurücksetzen“
lassen sich die Rückmeldungen und Zusatzangebote der Regionalverbände entfernen, um sie
neu zu erfassen. Festlegungen des TPL/Projekts sowie FI und DSV bleiben unverändert.
Erkannte Zusatzangebote sind vorausgewählt; früher erfasste, nicht erkannte Zusatzangebote
(Herkunft z. B. „Projektmatrix“ oder „ohne Vermerk“) lassen sich in der Liste der übrigen
Leistungen von Hand anhaken. Vorher entsteht automatisch eine Sicherungskopie der Datenbank
im Datenordner (`<Datenbank>.vor-rv-zuruecksetzen-<Datum>`); zum Zurückholen die Anwendung
anhalten und die Kopie an die Stelle der Datenbankdatei legen.

## Stadt-Regionalverbände

Stadt-Regionalverbände (z. B. HSGV, SV Berlin) können die regionalen Unterstützungsleistungen
grundsätzlich nicht anbieten. Sie werden in der RV-Sicht oben per Schalter als „Stadt-RV“
gekennzeichnet. Danach erscheinen ihre offenen Felder und „Keine Bereitstellung“ in Übersicht,
Präsentationen und Gesamtexport grau als „Stadt-RV“ und zählen in keiner Auswertung; echte
Zusagen zählen weiterhin. Im Stand der Rückmeldungen gilt ein Stadt-RV als zurückgemeldet.
Die Kennzeichnung liegt in `app_settings` unter `rv_city_providers` (Liste der IDs).

## Wer hat zuletzt geändert?

Es gilt: Wer zuletzt etwas gesagt hat, überschreibt die Angabe des anderen –
egal ob TPL-/PL-Import, Rückmeldung von FI, DSV oder Regionalverband oder
Speichern in der Projektmatrix. Jede Nutzung am Rolloutobjekt, jede Projektangabe
eines Leistungserbringers und jede Angabe am Rolloutobjekt trägt dazu einen
Herkunftsvermerk („zuletzt: Rückmeldung FI · Name, Datum“). Der Vermerk ändert
sich nur, wenn sich der Inhalt tatsächlich ändert; unverändert erneut
gespeicherte oder importierte Angaben behalten ihn. Projektmatrix und Übersicht
zeigen ihn an, die Importbestätigung nennt ihn beim bisherigen Wert.

Gleichnamige Leistungen aus verschiedenen Katalogen am selben Rolloutobjekt
(z. B. „Kickoff“ bankfachlich und bei der FI) sind erlaubt, werden aber in
Projektmatrix und Übersicht mit „⚠ Gleicher Name auch bei …“ markiert. Entsteht
eine solche Dopplung durch einen Import, weist die Importbestätigung darauf hin.

## Importspalten

Die Anwendung erkennt insbesondere:

- Projekt und Datensatz (`Projekt`, `Rolloutobjekt`, `Rolloutleistung` oder
  `Neue Rolloutleistung`)
- Rolloutobjekt, Beginn, Ende sowie Bankfachlich-, FI- und DSV-Klasse
- Unterstützungsleistung sowie ihre Leistungsklassen
- `Genutzt für Rolloutobjekte` mit einer Bezeichnung je Zeile
  (in Zeilen „Neue Rolloutleistung“ der RV-Datei auch `Alle Rolloutobjekte`;
  der Importassistent zeigt dafür eine Auswahl je Projekt. Ein Regionalverband
  darf dabei auch an Rolloutobjekten unterhalb der Leistungsklasse anbieten – als
  individuelles Zusatzangebot, das nur für ihn gilt; die Klasse der Leistung bleibt
  unverändert. Bietet er eine laut Katalog zentrale Leistung an, wird sie an den neu
  zugeordneten Objekten regional erbracht)
- Leistungserbringer, Ansprechpartner und Telefonnummer
- Angebot, Bereitstellungsart, Partner, Termin/Zeitraum und Bemerkung

Gelesen werden die Dateien der aktuellen Version; ältere Dateiformate werden
abgelehnt. Für selbst erstellte Strukturdateien sind einfache Schreibvarianten
erlaubt (z. B. „ue“ statt „ü“, `Ende`, `Termin`, `Telefon`).

## Darstellung und Sortierung

Die Projektmatrix nutzt die vollständige verfügbare Browserbreite. Wie die
Übersicht wird sie oben über Projekt, Rolloutobjekt und Bereich (Bankfachlich,
FI oder DSV) eingegrenzt; im Bereich Bankfachlich ist sie in die Blöcke
„Projekt (zentral)“ und „Regionalverbände (regional)“ geteilt. Gespeichert wird
nur der angezeigte Ausschnitt – andere Bereiche und Rolloutobjekte bleiben
unverändert. Oben auf der Seite lässt sich außerdem die Rolloutklasse des
gewählten Bereichs je Rolloutobjekt einstellen (ohne Umweg über das
Rolloutobjekt-Formular); beim Wechsel mit ungespeicherten Änderungen fragt die Seite nach.
Leistungsauswahlen sind zuerst nach Bankfachlichem Rollout, FI und DSV, danach
nach Klasse und innerhalb der Klasse alphabetisch sortiert. Fachliche Klassen
werden in abgestuften Rottönen, FI- und DSV-Klassen in abgestuften Blautönen
dargestellt. Allgemeine
Auswahllisten bleiben alphabetisch.

Bei der Klassenpflege einer Unterstützungsleistung werden höhere Klassen
kumulativ automatisch angehakt und grau gesperrt. Wird beispielsweise A
gewählt, sind B, C und D sichtbar enthalten; bei FI und DSV gilt dieselbe
Regel entlang der jeweiligen Klassenreihenfolge.

## Versionierung

Aktueller Stand: **0.1.91**. Die Version steht ausschließlich im obersten Eintrag
von `CHANGELOG.md` und wird oben links angezeigt; ein Klick darauf öffnet den
Änderungsverlauf. Die dritte Stelle wird bei jeder Auslieferung automatisch
erhöht; die erste und zweite Stelle nur auf ausdrückliche Anweisung.

## Sicherheit

- ausschließlich per HTTPS veröffentlichen
- regelmäßige Sicherungen der SQLite-Datei einrichten
- Zugriff nach Möglichkeit auf internes Netz oder VPN begrenzen
- vor produktiver Mehrbenutzernutzung Rollen, Passwortwechsel und
  Protokollierung ergänzen
