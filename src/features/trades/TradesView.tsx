// Trade table with management actions.

import type { Trade } from '../../models/trade'
import { formatDate, money } from '../../utils/formatters'
import { Empty } from '../../components/ui/Empty'
import { Icon } from '../../components/icons/Icon'
import type { TradingAccount } from '../../models/account'
import type { TradeTag, TradeTagLink } from '../../models/tag'
import type { TradeFilters as Filters } from '../../hooks/useTradeFilters'
import { TradeFilters } from './components/TradeFilters'

export function TradesView({ accounts, trades, allTrades, tags, links, filters, onFilterChange, onClearFilters, onDelete, onEdit, onAdd }: { accounts: TradingAccount[]; trades: Trade[]; allTrades: Trade[]; tags: TradeTag[]; links: TradeTagLink[]; filters: Filters; onFilterChange: (k: keyof Filters, v: string) => void; onClearFilters: () => void; onDelete: (id: string) => void; onEdit: (t: Trade) => void; onAdd: () => void }) {
  return <>
    <TradeFilters trades={allTrades} tags={tags} filters={filters} onChange={onFilterChange} onClear={onClearFilters} count={trades.length} />
    <article className="panel table-panel">{!trades.length ? <Empty onAdd={onAdd} /> : <div className="table-wrap"><table><thead><tr><th>Datum</th><th>Instrument</th><th>Richting</th><th>Setup</th><th>Tags</th><th>Entry</th><th>Exit</th><th>P&L</th><th>R</th><th>Acties</th></tr></thead><tbody>
      {trades.map(t => <tr key={t.id}><td>{formatDate(t.trade_date)}</td><td><strong>{t.instrument}</strong></td><td><span className={`direction ${t.direction.toLowerCase()}`}>{t.direction}</span></td><td>{t.setup || '—'}</td><td><div className="tag-options">{links.filter(l => l.trade_id === t.id).map(l => tags.find(tag => tag.id === l.tag_id)).filter((tag): tag is TradeTag => Boolean(tag)).map(tag => <span key={tag.id} className="trade-tag" style={{ borderColor: tag.color }}>{tag.name}</span>)}</div></td><td>{t.entry_price ?? '—'}</td><td>{t.exit_price ?? '—'}</td><td className={Number(t.pnl) >= 0 ? 'positive' : 'negative'}>{money(Number(t.pnl), accounts.find(a => a.id === t.account_id)?.currency ?? 'EUR')}</td><td>{t.r_multiple === null ? '—' : `${Number(t.r_multiple).toFixed(2)}R`}</td><td className="action-cell"><button className="edit-button" onClick={() => onEdit(t)}><Icon name="edit" size={14} />Bewerk</button><button className="delete-button" onClick={() => onDelete(t.id)}><Icon name="trash" size={14} />Verwijder</button></td></tr>)}
    </tbody></table></div>}</article></>
}
