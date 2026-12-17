// DAL: Supabase Storage en metadata voor screenshots.

import { supabase } from '../lib/supabase'
import { SCREENSHOT_BUCKET } from '../lib/storageConfig'
import type { TradeScreenshot } from '../models/screenshot'

export async function fetchScreenshotRows(tradeId: string): Promise<TradeScreenshot[]> {
  const { data, error } = await supabase.from('trade_screenshots').select('*').eq('trade_id', tradeId).order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []) as TradeScreenshot[]
}

export async function signScreenshotPath(path: string) {
  const { data: signed } = await supabase.storage.from(SCREENSHOT_BUCKET).createSignedUrl(path, 3600)
  return signed?.signedUrl
}

export async function storeScreenshot(path: string, file: File) {
  const { error: uploadError } = await supabase.storage.from(SCREENSHOT_BUCKET).upload(path, file, { contentType: file.type, upsert: false })
  if (uploadError) throw uploadError
}

export async function insertScreenshotRow(userId: string, tradeId: string, path: string, file: File) {
  const { data, error } = await supabase.from('trade_screenshots').insert({ user_id: userId, trade_id: tradeId, storage_path: path, file_name: file.name, mime_type: file.type, file_size: file.size }).select('*').single()
  return { data: data as TradeScreenshot | null, error }
}

export async function removeScreenshotFromStorage(path: string) {
  const { error: storageError } = await supabase.storage.from(SCREENSHOT_BUCKET).remove([path])
  if (storageError) throw storageError
}

export async function removeScreenshotRow(id: string) {
  const { error } = await supabase.from('trade_screenshots').delete().eq('id', id)
  if (error) throw error
}

// Compensatie bij metadatafout: behoud de oorspronkelijke best-effort cleanup.
export async function cleanupFailedScreenshot(path: string) {
  await supabase.storage.from(SCREENSHOT_BUCKET).remove([path])
}
