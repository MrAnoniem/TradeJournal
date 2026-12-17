// Formulier voor het toevoegen of bewerken van een tradingregel.

import type { TradingPlanCategory, TradingPlanRule, TradingPlanRuleInput } from '../../../models/tradingPlan'
import { useRuleModal } from './useRuleModal'

const labels: Record<TradingPlanCategory, string> = { bias: 'Bias', poi: 'POI', entry: 'Entry', exit: 'Exit' }

export function RuleModal({ category, rule, onClose, onSave }: { category: TradingPlanCategory; rule: TradingPlanRule | null; onClose: () => void; onSave: (input: TradingPlanRuleInput) => Promise<void> }) {
  const { title, setTitle, description, setDescription, enabled, setEnabled, saving, error, submit } = useRuleModal(category, rule, onClose, onSave)
  return <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}><form className="modal rule-modal" onSubmit={submit}><div className="modal-header"><div><p className="eyebrow">{labels[category].toUpperCase()} PLAN</p><h2>{rule ? 'Regel bewerken' : 'Nieuwe regel'}</h2></div><button type="button" className="close-button" onClick={onClose}>×</button></div><label>Titel</label><input autoFocus value={title} onChange={e => setTitle(e.target.value)} placeholder="Bijv. Alleen traden met duidelijke HTF bias" /><label>Toelichting <span className="optional">optioneel</span></label><textarea rows={4} value={description} onChange={e => setDescription(e.target.value)} placeholder="Beschrijf wanneer deze regel wel of niet geldt..." /><label className="toggle-row"><input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} /><span><strong>Regel actief</strong><small>Actieve regels tellen mee voor je tradingplan.</small></span></label>{error && <div className="error-banner compact">{error}</div>}<div className="modal-actions"><button type="button" className="cancel-button" onClick={onClose}>Annuleren</button><button className="add-trade-button" disabled={saving || !title.trim()}>{saving ? 'Opslaan...' : 'Regel opslaan'}</button></div></form></div>
}
