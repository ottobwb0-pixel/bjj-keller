# Prompt für Claude Code: BJJ-Technik-Spiel fürs iPad

19\. Dez. 2026 · @Ottobwb

## So benutzt du diesen Prompt

Am einfachsten exportierst du dieses Dokument als Markdown, legst es als `SPEC.md` in einen leeren Projektordner und schreibst Claude Code: **„Lies SPEC.md komplett und setze das Spiel danach um. Beginne mit Phase 1.“** Alternativ kopierst du alles ab „Auftrag und Rahmen“ in Claude Code.

- Das Spiel wird eine Web-App, die du auf dem iPad in Safari öffnest und zum Home-Bildschirm hinzufügst. Dann startet sie im Vollbild wie eine normale App. Du brauchst dafür keinen Mac und keinen App-Store-Account.
- Claude Code baut in 5 Phasen und meldet sich nach jeder Phase mit einer kurzen Testliste. Teste dann auf dem iPad und gib Rückmeldung, bevor es weitergeht.
- Realistische Erwartung: Echte Grappling-Bewegungen entstehen in Profi-Spielen aus Motion-Capture-Aufnahmen. Die hat Claude Code nicht. Die Figuren werden deshalb stilisierte, gelenkige Puppen mit glaubwürdigen Posen und weichen Übergängen. Ein eingebauter Posen-Editor erlaubt es, jede Position nachzubessern.
- Gi ist als Standard eingestellt, No-Gi lässt sich im Menü umschalten.

## 1. Auftrag und Rahmen

Baue ein 3D-Lernspiel für Brazilian Jiu-Jitsu, das auf dem iPad per Touch spielbar ist. Zwei Kämpfer stehen auf einer Matte. Der Spieler steuert seine Figur nicht über fertige Komplett-Techniken, sondern über **atomare Aktionen** wie Underhook, Overhook, Frame, Shrimp, Flatten oder Hip Escape. Aus mehreren Aktionen hintereinander entsteht eine echte Technik, zum Beispiel ein Scissor Sweep oder ein Armbar aus der Closed Guard. Ziel ist, Techniken spielerisch zu lernen und zu wiederholen.

**Wichtig zum Nutzer:** Ich (Otto) trainiere BJJ 4× pro Woche, kann aber nicht programmieren. Daraus folgt:

- Führe alle Befehle selbst aus (Installation, Build, Tests, Deployment). Gib mir nur Schritte, die ich wirklich selbst klicken muss, in einfachem Deutsch und nummeriert.
- Stelle zu Beginn höchstens 3 Fragen: Welches iPad-Modell ich habe, ob ich ein GitHub-Konto habe, und ob ich Gi oder No-Gi zuerst möchte. Triff alle anderen technischen Entscheidungen selbst und begründe sie kurz.
- Arbeite in den Phasen aus Abschnitt 9. Nach jeder Phase: bauen, veröffentlichen, mir eine kurze Testliste fürs iPad geben und auf mein Feedback warten.
- Die BJJ-Logik muss fachlich stimmen. Nutze die üblichen englischen BJJ-Begriffe als Tastenbeschriftung, mit kurzer deutscher Erklärung. Wenn du bei einer Technik unsicher bist, lass sie weg, statt etwas Falsches einzubauen.
- Ergänze den Technik-Katalog aus Abschnitt 6 nach demselben Schema selbstständig. Insgesamt werden es weit über 100 Aktionen sein.

**Kernregeln, die nie verletzt werden dürfen:**

1. Unten rechts sind gleichzeitig höchstens 4 runde Aktionstasten sichtbar. Unten links ist ein virtueller Joystick für Bewegung.
2. Die Tasten wechseln je nach Position und Teilzustand. Es erscheinen nur Aktionen, die dort fachlich sinnvoll sind.
3. Der Spieler kann nie verlieren. Der Gegner greift nie an, sweept nie und submittet nie. Er verteidigt sich nur, je nach Stufe mehr oder weniger.
4. Jede Verteidigung des Gegners öffnet mindestens eine Alternative. Es gibt in jedem Zustand immer mindestens einen gangbaren Weg.

## 2. Technik-Stack und Auslieferung aufs iPad

Baue eine statische Web-App mit **Vite + TypeScript + Three.js**, ausgeliefert als **PWA** über **GitHub Pages**. So läuft das Spiel auf dem iPad ohne Mac, Xcode oder App Store.

