// Responsive navigation and workspace controls.

import type { Session } from '@supabase/supabase-js'
import type { View } from '../../models/trade'
import { Icon, type IconName } from '../icons/Icon'
import brandLogo from '../../assets/tradejournal-logo.png'

const primary: { key: View; label: string; icon: IconName }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { key: 'trades', label: 'Trades', icon: 'trades' },
  { key: 'calendar', label: 'Kalender', icon: 'calendar' },
  { key: 'statistics', label: 'Statistieken', icon: 'statistics' },
  { key: 'trading-plan', label: 'Trading Plan', icon: 'target' },
  { key: 'weekly-review', label: 'Weekreview', icon: 'weekly' },
  { key: 'accounts', label: 'Trading Accounts', icon: 'wallet' },
  { key: 'import-export', label: 'Import / Export', icon: 'upload' },
]

type Props = {
  session: Session
  view: View
  setView: (view: View) => void
  onLogout: () => void
  avatarUrl?: string | null
  onClose?: () => void
}

export function Sidebar({ session, view, setView, onLogout, avatarUrl, onClose }: Props) {
  const navigate = (next: View) => {
    setView(next)
    onClose?.()
  }
  return <aside className="sidebar" id="tj-sidebar" aria-label="Hoofdnavigatie">
    <div className="tj-sidebar-main">
      <div className="logo-row">
        <img className="tj-brand-logo" src={brandLogo} alt="TradeJournal-logo" />
        <div className="tj-brand-name"><strong>Trade<span>Journal</span></strong><small>TRADING WORKSPACE</small></div>
        <span className="tj-version">v4.4.6</span>
        <button type="button" className="tj-menu-close" onClick={onClose} aria-label="Menu sluiten"><Icon name="close" size={19} /></button>
      </div>
      <div className="tj-nav-label">MENU</div>
      <nav aria-label="Pagina's">
        {primary.map(item => <button type="button" key={item.key} className={`nav-item ${view === item.key ? 'active' : ''}`} onClick={() => navigate(item.key)} aria-current={view === item.key ? 'page' : undefined}>
          <Icon name={item.icon} size={18}/><span>{item.label}</span>{view === item.key && <span className="tj-nav-dot"/>}
        </button>)}
      </nav>
    </div>
    <div className="sidebar-footer">
      <button type="button" className={`tj-footer-settings ${view === 'settings' ? 'active' : ''}`} onClick={() => navigate('settings')} aria-current={view === 'settings' ? 'page' : undefined}>
        <Icon name="settings" size={17}/>Instellingen<Icon name="chevron-right" size={15}/>
      </button>
      <div className="tj-profile">
        <span className="tj-profile-avatar">
          {avatarUrl ? <img src={avatarUrl} alt="Jouw profielfoto" /> : (session.user.email?.[0] ?? 'T').toUpperCase()}
        </span>
        <div><strong>Mijn workspace</strong><span className="user-email" title={session.user.email}>{session.user.email}</span></div>
      </div>
      <button type="button" className="logout-button" onClick={() => { onClose?.(); onLogout() }}><Icon name="logout" size={16}/>Uitloggen</button>
    </div>
  </aside>
}
