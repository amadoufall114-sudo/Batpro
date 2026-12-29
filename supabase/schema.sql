-- ============================================================================
-- BATPRO SÉNÉGAL - SCHÉMA SUPABASE SÉCURISÉ (POSTGRESQL + RLS STRICT + RPC)
-- Exécutez ce script dans l'éditeur SQL de votre projet Supabase.
-- ============================================================================

-- 1. TABLE DES OUVRIERS ("DANE SA DOOLE")
CREATE TABLE IF NOT EXISTS public.workers (
  id TEXT PRIMARY KEY,
  owner_id UUID REFERENCES auth.users(id) DEFAULT auth.uid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 100),
  role TEXT NOT NULL,
  phone TEXT NOT NULL CHECK (char_length(trim(phone)) BETWEEN 7 AND 25),
  rate INTEGER NOT NULL DEFAULT 8000 CHECK (rate >= 0 AND rate <= 500000),
  zone TEXT NOT NULL,
  exp INTEGER NOT NULL DEFAULT 0 CHECK (exp >= 0 AND exp <= 70),
  is_available BOOLEAN NOT NULL DEFAULT true,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  payment_pref TEXT DEFAULT 'Wave',
  equip TEXT DEFAULT '',
  "desc" TEXT DEFAULT '',
  avatar TEXT DEFAULT '',
  portfolio JSONB DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'hidden')),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Colonnes additionnelles si mise à jour d'une base existante
ALTER TABLE public.workers ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES auth.users(id) DEFAULT auth.uid();
ALTER TABLE public.workers ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.workers ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';

-- 2. TABLE DES CHANTIERS (PRIVÉE PAR COMPTE CHEF DE CHANTIER)
CREATE TABLE IF NOT EXISTS public.chantiers (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) DEFAULT auth.uid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 120),
  client TEXT NOT NULL,
  client_phone TEXT DEFAULT '',
  client_code TEXT NOT NULL UNIQUE CHECK (char_length(trim(client_code)) >= 8),
  zone TEXT NOT NULL,
  budget BIGINT DEFAULT 0 CHECK (budget >= 0),
  spent BIGINT DEFAULT 0 CHECK (spent >= 0),
  step INTEGER DEFAULT 1 CHECK (step BETWEEN 1 AND 5),
  step_name TEXT DEFAULT '',
  progress INTEGER DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  assigned_workers JSONB DEFAULT '[]'::jsonb,
  worker_attendance JSONB DEFAULT '{}'::jsonb,
  expenses JSONB DEFAULT '[]'::jsonb,
  logs JSONB DEFAULT '[]'::jsonb,
  materials JSONB DEFAULT '[]'::jsonb,
  stock_movements JSONB DEFAULT '[]'::jsonb,
  contracts JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.chantiers ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES auth.users(id) DEFAULT auth.uid();
CREATE INDEX IF NOT EXISTS idx_chantiers_owner_id ON public.chantiers (owner_id);
CREATE INDEX IF NOT EXISTS idx_chantiers_client_code ON public.chantiers (UPPER(client_code));

-- 3. TABLE DES CONTRATS DE TÂCHERONNAGE (PRIVÉE PAR COMPTE)
CREATE TABLE IF NOT EXISTS public.contracts (
  id TEXT PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) DEFAULT auth.uid(),
  ref TEXT NOT NULL,
  type TEXT NOT NULL,
  type_label TEXT NOT NULL,
  date_created TEXT NOT NULL,
  chantier_id TEXT DEFAULT '',
  chantier_title TEXT DEFAULT '',
  objet TEXT NOT NULL,
  party1_name TEXT NOT NULL,
  party1_tel TEXT DEFAULT '',
  party2_name TEXT NOT NULL,
  party2_tel TEXT DEFAULT '',
  party2_zone TEXT DEFAULT '',
  montant BIGINT DEFAULT 0 CHECK (montant >= 0),
  acompte BIGINT DEFAULT 0 CHECK (acompte >= 0),
  date_debut TEXT DEFAULT '',
  date_fin TEXT DEFAULT '',
  penalite TEXT DEFAULT 'aucune',
  garantie TEXT DEFAULT '6mois',
  phases JSONB DEFAULT '[]'::jsonb,
  clauses TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES auth.users(id) DEFAULT auth.uid();
CREATE INDEX IF NOT EXISTS idx_contracts_owner_id ON public.contracts (owner_id);

-- 4. TABLE DES ABONNEMENTS BATPRO PRO (AUCUN ACCÈS DIRECT ANON)
CREATE TABLE IF NOT EXISTS public.pro_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT NOT NULL,
  plan_type TEXT NOT NULL CHECK (plan_type IN ('pass', 'mensuel')),
  amount_fcfa INTEGER NOT NULL CHECK (amount_fcfa > 0),
  payment_method TEXT NOT NULL,
  transaction_ref TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'expired', 'failed')),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. BUCKET STORAGE SÉCURISÉ POUR PHOTOS DE CHANTIER & AVATARS
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'chantier-photos',
  'chantier-photos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "Public read chantier photos" ON storage.objects;
CREATE POLICY "Public read chantier photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'chantier-photos');

