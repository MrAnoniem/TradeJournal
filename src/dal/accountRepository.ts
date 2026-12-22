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

// Delete only when no trades reference this account; foreign keys protect journal data.
export async function deleteEmptyAccount(userId: string, id: string) {
  const { data, error } = await supabase.from('trading_accounts').delete().eq('user_id', userId).eq('id', id).select('id')
  if (error) {
    if (error.code === '23503') throw new Error('Dit account bevat nog trades. Kies een doelaccount om ze veilig over te zetten.')
    throw error
  }
  if (!data?.length) throw new Error('Account kon niet worden verwijderd.')
}

// Supabase RPC executes the transfer and delete in a single transaction.
export async function transferAndDeleteAccount(sourceId: string, targetId: string) {
  const { error } = await supabase.rpc('move_trades_and_delete_account', { p_source_id: sourceId, p_target_id: targetId })
  if (error) {
    if (error.code === 'PGRST202' || error.code === '42883') throw new Error('Voer eerst de nieuwe Supabase-migratie 007 uit om accounts met trades te verwijderen.')
    if (error.code === '23505') throw new Error('Een trade bestaat al in het doelaccount. Geen gegevens gewijzigd.')
    throw error
  }
}
