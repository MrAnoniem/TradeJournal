// Formulier voor toevoegen en bewerken van trades met screenshots.

import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Trade } from '../../models/trade'
import { money } from '../../utils/formatters'
import { Icon } from '../../components/icons/Icon'
import { useTradeModal } from './useTradeModal'

export function TradeModal({ session, trade, onClose, onSaved }: { session: Session; trade: Trade | null; onClose: () => void; onSaved: () => Promise<void> }) {
  const { form, field, saving, error, screenshots, pending, setPending, dragging, setDragging, inputRef, calc, addFiles, removeExisting, save } = useTradeModal(session, trade, onClose, onSaved)
  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}><section className="modal"><div className="modal-header"><div><p className="eyebrow">JOURNAL</p><h2>{trade ? 'Trade bewerken' : 'Trade toevoegen'}</h2></div><button className="close-button" onClick={onClose}>×</button></div><form onSubmit={save}><div className="form-grid"><div><label>Datum & tijd</label><input type="datetime-local" value={form.trade_date} onChange={e => field('trade_date', e.target.value)} required /></div><div><label>Instrument *</label><input value={form.instrument} onChange={e => field('instrument', e.target.value)} placeholder="NQ, EURUSD, BTC" required /></div><div><label>Richting</label><select value={form.direction} onChange={e => field('direction', e.target.value)}><option>Long</option><option>Short</option></select></div><div><label>Positiegrootte *</label><input type="number" step="any" value={form.position_size} onChange={e => field('position_size', e.target.value)} placeholder="Aantal / multiplier" required /></div><div><label>Entry *</label><input type="number" step="any" value={form.entry_price} onChange={e => field('entry_price', e.target.value)} required /></div><div><label>Exit *</label><input type="number" step="any" value={form.exit_price} onChange={e => field('exit_price', e.target.value)} required /></div><div><label>Stop loss</label><input type="number" step="any" value={form.stop_loss} onChange={e => field('stop_loss', e.target.value)} /></div><div><label>Take profit</label><input type="number" step="any" value={form.take_profit} onChange={e => field('take_profit', e.target.value)} /></div><div><label>Commissie / fees (€)</label><input type="number" min="0" step="any" value={form.commission} onChange={e => field('commission', e.target.value)} /></div><div><label>Setup / strategie</label><input value={form.setup} onChange={e => field('setup', e.target.value)} placeholder="Breakout, FVG..." /></div><div className="span-2"><label>Notities</label><textarea rows={4} value={form.notes} onChange={e => field('notes', e.target.value)} placeholder="Wat ging goed? Wat kon beter?" /></div></div>
    <div className="screenshot-section"><div className="section-heading"><div><label>Trade screenshots</label><small>PNG, JPG/JPEG of WEBP · max. 5 MB · maximaal 5</small></div><Icon name="image" /></div><div className={`drop-zone ${dragging ? 'dragging' : ''}`} onDragOver={e => {
      e.preventDefault();
      setDragging(true)
    }} onDragLeave={() => setDragging(false)} onDrop={e => {
      e.preventDefault();
      setDragging(false);
      addFiles(Array.from(e.dataTransfer.files))
    }} onClick={() => inputRef.current?.click()}><Icon name="upload" size={24} /><strong>Sleep screenshots hierheen</strong><span>of klik om bestanden te selecteren</span><input ref={inputRef} type="file" hidden multiple accept="image/png,image/jpeg,image/webp" onChange={e => {
      addFiles(e.target.files ? Array.from(e.target.files) : []);
      e.currentTarget.value = ''
    }} /></div>{(screenshots.length > 0 || pending.length > 0) && <div className="screenshot-grid">{screenshots.map(item => <div className="screenshot-thumb" key={item.id}>{item.url ? <img src={item.url} alt={item.file_name} /> : <div className="image-placeholder"><Icon name="image" /></div>}<div className="screenshot-meta"><span title={item.file_name}>{item.file_name}</span><button type="button" aria-label="Screenshot verwijderen" onClick={() => removeExisting(item)}><Icon name="trash" size={15} /></button></div></div>)}{pending.map((file, i) => <PendingPreview key={`${file.name}-${i}`} file={file} onRemove={() => setPending(p => p.filter((_, x) => x !== i))} />)}</div>}</div>
    <div className="calculation-preview"><div><span>Bruto P&L</span><strong>{calc.grossPnl === null ? '—' : money(calc.grossPnl)}</strong></div><div><span>Netto P&L</span><strong className={(calc.pnl ?? 0) >= 0 ? 'positive' : 'negative'}>{calc.pnl === null ? '—' : money(calc.pnl)}</strong></div><div><span>R-multiple</span><strong>{calc.rMultiple === null ? '—' : `${calc.rMultiple.toFixed(2)}R`}</strong></div></div>{error && <div className="error-banner">{error}</div>}<div className="modal-actions"><button type="button" className="cancel-button" onClick={onClose}>Annuleren</button><button type="submit" className="add-trade-button" disabled={saving}><Icon name="save" size={16} />{saving ? 'Opslaan...' : trade ? 'Wijzigingen opslaan' : 'Trade opslaan'}</button></div></form></section></div>
}

function PendingPreview({ file, onRemove }: { file: File; onRemove: () => void }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const object = URL.createObjectURL(file);
    setUrl(object);
    return () => URL.revokeObjectURL(object)
  }, [file]);
  return <div className="screenshot-thumb pending">{url && <img src={url} alt={file.name} />}<div className="screenshot-meta"><span title={file.name}>{file.name}</span><button type="button" aria-label="Screenshot verwijderen" onClick={onRemove}><Icon name="trash" size={15} /></button></div><em>Nog niet geüpload</em></div>
}
