// Models for user tags and trade-tag links.

export type TradeTag = { id: string; user_id: string; name: string; color: string; created_at: string }
export type TradeTagLink = { trade_id: string; tag_id: string; user_id: string }
