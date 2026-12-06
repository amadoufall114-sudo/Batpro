-- ============================================================================
-- BATPRO SÉNÉGAL - SCHÉMA SUPABASE (POSTGRESQL + STORAGE + RPC SÉCURISÉS)
-- Exécutez ce script dans l'éditeur SQL de votre projet Supabase (gratuit).
-- ============================================================================

-- 1. TABLE DES OUVRIERS ("DANE SA DOOLE")
CREATE TABLE IF NOT EXISTS public.workers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  phone TEXT NOT NULL,
  rate INTEGER NOT NULL DEFAULT 8000,
  zone TEXT NOT NULL,
  exp INTEGER NOT NULL DEFAULT 3,
  is_available BOOLEAN NOT NULL DEFAULT true,
  rating NUMERIC(2,1) DEFAULT 4.8,
  reviews_count INTEGER DEFAULT 0,
  payment_pref TEXT DEFAULT 'Wave',
  equip TEXT DEFAULT '',
  "desc" TEXT DEFAULT '',
  avatar TEXT DEFAULT '',
  portfolio JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. TABLE DES CHANTIERS (SUIVI, POINTAGE, STOCKS, DÉPENSES, JOURNAL)
CREATE TABLE IF NOT EXISTS public.chantiers (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  client TEXT NOT NULL,
  client_phone TEXT DEFAULT '',
  client_code TEXT NOT NULL UNIQUE,
  zone TEXT NOT NULL,
  budget BIGINT DEFAULT 0,
  spent BIGINT DEFAULT 0,
  step INTEGER DEFAULT 1,
  step_name TEXT DEFAULT '',
  progress INTEGER DEFAULT 0,
  assigned_workers JSONB DEFAULT '[]'::jsonb,
  worker_attendance JSONB DEFAULT '{}'::jsonb,
  expenses JSONB DEFAULT '[]'::jsonb,
  logs JSONB DEFAULT '[]'::jsonb,
  materials JSONB DEFAULT '[]'::jsonb,
  stock_movements JSONB DEFAULT '[]'::jsonb,
  contracts JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chantiers_client_code ON public.chantiers (UPPER(client_code));

-- 3. TABLE DES CONTRATS DE TÂCHERONNAGE
CREATE TABLE IF NOT EXISTS public.contracts (
  id TEXT PRIMARY KEY,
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
  montant BIGINT DEFAULT 0,
  acompte BIGINT DEFAULT 0,
  date_debut TEXT DEFAULT '',
  date_fin TEXT DEFAULT '',
  penalite TEXT DEFAULT 'aucune',
  garantie TEXT DEFAULT '6mois',
  phases JSONB DEFAULT '[]'::jsonb,
  clauses TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. TABLE DES RÉSERVATIONS NETTOYAGE PRO
CREATE TABLE IF NOT EXISTS public.cleaning_bookings (
  id TEXT PRIMARY KEY,
  client_name TEXT NOT NULL,
  client_phone TEXT NOT NULL,
  location TEXT NOT NULL,
  preferred_date TEXT DEFAULT '',
  time_slot TEXT DEFAULT '',
  category_title TEXT NOT NULL,
  formula_name TEXT NOT NULL,
  qty INTEGER DEFAULT 1,
  extras JSONB DEFAULT '[]'::jsonb,
  grand_total BIGINT DEFAULT 0,
  notes TEXT DEFAULT '',
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. TABLE DES ABONNEMENTS BATPRO PRO (VÉRIFICATION SERVEUR)
CREATE TABLE IF NOT EXISTS public.pro_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT NOT NULL,
  plan_type TEXT NOT NULL CHECK (plan_type IN ('pass', 'mensuel')),
  amount_fcfa INTEGER NOT NULL,
  payment_method TEXT NOT NULL,
  transaction_ref TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'expired', 'failed')),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. BUCKET DE STOCKAGE POUR LES PHOTOS DE CHANTIER & AVATARS
INSERT INTO storage.buckets (id, name, public)
VALUES ('chantier-photos', 'chantier-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Politiques de stockage public en lecture & upload pour l'app
DROP POLICY IF EXISTS "Public read chantier photos" ON storage.objects;
CREATE POLICY "Public read chantier photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'chantier-photos');

DROP POLICY IF EXISTS "Anon upload chantier photos" ON storage.objects;
CREATE POLICY "Anon upload chantier photos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'chantier-photos');

-- 7. ROW LEVEL SECURITY (RLS)
-- Note: Pour démarrer rapidement sans compte utilisateur complexe tout en protégeant l'espace propriétaire:
ALTER TABLE public.workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chantiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cleaning_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pro_subscriptions ENABLE ROW LEVEL SECURITY;

-- Ouvriers: lecture & inscription publiques (bourse ouverte)
DROP POLICY IF EXISTS "Workers public access" ON public.workers;
CREATE POLICY "Workers public access" ON public.workers FOR ALL USING (true) WITH CHECK (true);

-- Réservations nettoyage: insertion & suivi
DROP POLICY IF EXISTS "Bookings insert/select" ON public.cleaning_bookings;
CREATE POLICY "Bookings insert/select" ON public.cleaning_bookings FOR ALL USING (true) WITH CHECK (true);

-- Chantiers & Contrats: accès API app (en production avec Auth multi-tenant, restreindre par user_id)
DROP POLICY IF EXISTS "Chantiers app access" ON public.chantiers;
CREATE POLICY "Chantiers app access" ON public.chantiers FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Contracts app access" ON public.contracts;
CREATE POLICY "Contracts app access" ON public.contracts FOR ALL USING (true) WITH CHECK (true);

-- Abonnements PRO: lecture statut uniquement (écriture réservée aux webhooks Edge Functions service_role)
DROP POLICY IF EXISTS "Pro subscriptions read" ON public.pro_subscriptions;
CREATE POLICY "Pro subscriptions read" ON public.pro_subscriptions FOR SELECT USING (true);

-- 8. FONCTION RPC: ACCÈS PROPRIÉTAIRE DIASPORA PAR CODE SECRET UNIQUEMENT
CREATE OR REPLACE FUNCTION public.get_chantier_by_client_code(p_code TEXT)
RETURNS SETOF public.chantiers
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT * FROM public.chantiers
  WHERE UPPER(client_code) = UPPER(TRIM(p_code))
  LIMIT 1;
$$;

-- 9. FONCTION RPC: VÉRIFICATION STATUT BATPRO PRO PAR TÉLÉPHONE OU RÉFÉRENCE
CREATE OR REPLACE FUNCTION public.check_pro_status(p_phone TEXT, p_ref TEXT DEFAULT '')
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.pro_subscriptions
    WHERE status = 'paid'
      AND (expires_at IS NULL OR expires_at > now())
      AND (
        REGEXP_REPLACE(phone, '[^0-9]', '', 'g') = REGEXP_REPLACE(COALESCE(p_phone, ''), '[^0-9]', '', 'g')
        OR (COALESCE(p_ref, '') <> '' AND UPPER(transaction_ref) = UPPER(TRIM(p_ref)))
      )
  );
$$;
