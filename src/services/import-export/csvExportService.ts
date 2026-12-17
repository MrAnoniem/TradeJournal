// Export: builds safe CSV rows for selected trades.

import type { Trade } from '../../models/trade'
import type { TradingAccount } from '../../models/account'
import type { TradeTag, TradeTagLink } from '../../models/tag'
export const EXPORT_HEADERS = ['Trade ID', 'Account', 'Account currency', 'Date', 'Instrument', 'Direction', 'Entry', 'Exit', 'Stop loss', 'Take profit', 'Position size', 'Commission', 'P&L', 'R-multiple', 'Setup', 'Notes', 'Tags', 'External trade ID']
export const EXPORT_KEYS = ['trade_id', 'account', 'currency', 'trade_date', 'instrument', 'direction', 'entry_price', 'exit_price', 'stop_loss', 'take_profit', 'position_size', 'commission', 'pnl', 'r_multiple', 'setup', 'notes', 'tags', 'external_trade_id'] as const
export type ExportRow = Record<typeof EXPORT_KEYS[number], string | number>
// Map trades, accounts, and tags to fixed export columns.
export function makeExportRows(trades: Trade[], accounts: TradingAccount[], tags: TradeTag[], links: TradeTagLink[]): ExportRow[] {
  return trades.map(t => {
    const a = accounts.find(a => a.id === t.account_id)
    const assigned = links.filter(l => l.trade_id === t.id).map(l => tags.find(tag => tag.id === l.tag_id)?.name).filter(Boolean).join(' | ')
    return { trade_id: t.id, account: a?.name ?? '', currency: a?.currency ?? 'EUR', trade_date: t.trade_date, instrument: t.instrument, direction: t.direction, entry_price: t.entry_price ?? '', exit_price: t.exit_price ?? '', stop_loss: t.stop_loss ?? '', take_profit: t.take_profit ?? '', position_size: t.position_size ?? '', commission: Number(t.commission ?? 0), pnl: Number(t.pnl), r_multiple: t.r_multiple ?? '', setup: t.setup ?? '', notes: t.notes ?? '', tags: assigned, external_trade_id: t.external_trade_id ?? '' }
  })
}
// Escape formula-like CSV values as literal text.
export function safeCell(v: string | number) {
  if (typeof v === 'number') return String(v)
  const value = /^[\s\u0000-\u001f]*[=+\-@]/.test(v) ? `'${v}` : v
  return `"${value.replace(/"/g, '""')}"`
}
export function makeCsv(rows: ExportRow[]): string {
  return '\uFEFF' + [EXPORT_KEYS.join(','), ...rows.map(row => EXPORT_KEYS.map(k => safeCell(row[k])).join(','))].join('\r\n')
}
export function downloadBlob(data: Blob, filename: string) {
  const url = URL.createObjectURL(data);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
export function downloadCsv(rows: ExportRow[]) { downloadBlob(new Blob([makeCsv(rows)], { type: 'text/csv;charset=utf-8' }), `tradejournal-${new Date().toISOString().slice(0, 10)}.csv`) }
export function downloadTemplate() {
  const row = EXPORT_KEYS.reduce((v, k) => ({ ...v, [k]: '' }), {} as ExportRow)
  row.trade_date = '2026-12-01T10:00:00+01:00';
  row.instrument = 'EURUSD';
  row.direction = 'Long';
  row.entry_price = 1.15;
  row.exit_price = 1.16;
  row.position_size = 10000;
  row.pnl = 100
  downloadBlob(new Blob([makeCsv([row])], { type: 'text/csv;charset=utf-8' }), 'tradejournal-import-template.csv')
}
