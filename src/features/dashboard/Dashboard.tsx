// Dashboard with statistics, chart, and calendar.

import type { Stats, Trade } from '../../models/trade'
import { money, formatDate } from '../../utils/formatters'
import { Stat } from '../../components/ui/Stat'
import { Empty } from '../../components/ui/Empty'
import { EquityChart } from '../../components/trading/equity/EquityChart'
import { TradingCalendar } from '../../components/trading/calendar/TradingCalendar'
import { TradeDetailModal } from '../trades/details/TradeDetailModal'
import { Icon } from '../../components/icons/Icon'
import { useDashboard } from './useDashboard'

export function Dashboard({ trades, stats, currency, onAdd, onEdit }: { trades: Trade[]; stats: Stats; currency: string; onAdd: () => void; onEdit: (trade: Trade) => void }) {
  const { selectedTrade, setSelectedTrade, editSelected } = useDashboard(onEdit)
  return <>
    <section className="stats-grid"><Stat label="Netto P&L" value={money(stats.pnl, currency)} note={`${trades.length} trades`} tone={stats.pnl} /><Stat label="Winrate" value={`${stats.winrate.toFixed(1)}%`} note={`${stats.wins} wins / ${stats.losses} losses`} /><Stat label="Profit factor" value={stats.profitFactor === null ? '—' : stats.profitFactor === Infinity ? '∞' : stats.profitFactor.toFixed(2)} note="Brutowinst ÷ brutoverlies" /><Stat label="Gemiddelde R" value={stats.avgR === null ? '—' : `${stats.avgR.toFixed(2)}R`} note="Automatisch berekend" tone={stats.avgR ?? 0} /></section>
    <section className="dashboard-grid"><article className="panel chart-panel"><p className="eyebrow">PERFORMANCE</p><h2>Equity curve</h2><EquityChart trades={trades} currency={currency} /></article><article className="panel"><p className="eyebrow">RECENT</p><h2>Laatste trades</h2>{trades.length ? <div className="recent-list">{trades.slice(0, 5).map(t => <button type="button" className="recent-row" key={t.id} onClick={() => setSelectedTrade(t)}><div><strong>{t.instrument}</strong><span>{t.direction} · {formatDate(t.trade_date)}</span></div><span className="recent-result"><b className={Number(t.pnl) >= 0 ? 'positive' : 'negative'}>{money(Number(t.pnl), currency)}</b><Icon name="chevron-right" size={15} /></span></button>)}</div> : <Empty onAdd={onAdd} />}</article></section>
    <section className="dashboard-calendar panel"><TradingCalendar trades={trades} currency={currency} compact onTradeClick={setSelectedTrade} /></section>
    {selectedTrade && <TradeDetailModal trade={selectedTrade} currency={currency} onClose={() => setSelectedTrade(null)} onEdit={editSelected} />}
  </>
}
