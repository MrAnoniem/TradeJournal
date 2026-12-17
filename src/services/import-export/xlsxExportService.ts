// Write a real XLSX workbook without an additional npm dependency.
import type { ExportRow } from './csvExportService'
import { EXPORT_HEADERS, EXPORT_KEYS, downloadBlob } from './csvExportService'
import type { Trade } from '../../models/trade'
import type { TradingAccount } from '../../models/account'
import { calculateStats } from '../../utils/tradeCalculations'

type Cell = string | number
const encoder = new TextEncoder()
const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
const column = (i: number) => {
  let r = '';
  for (i++; i; i = Math.floor((i - 1) / 26))r = String.fromCharCode(65 + (i - 1) % 26) + r;
  return r
}
const textCell = (v: string) => `<is><t xml:space="preserve">${escapeXml(v)}</t></is>`
const isNumber = (v: Cell): v is number => typeof v === 'number' && Number.isFinite(v)
function excelDateSerial(input: string) {
  const d = new Date(input)
  if (!Number.isFinite(d.getTime())) return null
  return (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()) - Date.UTC(1899, 11, 30)) / 86400000
}
function sheetXml(rows: Cell[][], numericColumns: Set<number>, widths: number[], dateColumns: Set<number> = new Set()) {
  const body = rows.map((row, i) => `<row r="${i + 1}">${row.map((raw, j) => {
    const v = raw ?? '';
    const ref = `${column(j)}${i + 1}`;
    const header = i === 0;
    const dateNumber = !header && dateColumns.has(j) && typeof v === 'string' && v ? excelDateSerial(v) : null;
    const style = header ? '1' : dateNumber !== null ? '3' : isNumber(v) ? (numericColumns.has(j) ? '2' : '0') : '0'
    if (dateNumber !== null) return `<c r="${ref}" s="${style}"><v>${dateNumber}</v></c>`
    if (isNumber(v)) return `<c r="${ref}" s="${style}"><v>${v}</v></c>`
    // Store text cells as strings, not executable formulas.
    return `<c r="${ref}" s="${style}" t="inlineStr">${textCell(String(v))}</c>`
  }).join('')}</row>`).join('')
  const last = column(Math.max(0, (rows[0]?.length ?? 1) - 1))
  const cols = widths.map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`).join('')
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:${last}${Math.max(1, rows.length)}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${cols}</cols><sheetData>${body}</sheetData><autoFilter ref="A1:${last}${Math.max(1, rows.length)}"/></worksheet>`
}
// Build an uncompressed ZIP with CRC32 for the XLSX XML files.
const table = (() => {
  const t: number[] = [];
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++)c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0
  }
  return t
})()
function crc32(buf: Uint8Array) {
  let c = 0xffffffff;
  for (const b of buf) c = table[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0
}
function zip(files: { name: string; content: string }[]): Uint8Array {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0
  const w16 = (v: DataView, i: number, n: number) => v.setUint16(i, n, true)
  const w32 = (v: DataView, i: number, n: number) => v.setUint32(i, n, true)
  for (const f of files) {
    const name = encoder.encode(f.name), content = encoder.encode(f.content), crc = crc32(content)
    const local = new Uint8Array(30 + name.length);
    const d = new DataView(local.buffer);
    w32(d, 0, 0x04034b50);
    w16(d, 4, 20);
    w16(d, 6, 0x0800);
    w16(d, 8, 0);
    w32(d, 14, crc);
    w32(d, 18, content.length);
    w32(d, 22, content.length);
    w16(d, 26, name.length);
    local.set(name, 30)
    parts.push(local, content)
    const cent = new Uint8Array(46 + name.length);
    const c = new DataView(cent.buffer);
    w32(c, 0, 0x02014b50);
    w16(c, 4, 20);
    w16(c, 6, 20);
    w16(c, 8, 0x0800);
    w32(c, 16, crc);
    w32(c, 20, content.length);
    w32(c, 24, content.length);
    w16(c, 28, name.length);
    w32(c, 42, offset);
    cent.set(name, 46);
    central.push(cent);
    offset += local.length + content.length
  }
  const dirStart = offset;
  for (const item of central) {
    parts.push(item);
    offset += item.length
  }
  const end = new Uint8Array(22);
  const ed = new DataView(end.buffer);
  w32(ed, 0, 0x06054b50);
  w16(ed, 8, files.length);
  w16(ed, 10, files.length);
  w32(ed, 12, offset - dirStart);
  w32(ed, 16, dirStart);
  parts.push(end)
  const result = new Uint8Array(offset + end.length);
  let at = 0;
  for (const p of parts) {
    result.set(p, at);
    at += p.length
  }
  return result
}
// Create an Excel workbook with Trades, Summary, and Statistics sheets.
export function buildXlsx(rows: ExportRow[], trades: Trade[], accounts: TradingAccount[]): Uint8Array {
  const tradeGrid: Cell[][] = [EXPORT_HEADERS, ...rows.map(row => EXPORT_KEYS.map(k => row[k]))]
  const stats = calculateStats(trades)
  const summary: Cell[][] = [['Indicator', 'Waarde'], ['Aantal trades', trades.length], ['Netto P&L', stats.pnl], ['Winrate (%)', Math.round(stats.winrate * 100) / 100], ['Gemiddelde R', stats.avgR ?? '—'], ['Profit factor', stats.profitFactor ?? '—'], ['Geselecteerde periode', 'Volgens geselecteerde export']]
  const groups = new Map<string, { count: number, pnl: number }>()
  for (const t of trades) {
    const a = accounts.find(x => x.id === t.account_id), key = `${a?.name ?? 'Onbekend'} | ${t.instrument}`;
    const v = groups.get(key) ?? { count: 0, pnl: 0 };
    v.count++;
    v.pnl += Number(t.pnl);
    groups.set(key, v)
  }
  const breakdown: Cell[][] = [['Account / instrument', 'Trades', 'P&L'], ...[...groups.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => [k, v.count, v.pnl] as Cell[])]
  const sheets = [sheetXml(tradeGrid, new Set([6, 7, 8, 9, 10, 11, 12, 13]), EXPORT_HEADERS.map((_, i) => [3, 15].includes(i) ? 34 : i === 0 ? 39 : 19), new Set([3])), sheetXml(summary, new Set([1]), [29, 23]), sheetXml(breakdown, new Set([1, 2]), [40, 14, 19])]
  const contentTypes = `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`
  const workbook = `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${['Trades', 'Samenvatting', 'Statistieken'].map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`
  const styles = `<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd-mm-yyyy hh:mm"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Aptos"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Aptos"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF263550"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="2" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>`
  return zip([{ name: '[Content_Types].xml', content: contentTypes }, { name: '_rels/.rels', content: '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' }, { name: 'xl/workbook.xml', content: workbook }, { name: 'xl/_rels/workbook.xml.rels', content: `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` }, { name: 'xl/styles.xml', content: styles }, ...sheets.map((content, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, content }))])
}
export function downloadXlsx(rows: ExportRow[], trades: Trade[], accounts: TradingAccount[]) {
  const data = buildXlsx(rows, trades, accounts)
  downloadBlob(new Blob([data.buffer as ArrayBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `tradejournal-${new Date().toISOString().slice(0, 10)}.xlsx`)
}
