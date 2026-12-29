// ============================================================================
// BATPRO SÉNÉGAL - PRO (WAVE / OM / STRIPE), DEVIS & IA, CONTRATS, AUTH & CONFIG
// ============================================================================

// ---------------------------------------------------------------------------
// 1. AUTHENTIFICATION SUPABASE (COMPTE CHEF DE CHANTIER / ARTISAN)
// ---------------------------------------------------------------------------
let authMode = 'signin';

function openAuthModal() {
  if (!BatproCloud.isConfigured()) {
    alert("ℹ️ Connectez d'abord votre base Supabase dans ⚙️ Paramètres (ou js/cloud-config.js) pour activer les comptes en ligne.");
    openConfigModal();
    return;
  }
  updateAuthModalView();
  document.getElementById('authModal').classList.remove('hidden');
}

function closeAuthModal() {
  document.getElementById('authModal').classList.add('hidden');
}

function toggleAuthMode(mode) {
  authMode = mode;
  updateAuthModalView();
}

function updateAuthModalView() {
  const loggedInBox = document.getElementById('authLoggedInBox');
  const formBox = document.getElementById('authFormBox');
  const userEmailEl = document.getElementById('authCurrentUserEmail');
  const submitBtn = document.getElementById('authSubmitBtn');
  const tabSignin = document.getElementById('authTabSignin');
  const tabSignup = document.getElementById('authTabSignup');

  if (BatproCloud.isAuthenticated()) {
    const user = BatproCloud.getCurrentUser();
    if (loggedInBox) loggedInBox.classList.remove('hidden');
    if (formBox) formBox.classList.add('hidden');
    if (userEmailEl) userEmailEl.textContent = user?.email || 'Compte connecté';
  } else {
    if (loggedInBox) loggedInBox.classList.add('hidden');
    if (formBox) formBox.classList.remove('hidden');
    if (submitBtn) {
      submitBtn.textContent = authMode === 'signup' ? 'Créer mon compte sécurisé' : 'Se connecter';
    }
    if (tabSignin && tabSignup) {
      if (authMode === 'signin') {
        tabSignin.className = 'flex-1 py-2 rounded-lg text-xs font-bold bg-white text-slate-900 shadow-sm';
        tabSignup.className = 'flex-1 py-2 rounded-lg text-xs font-semibold text-slate-600';
      } else {
        tabSignup.className = 'flex-1 py-2 rounded-lg text-xs font-bold bg-white text-slate-900 shadow-sm';
        tabSignin.className = 'flex-1 py-2 rounded-lg text-xs font-semibold text-slate-600';
      }
    }
  }
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('authEmailInput').value.trim();
  const password = document.getElementById('authPasswordInput').value;

  if (!email || password.length < 6) {
    alert("Veuillez saisir un e-mail valide et un mot de passe d'au moins 6 caractères.");
    return;
  }

  const res = authMode === 'signup'
    ? await BatproCloud.signUp(email, password)
    : await BatproCloud.signIn(email, password);

  if (!res.ok) {
    alert("❌ " + (res.message || "Erreur d'authentification."));
    return;
  }

  if (res.needsEmailConfirm) {
    alert("📧 Compte créé ! Vérifiez votre boîte e-mail pour confirmer votre adresse puis connectez-vous.");
    toggleAuthMode('signin');
    return;
  }

  updateCloudStatusUI();
  closeAuthModal();
  const pulled = await BatproCloud.pullAll();
  if (pulled.ok) {
    renderWorkers();
    renderChantiers();
    renderContrats();
    updateGlobalFlashStats();
  }
  alert("✅ Connexion réussie !");
}

async function handleSignOut() {
  await BatproCloud.signOut();
  chantiers = [];
  contracts = [];
  localStorage.setItem('batpro_chantiers', '[]');
  localStorage.setItem('batpro_contracts', '[]');
  updateCloudStatusUI();
  renderChantiers();
  renderContrats();
  closeAuthModal();
}

// ---------------------------------------------------------------------------
// 2. MONÉTISATION BATPRO PRO (VALIDATION SERVEUR PAYDUNYA / STRIPE UNIQUEMENT)
// ---------------------------------------------------------------------------
let selectedProPlanType = 'mensuel';
let selectedProPlanAmount = 2000;

const PRO_METHOD_META = {
  Wave: {
    contactLabel: 'Votre numéro mobile sénégalais *',
    contactPlaceholder: 'Ex: 77 123 45 67',
    txPlaceholder: 'Ex: TX-WAVE-89412',
    btnLabel: 'Payer via Wave',
    btnClass: 'w-full py-2.5 px-3 rounded-xl font-bold bg-sky-600 hover:bg-sky-700 text-white transition shadow-sm flex items-center justify-center gap-2 text-xs',
    hintClass: 'bg-sky-50 border border-sky-200 rounded-xl px-3 py-2 text-[11px] text-sky-900 leading-relaxed',
    hintHtml: '📱 <strong>Wave Sénégal :</strong> paiement via lien Wave Business ou PayDunya avec vérification serveur.',
    activeBorder: 'border-2 border-sky-500 bg-sky-50/40'
  },
  OrangeMoney: {
    contactLabel: 'Votre numéro mobile sénégalais *',
    contactPlaceholder: 'Ex: 77 123 45 67',
    txPlaceholder: 'Ex: OM-241218-9921',
    btnLabel: 'Payer via Orange Money',
    btnClass: 'w-full py-2.5 px-3 rounded-xl font-bold bg-amber-600 hover:bg-amber-700 text-white transition shadow-sm flex items-center justify-center gap-2 text-xs',
    hintClass: 'bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-[11px] text-amber-900 leading-relaxed',
    hintHtml: '🟠 <strong>Orange Money Sénégal :</strong> validation par lien PayDunya / Orange Money ou code de transaction.',
    activeBorder: 'border-2 border-amber-500 bg-amber-50/40'
  },
  Stripe: {
    contactLabel: 'E-mail ou téléphone (reçu Stripe) *',
    contactPlaceholder: 'Ex: client@exemple.com',
    txPlaceholder: 'Ex: cs_live_... ou pi_3Q...',
    btnLabel: 'Payer par Carte (Stripe)',
    btnClass: 'w-full py-2.5 px-3 rounded-xl font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-sm flex items-center justify-center gap-2 text-xs',
    hintClass: 'bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-2 text-[11px] text-indigo-900 leading-relaxed',
    hintHtml: '💳 <strong>Stripe (Visa, Mastercard, Apple Pay) :</strong> idéal pour la diaspora et les paiements par carte bancaire.',
    activeBorder: 'border-2 border-indigo-500 bg-indigo-50/40'
  }
};

function getSelectedProPayMethod() {
  const checked = document.querySelector('input[name="proPayMethod"]:checked');
  return checked ? checked.value : 'Wave';
}

