-- v4.3: Run once in Supabase SQL Editor; preserve existing trades.
BEGIN;
CREATE TABLE IF NOT EXISTS public.trading_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 100),
  account_type text NOT NULL DEFAULT 'personal' CHECK (account_type IN ('personal','demo','prop')),
  broker text,
  currency text NOT NULL DEFAULT 'EUR' CHECK (currency IN ('EUR','USD','GBP','CHF')),
  starting_balance numeric NOT NULL DEFAULT 0,
  is_default boolean NOT NULL DEFAULT false,
  is_archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT trading_accounts_owner_id_key UNIQUE (user_id,id)
);
CREATE UNIQUE INDEX IF NOT EXISTS trading_accounts_one_default_idx ON public.trading_accounts(user_id) WHERE is_default;
CREATE INDEX IF NOT EXISTS trading_accounts_owner_idx ON public.trading_accounts(user_id);
ALTER TABLE public.trading_accounts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Account owner select" ON public.trading_accounts;
DROP POLICY IF EXISTS "Account owner insert" ON public.trading_accounts;
DROP POLICY IF EXISTS "Account owner update" ON public.trading_accounts;
DROP POLICY IF EXISTS "Account owner delete" ON public.trading_accounts;
CREATE POLICY "Account owner select" ON public.trading_accounts FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Account owner insert" ON public.trading_accounts FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Account owner update" ON public.trading_accounts FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Account owner delete" ON public.trading_accounts FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

-- Create a Personal account for users without trades too.
INSERT INTO public.trading_accounts (user_id,name,is_default)
SELECT u.id, 'Personal', true FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.trading_accounts a WHERE a.user_id=u.id);

ALTER TABLE public.trades ADD COLUMN IF NOT EXISTS account_id uuid;
ALTER TABLE public.trades ADD COLUMN IF NOT EXISTS import_fingerprint text;
ALTER TABLE public.trades ADD COLUMN IF NOT EXISTS import_source text NOT NULL DEFAULT 'manual';
ALTER TABLE public.trades ADD COLUMN IF NOT EXISTS external_trade_id text;
UPDATE public.trades t SET account_id = a.id
FROM public.trading_accounts a WHERE a.user_id=t.user_id AND a.is_default AND t.account_id IS NULL;
ALTER TABLE public.trades ALTER COLUMN account_id SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS trades_user_id_pair_idx ON public.trades(user_id,id);
DO $$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conname='trades_owner_account_fk') THEN
    ALTER TABLE public.trades ADD CONSTRAINT trades_owner_account_fk
    FOREIGN KEY(user_id,account_id) REFERENCES public.trading_accounts(user_id,id);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS trades_account_date_idx ON public.trades(user_id,account_id,trade_date DESC);
CREATE UNIQUE INDEX IF NOT EXISTS trades_csv_deduplicate_idx ON public.trades(user_id,account_id,import_fingerprint) WHERE import_fingerprint IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.trade_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
  color text NOT NULL DEFAULT '#6d7cff' CHECK (color ~ '^#[0-9a-fA-F]{6}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT trade_tags_owner_id_key UNIQUE (user_id,id)
);
CREATE UNIQUE INDEX IF NOT EXISTS trade_tags_user_name_idx ON public.trade_tags(user_id, lower(name));
ALTER TABLE public.trade_tags ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Tag owner select" ON public.trade_tags;
DROP POLICY IF EXISTS "Tag owner insert" ON public.trade_tags;
DROP POLICY IF EXISTS "Tag owner update" ON public.trade_tags;
DROP POLICY IF EXISTS "Tag owner delete" ON public.trade_tags;
CREATE POLICY "Tag owner select" ON public.trade_tags FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Tag owner insert" ON public.trade_tags FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Tag owner update" ON public.trade_tags FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Tag owner delete" ON public.trade_tags FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE TABLE IF NOT EXISTS public.trade_tag_links (
  user_id uuid NOT NULL,
  trade_id uuid NOT NULL,
  tag_id uuid NOT NULL,
  PRIMARY KEY(trade_id,tag_id),
  CONSTRAINT trade_tag_links_trade_fk FOREIGN KEY(user_id,trade_id) REFERENCES public.trades(user_id,id) ON DELETE CASCADE,
  CONSTRAINT trade_tag_links_tag_fk FOREIGN KEY(user_id,tag_id) REFERENCES public.trade_tags(user_id,id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS trade_tag_links_owner_idx ON public.trade_tag_links(user_id);
ALTER TABLE public.trade_tag_links ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Tag link owner select" ON public.trade_tag_links;
DROP POLICY IF EXISTS "Tag link owner insert" ON public.trade_tag_links;
DROP POLICY IF EXISTS "Tag link owner delete" ON public.trade_tag_links;
CREATE POLICY "Tag link owner select" ON public.trade_tag_links FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Tag link owner insert" ON public.trade_tag_links FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Tag link owner delete" ON public.trade_tag_links FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

-- Backward compatibility: v4.2 still inserts trades without account_id.
-- Assign the user's default account before checking the NOT NULL constraint.
CREATE OR REPLACE FUNCTION public.assign_default_account_to_trade()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  default_account_id uuid;
BEGIN
  IF NEW.account_id IS NULL THEN
    -- Prevent authenticated callers from requesting an account for another user.
    IF auth.uid() IS NOT NULL AND NEW.user_id IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'Cannot assign an account to another user';
    END IF;

    SELECT account.id
      INTO default_account_id
      FROM public.trading_accounts AS account
     WHERE account.user_id = NEW.user_id AND account.is_default = true
     LIMIT 1;

    -- Existing v4.2 clients can also create a trade for newly registered users.
    IF default_account_id IS NULL THEN
      INSERT INTO public.trading_accounts (user_id, name, is_default)
      VALUES (NEW.user_id, 'Personal', true)
      RETURNING id INTO default_account_id;
    END IF;

    NEW.account_id := default_account_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS assign_default_account_to_trade ON public.trades;
CREATE TRIGGER assign_default_account_to_trade
BEFORE INSERT ON public.trades
FOR EACH ROW
EXECUTE FUNCTION public.assign_default_account_to_trade();

COMMIT;
