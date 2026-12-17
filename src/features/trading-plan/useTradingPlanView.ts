// React-controller voor de categorieën en het regelvenster.

import { useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useTradingPlan } from '../../hooks/useTradingPlan'
import type { TradingPlanCategory, TradingPlanRule, TradingPlanRuleInput } from '../../models/tradingPlan'

export function useTradingPlanView(session: Session) {
  const { plan, rules, loading, error, completeness, addRule, editRule, toggleRule, deleteRule } = useTradingPlan(session)
  const [modalCategory, setModalCategory] = useState<TradingPlanCategory | null>(null)
  const [editing, setEditing] = useState<TradingPlanRule | null>(null)
  const openAdd = (category: TradingPlanCategory) => {
    setEditing(null);
    setModalCategory(category)
  }
  const openEdit = (rule: TradingPlanRule) => {
    setEditing(rule);
    setModalCategory(rule.category)
  }
  const save = (input: TradingPlanRuleInput) => editing ? editRule(editing.id, input) : addRule(input)

  return { plan, rules, loading, error, completeness, toggleRule, deleteRule, modalCategory, setModalCategory, editing, setEditing, openAdd, openEdit, save }
}
