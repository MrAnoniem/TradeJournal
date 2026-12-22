// Dashboard widgets and their display order.
export const widgetGroups = [
  { id: 'metrics', title: 'Statistiekkaarten', caption: 'De cijfers bovenaan je dashboard.', widgets: [
    { id: 'pnl', label: 'Netto P&L', detail: 'Opgetelde winst en verlies' },
    { id: 'winrate', label: 'Winrate', detail: 'Percentage winnende trades' },
    { id: 'factor', label: 'Profit factor', detail: 'Brutowinst / brutoverlies' },
    { id: 'average-r', label: 'Gemiddelde R', detail: 'Resultaat per genomen risico' },
    { id: 'total', label: 'Aantal trades', detail: 'Totaal geregistreerde trades' },
  ] },
  { id: 'primary', title: 'Hoofdonderdelen', caption: 'Grafiek en je meest recente trades.', widgets: [
    { id: 'equity', label: 'Equity curve', detail: 'Interactief resultaatverloop' },
    { id: 'recent', label: 'Laatste trades', detail: 'Je meest recente journalentries' },
  ] },
  { id: 'secondary', title: 'Overzichtskaarten', caption: 'Houd belangrijke onderdelen in het oog.', widgets: [
    { id: 'calendar', label: 'Trading kalender', detail: 'Winst- en verliesdagen' },
    { id: 'accounts', label: 'Trading accounts', detail: 'Saldo en P&L per account' },
    { id: 'focus', label: 'Focus & trading plan', detail: 'Plan en weekoverzicht' },
  ] },
] as const

export type DashboardGroup = (typeof widgetGroups)[number]['id']
export type WidgetId = (typeof widgetGroups)[number]['widgets'][number]['id']
export const allWidgetIds = widgetGroups.flatMap(group => group.widgets.map(widget => widget.id)) as WidgetId[]
export type DashboardPreferences = { visible: WidgetId[]; order: WidgetId[] }
export const defaultDashboardPreferences = (): DashboardPreferences => ({ visible: [...allWidgetIds], order: [...allWidgetIds] })

// Validate stored data before it reaches the dashboard.
export function normalizePreferences(value: unknown): DashboardPreferences {
  const defaults = defaultDashboardPreferences()
  if (!value || typeof value !== 'object') return defaults
  const candidate = value as { visible?: unknown; order?: unknown }
  const valid = (input: unknown): WidgetId[] => Array.isArray(input) ? [...new Set(input.filter((id): id is WidgetId => typeof id === 'string' && allWidgetIds.includes(id as WidgetId)))] : []
  const order = valid(candidate.order)
  const visible = Array.isArray(candidate.visible) ? valid(candidate.visible) : defaults.visible
  return { order: [...order, ...allWidgetIds.filter(id => !order.includes(id))], visible }
}
