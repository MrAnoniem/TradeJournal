# TradeJournal — Architectuur en mappenstructuur (v4.4)

De huidige website is **React + TypeScript + Vite**. In React is er geen afzonderlijk HTML-bestand per pagina: het HTML-achtige deel staat in **TSX**. JavaScript-gedrag staat in **TypeScript** (`.ts`) en de styling in **CSS** (`.css`). Alleen `index.html` is het algemene startdocument.

## Wat staat waar?

```text
src/
├── features/
│   ├── dashboard/
│   │   ├── Dashboard.tsx       # React-weergave
│   │   ├── useDashboard.ts     # State en open/bewerk-acties
│   │   └── Dashboard.css       # Dashboard-styling
│   ├── calendar/
│   ├── trades/
│   ├── statistics/
│   ├── trading-plan/
│   ├── weekly-review/
│   ├── auth/
│   └── settings/
├── components/                  # Gedeelde onderdelen (kalender, grafiek, icons)
├── hooks/                       # Applicatiebrede React-hooks
├── models/                      # TypeScript-datamodellen (voorheen types/)
├── services/                    # Publieke acties, validatie en bestandsworkflow
├── dal/                         # Data Access Layer: Supabase-query's en Storage
├── lib/                         # Supabase-client en opslagconfiguratie
├── utils/                       # Formatteringen en berekeningen
└── styles/                      # Globale styling, thema's, responsive en importvolgorde

supabase/migrations/            # Eerder uitgevoerde SQL-migraties
.github/workflows/deploy.yml     # Ongewijzigde GitHub Pages deployment
```

## Hoe loopt een verzoek?

Voor een trade opslaan: `TradeModal.tsx` → `useTradeModal.ts` → `tradeService.ts` → `dal/tradeRepository.ts` → Supabase. Het **Trade**-model staat in `models/trade.ts`. Alle bestaande publieke namen (bijvoorbeeld `createTrade`, `fetchTrades`, `useTrades`) zijn behouden.

Voor een screenshot: `useTradeModal.ts` → `screenshotService.ts` (bestandscontroles en uploadvolgorde) → `dal/screenshotRepository.ts` (Storage en metadata).

### Waarom CSS centraal laden?

De bestaande app gebruikte globale CSS-klassen. Om de stijlen te **scheiden zonder het uiterlijk te veranderen**, bevatten de feature-mappen eigen CSS-bestanden; `src/styles/app.css` importeert ze in **dezelfde volgorde** als voorheen. Daardoor zijn de bestaande class-namen, thema-variabelen en CSS-cascade behouden. Laat deze importvolgorde voorlopig staan. Dit zijn dus nog geen CSS Modules; een latere overstap kan afzonderlijk.

## Belangrijk over veiligheid

De **DAL onder `src/` draait in de browser**: hij is geen eigen beveiligde backendserver. De Supabase publishable key is bedoeld voor die client. De database en Storage beschermen gebruikersgegevens via **RLS en Storage policies**. Zet nooit een service-role/secret key in `.env` met `VITE_` of in frontend-code.

## Wat is in deze herordening niet veranderd?

- De database en bestaande SQL blijven door het ordenen ongemoeid. Voor v4.3-functies is wel migratie 006 nodig.
- De publieke interfaces, modelvelden, berekeningsformules en functies.
- Login, journal, kalender, dashboard, screenshots, tradingplan, weekreviews en thema's.
- GitHub Pages en Vite-configuratie.

## Testprocedure op Windows

1. Pak de flat ZIP uit in een **nieuwe map** (niet in je Git-map).
2. Kopieer **alleen je eigen** `.env` uit de werkende versie naar de projecthoofdmap. Deel `.env` nooit mee in een ZIP.
3. Voer in de hoofdmap uit: `npm install`, `npm run build`, `npm run dev`.
4. Test login, trades aanmaken/bewerken/verwijderen, screenshots, Trading Plan, kalender (incl. trade details), Weekly Reviews en thema's.
5. Pas nadat de tests geslaagd zijn, kopieer je de projectbestanden naar je Git-repository en controleer je `git status` vóór een commit/push.

**Wel onderdeel van v4.3:** Trading Accounts, Tags en CSV-/Excel-import en -export. De bestanden zijn hieronder opgenomen.

## v4.3: Trading Essentials

- `src/models/account.ts` en `tag.ts`: TypeScript-modellen voor accounts en tags.
- `src/dal/accountRepository.ts` en `tagRepository.ts`: directe Supabase-query's.
- `src/hooks/useTradingAccounts.ts`, `useTradeTags.ts`, `useTradeFilters.ts`: gedeelde React-state en filtering.
- `src/features/accounts/`: `.tsx` weergave, `useAccountsView.ts` logica, eigen CSS.
- `src/features/trades/components/`: filters en herbruikbare tagselector.
- `src/features/import-export/`: `.tsx` pagina, `useImportExport.ts` logica, eigen CSS.
- `src/services/import-export/csvImportService.ts`: CSV-parser, validatie, import en duplicate-check.
- `src/services/import-export/csvExportService.ts`: veilige CSV-export en een template.
- `src/services/import-export/xlsxExportService.ts`: native XLSX-export met drie tabbladen.
- `supabase/migrations/006_trading_essentials.sql`: tabellen, backfill, FK en RLS.

