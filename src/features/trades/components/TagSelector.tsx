// Compact, accessible tag chips for trade editing.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../../../components/icons/Icon'
import type { TradeTag } from '../../../models/tag'

type Props = {
  tags: TradeTag[]
  value: string[]
  onChange: (ids: string[]) => void
  onAdd: (name: string, color: string) => Promise<TradeTag>
  onDelete: (id: string) => Promise<void>
}

export function TagSelector({ tags, value, onChange, onAdd, onDelete }: Props) {
  const [name, setName] = useState('')
  const [color, setColor] = useState('#6d7cff')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [pendingTag, setPendingTag] = useState<TradeTag | null>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const deleteRef = useRef<HTMLButtonElement>(null)

  // Focus the in-app confirmation and restore focus after closing it.
  useEffect(() => {
    if (!pendingTag) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    cancelRef.current?.focus()
    return () => { if (previous?.isConnected) previous.focus() }
  }, [pendingTag])

  const cancelDelete = () => {
    if (deletingId) return
    setPendingTag(null)
    setError('')
  }

  const onDialogKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape' && !deletingId) {
      event.stopPropagation()
      cancelDelete()
    }
    if (event.key !== 'Tab') return
    const controls = [cancelRef.current, deleteRef.current].filter((button): button is HTMLButtonElement => Boolean(button && !button.disabled))
    if (!controls.length) return
    const index = controls.indexOf(document.activeElement as HTMLButtonElement)
    if (event.shiftKey && index <= 0) {
      event.preventDefault()
      controls[controls.length - 1].focus()
    } else if (!event.shiftKey && index === controls.length - 1) {
      event.preventDefault()
      controls[0].focus()
    }
  }

  const add = async () => {
    if (!name.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      const tag = await onAdd(name.trim(), color)
      onChange([...new Set([...value, tag.id])])
      setName('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Tag toevoegen mislukt')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!pendingTag || deletingId) return
    const tag = pendingTag
    setDeletingId(tag.id)
    setError('')
    try {
      await onDelete(tag.id)
      onChange(value.filter(id => id !== tag.id))
      setPendingTag(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Tag verwijderen mislukt')
    } finally {
      setDeletingId(null)
    }
  }

  return <section className="tag-selector tj-tag-editor" aria-label="Tags voor deze trade">
    <div className="tj-tag-editor-header"><label>Tags</label><span>{value.length} geselecteerd</span></div>
    <div className="tj-tag-list">
      {tags.length ? tags.map(tag => {
        const selected = value.includes(tag.id)
        const style = { '--tag-color': tag.color } as CSSProperties
        return <div className={`tj-tag-item ${selected ? 'is-selected' : ''}`} key={tag.id} style={style}>
          <button type="button" className="tj-tag-chip" aria-pressed={selected} title={selected ? `${tag.name} deselecteren` : `${tag.name} selecteren`} onClick={() => onChange(selected ? value.filter(id => id !== tag.id) : [...value, tag.id])}>
            <span className="tj-tag-indicator" aria-hidden="true">{selected ? <Icon name="check" size={12}/> : null}</span>
            <span>{tag.name}</span>
          </button>
          <button type="button" className="tj-tag-remove" aria-label={`Tag ${tag.name} definitief verwijderen`} title="Tag bij alle trades verwijderen" disabled={deletingId !== null} onClick={() => { setError(''); setPendingTag(tag) }}><Icon name="close" size={13}/></button>
        </div>
      }) : <span className="tj-tag-empty">Nog geen tags. Voeg er hieronder een toe.</span>}
    </div>
    <div className="tj-tag-create-label">Nieuwe tag</div>
    <div className="tag-create tj-tag-create">
      <input aria-label="Naam van nieuwe tag" placeholder="Bijv. London session, A+ setup..." value={name} onChange={event => setName(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void add() } }} maxLength={60}/>
      <label className="tj-tag-color" title="Kleur kiezen"><input aria-label="Tagkleur" type="color" value={color} onChange={event => setColor(event.target.value)}/></label>
      <button type="button" className="tj-tag-add" disabled={busy || !name.trim()} onClick={() => void add()}><Icon name="plus" size={15}/><span>{busy ? 'Toevoegen...' : 'Toevoegen'}</span></button>
    </div>
    {error && !pendingTag && <p className="tj-tag-error" role="alert">{error}</p>}
    {pendingTag && createPortal(
      <div className="tj-tag-confirm-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) cancelDelete() }}>
        <section className="tj-tag-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="tj-tag-confirm-title" aria-describedby="tj-tag-confirm-description" onKeyDown={onDialogKeyDown}>
          <div className="tj-tag-confirm-icon" aria-hidden="true"><Icon name="trash" size={21}/></div>
          <div className="tj-tag-confirm-text">
            <p className="eyebrow">TAGS BEHEREN</p>
            <h2 id="tj-tag-confirm-title">Tag verwijderen?</h2>
            <p id="tj-tag-confirm-description">Weet je zeker dat je <strong>“{pendingTag.name}”</strong> definitief wilt verwijderen? Deze tag wordt ook bij alle andere trades weggehaald. Je trades zelf blijven bestaan.</p>
          </div>
          {error && <p className="tj-tag-confirm-error" role="alert">{error}</p>}
          <div className="tj-tag-confirm-actions">
            <button type="button" className="cancel-button" ref={cancelRef} onClick={cancelDelete} disabled={Boolean(deletingId)}>Annuleren</button>
            <button type="button" className="tj-tag-confirm-delete" ref={deleteRef} onClick={() => void remove()} disabled={Boolean(deletingId)}><Icon name="trash" size={15}/>{deletingId ? 'Verwijderen...' : 'Tag verwijderen'}</button>
          </div>
        </section>
      </div>, document.body
    )}
  </section>
}
