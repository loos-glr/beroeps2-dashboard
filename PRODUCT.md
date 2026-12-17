# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Docenten van het BEROEPS2-team van het Grafisch Lyceum Rotterdam. Elke docent begeleidt eigen klassen
(schooljaar → vak → klas, met projecten en teams; ook combiklassen). Ze gebruiken het dashboard tijdens en rond de les,
op hun eigen laptop. Ze willen snel zien welke teams en studenten aandacht nodig hebben, en daar een lesronde langs
studenten en teams mee plannen en vastleggen. Daarnaast projecteert een docent het dashboard op het digibord
voor de hele klas.
Studenten loggen niet in. Ze zien het dashboard alleen via de digibord-modus.

## Product Purpose
Een formatief dashboard voor het BEROEPS2-traject. Het leest de GitHub-activiteit van de teamrepo's (commits, pull
requests, issues) en geeft per student een status: Op koers, Gesprekspunt of Bijsturen. Zo ziet de docent waar een
begeleidingsgesprek nodig is.
Het dashboard is geslaagd als de docent zonder zoeken weet wie hij deze les moet spreken, als afspraken niet worden
vergeten, en als de klas op het digibord ziet hoe ze er samen voor staan.

## Positioning
Het dashboard draait om begeleiding in de les, niet om beoordeling. Het combineert drie dingen die je in GitHub zelf
of in een LMS niet hebt:
- GitHub-flow-gedrag, gekoppeld aan echte studentnamen
- een geprioriteerde lesronde-wachtrij met een logboek van afspraken
- een veilige, projecteerbare klasweergave

## Operating Context
- Lesronde: de wachtrij toont eerst verlopen afspraken, dan rode en oranje studenten, dan teams die vandaag nog niet
  bezocht zijn. Met één klik leg je vast dat een student is besproken ("Vandaag besproken ✓").
- Het formatief logboek en de lesafspraken per student hebben een opvolgdatum. "Vandaag" volgt Europe/Amsterdam.
- Periodefilter: Alles, Huidige sprint, 7 dagen of Vandaag / deze les. De status gebruikt altijd alle activiteit.
- Digibord-modus (`#digibord`): klasdoelen, teamtegels en auto-verversen. Het scherm is op afstand leesbaar en staat
  vaak in volledig scherm.
- Beheer: klassen, projecten, teams, studentidentiteiten, JSON-import/export en uitgesloten docentaccounts.

## Capabilities and Constraints
- Frontend: Vue 3 zonder buildstap (ES-modules, htm), met een PHP 8.3 + MariaDB-API. Wordt gehost op Plesk.
- Strikte CSP: geen `innerHTML`/`v-html`, geen inline `style="…"` en geen eval. CI controleert dit. Externe links
  gaan alleen naar `https://github.com/` (via `ExtLink`).
- De GitHub-sync gebeurt op verzoek, met een cache-TTL per klas. Er zijn geen webhooks. Daardoor hebben data altijd
  een leeftijd ("Uit cache", "Live opgehaald", "Verouderd").
- Status ziet er nooit alleen als kleur uit: er staan altijd een icoon en een label bij.
- Alle interfacetekst is Nederlands. De termen liggen vast: schooljaar, vak, klas, project, team, lesronde, logboek,
  digibord, Op koers / Gesprekspunt / Bijsturen.
- Inloggen gaat met een gedeeld docentwachtwoord of een docentaccount. Microsoft SSO staat gepland, maar is nog
  niet gebouwd.
- Open: een studentweergave buiten het digibord is niet besloten.

## Brand Commitments
- De naam is "BEROEPS2 · GitHub Flow", met de vermelding Grafisch Lyceum Rotterdam. Het merkteken is "B2".
- Het moet herkenbaar als GLR aanvoelen, maar er is geen bindende huisstijl.
- De toon is zakelijk en ondersteunend, en klinkt nooit beoordelend naar studenten.

## Evidence on Hand
- Echte data komen alleen uit de database en GitHub. In de code staan geen studenten, repo's of tokens.
- Er zijn geen testimonials, cijfers of screenshots. Verzin die niet.

## Product Principles
1. Formatief, nooit beoordelend. De status is een aanleiding voor een gesprek, geen cijfer.
2. De les leidt. Wat de docent tijdens een lesronde nodig heeft, staat eerst en kost één klik.
3. Privacy op het digibord. Wat geprojecteerd wordt, toont geen notities, logboeken, statusbadges of
   detailgegevens van individuele studenten.
4. Eerlijk over de versheid van data. Laat altijd zien hoe oud de data zijn en of syncen is gelukt.
5. Eenvoudig te onderhouden: geen buildstap, en veilig binnen een strikte CSP.

## Accessibility & Inclusion
- Toetsenbordfocus is altijd zichtbaar (`:focus-visible`).
- Status gebruikt icoon + tekst naast kleur.
- `prefers-reduced-motion` wordt gerespecteerd.
- Het digibord moet leesbaar zijn op projectieafstand.
- Er is geen formele standaard vastgelegd.
