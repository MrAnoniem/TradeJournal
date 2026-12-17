// Data model for a weekly review.

export type WeeklyReview = {
  id: string
  user_id: string
  week_start: string
  notes: string | null
  created_at: string
  updated_at: string
}
