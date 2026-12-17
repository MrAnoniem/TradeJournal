// Page showing the trading calendar.

import type { Trade } from '../../models/trade'
import { TradingCalendar } from '../../components/trading/calendar/TradingCalendar'
import { TradeDetailModal } from '../trades/details/TradeDetailModal'
import { useCalendarView } from './useCalendarView'

export function CalendarView({ trades, currency, onEdit }: { trades: Trade[]; currency: string; onEdit: (trade: Trade) => void }) {
  const { selectedTrade, setSelectedTrade, editSelected } = useCalendarView(onEdit)
  return <>
    <article className="panel calendar-panel"><TradingCalendar trades={trades} currency={currency} onTradeClick={setSelectedTrade} /></article>
    {selectedTrade && <TradeDetailModal trade={selectedTrade} currency={currency} onClose={() => setSelectedTrade(null)} onEdit={editSelected} />}
  </>
}