function onProPayMethodChange(method) {
  const meta = PRO_METHOD_META[method] || PRO_METHOD_META.Wave;
  const contactLabel = document.getElementById('proContactLabel');
  const phoneInput = document.getElementById('proPhoneInput');
  const txInput = document.getElementById('proTxRefInput');
  const btn = document.getElementById('proCheckoutBtn');
  const btnLabel = document.getElementById('proCheckoutBtnLabel');
  const hintBox = document.getElementById('proMethodHintBox');

  if (contactLabel) contactLabel.textContent = meta.contactLabel;
  if (phoneInput) phoneInput.placeholder = meta.contactPlaceholder;
  if (txInput) txInput.placeholder = meta.txPlaceholder;
  if (btn) btn.className = meta.btnClass;
  if (btnLabel) btnLabel.textContent = meta.btnLabel;
  if (hintBox) {
    hintBox.className = meta.hintClass;
    hintBox.innerHTML = meta.hintHtml;
  }

  ['Wave', 'OrangeMoney', 'Stripe'].forEach((m) => {
    const labelEl = document.getElementById('proMethodLabel-' + m);
    if (!labelEl) return;
    labelEl.className = m === method
      ? `pro-method-card flex items-center gap-2 p-2.5 rounded-xl cursor-pointer transition ${meta.activeBorder}`
      : 'pro-method-card flex items-center gap-2 bg-white p-2.5 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50 transition';
  });
}

function openProModal() {
  updateProUIState();
  document.getElementById('proModal').classList.remove('hidden');
}

function closeProModal() {
  document.getElementById('proModal').classList.add('hidden');
}

function selectProPlan(type, amount) {
  selectedProPlanType = type;
  selectedProPlanAmount = amount;
  document.querySelectorAll('.pro-plan-card').forEach(el => {
    el.classList.remove('ring-2', 'ring-brand-600', 'border-brand-600');
    el.classList.add('border-slate-200');
  });
  const target = document.getElementById('proPlan-' + type);
  if (target) {
    target.classList.remove('border-slate-200');
    target.classList.add('ring-2', 'ring-brand-600', 'border-brand-600');
  }
}

function updateProUIState() {
  const badge = document.getElementById('userProBadge');
  const statusHint = document.getElementById('proPaymentBackendNotice');
  if (badge) {
    if (isUserPro) {
      badge.classList.remove('hidden');
      badge.textContent = '👑 PRO';
    } else {
      badge.classList.add('hidden');
    }
  }
  if (statusHint) {
    const cfg = BatproCloud.getConfig();
    const hasDirectLinks = Boolean(cfg.stripeLink || cfg.wavePayLink || cfg.omPayLink);
    if (cfg.paymentEndpoint || BatproCloud.isConfigured()) {
      statusHint.innerHTML = `<span class="text-emerald-700 font-bold">🛡️ Validation serveur active :</span> payez via Wave, Orange Money ou Stripe puis validez automatiquement votre abonnement.`;
    } else if (hasDirectLinks) {
      statusHint.innerHTML = `<span class="text-sky-700 font-bold">🔗 Liens marchands actifs :</span> cliquez sur Payer, puis saisissez votre référence pour vérification serveur.`;
    } else {
      statusHint.innerHTML = `<span class="text-amber-800 font-bold">ℹ️ Passerelle de paiement non configurée :</span> l'activation PRO nécessite la connexion au serveur de vérification (PayDunya / Stripe + Supabase).`;
    }
  }
  onProPayMethodChange(getSelectedProPayMethod());
}

async function startProCheckout() {
  const contact = document.getElementById('proPhoneInput').value.trim();
  const method = getSelectedProPayMethod();

  if (!contact) {
    alert(method === 'Stripe'
      ? "Veuillez renseigner votre e-mail ou téléphone."
      : "Veuillez renseigner votre numéro mobile sénégalais.");
    return;
  }

  const cfg = BatproCloud.getConfig();
  const baseReturnUrl = window.location.href.split('?')[0].split('#')[0];

  if (!cfg.paymentEndpoint) {
    const directUrl = method === 'Stripe'
      ? cfg.stripeLink
      : (method === 'Wave' ? cfg.wavePayLink : cfg.omPayLink);

    if (directUrl) {
      let targetUrl = directUrl;
      if (method === 'Stripe' && targetUrl.startsWith('http')) {
        const sep = targetUrl.includes('?') ? '&' : '?';
        const refId = `BATPRO_${selectedProPlanType.toUpperCase()}_${Date.now()}`;
        targetUrl += `${sep}client_reference_id=${encodeURIComponent(refId)}`;
        if (contact.includes('@')) {
          targetUrl += `&prefilled_email=${encodeURIComponent(contact)}`;
        }
        const txInput = document.getElementById('proTxRefInput');
        if (txInput) txInput.value = refId;
      }

      if (targetUrl.startsWith('http')) {
        const safeDirect = sanitizeUrl(targetUrl);
        if (safeDirect) {
          window.open(safeDirect, '_blank', 'noopener,noreferrer');
          alert(`🔗 Page de paiement ${method} ouverte (${selectedProPlanAmount.toLocaleString('fr-FR')} FCFA).\n\nAprès paiement, saisissez votre référence puis cliquez sur « Vérifier & Activer PRO ».`);
        }
      } else {
        alert(`🟠 Paiement Orange Money (${selectedProPlanAmount.toLocaleString('fr-FR')} FCFA)\n\nComposez : ${targetUrl}\nPuis saisissez votre référence de transaction SMS.`);
      }
      return;
    }

    alert(`ℹ️ Aucune passerelle ${method} configurée sur le serveur pour le moment.`);
    return;
  }

  const btn = document.getElementById('proCheckoutBtn');
  const btnLabel = document.getElementById('proCheckoutBtnLabel');
  const previousLabel = btnLabel ? btnLabel.textContent : '';
  if (btn) btn.disabled = true;
  if (btnLabel) btnLabel.textContent = 'Création session...';

  const result = await BatproCloud.createProCheckout(
    contact,
    selectedProPlanType,
    selectedProPlanAmount,
    method,
    baseReturnUrl
  );

  if (btn) btn.disabled = false;
  if (btnLabel) btnLabel.textContent = previousLabel;

  const safeCheckoutUrl = sanitizeUrl(result?.checkoutUrl || '');
  if (result && result.ok && safeCheckoutUrl) {
    if (result.transactionRef) {
      localStorage.setItem('batpro_pending_tx', JSON.stringify({
        ref: result.transactionRef,
        contact,
        planType: selectedProPlanType,
        amount: selectedProPlanAmount,
        method
      }));
      const txInput = document.getElementById('proTxRefInput');
      if (txInput) txInput.value = result.transactionRef;
    }
    window.location.href = safeCheckoutUrl;
    return;
  }

  alert(`⚠️ Impossible d'ouvrir le paiement ${method} : ${result?.message || 'Vérifiez la configuration serveur.'}`);
}

