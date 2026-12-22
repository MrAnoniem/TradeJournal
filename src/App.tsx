// Connects navigation, authentication, and the active page.

import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import { useProfileAvatar } from './hooks/useProfileAvatar'
import brandLogo from './assets/tradejournal-logo.png'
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
import { AccountsView } from './features/accounts/AccountsView'
import { ImportExportView } from './features/import-export/ImportExportView'
import { Icon } from './components/icons/Icon'
import { AccountPicker } from './components/layout/AccountPicker'
import './styles/app.css'

const viewMeta: Record<View, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Je trading performance in één overzicht.' },
  trades: { title: 'Trades', subtitle: 'Bekijk, bewerk en beheer je journal.' },
  statistics: { title: 'Statistieken', subtitle: 'Ontdek patronen in je resultaten.' },
  calendar: { title: 'Kalender', subtitle: 'Ontdek je resultaten per handelsdag.' },
  'trading-plan': { title: 'Trading Plan', subtitle: 'Je vaste regels voor iedere setup.' },
  'weekly-review': { title: 'Weekreview', subtitle: 'Reflecteer, leer en verbeter elke week.' },
  settings: { title: 'Instellingen', subtitle: 'Pas de uitstraling en voorkeuren van je journal aan.' },
  accounts: { title: 'Trading Accounts', subtitle: 'Beheer je trading accounts en standaardaccount.' },
  'import-export': { title: 'Import / Export', subtitle: 'Beheer je data via CSV en Excel (.xlsx).' },
}

export default function App() {
  const { session, checking, view, setView, modal, setModal, editing, theme, setTheme, trades, loading, error, reload, deleteTrade, stats, openAdd, openEdit, accountState, tagState, filtersState, allTrades, dashboardSettings } = useAppController()
  const [menuOpen, setMenuOpen] = useState(false)
  const avatar = useProfileAvatar(session)
  useEffect(() => { setMenuOpen(false) }, [view])
  useEffect(() => {
    if (!menuOpen) return
    const oldOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', onEscape)
    return () => { document.body.style.overflow = oldOverflow; window.removeEventListener('keydown', onEscape) }
  }, [menuOpen])
  if (checking) return <div className="loading-screen">TradeJournal laden…</div>
  if (!session) return <AuthPage />

  const meta = viewMeta[view]
  const selectedCurrency = accountState.accounts.find(a => a.id === accountState.accountId)?.currency ?? accountState.accounts[0]?.currency ?? 'EUR'
  const mixedCurrency = new Set(accountState.accounts.map(a => a.currency)).size > 1
  const canAddTrade = ['dashboard', 'trades', 'statistics', 'calendar'].includes(view)

  return <div className={`app-shell ${menuOpen ? 'tj-menu-open' : ''}`}>
    <div className="tj-mobile-topbar">
      <button type="button" className="tj-hamburger" onClick={() => setMenuOpen(true)} aria-label="Menu openen" aria-expanded={menuOpen} aria-controls="tj-sidebar"><Icon name="menu" size={23}/></button>
      <img src={brandLogo} alt="" className="tj-mobile-logo" />
      <strong>Trade<span>Journal</span></strong>
      <span className="tj-mobile-topbar-spacer" />
      {canAddTrade && <button type="button" className="tj-mobile-add" aria-label="Trade toevoegen" onClick={openAdd}><Icon name="plus" size={19}/></button>}
    </div>
    <button className="tj-mobile-overlay" type="button" aria-label="Menu sluiten" aria-hidden={!menuOpen} tabIndex={menuOpen ? 0 : -1} onClick={() => setMenuOpen(false)} />
    <Sidebar session={session} view={view} setView={setView} avatarUrl={avatar.avatarUrl} onClose={() => setMenuOpen(false)} onLogout={() => supabase.auth.signOut()} />
    <main className="dashboard" id="main-content">
      <header className="dashboard-header">
        <div className="tj-header-copy"><p className="eyebrow">JOUW TRADING WORKSPACE <span className="tj-header-divider">/</span> {meta.title.toUpperCase()}</p><h1>{meta.title}</h1><p className="dashboard-subtitle">{meta.subtitle}</p></div>
        <div className="tj-header-actions">
          <AccountPicker accounts={accountState.accounts} selectedId={accountState.accountId} mixedCurrency={mixedCurrency} onSelect={accountState.setAccountId} />
          {canAddTrade && <button className="add-trade-button" type="button" onClick={openAdd}><Icon name="plus" size={17} />Trade toevoegen</button>}
        </div>
      </header>
      {error && <div className="error-banner">{error}</div>}
      {accountState.accountError && <div className="error-banner">{accountState.accountError} — controleer database-migratie 006.</div>}
      {tagState.tagsError && <div className="error-banner">{tagState.tagsError} — controleer database-migratie 006.</div>}
      {view === 'trading-plan' ? <TradingPlanView session={session} />
        : view === 'settings' ? <SettingsView session={session} theme={theme} setTheme={setTheme} preferences={dashboardSettings.preferences} onToggle={dashboardSettings.toggleWidget} onMove={dashboardSettings.moveWidget} onReset={dashboardSettings.reset} onShowAll={dashboardSettings.showAll} avatarUrl={avatar.avatarUrl} avatarSaving={avatar.saving} avatarError={avatar.error} onUploadAvatar={avatar.uploadAvatar} onRemoveAvatar={avatar.removeAvatar} />
          : view === 'weekly-review' ? <WeeklyReviewView session={session} trades={trades} currency={selectedCurrency} />
            : view === 'accounts' ? <AccountsView accounts={accountState.accounts} trades={allTrades} onCreate={accountState.createAccount} onUpdate={accountState.updateAccount} onSetDefault={accountState.setDefault} onDelete={async (id, targetId) => { await accountState.removeAccount(id, targetId); await reload() }} />
              : view === 'import-export' ? <ImportExportView session={session} accounts={accountState.accounts} accountId={accountState.accountId} allTrades={allTrades} accountTrades={trades} filteredTrades={filtersState.filteredTrades} tags={tagState.tags} links={tagState.links} onImported={reload} />
                : loading ? <div className="loading-inline">Trades laden…</div>
                  : <>
                    {view === 'dashboard' && <Dashboard session={session} trades={trades} allTrades={allTrades} stats={stats} currency={selectedCurrency} accounts={accountState.accounts} accountId={accountState.accountId} onSelectAccount={accountState.setAccountId} onNavigate={setView} onAdd={openAdd} onEdit={openEdit} preferences={dashboardSettings.preferences} />}
                    {view === 'trades' && <TradesView accounts={accountState.accounts} trades={filtersState.filteredTrades} allTrades={trades} tags={tagState.tags} links={tagState.links} filters={filtersState.filters} onFilterChange={filtersState.updateFilter} onClearFilters={filtersState.clearFilters} onDelete={deleteTrade} onEdit={openEdit} onAdd={openAdd} />}
                    {view === 'statistics' && <StatisticsView trades={trades} stats={stats} currency={selectedCurrency} />}
                    {view === 'calendar' && <CalendarView trades={trades} currency={selectedCurrency} onEdit={openEdit} />}
                  </>}
    </main>
    {modal && <TradeModal session={session} trade={editing} accounts={accountState.accounts} defaultAccountId={accountState.accountId} tags={tagState.tags} links={tagState.links} onAddTag={tagState.addTag} onDeleteTag={tagState.removeTag} onClose={() => setModal(false)} onSaved={reload} />}
  </div>
}
