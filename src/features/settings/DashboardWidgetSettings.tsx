// Customize dashboard visibility and order without changing trading data.
import { Icon } from '../../components/icons/Icon'
import { widgetGroups, type WidgetId, type DashboardPreferences } from '../../models/dashboardPreferences'

export function DashboardWidgetSettings({ preferences, onToggle, onMove, onReset, onShowAll }: {
  preferences: DashboardPreferences
  onToggle: (id: WidgetId) => void
  onMove: (id: WidgetId, direction: -1 | 1) => void
  onReset: () => void
  onShowAll: () => void
}) {
  const visibleCount = preferences.visible.length
  return <section className="panel settings-card dashboard-preferences">
    <div className="tj-settings-header"><div><p className="eyebrow">JOUW DASHBOARD</p><h2>Dashboard samenstellen</h2><p className="muted">Kies welke onderdelen je ziet en bepaal hun volgorde.</p></div><div className="tj-settings-count"><strong>{visibleCount}</strong><span>van 10 zichtbaar</span></div></div>
    <div className="tj-prefs-toolbar"><button type="button" className="tj-secondary-action" onClick={onShowAll}>Alles tonen</button><button type="button" className="tj-secondary-action" onClick={onReset}>Standaard herstellen</button></div>
    {widgetGroups.map(group => {
      const sorted = [...group.widgets].sort((a, b) => preferences.order.indexOf(a.id) - preferences.order.indexOf(b.id))
      return <div key={group.id} className="tj-widget-group"><div className="tj-widget-group-header"><h3>{group.title}</h3><span>{group.caption}</span></div><div className="tj-widget-config-list">{sorted.map((widget, index) => {
        const enabled = preferences.visible.includes(widget.id)
        return <div className={`tj-widget-config ${enabled ? '' : 'is-hidden'}`} key={widget.id}>
          <span className="tj-widget-config-symbol"><Icon name={group.id === 'metrics' ? 'statistics' : group.id === 'primary' ? 'sparkles' : 'layers'} size={18}/></span>
          <span className="tj-widget-config-copy"><strong>{widget.label}</strong><small>{widget.detail}</small></span>
          <div className="tj-widget-order" aria-label={`Volgorde ${widget.label}`}><button type="button" title={`${widget.label} omhoog`} aria-label={`${widget.label} omhoog`} disabled={index === 0} onClick={() => onMove(widget.id, -1)}><Icon name="chevron-up" size={15}/></button><button type="button" title={`${widget.label} omlaag`} aria-label={`${widget.label} omlaag`} disabled={index === sorted.length - 1} onClick={() => onMove(widget.id, 1)}><Icon name="chevron-down" size={15}/></button></div>
          <button type="button" role="switch" aria-checked={enabled} aria-label={`${widget.label} ${enabled ? 'verbergen' : 'tonen'}`} className={`tj-toggle ${enabled ? 'on' : ''}`} onClick={() => onToggle(widget.id)}><span/></button>
        </div>
      })}</div></div>
    })}
    <p className="tj-prefs-note"><Icon name="check" size={15}/> Je keuzes worden automatisch bewaard in deze browser voor jouw account.</p>
  </section>
}
