// ============================================================================
// BATPRO SÉNÉGAL - CONFIGURATION CLOUD PUBLIQUE (PRODUCTION)
// ============================================================================
// Renseignez ces valeurs publiques (URL Supabase + Clé Publique Anon) pour que
// TOUS vos visiteurs (ouvriers, chefs de chantier, propriétaires) partagent
// la même base de données en ligne dès l'ouverture du site.
//
// ⚠️ SÉCURITÉ : Ne mettez JAMAIS de clé secrète ici (pas de SERVICE_ROLE_KEY,
// ni de STRIPE_SECRET_KEY, ni de PAYDUNYA_PRIVATE_KEY). Ces clés secrètes
// restent uniquement dans les variables d'environnement Supabase Edge Functions.

window.BATPRO_ENV = {
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  PAYMENT_ENDPOINT: "",
  STRIPE_LINK: "",
  WAVE_LINK: "",
  OM_LINK: ""
};
