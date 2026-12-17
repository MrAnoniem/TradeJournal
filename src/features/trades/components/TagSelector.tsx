// UI: select multiple tags for a trade.

import { useState } from 'react'
import type { TradeTag } from '../../../models/tag'
export function TagSelector({ tags, value, onChange, onAdd, onDelete }: { tags: TradeTag[]; value: string[]; onChange: (ids: string[]) => void; onAdd: (name: string, color: string) => Promise<TradeTag>; onDelete: (id: string) => Promise<void> }) {
  const [name, setName] = useState(''), [color, setColor] = useState('#6d7cff'), [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const add = async () => {
    if (!name.trim()) return;
    setBusy(true);
    setError('');
    try {
      const tag = await onAdd(name.trim(), color);
      onChange([...value, tag.id]);
      setName('')
    } catch (e) { setError(e instanceof Error ? e.message : 'Tag toevoegen mislukt') } finally { setBusy(false) }
  }
  return <div className="tag-selector"><label>Tags</label><div className="tag-options">
    {tags.map(tag => <span className="tag-option" key={tag.id}>
      <label className="tag-check"><input type="checkbox" checked={value.includes(tag.id)} onChange={e => onChange(e.target.checked ? [...value, tag.id] : value.filter(x => x !== tag.id))} /><span className="trade-tag" style={{ borderColor: tag.color }}>{tag.name}</span></label>
      <button type="button" title="Tag definitief verwijderen" aria-label={`${tag.name} verwijderen`} onClick={async () => {
        if (!confirm(`Tag ${tag.name} bij alle trades verwijderen?`)) return;
        try {
          await onDelete(tag.id);
          onChange(value.filter(x => x !== tag.id))
        } catch (e) { setError(e instanceof Error ? e.message : 'Verwijderen mislukt') }
      }}>×</button>
    </span>)}
  </div><div className="tag-create"><input placeholder="Nieuwe tag" value={name} onChange={e => setName(e.target.value)} maxLength={60} /><input aria-label="Tagkleur" type="color" value={color} onChange={e => setColor(e.target.value)} /><button type="button" className="edit-button" disabled={busy || !name.trim()} onClick={add}>+ Tag</button></div>{error && <p className="negative">{error}</p>}</div>
}
