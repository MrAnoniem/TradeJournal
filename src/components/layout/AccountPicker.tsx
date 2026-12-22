// Branded account dropdown; avoids native OS menu colors in dark mode.
import { useEffect, useRef, useState } from 'react'
import type { TradingAccount } from '../../models/account'
import { Icon } from '../icons/Icon'

export function AccountPicker({ accounts, selectedId, mixedCurrency, onSelect }: {
  accounts: TradingAccount[]
  selectedId: string
  mixedCurrency: boolean
  onSelect: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const wrapper = useRef<HTMLDivElement>(null)
  const choices = [{ id: 'all', label: 'Alle accounts', disabled: mixedCurrency }, ...accounts.map(account => ({ id: account.id, label: `${account.name}${account.is_archived ? ' (archief)' : ''}`, disabled: false }))]
  const current = choices.find(option => option.id === selectedId)?.label ?? 'Account kiezen'

  useEffect(() => {
    if (!open) return
    const onOutside = (event: PointerEvent) => { if (!wrapper.current?.contains(event.target as Node)) setOpen(false) }
    const onEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); wrapper.current?.querySelector<HTMLButtonElement>('.tj-account-trigger')?.focus() } }
    document.addEventListener('pointerdown', onOutside)
    document.addEventListener('keydown', onEscape)
    return () => { document.removeEventListener('pointerdown', onOutside); document.removeEventListener('keydown', onEscape) }
  }, [open])

  return <div className={`account-selector tj-account-picker ${open ? 'is-open' : ''}`} ref={wrapper}>
    <Icon name="wallet" size={17}/><span className="tj-selector-copy">Account</span>
    <button className="tj-account-trigger" type="button" aria-label={`Trading account: ${current}`} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(value => !value)}><strong>{current}</strong><Icon name="chevron-down" size={16}/></button>
    {open && <div className="tj-account-menu" role="listbox" aria-label="Selecteer trading account">{choices.map(choice => <button key={choice.id} type="button" role="option" aria-selected={selectedId === choice.id} disabled={choice.disabled} onClick={() => { onSelect(choice.id); setOpen(false) }}><span className={`tj-account-menu-dot ${selectedId === choice.id ? 'chosen' : ''}`}/><span>{choice.label}</span>{selectedId === choice.id && <Icon name="check" size={15}/>}</button>)}{mixedCurrency && <div className="tj-account-menu-hint">Kies één account wanneer valuta verschillen.</div>}</div>}
  </div>
}