async function confirmProSubscription() {
  const phone = document.getElementById('proPhoneInput').value.trim();
  const txRef = (document.getElementById('proTxRefInput')?.value || '').trim();
  const method = getSelectedProPayMethod();

  if (!phone) {
    alert(method === 'Stripe'
      ? "Veuillez renseigner votre e-mail ou téléphone."
      : "Veuillez renseigner votre numéro mobile sénégalais.");
    return;
  }

  const cfg = BatproCloud.getConfig();
  if (!cfg.paymentEndpoint && !BatproCloud.isConfigured()) {
    alert("❌ Activation impossible sans serveur de paiement connecté. Configurez Supabase et verify-payment pour valider les paiements.");
    return;
  }

  if (!txRef) {
    alert(`Veuillez saisir la référence de transaction ${method}.`);
    return;
  }

  const result = await BatproCloud.verifyProSubscription(phone, txRef, selectedProPlanType, selectedProPlanAmount, method);
  if (result && result.verified) {
    isUserPro = true;
    proSubscriptionMode = 'verified';
    localStorage.setItem('batpro_pro_session', JSON.stringify({
      contact: phone,
      ref: txRef,
      planType: selectedProPlanType,
      method
    }));
    localStorage.removeItem('batpro_pending_tx');
    updateProUIState();
    alert(`✅ Paiement validé côté serveur (${selectedProPlanAmount.toLocaleString('fr-FR')} FCFA via ${method}). Batpro PRO est actif !`);
    closeProModal();
  } else {
    alert(`❌ Paiement non confirmé par le serveur : ${result?.message || 'Référence introuvable ou en attente.'}`);
  }
}

async function verifySavedProSession() {
  if (!BatproCloud.isConfigured() && !BatproCloud.getConfig().paymentEndpoint) return;
  try {
    const saved = JSON.parse(localStorage.getItem('batpro_pro_session') || 'null');
    if (!saved || (!saved.contact && !saved.ref)) return;
    const res = await BatproCloud.verifyProSubscription(saved.contact || '', saved.ref || '', saved.planType || 'mensuel', 2000, saved.method || 'Wave');
    if (res && res.verified) {
      isUserPro = true;
      proSubscriptionMode = 'verified';
      updateProUIState();
    } else {
      isUserPro = false;
      proSubscriptionMode = 'free';
      localStorage.removeItem('batpro_pro_session');
      updateProUIState();
    }
  } catch {}
}

