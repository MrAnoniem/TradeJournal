// Beheert details openen en bewerken vanuit de kalender.

import { useState } from 'react'
import type { Trade } from '../../models/trade'

export function useCalendarView(onEdit: (trade: Trade) => void) {
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null)
  const editSelected = (trade: Trade) => {
    setSelectedTrade(null);
    onEdit(trade)
  }
  return { selectedTrade, setSelectedTrade, editSelected }
}
