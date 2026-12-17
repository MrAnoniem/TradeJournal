// Shared account selection for the journal.
import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { AccountInput, TradingAccount } from '../models/account'
import { insertAccount, listAccounts, markDefaultAccount, patchAccount } from '../dal/accountRepository'
export function useTradingAccounts(session: Session | null) {
  const [accounts, setAccounts] = useState<TradingAccount[]>([])
  const [accountId, setAccountId] = useState('all')
  const [accountError, setAccountError] = useState('')
  const reloadAccounts = useCallback(async () => {
    if (!session) {
      setAccounts([]);
      return
    }
    try {
      let items = await listAccounts()
      if (!items.length) {
        await insertAccount(session.user.id, { name: 'Personal', account_type: 'personal', broker: null, currency: 'EUR', starting_balance: 0 }, true)
        items = await listAccounts()
      }
      setAccounts(items)
      setAccountId(current => {
        const sameCurrency = new Set(items.map(a => a.currency)).size <= 1
        return (current === 'all' && sameCurrency) || items.some(a => a.id === current) ? current : (items.find(a => a.is_default)?.id ?? items[0]?.id ?? 'all')
      })
      setAccountError('')
    } catch (e) { setAccountError(e instanceof Error ? e.message : 'Accounts laden mislukt') }
  }, [session])
  useEffect(() => { void reloadAccounts() }, [reloadAccounts])
  const createAccount = async (input: AccountInput) => {
    if (!session) return;
    await insertAccount(session.user.id, input, !accounts.some(a => a.is_default));
    await reloadAccounts()
  }
  const updateAccount = async (id: string, input: Partial<TradingAccount>) => {
    await patchAccount(id, input);
    await reloadAccounts()
  }
  const setDefault = async (id: string) => {
    if (!session) return;
    try { await markDefaultAccount(session.user.id, id) } finally { await reloadAccounts() }
  }
  return { accounts, accountId, setAccountId, accountError, reloadAccounts, createAccount, updateAccount, setDefault }
}