async function handlePaymentReturnFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const status = params.get('payment_status');
  const sessionId = params.get('session_id') || params.get('tx_ref') || params.get('token');
  if (!status && !sessionId) return;

  if (status === 'cancel') {
    window.history.replaceState({}, document.title, window.location.pathname);
    alert("ℹ️ Paiement annulé.");
    return;
  }

  if (status === 'success' || sessionId) {
    let pending = null;
    try {
      pending = JSON.parse(localStorage.getItem('batpro_pending_tx') || 'null');
    } catch {}
    const txRef = sessionId || pending?.ref || '';
    const method = params.get('method') || pending?.method || 'Stripe';
    const contact = pending?.contact || 'Client PRO';
    const planType = pending?.planType || selectedProPlanType;
    const amount = pending?.amount || selectedProPlanAmount;

    window.history.replaceState({}, document.title, window.location.pathname);

    if (txRef && (BatproCloud.getConfig().paymentEndpoint || BatproCloud.isConfigured())) {
      const result = await BatproCloud.verifyProSubscription(contact, txRef, planType, amount, method);
      if (result && result.verified) {
        isUserPro = true;
        proSubscriptionMode = 'verified';
        localStorage.setItem('batpro_pro_session', JSON.stringify({ contact, ref: txRef, planType, method }));
        localStorage.removeItem('batpro_pending_tx');
        updateProUIState();
        alert(`✅ Paiement ${method} confirmé automatiquement ! Batpro PRO est actif.`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 3. CALCULATEUR DE MATÉRIAUX & DEVIS BTP
// ---------------------------------------------------------------------------
let lastCalculatedItems = [];
let lastCalculatedTotal = 0;

function updateCalcFields() {
  const type = document.getElementById('calcType').value;
  const lbl1 = document.getElementById('lblDim1');
  const lbl2 = document.getElementById('lblDim2');

  if (type === 'cloture') {
    lbl1.textContent = "Périmètre total de la clôture (mètres)";
    lbl2.textContent = "Hauteur de clôture (mètres)";
  } else if (type === 'mur15' || type === 'mur20') {
    lbl1.textContent = "Longueur totale du mur (mètres)";
    lbl2.textContent = "Hauteur du mur (mètres)";
  } else if (type === 'dalle') {
    lbl1.textContent = "Longueur de la dalle (mètres)";
    lbl2.textContent = "Largeur de la dalle (mètres)";
  } else if (type === 'crepissage') {
    lbl1.textContent = "Surface totale à crépir (m²)";
    lbl2.textContent = "Nombre de faces (1 ou 2)";
  }
  calculateMaterials();
}

function calculateMaterials() {
  const typeEl = document.getElementById('calcType');
  if (!typeEl) return;
  const type = typeEl.value;
  const d1 = parseFloat(document.getElementById('calcDim1').value) || 0;
  const d2 = parseFloat(document.getElementById('calcDim2').value) || 0;

  let items = [];
  let totalCost = 0;

  const CIMENT_PRIX = 3800;
  const BRIQUE15_PRIX = 350;
  const BRIQUE20_PRIX = 450;
  const FER10_PRIX = 3900;
  const FER8_PRIX = 2600;
  const SABLE_PRIX_M3 = 7000;
  const GRAVIER_PRIX_M3 = 14000;

  if (type === 'cloture') {
    const surface = d1 * d2;
    const briques = Math.ceil(surface * 13 * 1.05);
    const poteaux = Math.ceil(d1 / 3) + 1;
    const sacsCiment = Math.ceil((briques / 55) + (poteaux * 1.5));
    const fer10 = Math.ceil(poteaux * 2);
    const fer8 = Math.ceil(poteaux * 1);
    const m3Sable = Math.ceil((surface * 0.03) + (poteaux * 0.1));
    const m3Gravier = Math.ceil(poteaux * 0.15);

    items.push({ name: "Briques de 15 creuses", qty: `${briques.toLocaleString('fr-FR')} unités`, cost: briques * BRIQUE15_PRIX });
    items.push({ name: "Ciment (Sococim / Dangote 50kg)", qty: `${sacsCiment} sacs`, cost: sacsCiment * CIMENT_PRIX });
    items.push({ name: "Fer à béton HA 10 (Poteaux)", qty: `${fer10} barres (12m)`, cost: fer10 * FER10_PRIX });
    items.push({ name: "Fer à béton HA 8 (Cadres)", qty: `${fer8} barres (12m)`, cost: fer8 * FER8_PRIX });
    items.push({ name: "Sable fin de dune", qty: `${m3Sable} m³`, cost: m3Sable * SABLE_PRIX_M3 });
    items.push({ name: "Gravier basalte 5/15", qty: `${m3Gravier} m³`, cost: m3Gravier * GRAVIER_PRIX_M3 });
  } else if (type === 'mur15' || type === 'mur20') {
    const surface = d1 * d2;
    const briques = Math.ceil(surface * 13 * 1.05);
    const prixB = type === 'mur15' ? BRIQUE15_PRIX : BRIQUE20_PRIX;
    const sacsCiment = Math.ceil(briques / 55);
    const m3Sable = Math.ceil(surface * 0.025);

    items.push({ name: type === 'mur15' ? "Briques de 15" : "Briques de 20", qty: `${briques.toLocaleString('fr-FR')} unités`, cost: briques * prixB });
    items.push({ name: "Ciment 50kg", qty: `${sacsCiment} sacs`, cost: sacsCiment * CIMENT_PRIX });
    items.push({ name: "Sable de maçonnerie", qty: `${m3Sable} m³`, cost: m3Sable * SABLE_PRIX_M3 });
  } else if (type === 'dalle') {
    const surface = d1 * d2;
    const volume = surface * 0.14;
    const sacsCiment = Math.ceil(volume * 7);
    const m3Sable = parseFloat((volume * 0.45).toFixed(1));
    const m3Gravier = parseFloat((volume * 0.85).toFixed(1));
    const fer10 = Math.ceil(surface * 1.1);
    const fer8 = Math.ceil(surface * 0.6);

    items.push({ name: "Ciment 42.5 (Dosage 350kg/m³)", qty: `${sacsCiment} sacs`, cost: sacsCiment * CIMENT_PRIX });
    items.push({ name: "Sable propre", qty: `${m3Sable} m³`, cost: Math.round(m3Sable * SABLE_PRIX_M3) });
    items.push({ name: "Gravier basalte", qty: `${m3Gravier} m³`, cost: Math.round(m3Gravier * GRAVIER_PRIX_M3) });
    items.push({ name: "Fer HA 10 (Nappe porteuse)", qty: `${fer10} barres (12m)`, cost: fer10 * FER10_PRIX });
    items.push({ name: "Fer HA 8 (Répartition)", qty: `${fer8} barres (12m)`, cost: fer8 * FER8_PRIX });
  } else if (type === 'crepissage') {
    const surfaceTotale = d1 * (d2 || 1);
    const sacsCiment = Math.ceil(surfaceTotale * 0.25);
    const m3Sable = parseFloat((surfaceTotale * 0.022).toFixed(1));

    items.push({ name: "Ciment fin pour enduit", qty: `${sacsCiment} sacs`, cost: sacsCiment * CIMENT_PRIX });
    items.push({ name: "Sable fin tamisé", qty: `${m3Sable} m³`, cost: Math.round(m3Sable * SABLE_PRIX_M3) });
  }

  items.forEach(it => { totalCost += it.cost; });
  lastCalculatedItems = items;
  lastCalculatedTotal = totalCost;

  const list = document.getElementById('calcList');
  if (list) {
    list.innerHTML = items.map(it => `
      <div class="bg-white p-2.5 rounded-xl border border-slate-200 flex flex-col justify-between">
        <span class="text-slate-500 text-[11px] font-medium">${escapeHtml(it.name)}</span>
        <div class="flex items-baseline justify-between mt-1">
          <span class="font-bold text-slate-900 text-xs">${escapeHtml(it.qty)}</span>
          <span class="text-emerald-700 font-bold text-[11px]">${it.cost.toLocaleString('fr-FR')} F</span>
        </div>
      </div>
    `).join('');
  }

  const totalEl = document.getElementById('calcTotalCost');
  if (totalEl) totalEl.textContent = totalCost.toLocaleString('fr-FR') + ' FCFA';
}

function openDevisModal() {
  calculateMaterials();
  const labor = Math.round(lastCalculatedTotal * 0.35);
  const contingency = Math.round((lastCalculatedTotal + labor) * 0.05);
  const grandTotal = lastCalculatedTotal + labor + contingency;

  document.getElementById('devisDate').textContent = 'Généré le ' + new Date().toLocaleDateString('fr-FR');
  document.getElementById('devisItemsTable').innerHTML = lastCalculatedItems.map(it => `
    <div class="flex justify-between items-center py-1.5 border-b border-slate-200 text-slate-800">
      <div>
        <span class="font-semibold text-slate-900">${escapeHtml(it.name)}</span>
        <span class="text-[10px] text-slate-500 block">Quantité : ${escapeHtml(it.qty)}</span>
      </div>
      <span class="font-mono font-bold text-slate-900">${it.cost.toLocaleString('fr-FR')} FCFA</span>
    </div>
  `).join('');

  document.getElementById('devisLaborCost').textContent = labor.toLocaleString('fr-FR') + ' FCFA';
  document.getElementById('devisContingency').textContent = contingency.toLocaleString('fr-FR') + ' FCFA';
  document.getElementById('devisGrandTotal').textContent = grandTotal.toLocaleString('fr-FR') + ' FCFA';
  document.getElementById('devisModal').classList.remove('hidden');
}

function closeDevisModal() {
  document.getElementById('devisModal').classList.add('hidden');
}

function printDevisDoc() {
  document.body.classList.add('printing-devis');
  window.print();
  setTimeout(() => document.body.classList.remove('printing-devis'), 500);
}

function shareDevisWhatsapp() {
  const labor = Math.round(lastCalculatedTotal * 0.35);
  const grandTotal = lastCalculatedTotal + labor + Math.round((lastCalculatedTotal + labor) * 0.05);
  const lines = lastCalculatedItems.map(it => `• ${it.name} : ${it.qty} (${it.cost.toLocaleString('fr-FR')} F)`).join('\n');

  const devisMsg = `*🇸🇳 BATPRO - DEVIS ESTIMATIF CHANTIER*\n` +
    `-----------------------------------------\n` +
    `📦 *MATÉRIAUX :*\n${lines}\n\n` +
    `👷 *Main d'œuvre estimée :* ${labor.toLocaleString('fr-FR')} FCFA\n` +
    `💰 *TOTAL ESTIMÉ : ${grandTotal.toLocaleString('fr-FR')} FCFA*\n` +
    `_(Estimation indicative — Batpro Sénégal)_`;

  window.open(`https://wa.me/?text=${encodeURIComponent(devisMsg)}`, '_blank', 'noopener,noreferrer');
}

// ---------------------------------------------------------------------------
// 4. ASSISTANT IA BTP & SCAN REÇUS (GEMINI VISION)
// ---------------------------------------------------------------------------
function openScanModal() {
  document.getElementById('scanModal').classList.remove('hidden');
}

function closeScanModal() {
  document.getElementById('scanModal').classList.add('hidden');
}

async function handleReceiptSelected(event) {
  const file = event.target.files[0];
  if (!file) return;

  document.getElementById('scanFileName').textContent = 'Reçu : ' + file.name;
  const output = document.getElementById('scanAiOutput');
  const text = document.getElementById('scanAiText');
  output.classList.remove('hidden');
  text.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-brand-600 mr-1.5"></i> Analyse en cours...';

  const apiKey = localStorage.getItem('batpro_gemini_key');
  if (!apiKey) {
    text.innerHTML = 'Ajoutez votre clé API Google Gemini dans ⚙️ Paramètres pour analyser automatiquement les photos de factures.';
    return;
  }

  try {
    const compressedDataUrl = await compressImageFile(file, 1024, 0.78);
    const base64Data = compressedDataUrl.split(',')[1];
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: "Analyse cette facture ou reçu de quincaillerie au Sénégal. Extrais les matériaux, quantités, prix unitaires et montant total en FCFA de façon concise." },
            { inline_data: { mime_type: "image/jpeg", data: base64Data } }
          ]
        }]
      })
    });
    const data = await res.json();
    const extracted = data.candidates?.[0]?.content?.parts?.[0]?.text;
    text.innerHTML = extracted
      ? `<div class="whitespace-pre-line">${escapeHtml(extracted)}</div>`
      : 'Impossible de lire le reçu. Essayez avec une photo plus nette.';
  } catch {
    text.innerHTML = 'Erreur lors de la connexion à Gemini Vision.';
  }
}

