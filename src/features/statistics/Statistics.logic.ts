// Berekent weergavewaarden uit de bestaande tradegegevens.

import type { Stats, Trade } from '../../models/trade'

export function getStatisticsOverview(trades: Trade[], stats: Stats) {
  const avgWin = stats.wins ? trades.filter(t => Number(t.pnl) > 0).reduce((s, t) => s + Number(t.pnl), 0) / stats.wins : 0, avgLoss = stats.losses ? trades.filter(t => Number(t.pnl) < 0).reduce((s, t) => s + Number(t.pnl), 0) / stats.losses : 0, best = trades.length ? Math.max(...trades.map(t => Number(t.pnl))) : 0, worst = trades.length ? Math.min(...trades.map(t => Number(t.pnl))) : 0;
  return { avgWin, avgLoss, best, worst }
}
