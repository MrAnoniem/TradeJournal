// Premium overview built entirely from the user's journal data.

import { useMemo, useState, type CSSProperties } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { TradingAccount } from '../../models/account'
import type { Stats, Trade, View } from '../../models/trade'
import { formatDate, money } from '../../utils/formatters'
import { EquityChart } from '../../components/trading/equity/EquityChart'
import { TradingCalendar } from '../../components/trading/calendar/TradingCalendar'
import { TradeDetailModal } from '../trades/details/TradeDetailModal'
import { Icon, type IconName } from '../../components/icons/Icon'
import { useTradingPlan } from '../../hooks/useTradingPlan'
import { useDashboard } from './useDashboard'
import type { DashboardPreferences } from '../../models/dashboardPreferences'
import { defaultDashboardPreferences } from '../../models/dashboardPreferences'

const periods = [
  { id: '1m', label: '1M', months: 1 },
  { id: '3m', label: '3M', months: 3 },
  { id: '6m', label: '6M', months: 6 },
  { id: 'all', label: 'Alles', months: null },
] as const

type Period = (typeof periods)[number]['id']

type Props = {
  session: Session
  trades: Trade[]
  allTrades: Trade[]
  stats: Stats
  currency: string
  accounts: TradingAccount[]
  accountId: string
  onSelectAccount: (id: string) => void
  onNavigate: (view: View) => void
  onAdd: () => void
  onEdit: (trade: Trade) => void
  preferences?: DashboardPreferences
}

function MiniSparkline({ trades }: { trades: Trade[] }) {
  const values = useMemo(() => {
    let total = 0
    return [0, ...[...trades].sort((a, b) => Date.parse(a.trade_date) - Date.parse(b.trade_date)).map(t => total += Number(t.pnl))]
  }, [trades])
  const min = Math.min(...values), max = Math.max(...values), range = max - min || 1
  const points = values.map((value, i) => `${(i / Math.max(1, values.length - 1)) * 100},${30 - (value - min) / range * 24}`).join(' ')
  return <svg className="tj-sparkline" viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true"><polyline points={points} /></svg>
}

function Metric({ icon, label, value, note, tone, trades }: { icon: IconName; label: string; value: string; note: string; tone?: number; trades?: Trade[] }) {
  return <article className="tj-metric-card">
    <div className="tj-metric-heading"><span className="tj-metric-icon"><Icon name={icon} size={19} /></span><span>{label}</span></div>
    <div className="tj-metric-content"><div><strong className={tone === undefined ? '' : tone > 0 ? 'positive' : tone < 0 ? 'negative' : ''}>{value}</strong><small>{note}</small></div>{trades && trades.length > 1 && <MiniSparkline trades={trades} />}</div>
  </article>
}

function DashboardAccounts({ accounts, trades, selectedId, onSelect, onNavigate }: { accounts: TradingAccount[]; trades: Trade[]; selectedId: string; onSelect: (id: string) => void; onNavigate: (view: View) => void }) {
  const visible = accounts.filter(account => !account.is_archived)
  return <section className="panel tj-bottom-card tj-account-widget">
    <div className="tj-section-heading"><div className="tj-section-title"><span className="tj-section-icon"><Icon name="layers" size={19} /></span><h2>Trading accounts</h2></div><button type="button" className="tj-text-link" onClick={() => onNavigate('accounts')}>Beheren <Icon name="chevron-right" size={15} /></button></div>
    {visible.length ? <div className="tj-account-list">{visible.slice(0, 4).map(account => {
      const pnl = trades.filter(t => t.account_id === account.id).reduce((sum, t) => sum + Number(t.pnl), 0)
      return <button type="button" key={account.id} className={`tj-account-row ${selectedId === account.id ? 'selected' : ''}`} onClick={() => onSelect(account.id)} title={`Filter dashboard op ${account.name}`}>
        <span className="tj-account-symbol"><Icon name="wallet" size={17} /></span><span className="tj-account-label"><strong>{account.name}</strong><small>{account.broker || (account.account_type === 'prop' ? 'Prop account' : account.account_type === 'demo' ? 'Demo account' : 'Persoonlijk account')}{account.is_default ? ' · Standaard' : ''}</small></span><span className="tj-account-values"><strong>{money(Number(account.starting_balance) + pnl, account.currency)}</strong><small className={pnl >= 0 ? 'positive' : 'negative'}>{pnl >= 0 ? '+' : ''}{money(pnl, account.currency)} P&L</small></span>
      </button>
    })}</div> : <div className="tj-widget-empty">Nog geen accounts beschikbaar.<button type="button" onClick={() => onNavigate('accounts')}>Accounts beheren</button></div>}
    <p className="tj-widget-footnote">Saldo = startsaldo + geregistreerde P&L; geen live brokersaldo.</p>
  </section>
}

