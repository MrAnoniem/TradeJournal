// Calendar totals, date calculations, and interactions.

import { useMemo, useState } from 'react'
import type { Trade } from '../../../models/trade'
import { money } from '../../../utils/formatters'

export type DisplayMode = 'pnl' | 'r' | 'count'
type DayTrades = { pnl: number; count: number; r: number; rCount: number; trades: Trade[] }

function monthStart(date: Date) { return new Date(date.getFullYear(), date.getMonth(), 1) }
function shiftMonth(date: Date, amount: number) { return new Date(date.getFullYear(), date.getMonth() + amount, 1) }
function dayKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
function tradeDayKey(value: string) { return dayKey(new Date(value)) }
function average(values: number[]) { return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null }

export function useTradingCalendar(trades: Trade[], compact: boolean, onTradeClick?: (trade: Trade) => void, currency = 'EUR') {
  const [visibleMonth, setVisibleMonth] = useState(() => monthStart(new Date()))
  const [displayMode, setDisplayMode] = useState<DisplayMode>('pnl')
  const [selectedDay, setSelectedDay] = useState<{ date: Date; value: DayTrades } | null>(null)
  const year = visibleMonth.getFullYear()
  const month = visibleMonth.getMonth()
  const today = new Date()

  // Group trades by date, including P&L and R.
  const allByDay = useMemo(() => {
    const map = new Map<string, DayTrades>()
    trades.forEach(trade => {
      const key = tradeDayKey(trade.trade_date)
      const current = map.get(key) ?? { pnl: 0, count: 0, r: 0, rCount: 0, trades: [] }
      current.pnl += Number(trade.pnl)
      current.count += 1
      if (trade.r_multiple !== null) {
        current.r += Number(trade.r_multiple)
        current.rCount += 1
      }
      current.trades.push(trade)
      map.set(key, current)
    })
    map.forEach(value => value.trades.sort((a, b) => new Date(a.trade_date).getTime() - new Date(b.trade_date).getTime()))
    return map
  }, [trades])

  const monthTrades = useMemo(() => trades.filter(trade => {
    const date = new Date(trade.trade_date)
    return date.getFullYear() === year && date.getMonth() === month
  }), [trades, year, month])

  const years = useMemo(() => {
    const values = new Set<number>([today.getFullYear(), year])
    trades.forEach(trade => values.add(new Date(trade.trade_date).getFullYear()))
    return [...values].sort((a, b) => a - b)
  }, [trades, year, today])

  const monthPnl = monthTrades.reduce((sum, trade) => sum + Number(trade.pnl), 0)
  const winningTrades = monthTrades.filter(trade => Number(trade.pnl) > 0).map(trade => Number(trade.pnl))
  const losingTrades = monthTrades.filter(trade => Number(trade.pnl) < 0).map(trade => Number(trade.pnl))
  const activeDays = new Set(monthTrades.map(trade => tradeDayKey(trade.trade_date))).size
  const averageDaily = activeDays ? monthPnl / activeDays : null
  const averageWin = average(winningTrades)
  const averageLoss = average(losingTrades)

  // Find the weekday on which the month starts.
  const first = new Date(year, month, 1)
  const offset = (first.getDay() + 6) % 7
  const gridStart = new Date(year, month, 1 - offset)
  const rows = compact ? Math.ceil((offset + new Date(year, month + 1, 0).getDate()) / 7) : 6
  const cells = Array.from({ length: rows * 7 }, (_, index) => {
    const date = new Date(gridStart)
    date.setDate(gridStart.getDate() + index)
    return date
  })

  const title = new Intl.DateTimeFormat('nl-NL', { month: 'long' }).format(visibleMonth)
  const fullTitle = new Intl.DateTimeFormat('nl-NL', { month: 'long', year: 'numeric' }).format(visibleMonth)
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month

  const selectYear = (nextYear: number) => setVisibleMonth(current => new Date(nextYear, current.getMonth(), 1))
  const goToday = () => setVisibleMonth(monthStart(new Date()))
  // Open one trade directly; show a day summary for multiple trades.
  const openDay = (date: Date, value: DayTrades) => {
    if (!onTradeClick) return
    if (value.trades.length === 1) onTradeClick(value.trades[0])
    else setSelectedDay({ date, value })
  }

  const cellValue = (value: DayTrades) => {
    if (displayMode === 'count') return `${value.count} ${value.count === 1 ? 'trade' : 'trades'}`
    if (displayMode === 'r') return value.rCount ? `${value.r >= 0 ? '+' : ''}${value.r.toFixed(2)}R` : '—'
    return money(value.pnl, currency)
  }
  const cellTone = (value: DayTrades) => {
    if (displayMode === 'count' || (displayMode === 'r' && !value.rCount)) return 'neutral'
    const metric = displayMode === 'r' ? value.r : value.pnl
    return metric > 0 ? 'profit' : metric < 0 ? 'loss' : 'neutral'
  }

  return { visibleMonth, setVisibleMonth, displayMode, setDisplayMode, selectedDay, setSelectedDay, year, month, today, allByDay, monthTrades, years, monthPnl, averageDaily, averageWin, averageLoss, cells, title, fullTitle, isCurrentMonth, selectYear, goToday, openDay, cellValue, cellTone, shiftMonth, dayKey }
}