DROP POLICY IF EXISTS "Anon upload chantier photos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload chantier photos" ON storage.objects;
CREATE POLICY "Authenticated upload chantier photos"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'chantier-photos' AND owner = auth.uid());

DROP POLICY IF EXISTS "Owner delete chantier photos" ON storage.objects;
CREATE POLICY "Owner delete chantier photos"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'chantier-photos' AND owner = auth.uid());

-- 6. ROW LEVEL SECURITY (RLS) STRICTE SUR TOUTES LES TABLES
ALTER TABLE public.workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chantiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pro_subscriptions ENABLE ROW LEVEL SECURITY;

-- Suppression des anciennes politiques permissives
DROP POLICY IF EXISTS "Workers public access" ON public.workers;
DROP POLICY IF EXISTS "Chantiers app access" ON public.chantiers;
DROP POLICY IF EXISTS "Contracts app access" ON public.contracts;
DROP POLICY IF EXISTS "Pro subscriptions read" ON public.pro_subscriptions;

-- WORKERS :
-- Lecture publique uniquement des fiches actives
CREATE POLICY "Workers public read active"
  ON public.workers FOR SELECT
  USING (status = 'active');

-- Inscription : autorisée pour créer sa fiche, jamais auto-vérifiée (is_verified = false obligatoire)
CREATE POLICY "Workers insert own or public unverified"
  ON public.workers FOR INSERT
  WITH CHECK (
    is_verified = false
    AND status = 'active'
    AND (owner_id IS NULL OR owner_id = auth.uid())
  );

-- Modification / Suppression : strictement réservée au propriétaire authentifié de la fiche
CREATE POLICY "Workers update own"
  ON public.workers FOR UPDATE
  TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid() AND is_verified = false);

CREATE POLICY "Workers delete own"
  ON public.workers FOR DELETE
  TO authenticated
  USING (owner_id = auth.uid());

-- CHANTIERS : strictement privés par utilisateur authentifié (owner_id = auth.uid())
CREATE POLICY "Chantiers select own"
  ON public.chantiers FOR SELECT
  TO authenticated
  USING (owner_id = auth.uid());

CREATE POLICY "Chantiers insert own"
  ON public.chantiers FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Chantiers update own"
  ON public.chantiers FOR UPDATE
  TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Chantiers delete own"
  ON public.chantiers FOR DELETE
  TO authenticated
  USING (owner_id = auth.uid());

-- CONTRATS : strictement privés par utilisateur authentifié (owner_id = auth.uid())
CREATE POLICY "Contracts select own"
  ON public.contracts FOR SELECT
  TO authenticated
  USING (owner_id = auth.uid());

CREATE POLICY "Contracts insert own"
  ON public.contracts FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Contracts update own"
  ON public.contracts FOR UPDATE
  TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Contracts delete own"
  ON public.contracts FOR DELETE
  TO authenticated
  USING (owner_id = auth.uid());

-- PRO_SUBSCRIPTIONS : aucune politique SELECT/INSERT/UPDATE publique !
-- Tout passe par l'Edge Function (service_role) et la fonction RPC booléenne ci-dessous.

-- 7. FONCTION RPC SÉCURISÉE : PORTAIL PROPRIÉTAIRE (PROJECTION MINIMALE)
-- Ne retourne jamais les données privées d'autres comptes ni les pointages internes.
CREATE OR REPLACE FUNCTION public.get_chantier_by_client_code(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean TEXT := UPPER(TRIM(COALESCE(p_code, '')));
  v_row public.chantiers%ROWTYPE;
BEGIN
  IF char_length(v_clean) < 8 THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_row
  FROM public.chantiers
  WHERE UPPER(client_code) = v_clean
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'title', v_row.title,
    'client', v_row.client,
    'zone', v_row.zone,
    'budget', v_row.budget,
    'spent', v_row.spent,
    'step', v_row.step,
    'step_name', v_row.step_name,
    'progress', v_row.progress,
    'logs', v_row.logs,
    'materials', v_row.materials,
    'updated_at', v_row.updated_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_chantier_by_client_code(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_chantier_by_client_code(TEXT) TO anon, authenticated;

-- 8. FONCTION RPC SÉCURISÉE : VÉRIFICATION STATUT BATPRO PRO (BOOLÉEN UNIQUEMENT)
CREATE OR REPLACE FUNCTION public.check_pro_status(p_phone TEXT, p_ref TEXT DEFAULT '')
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.pro_subscriptions
    WHERE status = 'paid'
      AND (expires_at IS NULL OR expires_at > now())
      AND (
        (char_length(REGEXP_REPLACE(COALESCE(p_phone, ''), '[^0-9]', '', 'g')) >= 7
          AND REGEXP_REPLACE(phone, '[^0-9]', '', 'g') = REGEXP_REPLACE(COALESCE(p_phone, ''), '[^0-9]', '', 'g'))
        OR (char_length(TRIM(COALESCE(p_ref, ''))) >= 6
          AND UPPER(transaction_ref) = UPPER(TRIM(p_ref)))
      )
  );
$$;

REVOKE ALL ON FUNCTION public.check_pro_status(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_pro_status(TEXT, TEXT) TO anon, authenticated;
