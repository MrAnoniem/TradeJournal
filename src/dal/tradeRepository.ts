// DAL: Handles trade queries and screenshot cleanup.

import { supabase } from '../lib/supabase'
import type { Trade } from '../models/trade'
import { SCREENSHOT_BUCKET } from '../lib/storageConfig'

// Fetch newest trades first.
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
// Read the storage paths of linked screenshots.
export async function fetchTradeScreenshotPaths(id: string) {
  const { data: screens } = await supabase.from('trade_screenshots').select('storage_path').eq('trade_id', id)
  return screens
}

// Remove files from the private storage bucket.
export async function removeTradeScreenshotFiles(paths: string[]) {
  const { error: storageError } = await supabase.storage.from(SCREENSHOT_BUCKET).remove(paths)
  if (storageError) throw storageError
}

// Delete the trade record.
export async function deleteTradeRecord(id: string) {
  const { error } = await supabase.from('trades').delete().eq('id', id)
  if (error) throw error
}
