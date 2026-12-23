// Monthly overview with results and clickable trading days.

import type { Trade } from '../../../models/trade'
import { money } from '../../../utils/formatters'
import { Icon } from '../../icons/Icon'
import { useTradingCalendar, type DisplayMode } from './useTradingCalendar'

export function TradingCalendar({ trades, currency = 'EUR', compact = false, hideMonthlyStats = false, onTradeClick }: { trades: Trade[]; currency?: string; compact?: boolean; hideMonthlyStats?: boolean; onTradeClick?: (trade: Trade) => void }) {
  const { setVisibleMonth, displayMode, setDisplayMode, selectedDay, setSelectedDay, year, month, today, allByDay, monthTrades, years, monthPnl, averageDaily, averageWin, averageLoss, cells, title, fullTitle, isCurrentMonth, selectYear, goToday, openDay, cellValue, cellTone, shiftMonth, dayKey } = useTradingCalendar(trades, compact, onTradeClick, currency)
  const monthNavigation = <div className="calendar-month-navigation">
    <button type="button" className="calendar-nav-arrow" aria-label="Vorige maand" onClick={() => setVisibleMonth(date => shiftMonth(date, -1))}><Icon name="chevron-left" /></button>
    <div className="calendar-month-title">
      {compact && <p className="eyebrow">TRADING CALENDAR</p>}
      <h2>{compact ? fullTitle : title}</h2>
    </div>
    <button className="calendar-today-button" type="button" aria-label="Terug naar huidige maand" onClick={goToday} disabled={isCurrentMonth}><Icon name="today" size={16} /></button>
    <button type="button" className="calendar-nav-arrow" aria-label="Volgende maand" onClick={() => setVisibleMonth(date => shiftMonth(date, 1))}><Icon name="chevron-right" /></button>
  </div>
  const pnlTone = monthPnl > 0 ? 'positive' : monthPnl < 0 ? 'negative' : ''
  const monthlyTradeCount = `${monthTrades.length} ${monthTrades.length === 1 ? 'trade' : 'trades'} deze maand`

  return <div className={`trading-calendar performance-calendar ${compact ? 'compact' : ''}`}>
    {!compact ? <header className="tj-calendar-header">
      <div className="tj-calendar-header-top">
        <p className="eyebrow tj-calendar-eyebrow">MAANDOVERZICHT</p>
        <div className="calendar-year-switcher" aria-label="Jaar selecteren">
          {years.map(value => <button type="button" key={value} className={value === year ? 'active' : ''} onClick={() => selectYear(value)}>{value}</button>)}
        </div>
      </div>
      <div className="tj-calendar-header-body">
        <div className="tj-calendar-header-filter">
          <label className="calendar-display-control">
            <span>Weergave</span>
            <select value={displayMode} onChange={event => setDisplayMode(event.target.value as DisplayMode)}>
              <option value="pnl">Winst / Verlies ({currency})</option>
              <option value="r">R-multiple</option>
              <option value="count">Aantal trades</option>
            </select>
          </label>
          <span className="tj-calendar-trade-count">{monthlyTradeCount}</span>
        </div>
        <div className="tj-calendar-header-center">
          {monthNavigation}
          <strong className={`tj-calendar-header-pnl ${pnlTone}`} aria-live="polite">{money(monthPnl, currency)}</strong>
        </div>
        <div className="tj-calendar-header-balance" aria-hidden="true" />
      </div>
    </header> : <>
      {monthNavigation}
      <div className="tj-calendar-month-meta" aria-live="polite">
        <strong className={pnlTone}>{money(monthPnl, currency)}</strong>
        <small>{monthlyTradeCount}</small>
      </div>
    </>}

    <div className="calendar-weekdays">{['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'].map(day => <span key={day}>{day}</span>)}</div>
    <div className="calendar-grid">{cells.map(date => {
      const key = dayKey(date)
      const value = allByDay.get(key)
      const inMonth = date.getMonth() === month && date.getFullYear() === year
      const isToday = dayKey(date) === dayKey(today)
      const tone = value ? cellTone(value) : 'empty'
      const content = <>
        <span className="calendar-day">{date.getDate()}</span>
        <div className="calendar-cell-content">
          {value ? <><strong className={displayMode === 'count' ? '' : tone === 'profit' ? 'positive' : tone === 'loss' ? 'negative' : ''}>{cellValue(value)}</strong><small>{value.count} {value.count === 1 ? 'trade' : 'trades'}</small></> : <span className="calendar-no-trades">Geen trades</span>}
        </div>
      </>
      const className = `calendar-cell ${inMonth ? '' : 'outside-month'} ${value ? `has-trades ${tone}` : 'no-trades'} ${isToday ? 'today' : ''}`
      return value && onTradeClick ? <button type="button" className={`${className} clickable`} key={key} onClick={() => openDay(date, value)} title={value.count === 1 ? 'Trade details openen' : `${value.count} trades bekijken`}>{content}</button> : <div className={className} key={key}>{content}</div>
    })}</div>

    {!compact && !hideMonthlyStats && <div className="calendar-monthly-stats">
      <CalendarMetric label="Gem. dagelijkse P&L" value={averageDaily === null ? '—' : money(averageDaily, currency)} tone={averageDaily} />
      <CalendarMetric label="Totale maand P&L" value={money(monthPnl, currency)} tone={monthPnl} />
      <CalendarMetric label="Gem. winnende trade" value={averageWin === null ? '—' : money(averageWin, currency)} tone={averageWin} />
      <CalendarMetric label="Gem. verliezende trade" value={averageLoss === null ? '—' : money(averageLoss, currency)} tone={averageLoss} />
    </div>}

    {selectedDay && <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && setSelectedDay(null)}>
      <section className="modal calendar-day-modal" role="dialog" aria-modal="true" aria-label="Trades van geselecteerde dag">
        <div className="modal-header"><div><p className="eyebrow">DAGOVERZICHT</p><h2>{new Intl.DateTimeFormat('nl-NL', { day: '2-digit', month: 'long', year: 'numeric' }).format(selectedDay.date)}</h2><p className="trade-detail-date">{selectedDay.value.count} {selectedDay.value.count === 1 ? 'trade' : 'trades'} · Netto resultaat: <strong className={selectedDay.value.pnl >= 0 ? 'positive' : 'negative'}>{money(selectedDay.value.pnl, currency)}</strong></p></div><button className="close-button" onClick={() => setSelectedDay(null)} aria-label="Sluiten">×</button></div>
        <div className="calendar-day-trades">{selectedDay.value.trades.map(trade => <button type="button" key={trade.id} onClick={() => {
          setSelectedDay(null);
          onTradeClick?.(trade)
        }}><div><strong>{trade.instrument}</strong><span>{trade.direction} · {new Intl.DateTimeFormat('nl-NL', { hour: '2-digit', minute: '2-digit' }).format(new Date(trade.trade_date))}</span></div><b className={Number(trade.pnl) >= 0 ? 'positive' : 'negative'}>{money(Number(trade.pnl), currency)}</b><Icon name="chevron-right" size={16} /></button>)}</div>
      </section>
    </div>}
  </div>
}

function CalendarMetric({ label, value, tone }: { label: string; value: string; tone: number | null }) {
  return <div className="calendar-metric"><span className={tone === null ? '' : tone >= 0 ? 'metric-accent positive-accent' : 'metric-accent negative-accent'} /><div><small>{label}</small><strong className={tone === null ? '' : tone > 0 ? 'positive' : tone < 0 ? 'negative' : ''}>{value}</strong></div></div>
}
