// Import/export logic for parsing, validation, and file operations.
import { useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Trade } from '../../models/trade'
import type { TradingAccount } from '../../models/account'
import type { TradeTag, TradeTagLink } from '../../models/tag'
import { detectMapping, parseCsv, prepareImport, importCsv, type ColumnMapping, type PreparedRow, type ImportIssue } from '../../services/import-export/csvImportService'
import { downloadCsv, makeExportRows } from '../../services/import-export/csvExportService'
import { downloadXlsx } from '../../services/import-export/xlsxExportService'
export function useImportExport(session: Session, allTrades: Trade[], accountTrades: Trade[], filteredTrades: Trade[], accounts: TradingAccount[], accountId: string, tags: TradeTag[], links: TradeTagLink[], onImported: () => Promise<void>) {
  const [scope, setScope] = useState('account'), [format, setFormat] = useState('xlsx'), [importAccount, setImportAccount] = useState(''), [fileName, setFileName] = useState(''), [headers, setHeaders] = useState<string[]>([]), [rows, setRows] = useState<Record<string, string>[]>([]), [mapping, setMapping] = useState<ColumnMapping>(() => detectMapping([])), [errors, setErrors] = useState<ImportIssue[]>([]), [message, setMessage] = useState(''), [progress, setProgress] = useState(0), [busy, setBusy] = useState(false), [dragging, setDragging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const available = accounts.filter(a => !a.is_archived)
  const chosen = importAccount || (accountId !== 'all' && available.some(a => a.id === accountId) ? accountId : available.find(a => a.is_default)?.id ?? available[0]?.id ?? '')
  const prepared = useMemo(() => {
    if (!rows.length || !chosen) return { prepared: [] as PreparedRow[], issues: [] as ImportIssue[] };
    try { return prepareImport(rows, mapping, session.user.id, chosen) } catch (e) { return { prepared: [], issues: [{ line: 1, message: e instanceof Error ? e.message : 'Kolommen ongeldig' }] } }
  }, [rows, mapping, chosen, session.user.id])
  // Validate the selected file before parsing it.
  const loadFile = async (file: File) => {
    setMessage('');
    setErrors([]);
    if (!file.name.toLowerCase().endsWith('.csv') || file.size > 2 * 1024 * 1024) {
      setMessage('Alleen CSV tot 2 MB toegestaan.');
      return
    }
    try {
      const parsed = parseCsv(await file.text());
      setHeaders(parsed.headers);
      setRows(parsed.rows);
      setMapping(detectMapping(parsed.headers));
      setFileName(file.name)
    } catch (e) { setMessage(e instanceof Error ? e.message : 'CSV kon niet gelezen worden') }
  }
  // Export the selected scope without mixing account currencies.
  const exportNow = () => {
    const chosenTrades = scope === 'all' ? allTrades : scope === 'filtered' ? filteredTrades : accountTrades
    const usedCurrencies = new Set(chosenTrades.map(t => accounts.find(a => a.id === t.account_id)?.currency ?? 'EUR'))
    if (usedCurrencies.size > 1) {
      setMessage('De gekozen trades bevatten verschillende valuta. Selecteer één account voordat je resultaten samenvoegt.');
      return
    }
    setMessage('');
    const exportRows = makeExportRows(chosenTrades, accounts, tags, links)
    if (format === 'xlsx') downloadXlsx(exportRows, chosenTrades, accounts); else downloadCsv(exportRows)
  }
  const run = async () => {
    if (!chosen || !prepared.prepared.length || prepared.issues.length) return;
    setBusy(true);
    setProgress(0);
    setMessage('');
    setErrors([]);
    try {
      const result = await importCsv(prepared.prepared, allTrades, tags, session.user.id, chosen, setProgress)
      setErrors(result.errors);
      setMessage(`${result.inserted} geïmporteerd, ${result.skipped} overgeslagen, ${result.errors.length} fouten.`);
      await onImported()
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Importeren mislukt') } finally { setBusy(false) }
  }
  return { scope, setScope, format, setFormat, importAccount, setImportAccount, fileName, headers, rows, mapping, setMapping, errors, message, progress, busy, dragging, setDragging, fileRef, available, chosen, prepared, loadFile, exportNow, run }
}
