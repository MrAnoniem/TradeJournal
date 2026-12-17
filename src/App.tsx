// Connects navigation, authentication, and the active page.

import { supabase } from './lib/supabase'
import type { View } from './models/trade'
import { useAppController } from './hooks/useAppController'
import { AuthPage } from './features/auth/AuthPage'
import { Sidebar } from './components/layout/Sidebar'
import { Dashboard } from './features/dashboard/Dashboard'
import { TradesView } from './features/trades/TradesView'
import { TradeModal } from './features/trades/editor/TradeModal'
import { StatisticsView } from './features/statistics/StatisticsView'
import { CalendarView } from './features/calendar/CalendarView'
import { TradingPlanView } from './features/trading-plan/TradingPlanView'
import { SettingsView } from './features/settings/SettingsView'
import { WeeklyReviewView } from './features/weekly-review/WeeklyReviewView'
import { Icon } from './components/icons/Icon'
import { AccountsView } from './features/accounts/AccountsView'
import { ImportExportView } from './features/import-export/ImportExportView'
import './styles/app.css'

// Page headings and descriptions.
const viewMeta: Record<View, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Je trading performance in één overzicht.' },
  trades: { title: 'Trades', subtitle: 'Bekijk, bewerk en beheer je journal.' },
  statistics: { title: 'Statistieken', subtitle: 'Ontdek patronen in je resultaten.' },
  calendar: { title: 'Kalender', subtitle: 'Navigeer door iedere maand en bekijk je resultaten per handelsdag.' },
  'trading-plan': { title: 'Trading Plan', subtitle: 'Leg de regels vast waaraan je jezelf tijdens het traden wilt houden.' },
  'weekly-review': { title: 'Weekreview', subtitle: 'Reflecteer op je trades en leg verbeterpunten per week vast.' },
  settings: { title: 'Settings', subtitle: 'Pas de uitstraling en voorkeuren van je journal aan.' },
  accounts: { title: 'Trading Accounts', subtitle: 'Beheer je trading accounts en standaardaccount.' },
  'import-export': { title: 'Import / Export', subtitle: 'Beheer je data via CSV en Excel (.xlsx).' },
}

export default function App() {
  const { session, checking, view, setView, modal, setModal, editing, theme, setTheme, trades, loading, error, reload, deleteTrade, stats, openAdd, openEdit, accountState, tagState, filtersState, allTrades } = useAppController()
  if (checking) return <div className="loading-screen">Trade Journal laden...</div>;
  if (!session) return <AuthPage />
  const meta = viewMeta[view]
  const selectedCurrency = accountState.accounts.find(a => a.id === accountState.accountId)?.currency ?? accountState.accounts[0]?.currency ?? 'EUR'
  const mixedCurrency = new Set(accountState.accounts.map(a => a.currency)).size > 1
  const canAddTrade = ['dashboard', 'trades', 'statistics', 'calendar'].includes(view)
  return <div className="app-shell"><Sidebar session={session} view={view} setView={setView} onLogout={() => supabase.auth.signOut()} /><main className="dashboard"><header className="dashboard-header"><div><p className="eyebrow">TRADE JOURNAL</p><h1>{meta.title}</h1><p className="dashboard-subtitle">{meta.subtitle}</p><label className="account-selector">Trading account <select value={accountState.accountId} onChange={e => accountState.setAccountId(e.target.value)}><option value="all" disabled={mixedCurrency}>Alle accounts {mixedCurrency ? "(verschillende valuta)" : ""}</option>{accountState.accounts.map(a => <option key={a.id} value={a.id}>{a.name}{a.is_archived ? ' (archief)' : ''}</option>)}</select></label></div>{canAddTrade && <button className="add-trade-button" onClick={openAdd}><Icon name="plus" size={17} />Trade toevoegen</button>}</header>{error && <div className="error-banner">{error}</div>}{accountState.accountError && <div className="error-banner">{accountState.accountError} — voer eerst migratie 006 uit.</div>}{tagState.tagsError && <div className="error-banner">{tagState.tagsError} — voer eerst migratie 006 uit.</div>}{view === 'trading-plan' ? <TradingPlanView session={session} /> : view === 'settings' ? <SettingsView session={session} theme={theme} setTheme={setTheme} /> : view === 'weekly-review' ? <WeeklyReviewView session={session} trades={trades} currency={selectedCurrency} /> : view === 'accounts' ? <AccountsView accounts={accountState.accounts} onCreate={accountState.createAccount} onUpdate={accountState.updateAccount} onSetDefault={accountState.setDefault} /> : view === 'import-export' ? <ImportExportView session={session} accounts={accountState.accounts} accountId={accountState.accountId} allTrades={allTrades} accountTrades={trades} filteredTrades={filtersState.filteredTrades} tags={tagState.tags} links={tagState.links} onImported={reload} /> : loading ? <div className="loading-inline">Trades laden...</div> : <>{view === 'dashboard' && <Dashboard trades={trades} stats={stats} currency={selectedCurrency} onAdd={openAdd} onEdit={openEdit} />} {view === 'trades' && <TradesView accounts={accountState.accounts} trades={filtersState.filteredTrades} allTrades={trades} tags={tagState.tags} links={tagState.links} filters={filtersState.filters} onFilterChange={filtersState.updateFilter} onClearFilters={filtersState.clearFilters} onDelete={deleteTrade} onEdit={openEdit} onAdd={openAdd} />} {view === 'statistics' && <StatisticsView trades={trades} stats={stats} currency={selectedCurrency} />} {view === 'calendar' && <CalendarView trades={trades} currency={selectedCurrency} onEdit={openEdit} />}</>}</main>{modal && <TradeModal session={session} trade={editing} accounts={accountState.accounts} defaultAccountId={accountState.accountId} tags={tagState.tags} links={tagState.links} onAddTag={tagState.addTag} onDeleteTag={tagState.removeTag} onClose={() => setModal(false)} onSaved={reload} />}</div>
}
