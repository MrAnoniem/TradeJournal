// Keep dashboard settings separate for each signed-in user on this device.
import { useEffect, useState } from 'react'
import { allWidgetIds, defaultDashboardPreferences, normalizePreferences, widgetGroups, type DashboardPreferences, type WidgetId } from '../models/dashboardPreferences'

const storageKey = (userId: string) => `tradejournal-dashboard-v441:${userId}`

export function useDashboardPreferences(userId: string | null) {
  const [preferences, setPreferences] = useState<DashboardPreferences>(defaultDashboardPreferences)
  const [loadedUser, setLoadedUser] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) { setPreferences(defaultDashboardPreferences()); setLoadedUser(null); return }
    try { setPreferences(normalizePreferences(JSON.parse(localStorage.getItem(storageKey(userId)) ?? 'null'))) }
    catch { setPreferences(defaultDashboardPreferences()) }
    setLoadedUser(userId)
  }, [userId])

  useEffect(() => {
    if (userId && loadedUser === userId) localStorage.setItem(storageKey(userId), JSON.stringify(preferences))
  }, [preferences, userId, loadedUser])

  const toggleWidget = (id: WidgetId) => setPreferences(current => ({ ...current, visible: current.visible.includes(id) ? current.visible.filter(value => value !== id) : [...current.visible, id] }))
  const moveWidget = (id: WidgetId, direction: -1 | 1) => setPreferences(current => {
    const group = widgetGroups.find(item => item.widgets.some(widget => widget.id === id))
    if (!group) return current
    const related = current.order.filter(item => group.widgets.some(widget => widget.id === item))
    const currentIndex = related.indexOf(id)
    const next = currentIndex + direction
    if (next < 0 || next >= related.length) return current
    const swapped = [...related]
    ;[swapped[currentIndex], swapped[next]] = [swapped[next], swapped[currentIndex]]
    let index = 0
    const order = current.order.map(item => group.widgets.some(widget => widget.id === item) ? swapped[index++] : item)
    return { ...current, order }
  })
  const reset = () => setPreferences(defaultDashboardPreferences())
  const showAll = () => setPreferences(current => ({ ...current, visible: [...allWidgetIds] }))
  return { preferences, toggleWidget, moveWidget, reset, showAll }
}
