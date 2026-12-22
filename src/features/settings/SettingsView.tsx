// Dashboard, appearance, and account profile settings.

import { useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Theme } from '../../models/settings'
import { Icon } from '../../components/icons/Icon'
import { DashboardWidgetSettings } from './DashboardWidgetSettings'
import type { DashboardPreferences, WidgetId } from '../../models/dashboardPreferences'

type Props = {
  session: Session
  theme: Theme
  setTheme: (theme: Theme) => void
  preferences: DashboardPreferences
  onToggle: (id: WidgetId) => void
  onMove: (id: WidgetId, direction: -1 | 1) => void
  onReset: () => void
  onShowAll: () => void
  avatarUrl: string | null
  avatarSaving: boolean
  avatarError: string | null
  onUploadAvatar: (file: File) => Promise<void>
  onRemoveAvatar: () => Promise<void>
}

export function SettingsView({ session, theme, setTheme, preferences, onToggle, onMove, onReset, onShowAll, avatarUrl, avatarSaving, avatarError, onUploadAvatar, onRemoveAvatar }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const initial = (session.user.email?.[0] ?? 'T').toUpperCase()

  const handleUpload = async (file?: File) => {
    if (!file) return
    setLocalError(null)
    try { await onUploadAvatar(file) }
    catch (cause) { setLocalError(cause instanceof Error ? cause.message : 'Uploaden mislukt.') }
  }

  const handleRemove = async () => {
    setLocalError(null)
    try { await onRemoveAvatar() }
    catch (cause) { setLocalError(cause instanceof Error ? cause.message : 'Verwijderen mislukt.') }
  }

  return <div className="tj-settings-page">
    <DashboardWidgetSettings preferences={preferences} onToggle={onToggle} onMove={onMove} onReset={onReset} onShowAll={onShowAll}/>
    <div className="settings-grid">
      <article className="panel settings-card">
        <p className="eyebrow">APPEARANCE</p><h2>Thema</h2>
        <p className="muted">Kies hoe TradeJournal eruitziet. Je keuze wordt op dit apparaat onthouden.</p>
        <div className="theme-options">
          <button type="button" className={`theme-card ${theme === 'dark' ? 'active' : ''}`} onClick={() => setTheme('dark')}><span className="theme-preview dark-preview"><Icon name="moon" size={22} /></span><span><strong>Dark mode</strong><small>De huidige donkere stijl</small></span>{theme === 'dark' && <Icon name="check" />}</button>
          <button type="button" className={`theme-card ${theme === 'light' ? 'active' : ''}`} onClick={() => setTheme('light')}><span className="theme-preview light-preview"><Icon name="sun" size={22} /></span><span><strong>Light mode</strong><small>Een rustige witte variant</small></span>{theme === 'light' && <Icon name="check" />}</button>
        </div>
      </article>
      <article className="panel settings-card tj-account-profile">
        <p className="eyebrow">ACCOUNT</p><h2>Profiel</h2>
        <div className="tj-avatar-editor">
          <span className="tj-avatar-preview" aria-label="Huidige profielfoto">{avatarUrl ? <img src={avatarUrl} alt="Huidige profielfoto" /> : initial}</span>
          <div className="tj-avatar-actions">
            <strong>Profielfoto</strong>
            <small>JPG, PNG of WEBP · maximaal 5 MB. Wordt privé opgeslagen.</small>
            <div className="tj-avatar-buttons">
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="tj-visually-hidden" aria-label="Kies een profielfoto" onChange={event => { void handleUpload(event.target.files?.[0]); event.target.value = '' }} />
              <button type="button" className="tj-secondary-action" disabled={avatarSaving} onClick={() => fileRef.current?.click()}><Icon name="upload" size={15}/>{avatarSaving ? 'Bezig…' : avatarUrl ? 'Foto wijzigen' : 'Foto toevoegen'}</button>
              {avatarUrl && <button type="button" className="tj-avatar-remove" disabled={avatarSaving} onClick={() => void handleRemove()}>Verwijderen</button>}
            </div>
          </div>
        </div>
        {(localError || avatarError) && <p className="tj-avatar-error" role="alert">{localError || avatarError}. Controleer zo nodig of migratie 008 is uitgevoerd.</p>}
        <div className="settings-row"><span>E-mail</span><strong>{session.user.email}</strong></div>
        <div className="settings-row"><span>Foto-opslag</span><strong>Supabase Storage</strong></div>
        <p className="muted settings-note">Je foto verschijnt ook onderaan het menu bij Mijn workspace en wordt geladen op andere apparaten.</p>
      </article>
    </div>
  </div>
}
