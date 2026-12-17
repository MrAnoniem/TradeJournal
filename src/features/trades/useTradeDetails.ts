// Laadt de screenshots die bij een trade horen.

import { useEffect, useState } from 'react'
import type { Trade } from '../../models/trade'
import type { TradeScreenshot } from '../../models/screenshot'
import { listTradeScreenshots } from '../../services/screenshotService'

export function useTradeDetails(trade: Trade) {
  const [screenshots, setScreenshots] = useState<TradeScreenshot[]>([])
  const [loadingScreenshots, setLoadingScreenshots] = useState(true)

  // Haalt screenshots op zodra een andere trade wordt geopend.
  useEffect(() => {
    let active = true
    setLoadingScreenshots(true)
    listTradeScreenshots(trade.id)
      .then(items => { if (active) setScreenshots(items) })
      .catch(() => { if (active) setScreenshots([]) })
      .finally(() => { if (active) setLoadingScreenshots(false) })
    return () => { active = false }
  }, [trade.id])

  return { screenshots, loadingScreenshots }
}