- **PWA:** Web-Manifest, Service Worker für Offline-Start, `apple-mobile-web-app-capable`, Vollbild im Querformat, eigenes App-Icon. Erkläre mir, wie ich die App über „Teilen → Zum Home-Bildschirm“ installiere.
- **Deployment:** GitHub-Repository plus GitHub-Actions-Workflow, der bei jedem Push automatisch auf GitHub Pages veröffentlicht. Zum schnellen Testen zusätzlich `npm run dev -- --host`, damit ich die App im gleichen WLAN auf dem iPad öffnen kann.
- **Touch:** Pointer Events mit Multitouch (Joystick und Tasten gleichzeitig). `touch-action: none`, kein Zoomen, kein Scrollen, kein Text-Markieren, kein iOS-Lupen-Popup. Safe-Area-Abstände (`env(safe-area-inset-*)`) beachten.
- **Leistung:** Ziel 60 fps auf einem iPad ab A13-Chip. Pixel Ratio auf maximal 2 begrenzen, eine schattenwerfende Lichtquelle, Shadow Map 1024 px, wenige Draw Calls. Drei Grafikstufen (Niedrig, Mittel, Hoch) im Menü. Ein FPS-Zähler im Debug-Modus.
- **Assets:** Alles prozedural im Code erzeugen (Geometrie, Texturen, Sounds). Keine externen Downloads oder Accounts nötig, keine Lizenzprobleme.
- **Daten getrennt vom Code:** Positionen, Aktionen, Posen, Gegnerreaktionen und Techniken liegen als typisierte Daten in `src/data/`. Neue Techniken kommen ohne Codeänderung dazu.
- **Validator:** Ein Skript (`npm run validate`) prüft den Positionsgraphen und läuft vor jedem Build. Die Regeln stehen in Abschnitt 9.
- **Speichern:** Einstellungen und Lernfortschritt in `localStorage`, Zugriffe in `try/catch`.
- Hinweis: Safari auf iOS unterstützt keine Vibration über `navigator.vibrate`. Gib Feedback deshalb über Bild und Ton.

## 3. Szene: Keller mit 5×5-m-Matte

Die Szene ist ein alter Kellerraum, etwa 9 × 9 m mit 2,8 m Deckenhöhe. In der Mitte liegt eine 5 × 5 m große Matte. Die Stimmung ist ruhig, dunkel und etwas mystisch, aber die Kämpfer bleiben immer gut erkennbar.

- **Raum:** Grobe Ziegel- und Natursteinwände, Betonboden rund um die Matte, sichtbare Holzbalken oder Rohre an der Decke, ein kleines, hoch liegendes Kellerfenster.
- **Matte:** Dunkle Tatami-Optik (schwarz oder tiefes Dunkelrot) mit Fugen im 1 × 2-m-Raster und hellerem Rand. Die Matte begrenzt die Bewegung: Beide Kämpfer bleiben auf den 5 × 5 m.
- **Licht:** Eine warme, leicht flackernde Glühbirne über der Mattenmitte als Hauptlicht mit Schatten. Kaltes, bläuliches Mondlicht fällt als sichtbarer Lichtstrahl durch das Fenster (Fake-Volumetrie mit additivem Kegel). Dazu leichter Nebel, schwebende Staubpartikel und eine dezente Vignette.
- **Details (sparsam):** Ein alter Sandsack an einer Kette, ein paar Gürtel an Wandhaken, eine Holzbank, eine Wasserflasche. Nichts darf die Sicht auf die Kämpfer verdecken.
- **Ton:** Leiser Atmo-Drone, gelegentliches Wassertropfen, das Summen der Glühbirne. Bei Aktionen Matten-Geräusche, Griff-Geräusche am Gi und Atmen. Ein Tap-Geräusch bei einer Submission. Alles prozedural mit der Web Audio API, Musik und Atmo getrennt abschaltbar.

## 4. Figuren und Animationssystem

Die Bewegungen sollen glaubwürdig und fachlich korrekt wirken. Ohne Motion-Capture-Daten erreichst du das mit einem posenbasierten System, nicht mit Physik-Ragdolls (die sind beim Grappling instabil).

**Figuren**

- Zwei prozedural gebaute, gelenkige Menschfiguren mit echter Knochenhierarchie: Becken, 3 Wirbelsäulensegmente, Hals, Kopf, Schlüsselbeine, Ober- und Unterarme, Hände, Ober- und Unterschenkel, Füße. Realistische Proportionen für ca. 1,78 m und 70 kg.
- Optik: stilisiert, weiche Formen, keine Gesichtsdetails. Spieler im weißen Gi, Gegner im dunkelblauen Gi. Der Gürtel des Gegners hat die Farbe der eingestellten Widerstandsstufe. Bei No-Gi: Rashguard und Shorts.
- Optionaler späterer Schritt: Austausch gegen ein frei lizenziertes (CC0) geriggtes Modell, wenn das Posensystem steht.

**Posen und Übergänge**

