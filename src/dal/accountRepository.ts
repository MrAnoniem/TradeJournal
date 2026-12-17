// Only the DAL talks directly to Supabase, not the UI.
import { supabase } from '../lib/supabase'
import type { AccountInput, TradingAccount } from '../models/account'
export async function listAccounts(): Promise<TradingAccount[]> {
  const { data, error } = await supabase.from('trading_accounts').select('*').order('created_at')
  if (error) throw error
  return (data ?? []) as TradingAccount[]
}
export async function insertAccount(userId: string, input: AccountInput, isDefault: boolean) {
  const { error } = await supabase.from('trading_accounts').insert({ ...input, user_id: userId, is_default: isDefault })
  if (error) throw error
}
export async function patchAccount(id: string, input: Partial<TradingAccount>) {
  const { error } = await supabase.from('trading_accounts').update({ ...input, updated_at: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}
// Changing the default account uses two updates; refresh on failure.
export async function markDefaultAccount(userId: string, id: string) {
  const { error: first } = await supabase.from('trading_accounts').update({ is_default: false }).eq('user_id', userId).eq('is_default', true)
  if (first) throw first
  const { error: second } = await supabase.from('trading_accounts').update({ is_default: true, is_archived: false }).eq('id', id).eq('user_id', userId)
  if (second) throw second
}
