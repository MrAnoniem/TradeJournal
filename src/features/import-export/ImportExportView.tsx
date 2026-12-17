// UI for file uploads, CSV column mapping, and export options.

import type { Session } from '@supabase/supabase-js'
import type { Trade } from '../../models/trade'
import type { TradingAccount } from '../../models/account'
import type { TradeTag, TradeTagLink } from '../../models/tag'
import { IMPORT_FIELDS, IMPORT_LABELS } from '../../services/import-export/csvImportService'
import { downloadTemplate } from '../../services/import-export/csvExportService'
import { useImportExport } from './useImportExport'
import './ImportExportView.css'
export function ImportExportView({ session, allTrades, accountTrades, filteredTrades, accounts, accountId, tags, links, onImported }: { session: Session; allTrades: Trade[]; accountTrades: Trade[]; filteredTrades: Trade[]; accounts: TradingAccount[]; accountId: string; tags: TradeTag[]; links: TradeTagLink[]; onImported: () => Promise<void> }) {
  const { scope, setScope, format, setFormat, setImportAccount, fileName, headers, rows, mapping, setMapping, errors, message, progress, busy, dragging, setDragging, fileRef, available, chosen, prepared, loadFile, exportNow, run } = useImportExport(session, allTrades, accountTrades, filteredTrades, accounts, accountId, tags, links, onImported)
  return <div className="import-export-layout">
    <article className="panel import-card"><div className="export-head"><div><p className="eyebrow">DATA BEWAREN</p><h2>Trades exporteren</h2></div><button className="edit-button" onClick={downloadTemplate}>CSV-template</button></div><p className="muted">Export naar CSV of een écht Excel-bestand met Trades, Samenvatting en Statistieken.</p><div className="export-form"><label>Bestandsformaat<select value={format} onChange={e => setFormat(e.target.value)}><option value="xlsx">Excel (.xlsx)</option><option value="csv">CSV (.csv)</option></select></label><label>Welke trades?<select value={scope} onChange={e => setScope(e.target.value)}><option value="all">Alle accounts</option><option value="account">Geselecteerd account / accountfilter</option><option value="filtered">Huidige tradefilters</option></select></label><button className="add-trade-button" onClick={exportNow}>Bestand downloaden</button></div></article>
    <article className="panel import-card"><p className="eyebrow">DATA IMPORTEREN</p><h2>CSV importeren</h2><p className="muted">Koppel je kolommen, controleer de preview en voorkom dubbele imports.</p><div className="import-fields"><label>Doelaccount<select value={chosen} onChange={e => setImportAccount(e.target.value)}>{available.map(a => <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>)}</select></label></div>
      <div role="button" tabIndex={0} className={`import-drop ${dragging ? 'dragging' : ''}`} onClick={() => fileRef.current?.click()} onKeyDown={e => {
if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          fileRef.current?.click()
        }
}} onDragOver={e => {
        e.preventDefault();
        setDragging(true)
      }} onDragLeave={() => setDragging(false)} onDrop={e => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) void loadFile(file)
      }}><strong>Sleep je CSV-bestand hierheen</strong><span>of klik om te selecteren (max. 2 MB)</span><input ref={fileRef} hidden type="file" accept=".csv,text/csv" onChange={e => {
        const file = e.target.files?.[0];
        if (file) void loadFile(file);
        e.currentTarget.value = ''
      }} /></div>
      {fileName && <><h3>{fileName} — {rows.length} regels</h3><div className="mapping-grid">{IMPORT_FIELDS.map(field => <label key={field}>{IMPORT_LABELS[field]}<select value={mapping[field]} onChange={e => setMapping(m => ({ ...m, [field]: e.target.value }))}><option value="">Niet koppelen</option>{headers.map(h => <option key={h} value={h}>{h}</option>)}</select></label>)}</div>
        <h3>Voorbeeld (eerste 5 regels)</h3><div className="table-wrap"><table><thead><tr>{headers.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.slice(0, 5).map((row, i) => <tr key={i}>{headers.map(h => <td key={h}>{row[h]}</td>)}</tr>)}</tbody></table></div>
        <p className="muted">{prepared.prepared.length} geldige trades · {prepared.issues.length} regels met fouten. Datum: ISO of DD-MM-JJJJ. Positiegrootte en prijzen zijn optioneel wanneer P&L in CSV staat.</p>
        {prepared.issues.slice(0, 12).map(e => <p className="negative" key={`${e.line}-${e.message}`}>Regel {e.line}: {e.message}</p>)}
        <button className="add-trade-button" disabled={busy || !chosen || !prepared.prepared.length || prepared.issues.length > 0} onClick={run}>{busy ? `Importeren… ${progress}/${prepared.prepared.length}` : `Importeer ${prepared.prepared.length} trades`}</button></>}
      {errors.map(e => <p className="negative" key={`${e.line}-${e.message}`}>Regel {e.line}: {e.message}</p>)}
      {message && <div className="import-status" role="status">{message}</div>}
    </article>
  </div>
}