- Jeder Teilzustand hat eine **Paar-Pose**: Gelenkwinkel beider Figuren plus ihre Lage zueinander in einem gemeinsamen Koordinatensystem.
- Jede Aktion ist ein Übergang von 0,3 bis 1,2 s mit Easing und optionalen Zwischen-Keyframes. Der Übergang spielt die Bewegung beider Kämpfer gleichzeitig ab.
- **Kontaktpunkte mit IK:** Two-Bone-IK für Arme und Beine hält Hände und Füße an definierten Griffpunkten fest, zum Beispiel Ärmel, Kragen, Handgelenk, Nacken, Achsel (Underhook), Oberschenkel, Knöchel, Hüfte, Bizeps.
- **Kein Durchdringen:** Einfache Kapsel-Kollision zwischen den Körpern mit weichem Herausschieben nach jedem Frame. Beide Figuren bleiben auf der Matte.
- **Lebendigkeit:** Atmung, kleine Gewichtsverlagerungen und leichtes Griffzerren im Ruhezustand, damit die Szene nie eingefroren wirkt.
- **Posen-Editor** (über `?debug=1`): Gelenk antippen, mit Reglern drehen, Pose als JSON exportieren. So können wir unrealistische Positionen gezielt nachbessern.
- Tempo-Regler im Menü (0,5× bis 1,5×), damit man langsame Bewegungen genau anschauen kann.

## 5. Steuerung und Kamera

Die Bedienung folgt gängigen Mobile Games: links bewegen, rechts handeln. Alles muss mit dem Daumen bei normalem iPad-Griff im Querformat erreichbar sein.

**Joystick (unten links)**

- Virtueller Joystick, der dort erscheint, wo der Daumen aufsetzt (linkes Bilddrittel). Mit Totzone und weicher Rückkehr zur Mitte.
- **Im Stand:** Bewegung über die Matte, Zirkeln um den Gegner, Abstand verändern.
- **Am Boden:** Steuert Hüftwinkel und Ausrichtung, zum Beispiel Winkel ziehen in der Guard, um den Gegner herumgehen beim Passen, Kopf- und Hüftrichtung in der Side Control.
- Die Joystick-Richtung ist Teil des Zustands: Manche Aktionen erscheinen erst mit dem richtigen Winkel (etwa Armbar und Omoplata erst nach Winkel in der Closed Guard).

**Aktionstasten (unten rechts)**

- Höchstens 4 runde Tasten, angeordnet als Bogen oder Raute wie bei Controller-Tasten. Größe mindestens 72 pt, gut mit dem Daumen treffbar.
- Jede Taste zeigt ein einfaches Symbol, den englischen BJJ-Begriff (z. B. „Underhook“) und darunter klein eine deutsche Erklärung (z. B. „Arm unter seine Achsel“).
- Farbcode nach Kategorie: Blau = Griff/Kontrolle, Grün = Bewegung/Position, Gelb = Verteidigung/Escape, Rot = Submission.
- Tasten wechseln mit sanfter Animation. Wird eine Aktion vom Gegner geblockt, blinkt die Taste kurz rot, die Figur zeigt den Block, und die neuen Alternativen erscheinen.
- Langes Drücken zeigt eine kurze Info, was die Aktion macht und wofür sie gut ist.
- Wenn ein Zustand mehr als 4 sinnvolle Aktionen hätte, wird er fachlich in Teilzustände aufgeteilt (siehe Abschnitt 6). Keine Mehr-Taste, kein Scrollen.

**Kamera**

- **3rd Person (Standard):** Orbit-Kamera um die Mitte beider Kämpfer. Sie sucht automatisch eine Sicht, in der die Kontaktpunkte gut zu sehen sind, und weicht Wänden aus. Mit einem Finger im freien Bildbereich drehen, mit zwei Fingern zoomen, Doppeltippen setzt sie zurück.
- **1st Person:** Kamera am Kopf der Spielerfigur, eigener Kopf ausgeblendet, eigene Arme und Beine sichtbar. Sichtfeld ca. 85°, Near Plane 0,05 m. Bewegungen geglättet und Horizont stabilisiert, damit einem bei Rollen und Sweeps nicht schlecht wird.
- Umschalten jederzeit über eine kleine Taste oben rechts und im Menü.

## 6. Positionen und atomare Aktionen

Das Spiel ist ein Graph aus **Positionen → Teilzuständen → Aktionen**. Eine Position (z. B. Half Guard unten) hat mehrere Teilzustände (z. B. „flach mit Crossface“, „Knee Shield“, „Underhook“, „Dogfight“). Jeder Teilzustand bietet höchstens 4 Aktionen. Eine **Technik** ist eine benannte Kette von Aktionen über mehrere Teilzustände.

