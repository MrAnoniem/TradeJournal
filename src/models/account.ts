// Data model for a broker, prop, or demo account.
export type AccountType = 'personal' | 'demo' | 'prop'
export type AccountCurrency = 'EUR' | 'USD' | 'GBP' | 'CHF'
export type TradingAccount = {
  id: string; user_id: string; name: string; account_type: AccountType;
  broker: string | null; currency: AccountCurrency; starting_balance: number;
  is_default: boolean; is_archived: boolean; created_at: string; updated_at: string
}
export type AccountInput = Pick<TradingAccount, 'name' | 'account_type' | 'broker' | 'currency' | 'starting_balance'>
