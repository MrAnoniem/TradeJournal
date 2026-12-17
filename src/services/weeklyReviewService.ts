// Service: verwerkt gebruikersinvoer; databaseverzoeken zitten in de DAL.

import { saveWeeklyReviewRecord } from '../dal/weeklyReviewRepository'
export { fetchWeeklyReview } from '../dal/weeklyReviewRepository'

export async function saveWeeklyReview(userId: string, weekStart: string, notes: string) {
  return saveWeeklyReviewRecord(userId, weekStart, notes.trim() || null)
}
