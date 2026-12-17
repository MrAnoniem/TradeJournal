// DAL: databaseverzoeken voor de wekelijkse reviews.

import { supabase } from '../lib/supabase'
import type { WeeklyReview } from '../models/weeklyReview'

export async function fetchWeeklyReview(weekStart: string) {
  const { data, error } = await supabase.from('weekly_reviews').select('*').eq('week_start', weekStart).maybeSingle()
  if (error) throw error
  return data as WeeklyReview | null
}
export async function saveWeeklyReviewRecord(userId: string, weekStart: string, notes: string | null) {
  const { data, error } = await supabase.from('weekly_reviews').upsert({ user_id: userId, week_start: weekStart, notes }, { onConflict: 'user_id,week_start' }).select('*').single()
  if (error) throw error
  return data as WeeklyReview
}
