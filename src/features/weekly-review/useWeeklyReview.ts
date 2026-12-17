// Beheert weekselectie, reflecties laden/opslaan en de weekstatistieken.

import { useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Trade } from '../../models/trade'
import { calculateStats } from '../../utils/tradeCalculations'
import { fetchWeeklyReview, saveWeeklyReview } from '../../services/weeklyReviewService'

const monday = (date: Date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return d
}
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const shift = (date: Date, days: number) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d
}
export function useWeeklyReview(session: Session, trades: Trade[]) {
  const [week, setWeek] = useState(() => monday(new Date())), [notes, setNotes] = useState(''), [loading, setLoading] = useState(false), [saving, setSaving] = useState(false), [message, setMessage] = useState('')
  const weekEnd = shift(week, 6), key = dateKey(week)
  // Selecteert uitsluitend trades binnen de gekozen kalenderweek.
  const weekTrades = useMemo(() => {
    const start = week.getTime(), end = shift(week, 7).getTime();
    return trades.filter(t => {
      const x = new Date(t.trade_date).getTime();
      return x >= start && x < end
    })
  }, [trades, week])
  const stats = useMemo(() => calculateStats(weekTrades), [weekTrades])
  useEffect(() => {
    let live = true;
    setLoading(true);
    setMessage('');
    fetchWeeklyReview(key).then(r => { if (live) setNotes(r?.notes ?? '') }).catch(() => { if (live) setMessage('Voer eerst de v4.1 SQL-migratie uit om weekreviews op te slaan.') }).finally(() => live && setLoading(false));
    return () => { live = false }
  }, [key])
  const save = async () => {
    setSaving(true);
    setMessage('');
    try {
      await saveWeeklyReview(session.user.id, key, notes);
      setMessage('Weekreview opgeslagen.')
    } catch { setMessage('Opslaan mislukt. Controleer of de v4.1 migratie is uitgevoerd.') } finally { setSaving(false) }
  }
  const label = `${new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short' }).format(week)} – ${new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' }).format(weekEnd)}`
  return { week, setWeek, shift, monday, weekTrades, stats, notes, setNotes, loading, saving, message, save, label }
}
