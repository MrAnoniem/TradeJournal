# TradeJournal v4.4.5

React + TypeScript + Vite + Supabase trade journal.

## Structuur
- `src/components` herbruikbare layout/UI
- `src/features` feature-specifieke schermen (auth, dashboard, trades, statistieken, kalender)
- `src/hooks` state/data hooks
- `src/dal` directe Supabase-databaseverzoeken
- `src/services` applicatielogica en import/export
- `src/models` TypeScript-datamodellen
- `src/utils` berekeningen en formatting
- `src/styles` globale styling
- `supabase` SQL migraties

## Historische upgrade vanaf v2
1. Run `supabase/v3_migration.sql` in Supabase SQL Editor.
2. Maak lokaal `.env` op basis van `.env.example`.
3. `npm install`
4. `npm run dev`

## V3
P&L en R worden automatisch berekend uit richting, entry, exit, stop loss, positiegrootte en fees. Trades kunnen worden toegevoegd, bewerkt en verwijderd.

Let op: de P&L-formule is `(prijsverschil × positiegrootte) - fees`. Voor instrumenten met contract/pip multipliers vul je bij positiegrootte de effectieve multiplier/quantity in. Een broker-import kan dit later instrument-specifiek maken.

## v4 — Trading Plan

V4 adds a structured Trading Plan with Bias, POI, Entry and Exit rules. Before using it, run `supabase/migrations/004_trading_plan.sql` once in the Supabase SQL Editor.

## v4.2

- Performance Trading Calendar met winst/verlieskleuren, maand- en jaarnavigatie en maandstatistieken.
- Kalenderweergave wisselen tussen P&L, R-multiple en aantal trades.
- Dagen met meerdere trades openen eerst een dagoverzicht.
- Trade Details vanuit Dashboard en Kalender kunnen direct door naar Trade bewerken.
- Recente trades op het Dashboard zijn aanklikbaar.


## TradeJournal v4.3 — Trading Essentials

Trading Accounts (per gebruiker), accountselectie op Dashboard/Trades/Kalender/Statistieken, filterbare Trades met persoonlijke tags, CSV-import met drag & drop en kolomkoppeling, CSV-export en Excel (.xlsx)-export met drie tabbladen.

**Installeer eerst `supabase/migrations/006_trading_essentials.sql` in Supabase SQL Editor.**
Zie [`docs/V4_3_INSTALLATIE.txt`](docs/V4_3_INSTALLATIE.txt) en [`docs/ARCHITECTUUR.md`](docs/ARCHITECTUUR.md). Data worden niet automatisch geconverteerd tussen verschillende valuta.


### Code lezen
De actuele mappenstructuur en korte uitleg staan in [`docs/ARCHITECTUUR.md`](docs/ARCHITECTUUR.md).
Bij elkaar horende trade-editor-, trade-details-, kalender- en import/export-bestanden
staan in eigen submappen.

### Bestanden in de hoofdmap
`index.html`, `package.json`, `package-lock.json`, de drie `tsconfig*.json`-bestanden,
`vite.config.ts` en `.oxlintrc.json` blijven in de hoofdmap omdat npm, Vite,
TypeScript en de linter ze daar standaard herkennen. De handleidingen staan
onder `docs/`. Codecommentaar is in het Engels; de gebruikersinterface blijft
Nederlandstalig.


## v4.4 — Premium dashboard & UI

- Dashboard vernieuwd volgens het bestaande **donkerblauwe / indigo** ontwerp, zonder de kleurthema's te vervangen.
- Vijf KPI-tegels met daadwerkelijke journalresultaten; een echte, gesorteerde lijst van recente trades.
- Equity curve met keuzes **1M / 3M / 6M / Alles**. Bij een kortere periode worden eerdere P&L-resultaten meegenomen als beginsaldo voor de grafiek.
- Compacte, aanklikbare tradingkalender en accountoverzicht (startsaldo + geregistreerde P&L, **geen realtime brokersaldo**).
- Focuskaart met werkelijk ingestelde Trading Plan-regels en het resultaat van de huidige week.
- Responsive sidebar, consistentere panelen, typografie, navigatie, knoppen en formulieren.
- Licht thema blijft beschikbaar. Geen extra Supabase-migratie nodig; v4.3-migratie 006 blijft ongewijzigd.

**Installatie:** lees [`docs/V4_4_INSTALLATIE.txt`](docs/V4_4_INSTALLATIE.txt).
De laatste versie vereist nog steeds je eigen lokale `.env`, die **niet** in de ZIP hoort.


## v4.4.1 — Persoonlijk dashboard en accountbeheer