**Datenschema je Aktion:** `id`, `label` (EN), `hint` (DE), `category`, `requires` (Bedingungen: Griffe, Gegnerreaktion, Joystick-Winkel, Gi/No-Gi), `result` (Folgezustand und gesetzte Flags), `duration`, `poseRef`, `counters` (mögliche Gegnerreaktionen mit Wahrscheinlichkeit je Stufe) und `opens` (welche Alternativen eine Reaktion freischaltet). Aktionen mit `(Gi)` gibt es nur im Gi-Modus; im No-Gi-Modus ersetzen Wrist Control, Collar Tie, 2-on-1 und Ankle Grips die Stoffgriffe.

**Aktions-Bausteine nach Kategorie** (Grundwortschatz, positionsabhängig eingesetzt):

- **Griff/Kontrolle:** Collar Grip (Gi), Sleeve Grip (Gi), Pant Grip (Gi), Lapel Grip (Gi), Wrist Control, Collar Tie, 2-on-1, Underhook, Overhook, Whizzer, Crossface, Head Control, Seatbelt, Body Lock, Kimura Grip, Gift Wrap, Hooks In, Body Triangle, Grapevine.
- **Bewegung/Position:** Shrimp (Hip Escape), Bridge (Upa), Angle, Hip Switch, Level Change, Penetration Step, Technical Stand-up, Come Up on Elbow, Knee Cut, Torreando Step, Back Step, Step Over, Knee on Belly, Climb (High Mount), Re-guard, Granby Roll, Sit Out, Turn the Corner.
- **Druck/Gleichgewicht:** Flatten, Hip Pressure, Shoulder Pressure, Break Posture, Kuzushi (vor/zurück/seitlich), Elevate (Hook anheben), Sprawl.
- **Verteidigung/Escape:** Frame, Knee Shield, Posture Up, Grip Break, Elbows In, Hand Fight, Chin Tuck, Trap Arm, Trap Foot, Clear Hook.
- **Submission:** Armbar, Triangle, Omoplata, Kimura, Americana, Rear Naked Choke, Cross Collar Choke (Gi), Bow and Arrow (Gi), Ezekiel (Gi), Baseball Bat Choke (Gi), Guillotine, Arm Triangle, Darce, Anaconda, Straight Ankle Lock.

Heel Hooks, Kneebars und Neck Cranks bleiben bewusst draußen (Verletzungsrisiko, in IBJJF-Regeln für untere Gürtel verboten).

Die folgenden Tabellen sind der Startkatalog aus Spielersicht. „→“ zeigt den Folgezustand. Baue sie vollständig ein und ergänze weitere Teilzustände nach demselben Muster.

### Stand

| Teilzustand | Aktionen (max. 4) → Folge |
| --- | --- |
| Neutral, kein Griff | Grips (Gi: Collar + Sleeve, No-Gi: Collar Tie + Wrist) → Griffe · Level Change → Shot-Bereit · Pull Guard → Closed Guard unten · Joystick: zirkeln |
| Griffe | Kuzushi → Gegner aus dem Gleichgewicht · Underhook (Hip In) → Clinch · Snap Down → Front Headlock · Arm Drag → Rücken im Stand |
| Gegner aus dem Gleichgewicht | Osoto Gari → Side Control oben · Ouchi Gari → Closed Guard oben · Level Change → Shot-Bereit · Pull Guard → Closed Guard unten |
| Clinch (Underhook) | Body Lock → Body Lock · Go Behind → Rücken im Stand · Ouchi Gari → Closed Guard oben · Release → Griffe |
| Body Lock | Outside Trip → Half Guard oben · Lift and Turn → Side Control oben · Go Behind → Rücken im Stand |
| Shot-Bereit | Penetration Step → Double Leg · Single Leg (Kopf außen) → Single Leg |
| Double Leg | Drive and Turn the Corner → Side Control oben · Lift → Half Guard oben |
| Single Leg | Run the Pipe → Half Guard oben · Inside Trip → Closed Guard oben · Kopf hoch, Haltung → Single Leg |
| Rücken im Stand | Seatbelt + Mat Return → Rücken oben · Hooks In beim Fallen → Rücken oben |

### Closed Guard unten

