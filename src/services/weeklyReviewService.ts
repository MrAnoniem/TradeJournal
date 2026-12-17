// Service: processes user input; queries stay in the DAL.

import { saveWeeklyReviewRecord } from '../dal/weeklyReviewRepository'
export { fetchWeeklyReview } from '../dal/weeklyReviewRepository'

export async function saveWeeklyReview(userId: string, weekStart: string, notes: string) {
  return saveWeeklyReviewRecord(userId, weekStart, notes.trim() || null)
}
