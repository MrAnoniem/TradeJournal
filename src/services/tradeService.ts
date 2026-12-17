// Trade service: coordinates data operations without UI code.

import { fetchTradeScreenshotPaths, removeTradeScreenshotFiles, deleteTradeRecord } from '../dal/tradeRepository'

// Keep existing public functions available to hooks and forms.
export { fetchTrades, createTrade, updateTrade } from '../dal/tradeRepository'

// Remove linked screenshots before deleting the trade.
export async function removeTrade(id: string) {
  const screens = await fetchTradeScreenshotPaths(id)
  if (screens?.length) {
    await removeTradeScreenshotFiles(screens.map(s => s.storage_path))
  }
  await deleteTradeRecord(id)
}
