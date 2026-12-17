// Trade-service: combineert databasehandelingen zonder UI-code.

import { fetchTradeScreenshotPaths, removeTradeScreenshotFiles, deleteTradeRecord } from '../dal/tradeRepository'

// Bestaande publieke functies blijven bruikbaar in hooks en tradeformulieren.
export { fetchTrades, createTrade, updateTrade } from '../dal/tradeRepository'

// Verwijdert gekoppelde screenshots vóór het verwijderen van de trade zelf.
export async function removeTrade(id: string) {
  const screens = await fetchTradeScreenshotPaths(id)
  if (screens?.length) {
    await removeTradeScreenshotFiles(screens.map(s => s.storage_path))
  }
  await deleteTradeRecord(id)
}
