// DAL: query's voor trades, inclusief verwijderen van opgeslagen screenshots.

import { supabase } from '../lib/supabase'
import type { Trade } from '../models/trade'
import { SCREENSHOT_BUCKET } from '../lib/storageConfig'

// Ophalen op handelsdatum, nieuwste eerst.
export async function fetchTrades() {
  const { data, error } = await supabase.from('trades').select('*').order('trade_date', { ascending: false })
  if (error) throw error
  return (data ?? []) as Trade[]
}
export async function createTrade(payload: Omit<Trade, 'id' | 'created_at'>) {
  const { data, error } = await supabase.from('trades').insert(payload).select('*').single()
  if (error) throw error
  return data as Trade
}
export async function updateTrade(id: string, payload: Partial<Trade>) {
  const { data, error } = await supabase.from('trades').update(payload).eq('id', id).select('*').single()
  if (error) throw error
  return data as Trade
}
// DAL: leest Storage-paden van screenshots die aan de trade hangen.
export async function fetchTradeScreenshotPaths(id: string) {
  const { data: screens } = await supabase.from('trade_screenshots').select('storage_path').eq('trade_id', id)
  return screens
}

// DAL: verwijdert de bestanden uit de privé-bucket.
export async function removeTradeScreenshotFiles(paths: string[]) {
  const { error: storageError } = await supabase.storage.from(SCREENSHOT_BUCKET).remove(paths)
  if (storageError) throw storageError
}

// DAL: verwijdert de trade-rij.
export async function deleteTradeRecord(id: string) {
  const { error } = await supabase.from('trades').delete().eq('id', id)
  if (error) throw error
}
