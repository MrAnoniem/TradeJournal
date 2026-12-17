// Hook: filters trades without changing the source list.

import { useMemo, useState } from 'react'
import type { Trade } from '../models/trade'
import type { TradeTagLink } from '../models/tag'
export type TradeFilters = { search: string; direction: string; result: string; setup: string; tag: string; from: string; to: string }
const empty: TradeFilters = { search: '', direction: '', result: '', setup: '', tag: '', from: '', to: '' }
export function useTradeFilters(trades: Trade[], links: TradeTagLink[]) {
  const [filters, setFilters] = useState<TradeFilters>(empty)
  const updateFilter = (field: keyof TradeFilters, value: string) => setFilters(prev => ({ ...prev, [field]: value }))
  const clearFilters = () => setFilters(empty)
  const filteredTrades = useMemo(() => trades.filter(t => {
    const search = filters.search.trim().toLowerCase()
    if (search && !`${t.instrument} ${t.setup ?? ''} ${t.notes ?? ''}`.toLowerCase().includes(search)) return false
    if (filters.direction && t.direction !== filters.direction) return false
    if (filters.result === 'win' && !(Number(t.pnl) > 0)) return false
    if (filters.result === 'loss' && !(Number(t.pnl) < 0)) return false
    if (filters.result === 'breakeven' && Number(t.pnl) !== 0) return false
    if (filters.setup && (t.setup ?? '') !== filters.setup) return false
    if (filters.tag && !links.some(l => l.trade_id === t.id && l.tag_id === filters.tag)) return false
    const d = new Date(t.trade_date)
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    if (filters.from && date < filters.from) return false
    if (filters.to && date > filters.to) return false
    return true
  }), [trades, links, filters])
  return { filters, updateFilter, clearFilters, filteredTrades }
}