let isRecording = false;
let recognition = null;

if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRec();
  recognition.lang = 'fr-FR';
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onresult = (event) => {
    document.getElementById('aiInput').value = event.results[0][0].transcript;
    stopVoiceInput();
    sendAiMessage();
  };
  recognition.onerror = () => stopVoiceInput();
  recognition.onend = () => stopVoiceInput();
}

function toggleVoiceInput() {
  if (!recognition) {
    alert("Reconnaissance vocale non supportée sur ce navigateur.");
    return;
  }
  if (isRecording) {
    recognition.stop();
    stopVoiceInput();
  } else {
    try {
      recognition.start();
      isRecording = true;
      document.getElementById('voiceBtn').classList.add('bg-rose-600', 'text-white');
      document.getElementById('voiceStatus').innerHTML = '<span class="text-rose-600 font-semibold">🎙️ Écoute...</span>';
    } catch {}
  }
}

function stopVoiceInput() {
  isRecording = false;
  const btn = document.getElementById('voiceBtn');
  if (btn) btn.classList.remove('bg-rose-600', 'text-white');
  const vs = document.getElementById('voiceStatus');
  if (vs) vs.innerHTML = '<i class="fa-solid fa-comment-dots mr-1"></i> Micro prêt';
}

async function sendAiMessage() {
  const input = document.getElementById('aiInput');
  const text = input.value.trim();
  if (!text) return;

  input.value = '';
  const chatBox = document.getElementById('aiChatBox');

  chatBox.innerHTML += `
    <div class="flex items-start justify-end gap-2">
      <div class="bg-slate-900 rounded-2xl rounded-tr-none p-3 text-white max-w-[85%] text-xs">
        ${escapeHtml(text)}
      </div>
    </div>
  `;
  chatBox.scrollTop = chatBox.scrollHeight;

  const loadingId = 'aiLoading_' + Date.now();
  chatBox.innerHTML += `
    <div id="${loadingId}" class="flex items-start gap-2">
      <div class="w-7 h-7 rounded-lg bg-brand-600 shrink-0 flex items-center justify-center text-white text-[10px] font-bold">IA</div>
      <div class="bg-slate-100 rounded-2xl rounded-tl-none p-3 text-slate-600 max-w-[85%] text-xs flex items-center gap-2">
        <i class="fa-solid fa-spinner fa-spin text-brand-600"></i> Analyse en cours...
      </div>
    </div>
  `;
  chatBox.scrollTop = chatBox.scrollHeight;

  const apiKey = localStorage.getItem('batpro_gemini_key');
  let responseText = "";

  if (apiKey) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Tu es Batpro IA, assistant expert BTP au Sénégal. Réponds de façon pratique et concise (ciment 50kg, parpaings 15/20, prix en FCFA). Question : ${text}`
            }]
          }]
        })
      });
      const data = await res.json();
      responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || "Réponse indisponible.";
    } catch {
      responseText = "Erreur de connexion à Gemini. Vérifiez votre clé dans ⚙️ Paramètres.";
    }
  } else {
    await new Promise(r => setTimeout(r, 350));
    responseText = generateLocalAiResponse(text);
  }

  const loader = document.getElementById(loadingId);
  if (loader) {
    loader.outerHTML = `
      <div class="flex items-start gap-2">
        <div class="w-7 h-7 rounded-lg bg-brand-600 shrink-0 flex items-center justify-center text-white text-[10px] font-bold">IA</div>
        <div class="bg-slate-100 rounded-2xl rounded-tl-none p-3 text-slate-800 max-w-[85%] text-xs leading-relaxed whitespace-pre-line">
          ${escapeHtml(responseText)}
        </div>
      </div>
    `;
  }
  chatBox.scrollTop = chatBox.scrollHeight;
}

function generateLocalAiResponse(query) {
  const q = query.toLowerCase();
  if (q.includes('dalle') || q.includes('béton')) {
    return `🏗️ Dalle béton armé (dosage 350 kg/m³) :\n• 7 sacs de ciment 50kg par m³ de béton.\n• Par sac : 2 brouettes de sable + 3 brouettes de gravier + ~25L d'eau.\n• Aciers : HA 10 en nappe inférieure et HA 8 en répartition.`;
  } else if (q.includes('clôture') || q.includes('terrain')) {
    return `🏰 Clôture de terrain :\n• Poteaux raidisseurs (4 fers HA 10) tous les 3m maximum.\n• Parpaings de 15 creux + chaînage haut de blocage.`;
  } else if (q.includes('parpaing') || q.includes('brique') || q.includes('mur')) {
    return `🧱 Mur en parpaings :\n• Environ 13 briques par m² (+5% de casse).\n• 1 sac de ciment 50kg pour ~55 briques de 15.`;
  } else if (q.includes('prix') || q.includes('tarif') || q.includes('combien')) {
    return `💰 Ordres de grandeur (Dakar/Thiès) :\n• Chef maçon : 10 000 – 15 000 F/j\n• Maçon : 7 000 – 9 000 F/j\n• Manœuvre : 4 500 – 6 000 F/j\n• Sac de ciment 50kg : ~3 800 F`;
  }
  return `👷 Utilisez le Calculateur de Matériaux à gauche pour obtenir vos quantités précises, ou ajoutez une clé API Gemini dans ⚙️ Paramètres pour des réponses sur mesure.`;
}

