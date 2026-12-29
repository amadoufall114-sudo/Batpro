# 🇸🇳 Batpro Sénégal — Gestion de Chantiers & Artisans BTP

**Batpro** est une application web PWA de mise en relation directe avec les artisans du BTP (« Dane sa Doole »), de gestion de chantiers (pointage, paie ouvrière, stocks matériaux, journal photo), de suivi client à distance et de génération de devis & contrats.

---

## 🗂️ Architecture du Projet

```text
Batpro/
├── index.html                        # Interface épurée (4 espaces) & Modales sécurisées
├── manifest.json                     # Manifeste PWA autonome
├── sw.js                             # Service Worker (Offline-first)
├── css/
│   └── styles.css                    # Design clair haute lisibilité & impression PDF A4
├── assets/
│   ├── icon.svg, icon-192.png, icon-512.png
│   └── workers/w1.jpg ... w8.jpg     # Portraits locaux artisans
├── js/
│   ├── cloud-config.js               # Configuration publique Supabase & paiements (production)
│   ├── config.js                     # Sécurité (escapeHtml, sanitizeUrl, codes haute entropie)
│   ├── storage-sync.js               # Compression Canvas, IndexedDB, Auth & Sync Supabase RLS
│   ├── app-workers.js                # Annuaire ouvriers & publication de fiche
│   ├── app-chantiers.js              # Chantiers, pointage, stocks, journal & Portail Client
│   └── app-services.js               # Batpro PRO (Wave/OM/Stripe), Devis, IA & Contrats
└── supabase/
    ├── schema.sql                    # PostgreSQL avec RLS strict, Auth & RPC sécurisés
    └── functions/
        └── verify-payment/index.ts   # Edge Function PayDunya (Wave/OM) + Stripe Checkout
```

---

## 🔐 Mise en Production Sécurisée (Base Partagée en Ligne)

### 1. Configurer Supabase (Indispensable pour le partage entre visiteurs)
1. Créez un projet sur [Supabase](https://supabase.com).
2. Exécutez `supabase/schema.sql` dans l'éditeur SQL de Supabase (active le **Row Level Security** strict : les chantiers et contrats sont isolés par compte utilisateur, les abonnements ne sont lisibles que côté serveur, et l'accès client passe par le RPC `get_chantier_by_client_code`).
3. Dans **Authentication → Providers**, activez **Email** (afin que chaque chef de chantier crée son compte privé).
4. Renseignez votre `SUPABASE_URL` et votre clé publique `SUPABASE_ANON_KEY` dans [`js/cloud-config.js`](js/cloud-config.js) puis poussez sur GitHub : tous vos visiteurs partageront automatiquement la vraie base en ligne.

### 2. Encaissements Réels Batpro PRO (Wave / Orange Money & Stripe)
1. Déployez `supabase/functions/verify-payment/index.ts` avec vos clés secrètes dans les variables d'environnement Supabase :
   - **Wave & Orange Money (PayDunya)** : `PAYDUNYA_MASTER_KEY`, `PAYDUNYA_PRIVATE_KEY`, `PAYDUNYA_TOKEN`
   - **Cartes Bancaires / Diaspora (Stripe)** : `STRIPE_SECRET_KEY`
2. Renseignez l'URL de la fonction dans `js/cloud-config.js` (`PAYMENT_ENDPOINT`).
3. Tous les paiements sont validés exclusivement côté serveur (aucun contournement local en production).
