// Form logic for inputs, P&L, saving, and screenshots.

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Trade, TradeForm } from '../../../models/trade'
import type { TradeTagLink } from '../../../models/tag'
import type { TradingAccount } from '../../../models/account'
import { replaceTradeTags } from '../../../dal/tagRepository'
import type { TradeScreenshot } from '../../../models/screenshot'
import { calculateFromForm, numberOrNull } from '../../../utils/tradeCalculations'
import { createTrade, updateTrade } from '../../../services/tradeService'
import { ALLOWED_SCREENSHOT_TYPES, deleteTradeScreenshot, listTradeScreenshots, MAX_SCREENSHOTS_PER_TRADE, MAX_SCREENSHOT_SIZE, uploadTradeScreenshots } from '../../../services/screenshotService'
import { toLocalInput } from '../../../utils/formatters'

// Initial values for a new trade form.
const emptyForm = (): TradeForm => ({ account_id: '', tag_ids: [], trade_date: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16), instrument: '', direction: 'Long', entry_price: '', stop_loss: '', take_profit: '', exit_price: '', position_size: '', commission: '0', setup: '', notes: '' })
// Populate form values from an existing trade.
const fromTrade = (t: Trade): TradeForm => ({ account_id: t.account_id, tag_ids: [], trade_date: toLocalInput(t.trade_date), instrument: t.instrument, direction: t.direction, entry_price: t.entry_price?.toString() ?? '', stop_loss: t.stop_loss?.toString() ?? '', take_profit: t.take_profit?.toString() ?? '', exit_price: t.exit_price?.toString() ?? '', position_size: t.position_size?.toString() ?? '', commission: (t.commission ?? 0).toString(), setup: t.setup ?? '', notes: t.notes ?? '' })

export function useTradeModal(session: Session, trade: Trade | null, accounts: TradingAccount[], defaultAccountId: string, links: TradeTagLink[], onClose: () => void, onSaved: () => Promise<void>) {
  const [form, setForm] = useState<TradeForm>(() => trade ? fromTrade(trade) : emptyForm()), [saving, setSaving] = useState(false), [error, setError] = useState(''), [screenshots, setScreenshots] = useState<TradeScreenshot[]>([]), [pending, setPending] = useState<File[]>([]), [dragging, setDragging] = useState(false), [persistedId, setPersistedId] = useState<string | null>(trade?.id ?? null)
  const inputRef = useRef<HTMLInputElement>(null), calc = useMemo(() => calculateFromForm(form), [form]);
  const accountId = trade?.account_id || (defaultAccountId !== 'all' ? defaultAccountId : accounts.find(a => a.is_default && !a.is_archived)?.id ?? accounts.find(a => !a.is_archived)?.id ?? '')
  const [selectedAccount, setSelectedAccount] = useState(accountId)
  // Preserve imported broker P&L instead of recalculating it.
  const [preserveImportedPnl, setPreserveImportedPnl] = useState(Boolean(trade?.import_source === 'csv'))
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(() => trade ? links.filter(l => l.trade_id === trade.id).map(l => l.tag_id) : [])

  const field = (k: keyof TradeForm, v: string) => setForm(c => ({ ...c, [k]: v }))
  useEffect(() => {
    if (!trade) return;
    listTradeScreenshots(trade.id).then(setScreenshots).catch(() => setError('Screenshots konden niet worden geladen. Voer indien nodig de v4.1 SQL-migratie uit.'))
  }, [trade])
  const addFiles = (files: File[]) => {
    setError('');
    const valid = files.filter(f => ALLOWED_SCREENSHOT_TYPES.includes(f.type) && f.size <= MAX_SCREENSHOT_SIZE);
    if (valid.length !== files.length) setError('Alleen PNG, JPG/JPEG of WEBP tot 5 MB per bestand zijn toegestaan.');
    const room = Math.max(0, MAX_SCREENSHOTS_PER_TRADE - screenshots.length - pending.length);
    setPending(p => [...p, ...valid.slice(0, room)]);
    if (valid.length > room) setError(`Maximaal ${MAX_SCREENSHOTS_PER_TRADE} screenshots per trade.`)
  }
  const removeExisting = async (item: TradeScreenshot) => {
    if (!confirm('Screenshot verwijderen?')) return;
    try {
      await deleteTradeScreenshot(item);
      setScreenshots(s => s.filter(x => x.id !== item.id))
    } catch (e) { setError(e instanceof Error ? e.message : 'Screenshot verwijderen mislukt') }
  }
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (calc.pnl === null && !preserveImportedPnl) {
      setError('Vul Entry, Exit en Positiegrootte in om P&L automatisch te berekenen.');
      return
    }
    if (!selectedAccount) {
      setError('Maak eerst een trading account aan.');
      return
    }
    setSaving(true);
    setError('');
    const payload = { user_id: session.user.id, account_id: selectedAccount, trade_date: new Date(form.trade_date).toISOString(), instrument: form.instrument.trim().toUpperCase(), direction: form.direction, entry_price: numberOrNull(form.entry_price), stop_loss: numberOrNull(form.stop_loss), take_profit: numberOrNull(form.take_profit), exit_price: numberOrNull(form.exit_price), position_size: numberOrNull(form.position_size), commission: Number(form.commission || 0), pnl: preserveImportedPnl && trade ? Number(trade.pnl) : (calc.pnl ?? 0), r_multiple: preserveImportedPnl && trade ? trade.r_multiple : calc.rMultiple, setup: form.setup.trim() || null, notes: form.notes.trim() || null };
    try {
      let saved: Trade;
      if (persistedId) { saved = await updateTrade(persistedId, payload) } else {
        saved = await createTrade(payload as Omit<Trade, 'id' | 'created_at'>);
        setPersistedId(saved.id)
      }
      await replaceTradeTags(session.user.id, saved.id, selectedTagIds)
      if (pending.length) {
        const uploaded = await uploadTradeScreenshots(session.user.id, saved.id, pending);
        setScreenshots(s => [...s, ...uploaded]);
        setPending([])
      }
      await onSaved();
      onClose()
    } catch (e) { setError(e instanceof Error ? e.message : 'Opslaan mislukt') } finally { setSaving(false) }
  }
  return { form, field, saving, error, screenshots, pending, setPending, dragging, setDragging, inputRef, calc, addFiles, removeExisting, save, selectedAccount, setSelectedAccount, selectedTagIds, setSelectedTagIds, preserveImportedPnl, setPreserveImportedPnl }
}
