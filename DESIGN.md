---
name: BEROEPS2 · GitHub Flow
description: Formatief GitHub-flow-dashboard voor docenten, met een klasplattegrond als voorpagina en een projecteerbare digibordweergave.
colors:
  bg: "#eef1ea"
  surface: "#ffffff"
  surface-2: "#f1f4ec"
  border: "#d9dfd3"
  border-strong: "#b4bfab"
  control: "#86937f"
  text: "#18211a"
  text-muted: "#4d5a4f"
  text-faint: "#5f6b61"
  accent: "#2f5d1e"
  accent-deep: "#22451a"
  accent-ink: "#ffffff"
  lime: "#8fe507"
  board-text: "#0b111b"
  ok: "#12794a"
  warn: "#8f5a00"
  bad: "#b42323"
  ring-ok: "#26824a"
  ring-warn: "#b57b08"
  ring-bad: "#c23a3a"
  purple: "#6e3fc3"
  focus: "#0b63c5"
typography:
  display:
    fontFamily: "Figtree, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "28px"
    fontWeight: 800
    lineHeight: 1.1
  headline:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    lineHeight: 1.15
  title:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 800
  body:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 600
  mono:
    fontFamily: "Fira Code, ui-monospace, Menlo, monospace"
    fontSize: "12px"
rounded:
  sm: "6px"
  md: "8px"
  btn: "10px"
  lg: "12px"
  xl: "16px"
  pill: "999px"
components:
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.btn}"
    height: "40px"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.btn}"
    height: "40px"
  button-lime:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.accent-deep}"
    rounded: "{rounded.btn}"
  button-onbrand:
    backgroundColor: "transparent"
    textColor: "#ffffff"
    rounded: "{rounded.btn}"
  pill-ok:
    textColor: "{colors.ok}"
    rounded: "{rounded.pill}"
  pill-warn:
    textColor: "{colors.warn}"
    rounded: "{rounded.pill}"
  pill-bad:
    textColor: "{colors.bad}"
    rounded: "{rounded.pill}"
  table:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
  seat:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.pill}"
    size: "48px"
---

# Design System: BEROEPS2 · GitHub Flow

## Overview
**Creative North Star: "De klasplattegrond"**

De voorpagina is het lokaal gezien van boven: elk team een tafel, elke student een stoel met een statusring. De docent ziet in één blik
waar het goed gaat en waar hij moet langslopen, zonder getallen te hoeven lezen. Details (cijfers, acties) staan in het paneel rechts,
pas nadat een tafel is gekozen. Het ontwerp is bedoeld voor beginners en niet-technische docenten: gewone woorden, weinig tegelijk,
alles wat technisch is (GitHub-limieten, cache, beheer) zit achter "Meer".

Op het digibord draait dezelfde taal naar de klas: groot, helder, zonder individuele status, en altijd alle teams tegelijk in beeld.

**Key Characteristics:**
- Licht en rustig (`color-scheme: light`): bleke vloer, witte tafels en panelen, één diepgroene kop.
- Status is altijd drievoudig gecodeerd: ringkleur + icoon (check / waarschuwing / kruis) + tekst.
- Gewone taal: "Team besproken", "Notitie of afspraak", "Aantallen van", geen jargon als ETag of cache op het scherm.
- Eén taak per scherm: overzicht links, één team rechts, lesronde als schuifpaneel.