De browser bevat uitsluitend de Supabase publishable key; RLS en constraints
zorgen aan serverzijde voor toegangscontrole. CSV- en Excel-export zijn
client-side downloads. CSV-import gebruikt de gewone ingelogde Supabase-sessie.

## v4.3 — Geordende bestandsindeling

De verantwoordelijkheid van iedere laag blijft gelijk. Bestanden die samen één
onderdeel vormen, staan nu bij elkaar; alleen **relatieve importpaden** veranderden.

```text
src/
├── features/
│   ├── accounts/                 # AccountsView.tsx, useAccountsView.ts, CSS
│   ├── import-export/            # ImportExportView.tsx, useImportExport.ts, CSS
│   ├── trades/
│   │   ├── TradesView.tsx        # Trades-tabel
│   │   ├── components/           # TradeFilters en TagSelector
│   │   ├── editor/               # TradeModal, useTradeModal, bijbehorende CSS
│   │   └── details/              # TradeDetailModal, useTradeDetails, CSS
│   └── ...                      # Andere pagina's met eigen TSX, hook en CSS
├── components/trading/
│   ├── equity/                   # EquityChart en CSS
│   └── calendar/                 # TradingCalendar, hook en CSS
├── dal/                          # Supabase-query's; niet de beveiligde server
├── models/                       # TypeScript-datamodellen
├── services/
│   ├── import-export/            # CSV-import, CSV-export, Excel-export
│   ├── tradeService.ts
│   ├── screenshotService.ts
│   └── ...
├── hooks/                        # Gedeelde React-hooks
├── styles/                       # Globale styling; laadvolgorde blijft gelijk
├── lib/                          # Supabase-client/configuratie
└── utils/                        # Berekeningen en formattering

docs/vorige-versies/             # Oude installatiehandleidingen
docs/V4_3_INSTALLATIE.txt        # Actuele installatiehandleiding
```

**Waar kijk ik naar?** De korte Engelstalige `//`-commentaren bovenaan TypeScript-bestanden
geven hun rol aan. Een paar extra commentaren verduidelijken complexere
import-, export- en validatiestappen. Ze beïnvloeden de werking niet.

**CSS-volgorde:** De centrale `src/styles/app.css` importeert de stylesheets
in exact dezelfde volgorde; alleen de paden van verplaatste bestanden zijn aangepast.

**Geen databasewijzigingen door deze reorganisatie:** Voor de nieuwe v4.3-functies
blijft wel migratie `006_trading_essentials.sql` nodig als deze nog niet is uitgevoerd.

## Hoofdmap: welke bestanden moeten blijven?

De hoofdmap blijft bewust compact, maar sommige configuratiebestanden hebben een vaste
standaardlocatie. `index.html` is het startdocument voor Vite. `package.json` en
`package-lock.json` worden door npm gebruikt. TypeScript verwacht de `tsconfig*.json`
configuratie in deze opzet bij het project. `vite.config.ts` en `.oxlintrc.json` worden
automatisch gevonden door de ontwikkeltools. `.gitignore` hoort naast de Git-root.
`README.md` blijft bovenaan staan zodat GitHub de projectuitleg meteen toont.
De overige documentatie staat in `docs/`.

Alle codecommentaren zijn in het Engels; de bestaande gebruikersinterface en
applicatielogica blijven ongewijzigd.


## v4.4 — UI-refactor

Het vernieuwde Dashboard staat in `src/features/dashboard/Dashboard.tsx` en
`Dashboard.css`. Deze view gebruikt uitsluitend bestaande trade-/accountgegevens,
`calculateStats`, `useTradingPlan` en de herbruikbare `TradingCalendar` en
`EquityChart`. Er zijn **geen nieuwe Supabase-tabellen** of gebruikersgegevens in
mockups toegevoegd.

`src/styles/v44.css` voegt de gedeelde visuele verfijningen toe, na de bestaande
CSS-imports in `src/styles/app.css`. `src/styles/base.css` blijft de bron van de
bestaande kleurvariabelen voor donker en licht. Sidebar en hoofdnavigatie zitten
in `src/components/layout/Sidebar.tsx`; de paginakop en accountselectie in
`src/App.tsx`.

Het getoonde accountsaldo is uitsluitend `startsaldo + som(trade.pnl)`;
het is geen live brokerintegratie. De graaf telt geregistreerde P&L bij het
startsaldo op en houdt historische resultaten vast bij een periodefilter.
Bij **Alle accounts** worden alleen accounts met gelijke valuta gecombineerd.
