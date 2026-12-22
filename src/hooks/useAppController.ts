// App controller for authentication, navigation, theme, and trade dialogs.

import { useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Trade, View } from '../models/trade'
import type { Theme } from '../models/settings'
import { calculateStats } from '../utils/tradeCalculations'
import { useTrades } from './useTrades'
import { useTradingAccounts } from './useTradingAccounts'
import { useTradeTags } from './useTradeTags'
import { useTradeFilters } from './useTradeFilters'
import { useDashboardPreferences } from './useDashboardPreferences'

export function useAppController() {
  const [session, setSession] = useState<Session | null>(null), [checking, setChecking] = useState(true), [view, setView] = useState<View>('dashboard'), [modal, setModal] = useState(false), [editing, setEditing] = useState<Trade | null>(null)
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('tradejournal-theme') as Theme) || 'dark')
  const { trades, loading, error, reload, deleteTrade } = useTrades(session);
  const accountState = useTradingAccounts(session)
  const tagState = useTradeTags(session)
  const dashboardSettings = useDashboardPreferences(session?.user.id ?? null)
  const scopedTrades = useMemo(() => accountState.accountId === 'all' ? trades : trades.filter(t => t.account_id === accountState.accountId), [trades, accountState.accountId])
  const stats = useMemo(() => calculateStats(scopedTrades), [scopedTrades])
  const filtersState = useTradeFilters(scopedTrades, tagState.links)
  const reloadAll = async () => { await Promise.all([reload(), tagState.reloadTags(), accountState.reloadAccounts()]) }

  // Persist the selected theme in the browser.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('tradejournal-theme', theme)
  }, [theme])
  // Restore authentication state and listen for changes.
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
  return {
    session, checking, view, setView, modal, setModal, editing, theme, setTheme,
    trades: scopedTrades, allTrades: trades, loading, error, reload: reloadAll, deleteTrade, stats, openAdd, openEdit,
    accountState, tagState, filtersState, dashboardSettings
  }

}
