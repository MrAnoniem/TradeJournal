// Beheert invoer en opslaan van een tradingplanregel.

import { useEffect, useState, type FormEvent } from 'react'
import type { TradingPlanCategory, TradingPlanRule, TradingPlanRuleInput } from '../../../models/tradingPlan'

export function useRuleModal(category: TradingPlanCategory, rule: TradingPlanRule | null, onClose: () => void, onSave: (input: TradingPlanRuleInput) => Promise<void>) {
  const [title, setTitle] = useState(''), [description, setDescription] = useState(''), [enabled, setEnabled] = useState(true), [saving, setSaving] = useState(false), [error, setError] = useState('')
  useEffect(() => {
    setTitle(rule?.title ?? '');
    setDescription(rule?.description ?? '');
    setEnabled(rule?.enabled ?? true)
  }, [rule])
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError('');
    try {
      await onSave({ category, title: title.trim(), description: description.trim(), enabled });
      onClose()
    } catch { setError('Opslaan mislukt. Probeer het opnieuw.') } finally { setSaving(false) }
  }
  return { title, setTitle, description, setDescription, enabled, setEnabled, saving, error, submit }
}