// ---------------------------------------------------------------------------
// 5. CONTRATS & ACCORDS DE TÂCHERONNAGE
// ---------------------------------------------------------------------------
function selectContractType(type) {
  currentContractType = type;

  document.querySelectorAll('.contract-type-btn').forEach(btn => {
    btn.classList.remove('border-brand-600', 'bg-brand-50');
    btn.classList.add('border-slate-200', 'bg-white');
  });

  const activeBtn = document.getElementById('ctype-' + type);
  if (activeBtn) {
    activeBtn.classList.remove('border-slate-200', 'bg-white');
    activeBtn.classList.add('border-brand-600', 'bg-brand-50');
  }

  const formTitle = document.getElementById('contractFormTitle');
  const p1Label = document.getElementById('party1Label');
  const p2Label = document.getElementById('party2Label');
  const mLabel = document.getElementById('montantLabel');

  if (type === 'tacheronage') {
    if (formTitle) formTitle.textContent = "Accord de Tâcheronnage (Forfait global)";
    if (p1Label) p1Label.textContent = "Chef de Chantier / Donneur d'Ordre";
    if (p2Label) p2Label.textContent = "Artisan / Tâcheron exécutant";
    if (mLabel) mLabel.innerHTML = 'Montant forfait total (FCFA) <span class="text-rose-500">*</span>';
  } else if (type === 'journalier') {
    if (formTitle) formTitle.textContent = "Contrat d'Engagement Journalier";
    if (p1Label) p1Label.textContent = "Chef de Chantier / Employeur";
    if (p2Label) p2Label.textContent = "Ouvrier Journalier";
    if (mLabel) mLabel.innerHTML = 'Tarif journalier ou enveloppe (FCFA) <span class="text-rose-500">*</span>';
  } else if (type === 'client_entrepreneur') {
    if (formTitle) formTitle.textContent = "Accord Client Propriétaire ↔ Entrepreneur";
    if (p1Label) p1Label.textContent = "Maître d'Ouvrage (Client)";
    if (p2Label) p2Label.textContent = "Entrepreneur / Chef de Chantier";
    if (mLabel) mLabel.innerHTML = 'Budget total des travaux (FCFA) <span class="text-rose-500">*</span>';
  }
}

function addContractPhase() {
  const container = document.getElementById('contractPhasesContainer');
  if (!container) return;
  const row = document.createElement('div');
  row.className = 'flex gap-2 items-center';
  row.innerHTML = `
    <input type="text" placeholder="Nouvelle phase" class="contract-phase-name flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 outline-none">
    <input type="number" placeholder="Montant FCFA" class="contract-phase-amount w-32 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 outline-none">
    <button type="button" onclick="this.closest('.flex').remove()" class="text-rose-500 hover:text-rose-700 px-2"><i class="fa-solid fa-xmark"></i></button>
  `;
  container.appendChild(row);
}

function generateContract(e) {
  e.preventDefault();

  const chantierSelect = document.getElementById('contractChantier');
  const chantierId = chantierSelect ? chantierSelect.value : '';
  const linkedChantier = chantiers.find(c => c.id === chantierId);

  const typeMap = {
    tacheronage: "Accord de Tâcheronnage",
    journalier: "Contrat Journalier",
    client_entrepreneur: "Accord Client-Entrepreneur"
  };

  const phases = [];
  document.querySelectorAll('#contractPhasesContainer > div').forEach(row => {
    const nameInput = row.querySelector('.contract-phase-name');
    const amountInput = row.querySelector('.contract-phase-amount');
    const name = nameInput ? nameInput.value.trim() : '';
    const amount = amountInput ? parseFloat(amountInput.value) || 0 : 0;
    if (name || amount > 0) {
      phases.push({ name: name || "Étape de paiement", amount: amount });
    }
  });

  const newContract = {
    id: "ctr_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
    ref: "CTR-" + new Date().getFullYear() + "-" + Math.floor(1000 + Math.random() * 9000),
    type: currentContractType,
    typeLabel: typeMap[currentContractType] || "Accord BTP",
    dateCreated: new Date().toLocaleDateString('fr-FR'),
    chantierId: chantierId,
    chantierTitle: linkedChantier ? linkedChantier.title : "Chantier indépendant",
    objet: document.getElementById('contractObjet').value.trim(),
    party1Name: document.getElementById('contractParty1Name').value.trim(),
    party1Tel: document.getElementById('contractParty1Tel').value.trim(),
    party2Name: document.getElementById('contractParty2Name').value.trim(),
    party2Tel: document.getElementById('contractParty2Tel').value.trim(),
    party2Zone: document.getElementById('contractParty2Zone').value.trim(),
    montant: Math.max(0, parseFloat(document.getElementById('contractMontant').value) || 0),
    acompte: Math.max(0, parseFloat(document.getElementById('contractAcompte').value) || 0),
    dateDebut: document.getElementById('contractDateDebut').value || new Date().toISOString().split('T')[0],
    dateFin: document.getElementById('contractDateFin').value || '',
    penalite: document.getElementById('contractPenalite').value,
    garantie: document.getElementById('contractGarantie').value,
    phases: phases,
    clauses: document.getElementById('contractClauses').value.trim()
  };

  contracts.unshift(newContract);
  saveContractsState(newContract);

  if (linkedChantier) {
    if (!linkedChantier.contracts) linkedChantier.contracts = [];
    linkedChantier.contracts.unshift(newContract.id);
    saveChantiersState(linkedChantier);
  }

  renderContrats();
  updateGlobalFlashStats();
  openContractPreviewModal(newContract.id);
}

