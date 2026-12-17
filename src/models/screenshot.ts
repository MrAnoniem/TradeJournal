// Datamodel voor een aan een trade gekoppelde screenshot.

export type TradeScreenshot = {
  id: string
  user_id: string
  trade_id: string
  storage_path: string
  file_name: string
  mime_type: string
  file_size: number
  created_at: string
  url?: string
}