| Teilzustand | Aktionen (max. 4) → Folge |
| --- | --- |
| Gegner aufrecht | Grips → Griffe · Hip Bump (Aufsetzen, Hand abstützen, Hüfte rein) → Mount oben · Open Guard → Butterfly oder De La Riva · Joystick: Angle |
| Griffe | Break Posture → Haltung gebrochen · Scissor Sweep (Knee Shield, Schienbein quer, Scheren) → Mount oben · Arm Drag → Rücken oben · Cross Collar Grip (Gi) → Kragen-Griff |
| Haltung gebrochen | Overhook → Overhook · Head Control → Haltung gebrochen (gesichert) · Angle (Hüfte raus) → Winkel · Kimura Grip (nur wenn Gegner Hand abstützt) → Kimura-Griff |
| Overhook | High Guard (Bein hoch an den Rücken) → Winkel · Cross Collar Choke (Gi) → Tap · Pendulum Sweep → Mount oben |
| Winkel, ein Arm isoliert | Leg Over Head → Armbar → Tap · Shoot Leg (ein Arm drin, einer draußen) → Triangle-Einstieg · Leg Over Back → Omoplata → Tap/Sweep |
| Triangle-Einstieg | Lock (Figure-4) → Triangle geschlossen · Pull Head Down → Triangle-Einstieg |
| Triangle geschlossen | Cut Angle → Triangle mit Winkel · Pull Head + Squeeze → Tap · Armbar Switch → Tap |
| Kimura-Griff | Kimura (Hüfte raus, Arm hinter Rücken drehen) → Tap · Guillotine (Gegner zieht Arm weg) → Tap · Hip Bump → Mount oben |

Klassische Ketten, die die Gegnerreaktion nutzen: Hip Bump ↔ Kimura ↔ Guillotine; Armbar ↔ Triangle ↔ Omoplata.

### Closed Guard oben

| Teilzustand | Aktionen (max. 4) → Folge |
| --- | --- |
| In der Guard | Posture Up → Haltung · Grip Break → In der Guard (ohne Griffe) · Hände auf Hüfte → Haltung |
| Haltung | Knee in the Middle → Guard offen (kniend) · Stand Up → Guard offen (stehend) |
| Guard offen | Hip-Push mit Knie, Beine öffnen → Open Guard oben |

### Open Guard oben (Passing)

| Teilzustand | Aktionen (max. 4) → Folge |
| --- | --- |
| Vor den Beinen | Pant Grips (Gi) bzw. Knee Control → Beine kontrolliert · Knee Cut → Knee Cut · Long Step → Side Control oben · Joystick: um die Beine zirkeln |
| Beine kontrolliert | Torreando (Beine zur Seite drücken, herumlaufen) → Side Control oben · Leg Drag → Leg Drag · Over-Under (Stack) → Side Control oben · Knee Cut → Knee Cut |
| Knee Cut | Crossface + Underhook → Knee Cut gesichert · Knie durchziehen → Side Control oben |
| Leg Drag | Hip Pressure → Side Control oben · Seatbelt → Rücken oben |

Klassische Kette gegen Re-Guard: Torreando ↔ Knee Cut ↔ Leg Drag.

### Open Guards unten

| Teilzustand | Aktionen (max. 4) → Folge |
| --- | --- |
| Butterfly | Underhook → Butterfly mit Underhook · Arm Drag → Rücken oben · Single Leg X (Gegner steht auf) → Single Leg X · Close Guard → Closed Guard unten |
| Butterfly mit Underhook | Overhook oder Sleeve (Gi) → Butterfly-Sweep-Bereit · Come Up (Dogfight) → Dogfight |
| Butterfly-Sweep-Bereit | Elevate + Fall zur Seite (Butterfly Sweep) → Mount oben |
| De La Riva (Gi) | Sleeve + Ankle Grip → DLR mit Griffen · Back Take (unter das Bein rollen) → Rücken oben · Re-guard → Closed Guard unten |
| DLR mit Griffen | Tripod Sweep → Open Guard oben (aufstehen) · Sickle Sweep → Open Guard oben |
| Spider Guard (Gi) | Lasso → Lasso · Spider Sweep → Mount oben · Triangle → Triangle-Einstieg |
| Single Leg X | Technical Stand-up → Single Leg (Stand) · Ashi Garami → Straight Ankle Lock |
| Straight Ankle Lock | Unterarm unter die Achillessehne + Griff schließen → Lock gesetzt |
| Lock gesetzt | Hüfte strecken, Brust raus, zur Außenseite fallen → Tap |

### Half Guard

| Teilzustand | Aktionen (max. 4) → Folge |
| --- | --- |
| Unten: flach, Gegner hat Crossface | Frame (Unterarm an seinen Hals) → Unten: Frame · Shrimp → Unten: Frame · Elbows In → Unten: flach (geschützt) |
| Unten: Frame | Knee Shield → Unten: Knee Shield · Re-guard (Shrimp, Knie rein) → Closed Guard unten |
| Unten: Knee Shield | Underhook → Unten: Underhook · Kimura Grip (Gegner stützt Hand) → Kimura-Griff · Re-guard → Butterfly |
| Unten: Underhook | Come Up on Elbow → Dogfight · Old School Sweep (Knöchel greifen, reindrücken) → Half Guard oben |
| Dogfight | Back Take (Arm durch, hinter ihn) → Rücken oben · Single Leg (aufstehen) → Single Leg · Old School Sweep → Half Guard oben |
| Oben: Gegner hat Knee Shield | Crossface → Oben: Crossface · Win the Underhook → Oben: Crossface · Knee Cut → Side Control oben |
| Oben: Crossface + Underhook | Flatten (flach machen) → Oben: flach · Whizzer (wenn er Underhook holt) → Oben: Crossface |
| Oben: flach | Free the Knee (Knie befreien, Hip Switch) → Side Control oben · Step Over → Mount oben · Darce → Tap · Kimura → Tap |