function renderContrats() {
  const chSelect = document.getElementById('contractChantier');
  if (chSelect) {
    const prevVal = chSelect.value;
    chSelect.innerHTML = `<option value="">— Aucun chantier sélectionné —</option>` +
      chantiers.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.title)} (${escapeHtml(c.zone)})</option>`).join('');
    if (prevVal) chSelect.value = prevVal;
  }

  const countSpan = document.getElementById('contractsCount');
  if (countSpan) countSpan.textContent = `(${contracts.length})`;

  const listContainer = document.getElementById('contractsList');
  if (!listContainer) return;

  if (contracts.length === 0) {
    listContainer.innerHTML = `
      <div class="text-center py-8 text-slate-500 text-xs bg-white rounded-2xl border border-slate-200">
        Aucun contrat enregistré. Utilisez le formulaire ci-dessus pour rédiger un accord.
      </div>
    `;
    return;
  }

  listContainer.innerHTML = contracts.map(ctr => {
    const resteAPayer = Math.max(0, (ctr.montant || 0) - (ctr.acompte || 0));
    return `
      <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">${escapeHtml(ctr.ref)}</span>
            <span class="text-[10px] font-semibold px-2 py-0.5 rounded bg-brand-50 text-brand-700">${escapeHtml(ctr.typeLabel)}</span>
            <span class="text-[10px] text-slate-500">${escapeHtml(ctr.dateCreated)}</span>
          </div>
          <h4 class="text-sm font-bold text-slate-900">${escapeHtml(ctr.objet)}</h4>
          <p class="text-xs text-slate-600">
            <span class="font-semibold text-slate-800">${escapeHtml(ctr.party1Name)}</span> ↔ <span class="font-semibold text-slate-800">${escapeHtml(ctr.party2Name)}</span>
            ${ctr.chantierTitle ? ` • <span class="text-emerald-700">${escapeHtml(ctr.chantierTitle)}</span>` : ''}
          </p>
          <div class="flex flex-wrap gap-3 text-[11px] pt-1">
            <span class="text-slate-900 font-bold">Total : ${(ctr.montant || 0).toLocaleString('fr-FR')} FCFA</span>
            <span class="text-emerald-700">Acompte : ${(ctr.acompte || 0).toLocaleString('fr-FR')} FCFA</span>
            <span class="text-slate-600">Reste : ${resteAPayer.toLocaleString('fr-FR')} FCFA</span>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button onclick="openContractPreviewModal('${escapeHtml(ctr.id)}')" class="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition">
            <i class="fa-solid fa-eye"></i> Aperçu / PDF
          </button>
          <button onclick="shareContractWhatsapp('${escapeHtml(ctr.id)}')" class="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition" title="Partager sur WhatsApp">
            <i class="fa-brands fa-whatsapp text-sm"></i>
          </button>
          <button onclick="deleteContract('${escapeHtml(ctr.id)}')" class="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 text-xs transition" title="Supprimer">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function openContractPreviewModal(contractId) {
  const ctr = contracts.find(item => item.id === contractId);
  if (!ctr) return;
  currentPreviewContractId = ctr.id;

  const penaliteLabels = {
    aucune: "Aucune pénalité financière stipulée.",
    "2pct": "2% du montant total par semaine de retard injustifié.",
    "5pct": "5% du montant total par semaine de retard injustifié.",
    "5000fcfa": "5 000 FCFA par jour calendaire de retard.",
    "10000fcfa": "10 000 FCFA par jour calendaire de retard."
  };

  const garantieLabels = {
    "1mois": "1 mois à compter de la réception des travaux",
    "3mois": "3 mois à compter de la réception des travaux",
    "6mois": "6 mois à compter de la réception des travaux",
    "1an": "1 an (12 mois) à compter de la réception des travaux"
  };

  const reste = Math.max(0, (ctr.montant || 0) - (ctr.acompte || 0));
  const phasesHtml = (ctr.phases && ctr.phases.length > 0)
    ? `
      <table class="w-full border-collapse border border-slate-300 mt-2 text-[11px]">
        <thead>
          <tr class="bg-slate-100">
            <th class="border border-slate-300 px-3 py-1.5 text-left font-bold">Phase / Tranche de paiement</th>
            <th class="border border-slate-300 px-3 py-1.5 text-right font-bold">Montant (FCFA)</th>
          </tr>
        </thead>
        <tbody>
          ${ctr.phases.map(p => `
            <tr>
              <td class="border border-slate-300 px-3 py-1.5">${escapeHtml(p.name)}</td>
              <td class="border border-slate-300 px-3 py-1.5 text-right font-bold">${(p.amount || 0).toLocaleString('fr-FR')} FCFA</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `
    : `<p class="text-slate-600 italic mt-1">Paiement selon l'avancement validé sur chantier.</p>`;

  const body = document.getElementById('contractPreviewBody');
  if (body) {
    body.innerHTML = `
      <div class="border-b-2 border-slate-800 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div>
          <div class="text-[10px] font-bold uppercase tracking-widest text-slate-600">République du Sénégal • BTP & Construction</div>
          <h2 class="text-lg sm:text-xl font-black uppercase text-slate-900">${escapeHtml(ctr.typeLabel)}</h2>
          <p class="text-[11px] text-slate-600">Document établi via Batpro Sénégal • Réf. <strong>${escapeHtml(ctr.ref)}</strong></p>
        </div>
        <div class="text-left sm:text-right text-[11px]">
          <div><strong>Date :</strong> ${escapeHtml(ctr.dateCreated)}</div>
          <div><strong>Chantier :</strong> ${escapeHtml(ctr.chantierTitle || 'Non rattaché')}</div>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
        <div>
          <div class="text-[10px] uppercase font-bold text-slate-500 mb-1">Partie A (Donneur d'ordre)</div>
          <div class="font-bold text-slate-900 text-sm">${escapeHtml(ctr.party1Name)}</div>
          <div class="text-slate-600">Tél : ${escapeHtml(ctr.party1Tel || 'Non renseigné')}</div>
        </div>
        <div>
          <div class="text-[10px] uppercase font-bold text-slate-500 mb-1">Partie B (Exécutant)</div>
          <div class="font-bold text-slate-900 text-sm">${escapeHtml(ctr.party2Name)}</div>
          <div class="text-slate-600">Tél : ${escapeHtml(ctr.party2Tel || 'Non renseigné')}</div>
          ${ctr.party2Zone ? `<div class="text-slate-600">Zone : ${escapeHtml(ctr.party2Zone)}</div>` : ''}
        </div>
      </div>

      <div class="space-y-3 leading-relaxed text-slate-800">
        <div>
          <h4 class="font-black text-slate-900 uppercase border-b border-slate-200 pb-1 mb-1">Article 1 — Objet des Travaux</h4>
          <p>${escapeHtml(ctr.objet)}</p>
        </div>
        <div>
          <h4 class="font-black text-slate-900 uppercase border-b border-slate-200 pb-1 mb-1">Article 2 — Montant et Échéancier</h4>
          <p>
            Montant total convenu : <strong class="text-slate-950">${(ctr.montant || 0).toLocaleString('fr-FR')} FCFA</strong>.<br>
            • Acompte : <strong>${(ctr.acompte || 0).toLocaleString('fr-FR')} FCFA</strong><br>
            • Solde restant : <strong>${reste.toLocaleString('fr-FR')} FCFA</strong>
          </p>
          ${phasesHtml}
        </div>
        <div>
          <h4 class="font-black text-slate-900 uppercase border-b border-slate-200 pb-1 mb-1">Article 3 — Délais et Pénalités</h4>
          <p>
            Début prévu : <strong>${escapeHtml(ctr.dateDebut || 'À la signature')}</strong>
            ${ctr.dateFin ? ` — Fin estimée : <strong>${escapeHtml(ctr.dateFin)}</strong>` : ''}.<br>
            <strong>Pénalité :</strong> ${escapeHtml(penaliteLabels[ctr.penalite] || ctr.penalite)}
          </p>
        </div>
        <div>
          <h4 class="font-black text-slate-900 uppercase border-b border-slate-200 pb-1 mb-1">Article 4 — Garantie Malfaçons</h4>
          <p>Période de garantie convenue : <strong>${escapeHtml(garantieLabels[ctr.garantie] || ctr.garantie)}</strong>.</p>
        </div>
        ${ctr.clauses ? `<div><h4 class="font-black text-slate-900 uppercase border-b border-slate-200 pb-1 mb-1">Article 5 — Clauses Particulières</h4><p>${escapeHtml(ctr.clauses)}</p></div>` : ''}
      </div>

      <div class="pt-4 mt-4 border-t border-slate-300 grid grid-cols-3 gap-4 text-center text-[11px]">
        <div class="border border-slate-300 rounded-xl p-3 h-24 flex flex-col justify-between">
          <span class="font-bold text-slate-700">Signature Partie A<br>(${escapeHtml(ctr.party1Name)})</span>
          <span class="text-[9px] text-slate-400">Lu et approuvé</span>
        </div>
        <div class="border border-slate-300 rounded-xl p-3 h-24 flex flex-col justify-between">
          <span class="font-bold text-slate-700">Signature Partie B<br>(${escapeHtml(ctr.party2Name)})</span>
          <span class="text-[9px] text-slate-400">Lu et approuvé</span>
        </div>
        <div class="border border-slate-300 rounded-xl p-3 h-24 flex flex-col justify-between">
          <span class="font-bold text-slate-700">Témoin</span>
          <span class="text-[9px] text-slate-400">Optionnel</span>
        </div>
      </div>
    `;
  }

  document.getElementById('contractPreviewModal').classList.remove('hidden');
}

