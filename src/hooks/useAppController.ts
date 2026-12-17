// Applicatiecontroller: loginstatus, navigatie, thema en tradevenster.

import { useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Trade, View } from '../models/trade'
import type { Theme } from '../models/settings'
import { calculateStats } from '../utils/tradeCalculations'
import { useTrades } from './useTrades'

export function useAppController() {
  const [session, setSession] = useState<Session | null>(null), [checking, setChecking] = useState(true), [view, setView] = useState<View>('dashboard'), [modal, setModal] = useState(false), [editing, setEditing] = useState<Trade | null>(null)
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('tradejournal-theme') as Theme) || 'dark')
  const { trades, loading, error, reload, deleteTrade } = useTrades(session);
  const stats = useMemo(() => calculateStats(trades), [trades])
  // Bewaart het gekozen thema in de browser.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('tradejournal-theme', theme)
  }, [theme])
  // Herstelt de loginstatus en luistert naar wijzigingen.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false)
    });
    const { data: l } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      setChecking(false)
    });
    return () => l.subscription.unsubscribe()
  }, [])
  const openAdd = () => {
    setEditing(null);
    setModal(true)
  }, openEdit = (t: Trade) => {
    setEditing(t);
    setModal(true)
  };
  return { session, checking, view, setView, modal, setModal, editing, theme, setTheme, trades, loading, error, reload, deleteTrade, stats, openAdd, openEdit }
}