### Side Control und Knee on Belly

| Teilzustand | Aktionen (max. 4) → Folge |
| --- | --- |
| Oben: Basis | Crossface + Far Underhook → Oben: kontrolliert · Hip Pressure → Oben: kontrolliert · Kesa Switch → Kesa Gatame · Knee on Belly → Knee on Belly |
| Oben: kontrolliert | Americana (Arm flach) → Tap · Kimura (Arm oben) → Tap · Mount (Knie über Bauch) → Mount oben · North-South → North-South |
| Knee on Belly | Far-Side Armbar (Gegner drückt Knie) → Tap · Baseball Bat Choke (Gi) → Tap · Mount → Mount oben · Zurück → Side Control oben |
| Unten: flach (Escape-Drill) | Frames (Unterarm Hals, Hand Hüfte) → Unten: Frames · Elbows In → Unten: flach (geschützt) · Bridge → Unten: Platz geschaffen |
| Unten: Frames | Shrimp + Knie rein → Half Guard unten oder Closed Guard unten · Underhook + auf die Knie → Turtle unten oder Single Leg |

### Mount

| Teilzustand | Aktionen (max. 4) → Folge |
| --- | --- |
| Oben: Low Mount | Grapevine → Oben: stabil · Elbows hochziehen (Hände über Kopf) → Oben: stabil · Gift Wrap → Rücken oben |
| Oben: stabil | Climb → High Mount · Americana → Tap · Arm Triangle (Arm über Hals) → Tap · Cross Collar Choke (Gi) / Ezekiel (Gi) → Tap |
| High Mount | S-Mount → Armbar → Tap · Technical Mount (Gegner dreht sich) → Rücken oben |
| Unten (Escape-Drill) | Elbows In + Frames → Unten: geschützt · Trap Arm + Trap Foot → Upa-Bereit · Shrimp (Elbow-Knee Escape) → Half Guard unten |
| Upa-Bereit | Bridge über die Schulter (Upa) → Closed Guard oben |

### Rücken

| Teilzustand | Aktionen (max. 4) → Folge |
| --- | --- |
| Oben: Seatbelt | Hooks In → Oben: Hooks · Body Triangle → Oben: Hooks · Flatten → Oben: flach |
| Oben: Hooks | Hand Fight (seine Hände lösen) → Oben: Würgearm unterm Kinn · Collar Grip (Gi) → Bow and Arrow → Tap · Armbar from Back (Gegner verteidigt mit beiden Händen) → Tap |
| Oben: Würgearm unterm Kinn | Rear Naked Choke (Hand hinter seinen Kopf) → Tap · Short Choke (bei Chin Tuck) → Tap |
| Unten (Escape-Drill) | 2-on-1 am Würgearm → Unten: Hände sicher · Zur sicheren Seite fallen (Schultern auf die Matte) → Unten: seitlich · Chin Tuck → Unten: Hände sicher |
| Unten: seitlich | Clear Hook (unteren Haken lösen) → Unten: Hook frei · Turn In → Half Guard oben oder Closed Guard unten |

### Turtle und Front Headlock

| Teilzustand | Aktionen (max. 4) → Folge |
| --- | --- |
| Turtle oben | Seatbelt + Hook Insertion → Rücken oben · Front Headlock → Front Headlock · Clock Choke (Gi) → Tap · Crucifix → Crucifix |
| Front Headlock | Guillotine (High Elbow) → Tap · Darce → Tap · Anaconda → Tap · Go Behind → Turtle oben |
| Turtle unten (Escape-Drill) | Granby Roll → Closed Guard unten · Sit Out → Neutral · Single Leg (aufstehen) → Single Leg · Re-guard → Half Guard unten |

### Beinverstrickung unten (Escape-Drill gegen Straight Ankle Lock)

| Teilzustand | Aktionen (max. 4) → Folge |
| --- | --- |
| Gegner hat Ashi Garami | Hand Fight (Griff vom Fuß lösen) → Griff gelöst · Aufsetzen, nach vorne kommen → Haltung · Freien Fuß auf seine Hüfte → Druck raus |
| Griff gelöst oder Druck raus | Ferse rausziehen, Fuß befreien → Open Guard oben · Technical Stand-up → Neutral |