- Dashboardwidgets afzonderlijk tonen/verbergen en binnen hun sectie rangschikken in **Instellingen → Dashboard samenstellen**. De keuze wordt per gebruiker in de browser onthouden (geen extra databaseopslag).
- Veilige verwijdering van accounts. Bij accounts met trades is overdracht naar een actief account met dezelfde valuta mogelijk via een **atomische** Supabase-databasefunctie. Trades, notities en screenshots blijven behouden.
- Eigen dropdown voor de globale accountkeuze, passend bij dark/light; Instellingen staat onderaan bij Mijn workspace.
- Equity curve met gladde lijn, paarse gradient, vergelijking met startwaarde, hoverdetails en eigen no-data-illustratie.

**Let op:** voor het verwijderen van een gevuld account moet de aanvullende database-migratie `supabase/migrations/007_account_safe_removal.sql` eenmalig worden uitgevoerd. Zonder 007 kun je de rest van v4.4.1 en het verwijderen van lege niet-standaardaccounts wel testen. Maak eerst een CSV-back-up en test bij voorkeur op demoaccounts.

**Installatie:** [`docs/V4_4_1_INSTALLATIE.txt`](docs/V4_4_1_INSTALLATIE.txt).

## v4.4.2 — Responsive calendar, profile picture and new identity

- Calendar day tiles have consistent borders, spacing, and near-square proportions even when dashboard widgets are hidden; phones show accessible colored day indicators.
- A real hamburger menu replaces the horizontal mobile navigation. It works on phones/tablets with Escape, close, and backdrop actions.
- Settings now sits **above** the workspace profile in the sidebar.
- Upload/change/remove a personal avatar via **Settings → Profiel**. The private Supabase Storage bucket and owner-only RLS require **migration 008** (one-time, no trades touched).
- Original indigo/purple TradeJournal logo replaces the old `TJ` placeholder and also becomes the favicon. The full PNG is in `brand/tradejournal-logo.png`.
- See [`docs/V4_4_2_INSTALLATIE.txt`](docs/V4_4_2_INSTALLATIE.txt). Never commit `.env` or private credentials.

## v4.4.3 — Dashboard calendar matches the Calendar page

- The dashboard now uses the full TradingCalendar, not the former mini-calendar.
- Seven uniform columns, visible day P&L and trade counts, year/month controls,
  and the same interactive trade detail behavior as the Calendar page.
- The four monthly statistics cards remain on the Calendar page only.
- The dashboard calendar spans the available overview width regardless of other
  widget visibility; with only one additional widget, that widget also spans
  the full row. Indigo/dark/light themes remain unchanged.
- No new Supabase migration for this release. Previous migrations 007 and 008
  are still needed for the corresponding features if not already applied.
- See `docs/V4_4_3_INSTALLATIE.txt` for local verification.

## v4.4.4 — Chart hover, maandresultaat en tags

- De equity-curve volgt de muis/touch exact langs de getekende Bézier-lijn,
  met correcte positie na responsive schaling en een tooltip van de dichtstbijzijnde trade.
- Beide kalenders tonen boven de maandtitel een netto maandresultaat
  en het aantal geregistreerde trades. De onderste vier maandstatistieken
  blijven alleen op de volledige Kalender-pagina.
- Trade-editor: kleinere tags met kleurstip, geselecteerde status, aparte
  verwijderactie en nettere invoer om tags toe te voegen.
- Geen extra SQL-migraties nodig. Zie `docs/V4_4_4_INSTALLATIE.txt`.

## v4.4.5 — Kalenderresultaat & tagbevestiging

- Kalenderresultaat is op dashboard en Kalender-pagina beperkt tot het netto
  maandbedrag en het aantal trades, direct onder de maandtitel. De kalendergrid,
  navigatie en dagvakken blijven onveranderd.
- Bij het definitief verwijderen van een tag wordt nu binnen TradeJournal een
  toegankelijke bevestigingsdialoog getoond (in plaats van `window.confirm`).
  Annuleren laat de tag staan; bevestigen verwijdert alleen de tag en de koppeling
  met trades, niet de trades zelf.
- Geen Supabase-migratie nodig. Test lokaal voordat je naar GitHub pusht.
- Installatie: `docs/V4_4_5_INSTALLATIE.txt`.

### Kalenderkop (v4.4.5 correctie)

Het label **MAANDOVERZICHT** staat linksboven in de kalenderkaart; de maandnavigatie en maand-P&L blijven op hun plek. Deze aanpassing geldt voor het dashboard en de Kalender-pagina.


### Kalenderuitlijning (v4.4.5 correctie)

Het maandresultaat staat gecentreerd onder de maand; het aantal trades staat links. `MAANDOVERZICHT` blijft boven `Weergave`. De dagvakken en overige functies zijn niet gewijzigd.


## v4.4.6 — Kalenderheader

Op Dashboard en Kalender is de bovenkant opnieuw ingedeeld. MAANDOVERZICHT linksboven, jaar rechtsboven, weergave + tradeaantal links en maandnavigatie + maand-P&L precies in het midden. De bestaande kalenderdagvakken, grafiek en tags zijn ongewijzigd. Geen nieuwe Supabase-migratie nodig.
