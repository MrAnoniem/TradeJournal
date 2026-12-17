// DAL: Reads and stores user tags and trade links in Supabase.

import { supabase } from '../lib/supabase'
import type { TradeTag, TradeTagLink } from '../models/tag'
export async function listTags(): Promise<TradeTag[]> {
  const { data, error } = await supabase.from('trade_tags').select('*').order('name')
  if (error) throw error
  return (data ?? []) as TradeTag[]
}
export async function createTag(userId: string, name: string, color: string): Promise<TradeTag> {
  const { data, error } = await supabase.from('trade_tags').insert({ user_id: userId, name: name.trim(), color }).select('*').single()
  if (error) throw error
  return data as TradeTag
}
export async function deleteTag(tagId: string) {
  const { error } = await supabase.from('trade_tags').delete().eq('id', tagId)
  if (error) throw error
}
export async function listTagLinks(): Promise<TradeTagLink[]> {
  const { data, error } = await supabase.from('trade_tag_links').select('trade_id,tag_id,user_id')
  if (error) throw error
  return (data ?? []) as TradeTagLink[]
}
export async function replaceTradeTags(userId: string, tradeId: string, tagIds: string[]) {
  const { error: removeError } = await supabase.from('trade_tag_links').delete().eq('trade_id', tradeId)
  if (removeError) throw removeError
  if (!tagIds.length) return
  const { error } = await supabase.from('trade_tag_links').insert([...new Set(tagIds)].map(tag_id => ({ user_id: userId, trade_id: tradeId, tag_id })))
  if (error) throw error
}