### Benannte Techniken (Auszug)

Wenn der Spieler eine Kette abschließt, erkennt das Spiel die Technik und blendet ihren Namen ein. Startliste:

- **Stand:** Double Leg, Single Leg (Run the Pipe), Osoto Gari (Gi), Ouchi Gari, Body Lock Takedown, Arm Drag to Back, Snap Down to Front Headlock, Guard Pull.
- **Guard unten:** Hip Bump Sweep, Scissor Sweep, Pendulum Sweep, Butterfly Sweep, Tripod Sweep (Gi), Old School Sweep, Kimura, Armbar, Triangle, Omoplata, Guillotine, Cross Collar Choke (Gi), Straight Ankle Lock.
- **Passing:** Torreando Pass, Knee Cut Pass, Leg Drag, Over-Under Pass, Flatten-and-Pass aus Half Guard.
- **Oben:** Americana, Kimura (Side Control), Mount-Armbar, Arm Triangle, Ezekiel (Gi), Baseball Bat Choke (Gi), Darce, Anaconda, Rear Naked Choke, Bow and Arrow (Gi).
- **Escapes:** Upa, Elbow-Knee Escape, Side-Control-Escape zur Guard, Side-Control-Escape auf die Knie, Back Escape, Granby Roll, Straight-Ankle-Lock-Verteidigung.

## 7. Gegner-Verhalten und Widerstandsstufen

Der Gegner ist ein Trainingspartner, kein Feind: Er verteidigt sich, greift aber nie an. Höhere Stufen bedeuten nicht, dass der Spieler verliert, sondern dass er Alternativen, Setups und Ketten nutzen muss, genau wie im echten Rollen.

**Wie eine Reaktion funktioniert**

- Jede Aktion hat in den Daten eine Liste möglicher Gegenreaktionen (z. B. Posture Up, Hand abstützen, Arm rausziehen, Hitchhiker-Escape, Stack, Re-guard, Underhook zurückholen, Chin Tuck, Sprawl).
- Jede Reaktion hat ein `opens`: die Aktionen, die sie für den Spieler öffnet. Beispiele: Gegner stützt die Hand ab → Kimura Grip. Gegner richtet sich im Triangle auf → Armbar oder Omoplata. Gegner verteidigt den Kimura → Hip Bump oder Guillotine. Gegner holt beim Passen das Knie rein → Knee Cut oder Leg Drag.
- Die schlimmste Folge einer Reaktion: Der Spieler fällt auf den Anfangs-Teilzustand der aktuellen Position zurück (z. B. Griffe verloren). Er wird nie gesweept, gepasst oder submittet.
- Reaktionen werden sichtbar animiert und mit kurzem Text erklärt („Er richtet sich auf“), damit man lernt, warum der Weg zu ist.
- Garantie: Mindestens eine angebotene Aktion ist immer gangbar. Der Gegner kann nie alle Wege gleichzeitig blocken.

**Die sechs Stufen**

| Stufe | Reaktionsrate | Reaktionsfenster | Verhalten |
| --- | --- | --- | --- |
| Gar nicht | 0 % | – | Komplett passiv, jede Aktion klappt. Ideal zum ersten Kennenlernen einer Technik. |
| White Belt | ca. 15 % | 1,5 s | Nur einfache Reaktionen (aufrichten, Hand wegschieben). Jede Reaktion wird vorher deutlich angekündigt. |
| Blue Belt | ca. 35 % | 1,0 s | Kennt die Standardverteidigung jeder Technik. Ankündigung manchmal sichtbar. |
| Purple Belt | ca. 55 % | 0,7 s | Verlangt Setups: Sweeps nur nach Kuzushi oder gebrochener Haltung, Submissions nur mit Kontrolle. Verteidigt auch den zweiten Schritt häufiger Kombis. |
| Brown Belt | ca. 70 % | 0,5 s | Reagiert früh und gemischt, keine Ankündigung. Fehlt eine Voraussetzung, wird immer geblockt. |
| Black Belt | ca. 85 % | 0,3 s | Merkt sich die letzten Entscheidungen des Spielers und blockt seinen Lieblingsweg vorweg. Es funktionieren nur Ketten mit zwei Bedrohungen (Action-Reaction-Prinzip). |

Die Prozentwerte sind Startwerte für das Balancing und stehen zentral in einer Konfigurationsdatei. Der Gürtel des Gegners zeigt die eingestellte Stufe.

## 8. Menü und Lernfunktionen

Das Hauptmenü ist dunkel und schlicht im Stil des Kellers. Es öffnet sich beim Start und im Spiel über eine Pausentaste oben links.

**Spielmodi**

