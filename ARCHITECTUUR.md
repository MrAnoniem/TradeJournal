# TradeJournal — Architectuurles (refactor vóór v4.3)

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

## Wat is in deze release niet veranderd?

- SQL en bestaande tabellen; geen nieuwe migratie vereist.
- De publieke interfaces, modelvelden, berekeningsformules en huidige functies.
- Login, journal, kalender, dashboard, screenshots, tradingplan, weekreviews en thema's.
- GitHub Pages en Vite-configuratie.

## Testprocedure op Windows

1. Pak de flat ZIP uit in een **nieuwe map** (niet in je Git-map).
2. Kopieer **alleen je eigen** `.env` uit de werkende versie naar de projecthoofdmap. Deel `.env` nooit mee in een ZIP.
3. Voer in de hoofdmap uit: `npm install`, `npm run build`, `npm run dev`.
4. Test login, trades aanmaken/bewerken/verwijderen, screenshots, Trading Plan, kalender (incl. trade details), Weekly Reviews en thema's.
5. Pas nadat de tests geslaagd zijn, kopieer je de projectbestanden naar je Git-repository en controleer je `git status` vóór een commit/push.

**Nog niet v4.3:** Trading Accounts, Tags, CSV/Excel-import/export zitten niet in deze refactor. Die bouwen we hierna bovenop deze structuur.
