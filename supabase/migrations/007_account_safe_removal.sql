-- v4.4.1: atomically move trades and remove an account without deleting journal entries.
-- Run ONCE in Supabase SQL Editor after 006 has been applied.
CREATE OR REPLACE FUNCTION public.move_trades_and_delete_account(p_source_id uuid, p_target_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  source_record public.trading_accounts%ROWTYPE;
  target_record public.trading_accounts%ROWTYPE;
  current_user_id uuid := (SELECT auth.uid());
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Je moet ingelogd zijn.';
  END IF;
  IF p_source_id IS NULL OR p_target_id IS NULL OR p_source_id = p_target_id THEN
    RAISE EXCEPTION 'Selecteer een ander doelaccount.';
  END IF;

  -- Lock both accounts for the duration of this transaction.
  PERFORM 1 FROM public.trading_accounts a
   WHERE a.id IN (p_source_id, p_target_id) AND a.user_id = current_user_id
   ORDER BY a.id FOR UPDATE;

  SELECT * INTO source_record FROM public.trading_accounts
   WHERE id = p_source_id AND user_id = current_user_id;
  SELECT * INTO target_record FROM public.trading_accounts
   WHERE id = p_target_id AND user_id = current_user_id;

  IF source_record.id IS NULL OR target_record.id IS NULL THEN
    RAISE EXCEPTION 'Een van de accounts bestaat niet of is niet van jou.';
  END IF;
  IF target_record.is_archived THEN
    RAISE EXCEPTION 'Het doelaccount is gearchiveerd.';
  END IF;
  IF source_record.currency <> target_record.currency THEN
    RAISE EXCEPTION 'Accounts moeten dezelfde valuta hebben. Er vindt geen valutaconversie plaats.';
  END IF;

  -- Trading data and screenshots remain attached to their original trade IDs.
  UPDATE public.trades SET account_id = p_target_id
   WHERE user_id = current_user_id AND account_id = p_source_id;

  IF source_record.is_default THEN
    UPDATE public.trading_accounts SET is_default = false, updated_at = now()
     WHERE id = p_source_id AND user_id = current_user_id;
    UPDATE public.trading_accounts SET is_default = true, updated_at = now()
     WHERE id = p_target_id AND user_id = current_user_id;
  END IF;

  DELETE FROM public.trading_accounts
   WHERE id = p_source_id AND user_id = current_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Account kon niet verwijderd worden.';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.move_trades_and_delete_account(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.move_trades_and_delete_account(uuid, uuid) TO authenticated;

-- Refresh the PostgREST schema cache so the new RPC is available.
NOTIFY pgrst, 'reload schema';