function DashboardFocus({ session, trades, currency, onNavigate }: { session: Session; trades: Trade[]; currency: string; onNavigate: (view: View) => void }) {
  const { rules, completeness, loading, error } = useTradingPlan(session)
  const active = rules.filter(rule => rule.enabled)
  const monday = useMemo(() => {
    const today = new Date()
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
    return start.getTime()
  }, [])
  const weekTrades = trades.filter(t => Date.parse(t.trade_date) >= monday)
  const weekPnl = weekTrades.reduce((total, trade) => total + Number(trade.pnl), 0)
  return <section className="panel tj-bottom-card tj-focus-widget">
    <div className="tj-section-heading"><div className="tj-section-title"><span className="tj-section-icon"><Icon name="target" size={19} /></span><h2>Focus & trading plan</h2></div><button className="tj-text-link" type="button" onClick={() => onNavigate('trading-plan')}>Plan <Icon name="chevron-right" size={15}/></button></div>
    <div className="tj-focus-progress"><div className="tj-progress-circle" style={{ '--progress': `${completeness.percentage}%` } as CSSProperties}><span>{completeness.percentage}%</span></div><div className="tj-focus-progress-copy"><strong>Plan compleet</strong><small>{active.length} actieve {active.length === 1 ? 'regel' : 'regels'} · 4 onderdelen</small><div className="tj-progress-bar"><span style={{ width: `${completeness.percentage}%` }} /></div></div></div>
    {error ? <p className="tj-muted-small">Trading plan kon niet worden geladen.</p> : loading ? <p className="tj-muted-small">Trading plan laden…</p> : active.length ? <div className="tj-focus-rules">{active.slice(0, 3).map(rule => <div key={rule.id}><span className="tj-rule-check"><Icon name="check" size={13} /></span><span>{rule.title}</span></div>)}</div> : <p className="tj-focus-placeholder">Leg je Bias-, POI-, Entry- en Exitregels vast om je plan compleet te maken.</p>}
    <div className="tj-week-summary"><div><small>Deze week</small><strong className={weekPnl > 0 ? 'positive' : weekPnl < 0 ? 'negative' : ''}>{money(weekPnl, currency)}</strong></div><div><small>Trades</small><strong>{weekTrades.length}</strong></div><button type="button" onClick={() => onNavigate('weekly-review')} title="Open de weekreview"><Icon name="arrow-up-right" size={17} /></button></div>
  </section>
}

