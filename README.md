# 🇸🇳 Batpro Sénégal - BTP, Suivi Sécurisé & Dane sa Doole

**Batpro** est l'application complète de gestion de chantiers, de suivi sécurisé temps réel pour propriétaires/diaspora, de pointage avec paie ouvrière, de stocks matériaux, de contrats BTP, de nettoyage professionnel et de recrutement direct au Sénégal.

---

## 🗂️ Architecture Modulaire du Projet

```text
Batpro/
├── index.html                        # Interface HTML sémantique & Modales PWA
├── manifest.json                     # Manifeste PWA autonome (icônes locales)
├── sw.js                             # Service Worker (Offline-first assets + CDN cache)
├── css/
│   └── styles.css                    # Styles personnalisés, fallback offline & impression A4 PDF
├── assets/
│   ├── icon.svg                      # Icône vectorielle locale Batpro Sénégal
│   ├── icon-192.png                  # Icône PWA 192x192 locale
│   └── icon-512.png                  # Icône PWA 512x512 locale
├── js/
│   ├── config.js                     # Catalogues Sénégal, données initiales & protection XSS (escapeHtml)
│   ├── storage-sync.js               # Compression Canvas, IndexedDB Médias, Sync Supabase & Backup JSON
│   ├── app-workers.js                # Bourse des ouvriers ("Dane sa Doole") & disponibilité
│   ├── app-chantiers.js              # Chantiers, Dashboard Flash, Pointage, Stocks, Journal & Portail Proprio
│   └── app-services.js               # Nettoyage pro, Contrats Option 2, IA/Vision, Devis, PRO & Paramètres
└── supabase/
    ├── schema.sql                    # Script SQL complet (Tables PostgreSQL, RLS, Storage & RPC)
    └── functions/
        └── verify-payment/index.ts   # Edge Function de vérification PayDunya / Wave / Orange Money
```

---

## 🚀 Comment lancer et tester l'application ?

### Mode Local Direct (Zéro installation)
1. Allez dans `c:\Users\Utilisateur\Desktop\amadoufall\Batpro` (ou `Desktop\WorkandProgress\Batpro`).
2. Double-cliquez sur **`index.html`** pour l'ouvrir dans Chrome, Edge, Safari ou Firefox.
3. Toutes les fonctionnalités marchent hors-ligne grâce à `localStorage` + `IndexedDB` (stockage optimisé des photos compressées sans saturer la limite de 5 Mo).

### Passage en Mode Cloud Temps Réel (Propriétaires & Diaspora)
1. Créez un projet gratuit sur [Supabase](https://supabase.com).
2. Copiez-collez et exécutez le fichier `supabase/schema.sql` dans l'éditeur SQL de Supabase.
3. Dans Batpro, cliquez sur ⚙️ **Paramètres** (ou sur le badge `Mode Local` en haut de l'écran) et saisissez votre **URL Supabase** + **Anon Key**, puis cliquez sur **Tester & Synchroniser**.
4. Désormais, chaque photo (compressée automatiquement), pointage, stock ou contrat saisi sur le chantier est consultable en direct par le propriétaire via son code secret (`ALMADIES-7782`, etc.).

### Encaissement Réel Wave / Orange Money & Stripe (Batpro PRO)
1. **Via liens directs (zéro serveur)** : dans ⚙️ **Paramètres → Liens Paiement Directs**, renseignez vos liens **Stripe Payment Link** (`https://buy.stripe.com/...`), **Wave Business** et/ou **Orange Money**.
2. **Via serveur vérifié (PayDunya + Stripe Checkout)** : déployez `supabase/functions/verify-payment/index.ts` avec vos clés **PayDunya** (`PAYDUNYA_MASTER_KEY`, `PAYDUNYA_PRIVATE_KEY`, `PAYDUNYA_TOKEN`) pour Wave/OM et/ou **Stripe** (`STRIPE_SECRET_KEY`) pour les cartes bancaires diaspora, puis renseignez l'URL dans ⚙️ **Paramètres → Endpoint Paiement**.
3. Sans serveur connecté, un bouton **Mode Démo Local** clairement identifié permet de tester les options PRO sur l'appareil.

---

## 🌟 Modules Inclus
1. **👷 Bourse des Ouvriers (« Dane sa Doole »)** — Recherche, filtres métier/zone, fiches avec avatar compressé, WhatsApp 1-clic.
2. **📋 Tableau de Bord Flash & Pointage Avancé** — Accès rapide permanent, compteurs jours/demi-journées/absences/acomptes, fiches de paie WhatsApp & liens Wave.
3. **📦 Gestion des Stocks & Matériaux** — Ciment, fer HA8/HA10/HA12, sable, gravier, briques, alertes seuil critique et bon de commande WhatsApp quincaillerie.
4. **🔐 Espace Propriétaire / Diaspora Certifié** — Accès sécurisé par code chantier, lecture temps réel Cloud ou locale, photos horodatées et transparence budget/stocks.
5. **📄 Contrats & Accords de Tâcheronnage Express (Option 2)** — 3 modèles adaptés au Sénégal, échéancier par phase, pénalités, garantie malfaçons, impression PDF A4 et partage WhatsApp.
6. **🧼 Nettoyage Fin de Chantier, Canapés, Voitures & Tapis** — Calculateur dynamique en FCFA, devis proforma imprimable et réservation WhatsApp.
7. **🤖 Assistant IA BTP & Scan Reçus** — Calculateur matériaux + Devis chiffré + Analyse photo de reçus avec Google Gemini Flash.
8. **💾 Sauvegarde Portable (.json)** — Exportation et importation complète des données d'un téléphone à un autre.
