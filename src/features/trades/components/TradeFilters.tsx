// UI: search and filter controls for trades.

import type { Trade } from '../../../models/trade'
import type { TradeTag } from '../../../models/tag'
import type { TradeFilters as Filters } from '../../../hooks/useTradeFilters'
export function TradeFilters({ trades, tags, filters, onChange, onClear, count }: { trades: Trade[]; tags: TradeTag[]; filters: Filters; onChange: (k: keyof Filters, v: string) => void; onClear: () => void; count: number }) {
  const setups = [...new Set(trades.map(t => t.setup).filter((s): s is string => Boolean(s)))].sort()
  return <section className="panel trade-filter-panel">
    <div className="trade-filter-heading"><div><p className="eyebrow">ZOEKEN EN FILTEREN</p><h2>Trade filters</h2></div><div className="filter-count">{count} resultaten</div></div>
    <div className="trade-filter-grid">
      <label>Zoeken<input value={filters.search} onChange={e => onChange('search', e.target.value)} placeholder="Instrument, setup of notities" /></label>
      <label>Richting<select value={filters.direction} onChange={e => onChange('direction', e.target.value)}><option value="">Alle richtingen</option><option>Long</option><option>Short</option></select></label>
      <label>Resultaat<select value={filters.result} onChange={e => onChange('result', e.target.value)}><option value="">Alle resultaten</option><option value="win">Winst</option><option value="loss">Verlies</option><option value="breakeven">Breakeven</option></select></label>
      <label>Setup<select value={filters.setup} onChange={e => onChange('setup', e.target.value)}><option value="">Alle setups</option>{setups.map(x => <option key={x}>{x}</option>)}</select></label>
      <label>Tag<select value={filters.tag} onChange={e => onChange('tag', e.target.value)}><option value="">Alle tags</option>{tags.map(tag => <option value={tag.id} key={tag.id}>{tag.name}</option>)}</select></label>
      <label>Vanaf<input type="date" value={filters.from} onChange={e => onChange('from', e.target.value)} /></label>
      <label>Tot en met<input type="date" value={filters.to} onChange={e => onChange('to', e.target.value)} /></label>
    </div><button type="button" className="cancel-button" onClick={onClear}>Filters wissen</button>
  </section>
}
