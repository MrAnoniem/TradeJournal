// Service layer: preserves the existing API while using the DAL.

export {
  fetchActiveTradingPlan,
  createDefaultTradingPlan,
  fetchTradingPlanRules,
  createTradingPlanRule,
  updateTradingPlanRule,
  setTradingPlanRuleEnabled,
  removeTradingPlanRule,
} from '../dal/tradingPlanRepository'