- **Freies Rollen:** Startposition und Rolle (oben/unten) wählen, dann frei Aktionen kombinieren.
- **Technik-Drill:** Eine Technik aus der Bibliothek wählen. Das Spiel startet in der passenden Position und hebt die jeweils richtige nächste Taste leicht hervor. Nach dem Abschluss: “Nochmal” oder nächste Technik.
- **Escape-Drill:** Start in einer schlechten Position (Mount unten, Side Control unten, Rücken unten, Turtle unten, Ashi Garami unten). Der Gegner hält die Position je nach Stufe.

**Einstellungen**

| Einstellung | Optionen |
| --- | --- |
| Kamera | 3rd Person, 1st Person |
| Widerstand | Gar nicht, White Belt, Blue Belt, Purple Belt, Brown Belt, Black Belt |
| Modus | Gi, No-Gi |
| Hilfen | Nächste Taste hervorheben an/aus, Technik-Namen einblenden an/aus, Gegnerreaktion erklären an/aus |
| Tempo | 0,5× bis 1,5× |
| Grafik | Niedrig, Mittel, Hoch |
| Ton | Atmo an/aus, Effekte an/aus |

**Technik-Bibliothek**

- Liste aller benannten Techniken, gruppiert nach Position, mit den einzelnen Schritten als Kette und einer kurzen deutschen Erklärung.
- Pro Technik eine Statistik: wie oft ausgeführt, auf welcher höchsten Stufe geschafft, zuletzt geübt. Noch nie ausgeführte Techniken sind ausgegraut.
- Antippen startet direkt den Technik-Drill.

**Feedback im Spiel**

- Beim Abschluss einer Kette erscheint der Technik-Name groß und kurz (z. B. “Scissor Sweep”), darunter die gespielten Schritte.
- Bei einer Submission tappt der Gegner sichtbar ab. Danach kurze Pause und Reset in die gewählte Startposition.
- Oben mittig eine dezente Anzeige der aktuellen Position und des Teilzustands (z. B. “Half Guard unten · Knee Shield”).

## 9. Vorgehen in Phasen und Abnahmekriterien

Baue in 5 Phasen. Jede Phase endet mit einer veröffentlichten, auf dem iPad spielbaren Version, einer Testliste für mich und einer Pause für mein Feedback.

1. **Grundgerüst:** Projekt, PWA, GitHub Pages, Keller-Szene mit Matte und Licht, beide Figuren im Stand, Joystick, 4 Tastenplätze, beide Kameramodi, Menü-Gerüst. Ich teste: Installation auf dem Home-Bildschirm, Flüssigkeit, Bedienbarkeit.
2. **Posensystem:** Paar-Posen, Übergänge mit IK, Kollision, Posen-Editor. Drei Positionen komplett spielbar: Stand, Closed Guard (unten und oben), Mount (oben und unten). Ich teste: Sehen die Positionen fachlich richtig aus?
3. **Gegner-KI:** Reaktionen mit `opens`, alle 6 Stufen, sichtbare Blocks mit Erklärung. Ich teste: Fühlen sich die Stufen unterschiedlich an, gibt es immer einen Weg?
4. **Vollständiger Katalog:** Alle Positionen aus Abschnitt 6 plus deine Ergänzungen, Gi/No-Gi-Umschaltung, Validator. Ich teste: Stimmen die Aktionen an jeder Stelle?
5. **Lernen und Feinschliff:** Technik-Erkennung, Bibliothek, Drill- und Escape-Modus, Statistik, Ton, Atmosphäre, Performance-Optimierung.

**Abnahmekriterien (vor jeder Veröffentlichung prüfen)**

- [ ] In keinem Teilzustand sind mehr als 4 Aktionstasten sichtbar (Validator prüft das für Gi und No-Gi).
- [ ] Jeder Teilzustand hat mindestens eine Aktion, jeder Zustand ist erreichbar, es gibt keine Sackgassen.
- [ ] Jede Gegnerreaktion öffnet mindestens eine Alternative, auch auf Black Belt.
- [ ] Der Gegner greift nie an und der Spieler kann nicht verlieren.
- [ ] Stabil 60 fps auf meinem iPad in der Grafikstufe Mittel, keine Ruckler beim Tastenwechsel.
- [ ] Startet vom Home-Bildschirm im Vollbild im Querformat, auch offline.
- [ ] Joystick und Aktionstasten funktionieren gleichzeitig (Multitouch), kein Zoomen oder Scrollen der Seite.
- [ ] Die Figuren durchdringen sich nicht sichtbar und verlassen die Matte nicht.
- [ ] Einstellungen und Lernfortschritt bleiben nach dem Schließen erhalten.
- [ ] Jede Tastenbeschriftung hat einen korrekten englischen BJJ-Begriff und eine deutsche Kurzerklärung.