function closeContractPreviewModal() {
  document.getElementById('contractPreviewModal').classList.add('hidden');
}

function printContract() {
  document.body.classList.add('printing-contract');
  window.print();
  setTimeout(() => document.body.classList.remove('printing-contract'), 500);
}

function shareContractWhatsapp(contractId) {
  const ctr = contracts.find(c => c.id === contractId);
  if (!ctr) return;
  const reste = Math.max(0, (ctr.montant || 0) - (ctr.acompte || 0));

  const msg = `*🇸🇳 BATPRO SÉNÉGAL — ${ctr.typeLabel.toUpperCase()}*\n` +
    `📄 Réf : ${ctr.ref} (${ctr.dateCreated})\n` +
    `🏗️ Chantier : ${ctr.chantierTitle}\n` +
    `👤 *Partie A :* ${ctr.party1Name}\n` +
    `👷 *Partie B :* ${ctr.party2Name}\n\n` +
    `🔨 *Objet :* ${ctr.objet}\n` +
    `💰 *Montant :* ${(ctr.montant || 0).toLocaleString('fr-FR')} FCFA (Reste : ${reste.toLocaleString('fr-FR')} FCFA)\n` +
    `_Document établi via Batpro Sénégal_`;

  const cleanTel = (ctr.party2Tel || '').replace(/[^0-9]/g, '');
  const url = cleanTel ? `https://wa.me/${cleanTel}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

function deleteContract(contractId) {
  if (!confirm("Supprimer ce contrat ?")) return;
  contracts = contracts.filter(c => c.id !== contractId);
  saveContractsState(null, contractId);
  renderContrats();
  updateGlobalFlashStats();
}

// ---------------------------------------------------------------------------
// 6. PARAMÈTRES IA, CLOUD SUPABASE & SAUVEGARDE JSON
// ---------------------------------------------------------------------------
function openConfigModal() {
  document.getElementById('geminiApiKeyInput').value = localStorage.getItem('batpro_gemini_key') || '';
  const cfg = BatproCloud.getConfig();
  if (document.getElementById('supabaseUrlInput')) document.getElementById('supabaseUrlInput').value = cfg.url;
  if (document.getElementById('supabaseAnonKeyInput')) document.getElementById('supabaseAnonKeyInput').value = cfg.anonKey;
  if (document.getElementById('paymentEndpointInput')) document.getElementById('paymentEndpointInput').value = cfg.paymentEndpoint;
  if (document.getElementById('stripeLinkInput')) document.getElementById('stripeLinkInput').value = cfg.stripeLink;
  if (document.getElementById('wavePayLinkInput')) document.getElementById('wavePayLinkInput').value = cfg.wavePayLink;
  if (document.getElementById('omPayLinkInput')) document.getElementById('omPayLinkInput').value = cfg.omPayLink;
  updateCloudStatusUI();
  document.getElementById('configModal').classList.remove('hidden');
}

function closeConfigModal() {
  document.getElementById('configModal').classList.add('hidden');
}

function saveGeminiKey() {
  const key = document.getElementById('geminiApiKeyInput').value.trim();
  if (key) localStorage.setItem('batpro_gemini_key', key);
  else localStorage.removeItem('batpro_gemini_key');
  saveCloudConfig(false);
  alert("✅ Paramètres enregistrés !");
  closeConfigModal();
}

function saveCloudConfig(showAlert = true) {
  const fieldMap = [
    [document.getElementById('supabaseUrlInput'), 'batpro_supabase_url'],
    [document.getElementById('supabaseAnonKeyInput'), 'batpro_supabase_key'],
    [document.getElementById('paymentEndpointInput'), 'batpro_payment_endpoint'],
    [document.getElementById('stripeLinkInput'), 'batpro_stripe_link'],
    [document.getElementById('wavePayLinkInput'), 'batpro_wave_link'],
    [document.getElementById('omPayLinkInput'), 'batpro_om_link']
  ];
  fieldMap.forEach(([el, storageKey]) => {
    if (!el) return;
    const val = el.value.trim();
    if (val) localStorage.setItem(storageKey, val);
    else localStorage.removeItem(storageKey);
  });

  updateCloudStatusUI();
  updateProUIState();
  if (showAlert) alert("☁️ Configuration enregistrée !");
}

async function testAndSyncCloudNow() {
  saveCloudConfig(false);
  if (!BatproCloud.isConfigured()) {
    alert("⚠️ Saisissez l'URL Supabase et la clé publique Anon Key.");
    return;
  }

  if (BatproCloud.isAuthenticated()) {
    await BatproCloud.pushAllLocal();
  }
  const pulled = await BatproCloud.pullAll();

  if (pulled.ok) {
    renderWorkers();
    renderChantiers();
    renderContrats();
    updateGlobalFlashStats();
    updateCloudStatusUI();
    alert(`✅ Connexion Supabase active !\nOuvriers en ligne : ${pulled.counts.workers}${BatproCloud.isAuthenticated() ? ` • Chantiers : ${pulled.counts.chantiers}` : ' (Connectez-vous pour synchroniser vos chantiers privés)'}`);
  } else {
    alert("⚠️ Impossible de joindre Supabase. Vérifiez l'URL, la clé Anon et que supabase/schema.sql a bien été exécuté.");
  }
}

function disconnectCloud() {
  localStorage.removeItem('batpro_supabase_url');
  localStorage.removeItem('batpro_supabase_key');
  localStorage.removeItem('batpro_payment_endpoint');
  if (document.getElementById('supabaseUrlInput')) document.getElementById('supabaseUrlInput').value = '';
  if (document.getElementById('supabaseAnonKeyInput')) document.getElementById('supabaseAnonKeyInput').value = '';
  if (document.getElementById('paymentEndpointInput')) document.getElementById('paymentEndpointInput').value = '';
  updateCloudStatusUI();
  updateProUIState();
  alert("Configuration Cloud locale effacée.");
}

// ---------------------------------------------------------------------------
// 7. INITIALISATION & SERVICE WORKER PWA
// ---------------------------------------------------------------------------
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => reg.update())
      .catch(err => console.log('SW registration error:', err));
  });
}

window.addEventListener('online', updateCloudStatusUI);
window.addEventListener('offline', updateCloudStatusUI);

document.addEventListener('DOMContentLoaded', async () => {
  renderWorkers();
  renderChantiers();
  renderContrats();
  calculateMaterials();
  updateGlobalFlashStats();
  updateProUIState();
  updateCloudStatusUI();
  await handlePaymentReturnFromUrl();
  await verifySavedProSession();

  if (BatproCloud.isConfigured() && navigator.onLine) {
    const res = await BatproCloud.pullAll();
    if (res.ok) {
      renderWorkers();
      renderChantiers();
      renderContrats();
      updateGlobalFlashStats();
      updateCloudStatusUI();
    }
  }
});
