// Trading accounts with safe deletion and optional trade transfer.
import { useState } from 'react'
import type { AccountCurrency, AccountInput, AccountType, TradingAccount } from '../../models/account'
import type { Trade } from '../../models/trade'
import { Icon } from '../../components/icons/Icon'
import './AccountsView.css'
import { useAccountsView } from './useAccountsView'

type Props = {
  accounts: TradingAccount[]
  trades: Trade[]
  onCreate: (value: AccountInput) => Promise<void>
  onUpdate: (id: string, value: Partial<TradingAccount>) => Promise<void>
  onSetDefault: (id: string) => Promise<void>
  onDelete: (id: string, targetId?: string) => Promise<void>
}

export function AccountsView({ accounts, trades, onCreate, onUpdate, onSetDefault, onDelete }: Props) {
  const { editing, setEditing, form, setForm, error, busy, open, submit } = useAccountsView(onCreate, onUpdate)
  const [deleting, setDeleting] = useState<TradingAccount | null>(null)
  const [targetId, setTargetId] = useState('')
  const [confirmText, setConfirmText] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [removing, setRemoving] = useState(false)
  const selectedTradeCount = deleting ? trades.filter(trade => trade.account_id === deleting.id).length : 0
  const transferTargets = deleting ? accounts.filter(account => account.id !== deleting.id && !account.is_archived && account.currency === deleting.currency) : []
  const hasAlternative = deleting ? accounts.some(account => account.id !== deleting.id && !account.is_archived) : false

  const openDelete = (account: TradingAccount) => {
    setDeleting(account)
    setTargetId('')
    setConfirmText('')
    setDeleteError('')
  }
  const submitDelete = async () => {
    if (!deleting) return
    if (confirmText.trim() !== deleting.name) { setDeleteError('Typ eerst de exacte accountnaam ter bevestiging.'); return }
    if (selectedTradeCount > 0 && !targetId) { setDeleteError('Kies eerst waar je trades naartoe moeten.'); return }
    setDeleteError('')
    setRemoving(true)
    try {
      await onDelete(deleting.id, selectedTradeCount > 0 ? targetId : undefined)
      setDeleting(null)
    } catch (reason) {
      setDeleteError(reason instanceof Error ? reason.message : 'Account verwijderen mislukt')
    } finally { setRemoving(false) }
  }

  return <>
    <div className="accounts-top"><div><p className="eyebrow">ACCOUNTBEHEER</p><h2>Trading Accounts</h2><p className="muted">Beheer je eigen brokers, demo- en prop-accounts.</p></div><button className="add-trade-button" type="button" onClick={() => open()}><Icon name="plus" size={17}/>Account toevoegen</button></div>
    <section className="account-grid">{accounts.map(account => {
      const tradeCount = trades.filter(trade => trade.account_id === account.id).length
      return <article className={`panel account-card tj-managed-account ${account.is_archived ? 'archived' : ''}`} key={account.id}>
        <div className="account-heading"><span className="tj-managed-account-icon"><Icon name="wallet" size={19}/></span><div className="tj-account-name"><strong>{account.name}</strong><small>{account.broker || (account.account_type === 'prop' ? 'Prop firm' : account.account_type === 'demo' ? 'Demo account' : 'Personal account')}</small></div>{account.is_default && <span className="account-chip">Standaard</span>}{account.is_archived && <span className="account-chip">Archief</span>}</div>
        <div className="account-amount">{new Intl.NumberFormat('nl-NL', { style: 'currency', currency: account.currency }).format(Number(account.starting_balance))}</div><small className="muted">Startkapitaal · {tradeCount} {tradeCount === 1 ? 'trade' : 'trades'} · {account.currency}</small>
        <div className="account-actions"><button className="edit-button" type="button" onClick={() => open(account)}><Icon name="edit" size={14}/> Bewerken</button>{!account.is_default && !account.is_archived && <button className="edit-button" type="button" onClick={() => onSetDefault(account.id).catch(reason => alert(reason.message))}>Standaard maken</button>}{(!account.is_default || account.is_archived) && <button className="edit-button" type="button" onClick={() => onUpdate(account.id, { is_archived: !account.is_archived }).catch(reason => alert(reason.message))}>{account.is_archived ? 'Herstellen' : 'Archiveren'}</button>}
        <button className="tj-account-delete" type="button" onClick={() => openDelete(account)}><Icon name="trash" size={14}/> Verwijderen</button></div>
      </article>
    })}</section>

    {editing && <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && setEditing(null)}><section className="modal account-modal" role="dialog" aria-modal="true" aria-label="Account bewerken"><div className="modal-header"><h2>{editing === 'new' ? 'Account toevoegen' : 'Account bewerken'}</h2><button className="close-button" onClick={() => setEditing(null)} aria-label="Sluiten">×</button></div><form onSubmit={submit}><div className="form-grid"><label>Accountnaam<input required maxLength={100} value={form.name} onChange={event => setForm(value => ({ ...value, name: event.target.value }))}/></label><label>Type<select value={form.account_type} onChange={event => setForm(value => ({ ...value, account_type: event.target.value as AccountType }))}><option value="personal">Personal</option><option value="demo">Demo</option><option value="prop">Prop Firm</option></select></label><label>Broker<input value={form.broker ?? ''} onChange={event => setForm(value => ({ ...value, broker: event.target.value || null }))}/></label><label>Valuta<select value={form.currency} onChange={event => setForm(value => ({ ...value, currency: event.target.value as AccountCurrency }))}>{['EUR', 'USD', 'GBP', 'CHF'].map(currency => <option key={currency}>{currency}</option>)}</select></label><label>Startkapitaal<input type="number" step="any" required value={form.starting_balance} onChange={event => setForm(value => ({ ...value, starting_balance: Number(event.target.value) }))}/></label></div>{error && <p className="negative">{error}</p>}<div className="modal-actions"><button type="button" className="cancel-button" onClick={() => setEditing(null)}>Annuleren</button><button type="submit" className="add-trade-button" disabled={busy}>{busy ? 'Opslaan...' : 'Opslaan'}</button></div></form></section></div>}

    {deleting && <div className="modal-backdrop" onMouseDown={event => !removing && event.target === event.currentTarget && setDeleting(null)}><section className="modal account-modal tj-account-delete-modal" role="dialog" aria-modal="true" aria-labelledby="tj-delete-title"><div className="modal-header"><div><p className="eyebrow">VEILIG ACCOUNTBEHEER</p><h2 id="tj-delete-title">{deleting.name} verwijderen?</h2></div><button type="button" className="close-button" disabled={removing} onClick={() => setDeleting(null)} aria-label="Sluiten">×</button></div>
      {!hasAlternative ? <div className="tj-delete-warning"><Icon name="wallet" size={21}/><p>Dit is je laatste actieve account. Maak eerst een ander account aan voordat je dit account verwijdert.</p></div> : selectedTradeCount ? <><div className="tj-delete-warning"><Icon name="trades" size={21}/><p><strong>{selectedTradeCount} {selectedTradeCount === 1 ? 'trade' : 'trades'}</strong> gekoppeld. De trades blijven behouden als je ze eerst veilig naar een ander account laat verplaatsen.</p></div><label className="tj-delete-label">Verplaats trades naar<select value={targetId} onChange={event => setTargetId(event.target.value)}><option value="">Kies doelaccount</option>{transferTargets.map(account => <option key={account.id} value={account.id}>{account.name} · {account.currency}</option>)}</select></label>{!transferTargets.length && <p className="negative tj-delete-help">Maak eerst een actief account aan met dezelfde valuta ({deleting.currency}).</p>}<p className="tj-delete-help">Trades worden in één database-transactie verplaatst. Datums, notities en screenshots blijven behouden. Er vindt geen valutaconversie plaats.</p></> : <div className="tj-delete-warning"><Icon name="check" size={21}/><p>Dit account bevat geen trades en kan veilig worden verwijderd. Andere accounts worden niet gewijzigd{deleting.is_default ? ', behalve dat een ander account standaard wordt' : ''}.</p></div>}
      {hasAlternative && <label className="tj-delete-label">Typ <strong>{deleting.name}</strong> ter bevestiging<input autoComplete="off" value={confirmText} onChange={event => setConfirmText(event.target.value)} placeholder="Exacte accountnaam"/></label>}
      {deleteError && <p className="negative" role="alert">{deleteError}</p>}
      <div className="modal-actions"><button type="button" className="cancel-button" disabled={removing} onClick={() => setDeleting(null)}>Annuleren</button><button type="button" className="tj-delete-confirm" disabled={removing || !hasAlternative || (selectedTradeCount > 0 && !targetId) || confirmText.trim() !== deleting.name} onClick={submitDelete}><Icon name="trash" size={15}/>{removing ? 'Verwijderen...' : selectedTradeCount ? 'Verplaatsen & verwijderen' : 'Account verwijderen'}</button></div>
    </section></div>}
  </>
}
