// Import: parse CSV, validate data, and prevent duplicate trades.

import { supabase } from '../../lib/supabase'
import type { Trade } from '../../models/trade'
import type { TradeTag } from '../../models/tag'
import { createTag, replaceTradeTags } from '../../dal/tagRepository'
import { calculateTrade } from '../../utils/tradeCalculations'
import type { Direction } from '../../models/trade'

export const IMPORT_FIELDS = ['trade_id', 'trade_date', 'instrument', 'direction', 'entry_price', 'exit_price', 'stop_loss', 'take_profit', 'position_size', 'commission', 'pnl', 'r_multiple', 'setup', 'notes', 'tags', 'external_trade_id'] as const
export type ImportField = typeof IMPORT_FIELDS[number]
export type ColumnMapping = Record<ImportField, string>
export const IMPORT_LABELS: Record<ImportField, string> = { trade_id: 'Trade ID', trade_date: 'Datum / tijd *', instrument: 'Instrument *', direction: 'Richting *', entry_price: 'Entry', exit_price: 'Exit', stop_loss: 'Stop loss', take_profit: 'Take profit', position_size: 'Position size', commission: 'Fees', pnl: 'P&L', r_multiple: 'R-multiple', setup: 'Setup', notes: 'Notities', tags: 'Tags', external_trade_id: 'Extern ticketnummer' }
const aliases: Record<ImportField, string[]> = {
  trade_id: ['trade id', 'trade_id', 'id'], trade_date: ['date', 'trade_date', 'datetime', 'date time', 'open time', 'opentime', 'datum', 'tijd'], instrument: ['instrument', 'symbol', 'pair', 'market', 'asset'], direction: ['direction', 'type', 'side', 'buy/sell', 'richting'], entry_price: ['entry', 'entry_price', 'open price', 'price open'], exit_price: ['exit', 'exit_price', 'close price', 'price close'], stop_loss: ['stop loss', 'stop_loss', 'sl'], take_profit: ['take profit', 'take_profit', 'tp'], position_size: ['position size', 'position_size', 'lots', 'volume', 'size', 'quantity'], commission: ['commission', 'fees', 'fee', 'commissie'], pnl: ['p&l', 'pnl', 'profit', 'profit/loss', 'net profit', 'result'], r_multiple: ['r-multiple', 'r_multiple', 'r', 'r multiple'], setup: ['setup', 'strategy', 'strategie'], notes: ['notes', 'comment', 'notities'], tags: ['tags', 'labels'], external_trade_id: ['external trade id', 'external_trade_id', 'ticket', 'deal id']
}
const normalize = (s: string) => s.toLowerCase().trim().replace(/\s+/g, ' ')
// Detect common headers; users can override the column mapping.
export function detectMapping(headers: string[]): ColumnMapping {
  return Object.fromEntries(IMPORT_FIELDS.map(field => [field, headers.find(h => aliases[field].includes(normalize(h))) ?? ''])) as ColumnMapping
}
// CSV parser: supports delimiters and quoted multiline fields.
// Handle delimiters, quotes, and line breaks.
export function parseCsv(input: string): { headers: string[]; rows: Record<string, string>[] } {
  const source = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const first = source.split('\n')[0] ?? ''
  const delimiters = [',', ';', '\t'];
  const count = (c: string) => (first.match(new RegExp(c === '\t' ? '\t' : c === ';' ? ';' : ',', 'g')) ?? []).length
  const sep = delimiters.sort((a, b) => count(b) - count(a))[0]
  const data: string[][] = [];
  let row: string[] = [], value = '', quoted = false
  for (let i = 0; i < source.length; i++) {
    const c = source[i]
    if (c === '"') {
      if (quoted && source[i + 1] === '"') {
        value += '"';
        i++
      } else quoted = !quoted
    }
    else if (c === sep && !quoted) {
      row.push(value);
      value = ''
    }
    else if (c === '\n' && !quoted) {
      row.push(value);
      if (row.some(s => s.trim())) data.push(row);
      row = [];
      value = ''
    }
    else value += c
  }
  if (quoted) throw Error('CSV heeft een niet-afgesloten aanhalingsteken.')
  row.push(value);
  if (row.some(s => s.trim())) data.push(row)
  if (data.length < 2) throw Error('CSV heeft een kopregel en minimaal één datarij nodig.')
  const headers = data[0].map(x => x.trim());
  if (headers.some(h => !h) || new Set(headers).size !== headers.length) throw Error('Dubbele of lege kolomnamen in CSV.')
  if (data.length > 10001) throw Error('Maximaal 10.000 regels per import.')
  return {
headers, rows: data.slice(1).map((cells, i) => {
      if (cells.length !== headers.length) throw Error(`Regel ${i + 2}: aantal kolommen klopt niet.`)
      return Object.fromEntries(headers.map((h, j) => [h, cells[j]]))
    })
}
}
const excelUnescape = (text: string) => /^'[=+\-@]/.test(text) ? text.slice(1) : text
function dateValue(value: string): string | null {
  const s = value.trim();
  if (!s) return null
  const nl = s.match(/^(\d{2})[-/](\d{2})[-/](\d{4})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/)
  const fixed = nl ? `${nl[3]}-${nl[2]}-${nl[1]}T${nl[4] ?? '00'}:${nl[5] ?? '00'}:${nl[6] ?? '00'}` : s
  // Do not guess ambiguous US-style dates.
  if (!/^\d{4}-\d{2}-\d{2}(?:[ T].*)?$/.test(fixed)) return null
  const dt = new Date(fixed);
  if (!Number.isFinite(dt.getTime())) return null
  if (nl && (dt.getFullYear() !== Number(nl[3]) || dt.getMonth() + 1 !== Number(nl[2]) || dt.getDate() !== Number(nl[1]))) return null
  return dt.toISOString()
}
const optionalNumber = (s: string): number | null => {
  const value = s.trim();
  if (!value) return null
  const cleaned = value.replace(/\s/g, '')
  const normalized = cleaned.includes(',') && !cleaned.includes('.') ? cleaned.replace(',', '.') : cleaned
  const n = Number(normalized);
  return Number.isFinite(n) ? n : NaN
}
export type PreparedRow = { data: Omit<Trade, 'id' | 'created_at'>; tags: string[]; originId: string | null; fingerprintBase: string; line: number }
export type ImportIssue = { line: number; message: string }
// Validate every CSV row before saving any trades.
export function prepareImport(rows: Record<string, string>[], mapping: ColumnMapping, userId: string, accountId: string): { prepared: PreparedRow[]; issues: ImportIssue[] } {
  const issues: ImportIssue[] = [], prepared: PreparedRow[] = []
  const required: ['trade_date', 'instrument', 'direction'] = ['trade_date', 'instrument', 'direction']
  if (required.some(k => !mapping[k])) throw Error('Koppel minimaal Datum, Instrument en Richting aan een kolom.')
  const seen = new Set<string>()
  rows.forEach((row, index) => {
    const line = index + 2;
    const v = (field: ImportField) => excelUnescape((mapping[field] ? row[mapping[field]] : '') ?? '').trim()
    const date = dateValue(v('trade_date')), instrument = v('instrument').toUpperCase(), d = v('direction').toLowerCase()
    const direction: Direction | null = ['long', 'buy', 'b'].includes(d) ? 'Long' : ['short', 'sell', 's'].includes(d) ? 'Short' : null
    if (!date || !instrument || !direction) {
      issues.push({ line, message: 'Ongeldige datum, instrument of richting' });
      return
    }
    const numericFields = ['entry_price', 'exit_price', 'stop_loss', 'take_profit', 'position_size', 'commission', 'pnl', 'r_multiple'] as const
    const nums = Object.fromEntries(numericFields.map(k => [k, optionalNumber(v(k))])) as Record<typeof numericFields[number], number | null>
    if (numericFields.some(k => Number.isNaN(nums[k]))) {
      issues.push({ line, message: 'Ongeldige numerieke waarde' });
      return
    }
    if ((nums.commission ?? 0) < 0) {
      issues.push({ line, message: 'Commissie mag niet negatief zijn' });
      return
    }
    const calculated = calculateTrade(nums.entry_price, nums.stop_loss, nums.exit_price, nums.position_size, nums.commission ?? 0, direction)
    const pnl = nums.pnl ?? calculated.pnl
    if (pnl === null) {
      issues.push({ line, message: 'P&L ontbreekt en kan niet uit prijzen/size worden berekend' });
      return
    }
    const originId = v('trade_id') || null
    // Detect repeated trades within the same account.
    const fingerprintBase = originId ? `tj:${originId}` : v('external_trade_id') ? `external:${v('external_trade_id')}` : JSON.stringify([date, instrument, direction, nums.entry_price, nums.exit_price, nums.position_size, pnl, nums.commission ?? 0, v('setup'), v('notes')])
    if (seen.has(fingerprintBase)) {
      issues.push({ line, message: 'Dubbele trade binnen hetzelfde bestand' });
      return
    }
    seen.add(fingerprintBase)
    const data = { user_id: userId, account_id: accountId, trade_date: date, instrument, direction, entry_price: nums.entry_price, exit_price: nums.exit_price, stop_loss: nums.stop_loss, take_profit: nums.take_profit, position_size: nums.position_size, commission: nums.commission ?? 0, pnl, r_multiple: nums.r_multiple ?? calculated.rMultiple, setup: v('setup') || null, notes: v('notes') || null, import_source: 'csv', external_trade_id: v('external_trade_id') || null, import_fingerprint: null }
    prepared.push({ data, tags: v('tags').split('|').map(s => s.trim()).filter(Boolean), originId, fingerprintBase, line })
  })
  return { prepared, issues }
}
async function fingerprint(s: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('')
}
// Save validated trades and link optional tags.
export async function importCsv(rows: PreparedRow[], existing: Trade[], tags: TradeTag[], userId: string, accountId: string, progress: (done: number) => void): Promise<{ inserted: number; skipped: number; errors: ImportIssue[] }> {
  if (!crypto.subtle) throw Error('HTTPS/localhost vereist voor veilige duplicaatcontrole.')
  const existingFingerprints = new Set(existing.filter(t => t.account_id === accountId).map(t => t.import_fingerprint).filter(Boolean))
  const existingIds = new Set(existing.map(t => t.id))
  const known = new Map(tags.map(t => [t.name.toLowerCase(), t.id]))
  let inserted = 0, skipped = 0;
  const errors: ImportIssue[] = []
  for (const row of rows) {
    const identity = await fingerprint(row.fingerprintBase)
    if (existingFingerprints.has(identity) || row.originId && existingIds.has(row.originId)) {
      skipped++;
      progress(inserted + skipped + errors.length);
      continue
    }
    try {
      const { data, error } = await supabase.from('trades').insert({ ...row.data, import_fingerprint: identity }).select('id').single()
      if (error) {
        if (error.code === '23505') {
          skipped++;
          continue
        }
        throw error
      }
      inserted++;
      existingFingerprints.add(identity)
      if (row.tags.length) {
        const ids: string[] = []
        for (const name of row.tags) {
          const key = name.toLowerCase();
          let id = known.get(key)
          if (!id) {
try {
              const tag = await createTag(userId, name, '#6d7cff');
              id = tag.id;
              known.set(key, id)
            } catch { // Tag bestaat mogelijk al door een gelijktijdige actie.
              const { data: found } = await supabase.from('trade_tags').select('id').ilike('name', name).limit(1).maybeSingle()
              id = found?.id
            }
}
          if (id) ids.push(id)
        }
        if (ids.length) await replaceTradeTags(userId, data.id, ids)
      }
    } catch (e) { errors.push({ line: row.line, message: e instanceof Error ? e.message : 'Importeren mislukt' }) }
    progress(inserted + skipped + errors.length)
  }
  return { inserted, skipped, errors }
}
