// Keep form logic outside the accounts view.
import { useState, type FormEvent } from 'react'
import type { AccountInput, TradingAccount } from '../../models/account'
const defaultForm: AccountInput = { name: '', account_type: 'personal', broker: null, currency: 'EUR', starting_balance: 0 }
export function useAccountsView(onCreate: (x: AccountInput) => Promise<void>, onUpdate: (id: string, x: Partial<TradingAccount>) => Promise<void>) {
  const [editing, setEditing] = useState<string | null>(null), [form, setForm] = useState<AccountInput>(defaultForm), [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const open = (account?: TradingAccount) => {
    setEditing(account?.id ?? 'new');
    setForm(account ? { name: account.name, account_type: account.account_type, broker: account.broker, currency: account.currency, starting_balance: Number(account.starting_balance) } : defaultForm);
    setError('')
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (editing === 'new') await onCreate(form); else if (editing) await onUpdate(editing, form);
      setEditing(null)
    } catch (e) { setError(e instanceof Error ? e.message : 'Opslaan mislukt') } finally { setBusy(false) }
  }
  return { editing, setEditing, form, setForm, error, busy, open, submit }
}