export function Dashboard({ session, trades, allTrades, stats, currency, accounts, accountId, onSelectAccount, onNavigate, onAdd, onEdit, preferences = defaultDashboardPreferences() }: Props) {
  const { selectedTrade, setSelectedTrade, editSelected } = useDashboard(onEdit)
  const [period, setPeriod] = useState<Period>('all')
  const filtered = useMemo(() => {
    const months = periods.find(p => p.id === period)?.months
    if (!months) return trades
    const date = new Date()
    date.setMonth(date.getMonth() - months)
    return trades.filter(trade => Date.parse(trade.trade_date) >= date.getTime())
  }, [trades, period])
  const startingBalance = accounts.filter(a => accountId === 'all' || a.id === accountId).reduce((total, a) => total + Number(a.starting_balance), 0)
  const earlierPnl = trades.filter(t => !filtered.includes(t)).reduce((total, t) => total + Number(t.pnl), 0)
  const recent = [...trades].sort((a, b) => Date.parse(b.trade_date) - Date.parse(a.trade_date)).slice(0, 5)

  const metricWidgets = {
    pnl: <Metric icon="wallet" label="Netto P&L" value={money(stats.pnl, currency)} note={`${trades.length} trades · alle perioden`} tone={stats.pnl} trades={trades} />,
    winrate: <Metric icon="target" label="Winrate" value={`${stats.winrate.toFixed(1)}%`} note={`${stats.wins} gewonnen · ${stats.losses} verloren`} />,
    factor: <Metric icon="statistics" label="Profit factor" value={stats.profitFactor === null ? '—' : !Number.isFinite(stats.profitFactor) ? '∞' : stats.profitFactor.toFixed(2)} note="Brutowinst / brutoverlies" />,
    'average-r': <Metric icon="sparkles" label="Gemiddelde R" value={stats.avgR === null ? '—' : `${stats.avgR > 0 ? '+' : ''}${stats.avgR.toFixed(2)}R`} note="Gemiddelde van R-trades" tone={stats.avgR ?? undefined} />,
    total: <Metric icon="trades" label="Aantal trades" value={String(trades.length)} note="In geselecteerd account" />,
  }
  const primaryWidgets = {
    equity: <section className="panel tj-equity-panel"><div className="tj-section-heading"><div className="tj-section-title"><span className="tj-section-icon"><Icon name="statistics" size={19}/></span><div><h2>Equity curve</h2><p>Cumulatief resultaat · {period === 'all' ? 'alle perioden' : `laatste ${period.toUpperCase()}`}</p></div></div><div className="tj-range-controls" aria-label="Grafiekperiode">{periods.map(p => <button key={p.id} type="button" className={period === p.id ? 'active' : ''} onClick={() => setPeriod(p.id)} aria-pressed={period === p.id}>{p.label}</button>)}</div></div>
      <EquityChart trades={filtered} currency={currency} startingBalance={startingBalance + earlierPnl} />
      <p className="tj-chart-caption">{startingBalance ? 'Startsaldo + P&L van je trades; geen live brokersaldo.' : 'Gebaseerd op geregistreerde P&L, vanaf nul.'}</p>
    </section>,
    recent: <section className="panel tj-recent-panel"><div className="tj-section-heading"><div className="tj-section-title"><span className="tj-section-icon"><Icon name="trades" size={19}/></span><h2>Laatste trades</h2></div><button type="button" className="tj-text-link" onClick={() => onNavigate('trades')}>Alle trades <Icon name="chevron-right" size={15}/></button></div>
      {recent.length ? <div className="tj-trades-table"><div className="tj-recent-head"><span>Instrument</span><span>Richting</span><span>P&L</span></div>{recent.map(t => <button type="button" key={t.id} className="tj-recent-trade" onClick={() => setSelectedTrade(t)} title={`Bekijk ${t.instrument} van ${formatDate(t.trade_date)}`}><span className="tj-instrument"><span className="tj-instrument-icon"><Icon name="statistics" size={15}/></span><span><strong>{t.instrument}</strong><small>{formatDate(t.trade_date)}</small></span></span><span className={`tj-direction ${t.direction.toLowerCase()}`}>{t.direction}</span><strong className={`tj-trade-pnl ${Number(t.pnl) >= 0 ? 'positive' : 'negative'}`}>{money(Number(t.pnl), currency)}</strong></button>)}</div> : <div className="tj-recent-empty"><Icon name="trades" size={25}/><strong>Nog geen trades</strong><p>Voeg je eerste trade toe om hier je resultaten te bekijken.</p><button className="small-primary" type="button" onClick={onAdd}>Trade toevoegen</button></div>}
    </section>,
  }
  const secondaryWidgets = {
    calendar: <section className="panel tj-bottom-card tj-calendar-widget"><div className="tj-section-heading"><div className="tj-section-title"><span className="tj-section-icon"><Icon name="calendar" size={19}/></span><h2>Trading kalender</h2></div><button type="button" className="tj-text-link" onClick={() => onNavigate('calendar')}>Volledig <Icon name="chevron-right" size={15}/></button></div><TradingCalendar trades={trades} currency={currency} hideMonthlyStats onTradeClick={setSelectedTrade} /></section>,
    accounts: <DashboardAccounts accounts={accounts} trades={allTrades} selectedId={accountId} onSelect={onSelectAccount} onNavigate={onNavigate} />,
    focus: <DashboardFocus session={session} trades={trades} currency={currency} onNavigate={onNavigate} />,
  }
  const metrics = preferences.order.filter(id => id in metricWidgets && preferences.visible.includes(id)) as (keyof typeof metricWidgets)[]
  const primary = preferences.order.filter(id => id in primaryWidgets && preferences.visible.includes(id)) as (keyof typeof primaryWidgets)[]
  const secondary = preferences.order.filter(id => id in secondaryWidgets && preferences.visible.includes(id)) as (keyof typeof secondaryWidgets)[]

  return <div className="tj-dashboard">
    <div className="tj-intro"><span className="tj-intro-dot" /><span>Jouw trading performance</span><span className="tj-intro-rule" /><button type="button" className="tj-dashboard-customize" onClick={() => onNavigate('settings')}><Icon name="settings" size={15}/> Aanpassen</button></div>
    {metrics.length > 0 && <section className={`tj-metrics tj-metrics-count-${metrics.length}`} aria-label="Belangrijkste statistieken">{metrics.map(id => <div key={id} className="tj-metric-slot">{metricWidgets[id]}</div>)}</section>}
    {primary.length > 0 && <div className={`tj-main-grid ${primary.length === 1 ? 'tj-single-widget' : ''}`}>{primary.map(id => <div className="tj-widget-slot" key={id}>{primaryWidgets[id]}</div>)}</div>}
    {secondary.length > 0 && <div className={`tj-bottom-grid tj-bottom-count-${secondary.length} ${secondary.includes('calendar') ? 'tj-bottom-has-calendar' : ''} ${secondary.length === 2 && secondary.includes('calendar') ? 'tj-bottom-calendar-plus-one' : ''}`}>{secondary.map(id => <div key={id} className={`tj-widget-slot tj-widget-slot-${id}`}>{secondaryWidgets[id]}</div>)}</div>}
    {!metrics.length && !primary.length && !secondary.length && <div className="panel tj-dashboard-hidden"><Icon name="layers" size={27}/><h2>Jouw dashboard, jouw keuze</h2><p>Alle onderdelen zijn verborgen. Kies in Instellingen wat je weer wilt zien.</p><button type="button" className="add-trade-button" onClick={() => onNavigate('settings')}>Dashboard instellen</button></div>}
    {selectedTrade && <TradeDetailModal trade={selectedTrade} currency={currency} onClose={() => setSelectedTrade(null)} onEdit={editSelected} />}
  </div>
}