## Colors
- **GLR-groen** (`accent` #2f5d1e, `accent-deep` #22451a): de kopbalk, primaire knoppen, de gekozen tafel, actieve periodeknop.
- **GLR-limoen** (`lime` #8fe507): de belangrijkste actie in de kop ("Toon op digibord"), tellerbadge van de lesronde en op het digibord
  voortgang en behaalde doelen. Altijd met donkere tekst (`accent-deep` / `board-text`), nooit als tekstkleur.
- **Neutrals**: `bg` is de vloer, `surface` wit voor tafels, panelen en menu's, `surface-2` voor ingezoomde vlakken. `control` is de rand
  van invoer en schakelaars (≥3:1).
- **Status**: `ok`, `warn`, `bad` voor tekst en pillen; `ring-*` voor stoelringen en pictogrammen (geen tekst). Zachte achtergronden voor pillen.
- **Named rule, Never-Color-Alone**: een status heeft altijd kleur, icoon én label.
- **Named rule, Small-Status**: rood en groen blijven klein (ringen, pillen); grote vlakken zijn neutraal of GLR-groen.

## Typography
Figtree voor alles (400–800); Fira Code alleen voor repo's, handles en SHA's in modals. Basis is 15px, titels zijn zwaar (800).
Cijfers in het teampaneel gebruiken tabulaire cijfers en staan boven hun label ("18 commits").
Het digibord schaalt per tegel met `clamp()` en container-eenheden.

## Layout
- **Kop** (sticky, groen): merk, klaskeuze, Lesronde, Toon op digibord, Meer.
- **Samenvattingsstrook**: klasnaam, aantal studenten per status, periodekeuze, versheid van de gegevens ("Bijgewerkt om 13:42", "Nu verversen").
- **Plattegrond** (links) + **teampaneel** (rechts, 480px, plakkend). Onder 1100px staat het paneel onder de plattegrond.
- **Paginering**: 6 tafels per pagina met genummerde pagina's. Wisselen van pagina kiest het eerste team van die pagina.
- **Lesronde**: vast paneel rechts (480px) dat over het teampaneel schuift; op smal scherm schermvullend.
- **Digibord**: altijd één scherm zonder bladeren. Kolommen en rijen volgen het aantal teams; elke tegel is een container die onderdelen
  laat vallen als de cel kleiner wordt (laatste commit en leden, dan tellers en repo, dan percentage). Onder 900px breed of 520px hoog valt het terug op scrollen.

## Elevation & Shapes
Grotendeels vlak. Tafels hebben een rand van 2px; de gekozen tafel krijgt een groene ring van 2px en een zachte schaduw. Menu's en klaskeuze
hebben een duidelijke schaduw (`--shadow-pop`), modals ook. Hoeken: 10px knoppen, 16px tafels, 12px menu's en velden, 999px pillen en stoelen.
Het digibord gebruikt geen schaduwen, alleen 2px randen.

## Components
- **Tafel**: één knop per team (`aria-pressed`), naam en "x van y op koers" in het midden, studenten als stoelen boven en onder. Een team
  dat niet kon worden opgehaald toont "Niet opgehaald", verouderde gegevens tonen "Gegevens verouderd". Toegankelijke naam vat de status samen.
- **Stoel**: cirkel van 48px met initialen, voornaam erbij, statusring en een klein icoonbadge. Boven 8 studenten: "+N".
- **Teampaneel**: naam, "x van y op koers", acties (Team besproken, Notitie of afspraak), per student naam, statuspil met uitleg in gewone taal
  en commits / PR's / issues.
- **Uitklapvenster** (`Popover`): klaskeuze en Meer; sluit met Escape, klik buiten of Tab naar buiten.
- **Knoppen**: 40px, `btn-primary` groen, `btn-lime` voor de hoofdactie in de kop, `btn-onbrand` op de groene kop.
- **Digibordtegel**: wit, 2px rand, naam, twee voortgangsbalken in limoen.

## Do's and Don'ts
### Do
- Gebruik de tokens uit `:root` in `public/css/styles.css`; voeg nieuwe kleuren daar toe.
- Geef elke status kleur + icoon + label (Op koers / Gesprekspunt / Bijsturen).
- Houd technische details achter "Meer" en schrijf in gewone Nederlandse taal.
- Laat alle teams tegelijk op het digibord zien en schaal de tegels in plaats van te pagineren of scrollen.
- Respecteer `prefers-reduced-motion` en houd de focusring (2px `focus`) zichtbaar.

### Don't
- Geen gamification: geen ranglijsten, punten, badges of confetti.
- Geen grote rode of groene vlakken; status blijft klein.
- Geen limoen als tekstkleur.
- Geen studentstatus, notities of logboek op het digibord.
- Geen `innerHTML`, `v-html` of inline `style="…"`; de CSP verbiedt het en CI controleert het (dynamische waarden via `style=${{…}}`).
