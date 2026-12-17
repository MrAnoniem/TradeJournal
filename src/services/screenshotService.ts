// Leest, uploadt en verwijdert screenshots via Supabase Storage.

import type { TradeScreenshot } from '../models/screenshot'
import { fetchScreenshotRows, signScreenshotPath, storeScreenshot, insertScreenshotRow, removeScreenshotFromStorage, removeScreenshotRow, cleanupFailedScreenshot } from '../dal/screenshotRepository'

// Opslaginstellingen en toegestane bestandstypen.
export { SCREENSHOT_BUCKET } from '../lib/storageConfig'
export const MAX_SCREENSHOT_SIZE = 5 * 1024 * 1024
export const MAX_SCREENSHOTS_PER_TRADE = 5
export const ALLOWED_SCREENSHOT_TYPES = ['image/png', 'image/jpeg', 'image/webp']

// Maakt tijdelijke links voor screenshots in de privé-bucket.
export async function listTradeScreenshots(tradeId: string) {
  const items = await fetchScreenshotRows(tradeId)
  return Promise.all(items.map(async item => {
    const signedUrl = await signScreenshotPath(item.storage_path)
    return { ...item, url: signedUrl }
  }))
}

function safeName(name: string) { return name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-').slice(-100) }

// Slaat eerst het bestand op en registreert daarna de metadata.
export async function uploadTradeScreenshots(userId: string, tradeId: string, files: File[]) {
  const uploaded: TradeScreenshot[] = []
  for (const file of files) {
    if (!ALLOWED_SCREENSHOT_TYPES.includes(file.type)) throw new Error(`${file.name}: alleen PNG, JPG/JPEG en WEBP zijn toegestaan.`)
    if (file.size > MAX_SCREENSHOT_SIZE) throw new Error(`${file.name}: maximaal 5 MB per screenshot.`)
    const path = `${userId}/${tradeId}/${crypto.randomUUID()}-${safeName(file.name)}`
    await storeScreenshot(path, file)
    const { data, error } = await insertScreenshotRow(userId, tradeId, path, file)
    if (error) {
      await cleanupFailedScreenshot(path);
      throw error
    }
    const signedUrl = await signScreenshotPath(path)
    uploaded.push({ ...data as TradeScreenshot, url: signedUrl })
  }
  return uploaded
}

export async function deleteTradeScreenshot(item: TradeScreenshot) {
  await removeScreenshotFromStorage(item.storage_path)
  await removeScreenshotRow(item.id)
}
