// Paginaweergave van de tradingkalender.

import type { Trade } from '../../models/trade'
import { TradingCalendar } from '../../components/trading/TradingCalendar'
import { TradeDetailModal } from '../trades/TradeDetailModal'
import { useCalendarView } from './useCalendarView'

export function CalendarView({ trades, onEdit }: { trades: Trade[]; onEdit: (trade: Trade) => void }) {
  const { selectedTrade, setSelectedTrade, editSelected } = useCalendarView(onEdit)
  return <>
    <article className="panel calendar-panel"><TradingCalendar trades={trades} onTradeClick={setSelectedTrade} /></article>
    {selectedTrade && <TradeDetailModal trade={selectedTrade} onClose={() => setSelectedTrade(null)} onEdit={editSelected} />}
  </>
}
