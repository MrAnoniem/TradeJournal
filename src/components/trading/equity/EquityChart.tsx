// Interactive equity curve with smooth paths, precise hover and accessible data.
import { useId, useMemo, useState, type PointerEvent } from 'react'
import type { Trade } from '../../../models/trade'
import { formatDate, money } from '../../../utils/formatters'
import emptyIllustration from '../../../assets/dashboard-empty.webp'

const WIDTH = 800, HEIGHT = 266, LEFT = 81, RIGHT = 24, TOP = 16, BOTTOM = 34
const chartBottom = HEIGHT - BOTTOM

type Point = { x: number; y: number }

function smoothPath(points: Point[]) {
  return points.reduce((path, point, index) => {
    if (!index) return `M ${point.x} ${point.y}`
    const previous = points[index - 1]
    const dx = (point.x - previous.x) * .45
    return `${path} C ${previous.x + dx} ${previous.y}, ${point.x - dx} ${point.y}, ${point.x} ${point.y}`
  }, '')
}

export function EquityChart({ trades, currency = 'EUR', startingBalance = 0 }: { trades: Trade[]; currency?: string; startingBalance?: number }) {
  const gradientId = useId().replaceAll(':', '')
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)
  const entries = useMemo(() => {
    let equity = startingBalance
    return [...trades].sort((a, b) => Date.parse(a.trade_date) - Date.parse(b.trade_date)).map(trade => ({ trade, equity: equity += Number(trade.pnl) }))
  }, [trades, startingBalance])

  const allValues = [startingBalance, ...entries.map(entry => entry.equity)]
  const rawMin = Math.min(...allValues)
  const rawMax = Math.max(...allValues)
  const pad = Math.max((rawMax - rawMin) * .18, Math.abs(rawMax) * .008, 1)
  const min = rawMin - pad, max = rawMax + pad
  const getX = (index: number) => LEFT + index / Math.max(1, entries.length) * (WIDTH - LEFT - RIGHT)
  const getY = (value: number) => TOP + (max - value) / (max - min) * (chartBottom - TOP)
  const points = [{ x: LEFT, y: getY(startingBalance) }, ...entries.map((entry, index) => ({ x: getX(index + 1), y: getY(entry.equity) }))]
  const linePath = smoothPath(points)
  const last = points.at(-1)!
  const areaPath = `${linePath} L ${last.x} ${chartBottom} L ${LEFT} ${chartBottom} Z`
  const endEquity = entries.at(-1)?.equity ?? startingBalance
  const delta = endEquity - startingBalance
  const pct = Math.abs(startingBalance) > .0001 ? delta / Math.abs(startingBalance) * 100 : null
  const chartLines = [0, .25, .5, .75, 1].map(fraction => ({ value: max - fraction * (max - min), y: TOP + fraction * (chartBottom - TOP) }))
  const dateLabels = [...new Set([0, .25, .5, .75, 1].map(fraction => Math.round(fraction * (entries.length - 1))))]
  const active = hoverIndex === null ? null : entries[hoverIndex]
  const activePoint = hoverIndex === null ? null : points[hoverIndex + 1]
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width * WIDTH
    setHoverIndex(Math.max(0, Math.min(entries.length - 1, Math.round((x - LEFT) / (WIDTH - LEFT - RIGHT) * entries.length) - 1)))
  }

  if (!entries.length) return <div className="tj-chart-no-data"><img src={emptyIllustration} alt="Illustratie van een tradinggrafiek" loading="lazy"/><strong>Jouw performance begint hier</strong><p>Leg je eerste trade vast. De equity curve groeit automatisch mee met je journal.</p></div>

  return <div className="equity-chart-shell tj-equity-v441">
    <div className="tj-equity-overview">
      <div className="tj-equity-overview-main"><span>Equity aan einde periode</span><strong>{money(endEquity, currency)}</strong></div>
      <div className={`tj-equity-delta ${delta >= 0 ? 'positive' : 'negative'}`}><span>{delta >= 0 ? '↗' : '↘'} {delta >= 0 ? '+' : ''}{money(delta, currency)}</span><small>{pct === null ? 'Geen beginsaldo' : `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}% t.o.v. start`}</small></div>
    </div>
    <div className="equity-chart-stage">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Equity curve van ${money(startingBalance, currency)} naar ${money(endEquity, currency)}, met ${entries.length} trades`} onPointerMove={onPointerMove} onPointerLeave={() => setHoverIndex(null)}>
        <defs>
          <linearGradient id={`${gradientId}-area`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity=".30"/><stop offset="75%" stopColor="var(--primary)" stopOpacity=".045"/><stop offset="100%" stopColor="var(--primary)" stopOpacity="0"/></linearGradient>
          <linearGradient id={`${gradientId}-stroke`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="var(--primary)" stopOpacity=".68"/><stop offset="100%" stopColor="var(--primary)" stopOpacity="1"/></linearGradient>
        </defs>
        {chartLines.map((grid, index) => <g key={index}><line x1={LEFT} x2={WIDTH - RIGHT} y1={grid.y} y2={grid.y} className="chart-gridline"/><text x={LEFT - 13} y={grid.y + 4} className="chart-axis-label" textAnchor="end">{money(grid.value, currency)}</text></g>)}
        <line x1={LEFT} x2={WIDTH - RIGHT} y1={getY(startingBalance)} y2={getY(startingBalance)} className="tj-equity-reference"/>
        <path d={areaPath} fill={`url(#${gradientId}-area)`}/>
        <path d={linePath} className="equity-line" stroke={`url(#${gradientId}-stroke)`}/>
        {dateLabels.map(index => <text key={index} x={points[index + 1].x} y={HEIGHT - 9} className="chart-axis-label" textAnchor={index === entries.length - 1 ? 'end' : index === 0 ? 'start' : 'middle'}>{formatDate(entries[index].trade.trade_date).replace(/\s*\d{4}$/, '')}</text>)}
        <circle cx={last.x} cy={last.y} r="8" className="tj-equity-end-halo"/>
        <circle cx={last.x} cy={last.y} r="4" className="tj-equity-end-dot"/>
        {activePoint && <g><line x1={activePoint.x} x2={activePoint.x} y1={TOP} y2={chartBottom} className="hover-guide"/><circle cx={activePoint.x} cy={activePoint.y} r="8" className="tj-equity-end-halo"/><circle cx={activePoint.x} cy={activePoint.y} r="5" className="tj-equity-hover-dot"/></g>}
      </svg>
      {active && activePoint && <div className={`chart-tooltip tj-equity-tooltip ${activePoint.y < 115 ? 'below' : ''}`} style={{ left: `${Math.min(83, Math.max(17, activePoint.x / WIDTH * 100))}%`, top: `${activePoint.y / HEIGHT * 100}%` }}><strong>{active.trade.instrument} · {active.trade.direction}</strong><span>{formatDate(active.trade.trade_date)}</span><div><span>Trade P&L</span><b className={Number(active.trade.pnl) >= 0 ? 'positive' : 'negative'}>{money(Number(active.trade.pnl), currency)}</b></div><div><span>Equity</span><b>{money(active.equity, currency)}</b></div><div><span>R-multiple</span><b>{active.trade.r_multiple === null ? '—' : `${Number(active.trade.r_multiple).toFixed(2)}R`}</b></div></div>}
    </div>
    <div className="chart-footer"><span><span className="tj-chart-key"/> Start {money(startingBalance, currency)}</span><span>{entries.length} {entries.length === 1 ? 'trade' : 'trades'} in deze periode</span></div>
  </div>
}
