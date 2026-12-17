// Tabel met trades en acties om ze te beheren.

import type { Trade } from '../../models/trade'
import { formatDate, money } from '../../utils/formatters'
import { Empty } from '../../components/ui/Empty'
import { Icon } from '../../components/icons/Icon'

export function TradesView({ trades, onDelete, onEdit, onAdd }: { trades: Trade[]; onDelete: (id: string) => void; onEdit: (t: Trade) => void; onAdd: () => void }) {
  if (!trades.length) return <article className="panel"><Empty onAdd={onAdd} /></article>
  return <article className="panel table-panel"><div className="table-wrap"><table><thead><tr><th>Datum</th><th>Instrument</th><th>Richting</th><th>Setup</th><th>Entry</th><th>Exit</th><th>P&L</th><th>R</th><th>Acties</th></tr></thead><tbody>{trades.map(t => <tr key={t.id}><td>{formatDate(t.trade_date)}</td><td><strong>{t.instrument}</strong></td><td><span className={`direction ${t.direction.toLowerCase()}`}>{t.direction}</span></td><td>{t.setup || '—'}</td><td>{t.entry_price ?? '—'}</td><td>{t.exit_price ?? '—'}</td><td className={Number(t.pnl) >= 0 ? 'positive' : 'negative'}>{money(Number(t.pnl))}</td><td>{t.r_multiple === null ? '—' : `${Number(t.r_multiple).toFixed(2)}R`}</td><td className="action-cell"><button className="edit-button" onClick={() => onEdit(t)}><Icon name="edit" size={14} />Bewerk</button><button className="delete-button" onClick={() => onDelete(t.id)}><Icon name="trash" size={14} />Verwijder</button></td></tr>)}</tbody></table></div></article>
}
