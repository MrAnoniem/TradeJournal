# TradeJournal v4.3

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
