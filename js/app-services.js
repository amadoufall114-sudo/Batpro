// ============================================================================
// BATPRO SÉNÉGAL - NETTOYAGE, CONTRATS (OPTION 2), IA/DEVIS, PRO & CONFIG
// ============================================================================

// ---------------------------------------------------------------------------
// 1. NETTOYAGE FIN DE CHANTIER, CANAPÉ, VOITURE, TAPIS
// ---------------------------------------------------------------------------
function selectCleaningService(service) {
  switchTab('nettoyage');
  let catKey = 'fin_chantier';
  if (typeof service === 'string') {
    const s = service.toLowerCase();
    if (s.includes('canap') || s.includes('salon')) catKey = 'salons_canapes';
    else if (s.includes('auto') || s.includes('voiture')) catKey = 'pressing_auto';
    else if (s.includes('tapis') || s.includes('moquette')) catKey = 'tapis_moquettes';
    else catKey = 'fin_chantier';
  }

  const catSelect = document.getElementById('cleanCategorySelect');
  if (catSelect) {
    catSelect.value = catKey;
    onCleaningCategoryChange();
  }
  const formElem = document.getElementById('cleaningBookingForm');
  if (formElem) {
    formElem.scrollIntoView({ behavior: 'smooth' });
  }
}

function onCleaningCategoryChange() {
  const catSelect = document.getElementById('cleanCategorySelect');
  if (!catSelect) return;
  const catKey = catSelect.value;
  const catData = CLEANING_CATALOG[catKey] || CLEANING_CATALOG.fin_chantier;
  const formulaSelect = document.getElementById('cleanFormulaSelect');

  if (formulaSelect) {
    formulaSelect.innerHTML = catData.formulas.map((f, idx) => `
      <option value="${escapeHtml(f.id)}" data-price="${f.price}" ${idx === 1 ? 'selected' : (idx === 0 && catData.formulas.length < 2 ? 'selected' : '')}>
        ${escapeHtml(f.name)} — ${f.price.toLocaleString('fr-FR')} FCFA
      </option>
    `).join('');
  }

  calcCleaningEstimate();
}

function adjustCleanQty(delta) {
  const input = document.getElementById('cleanQtyInput');
  if (!input) return;
  let val = parseInt(input.value) || 1;
  val = Math.max(1, Math.min(20, val + delta));
  input.value = val;
  calcCleaningEstimate();
}

function calcCleaningEstimate() {
  const catSelect = document.getElementById('cleanCategorySelect');
  if (!catSelect) return 25000;
  const catKey = catSelect.value;
  const catData = CLEANING_CATALOG[catKey] || CLEANING_CATALOG.fin_chantier;

  const formulaSelect = document.getElementById('cleanFormulaSelect');
  if (!formulaSelect || !formulaSelect.options.length) {
    onCleaningCategoryChange();
    return 25000;
  }

  const selectedOpt = formulaSelect.selectedOptions[0];
  const formulaId = selectedOpt ? selectedOpt.value : catData.formulas[0].id;
  const formulaObj = catData.formulas.find(f => f.id === formulaId) || catData.formulas[0];
  const unitPrice = formulaObj.price;

  const qtyInput = document.getElementById('cleanQtyInput');
  const qty = qtyInput ? (parseInt(qtyInput.value) || 1) : 1;
  const subtotal = unitPrice * qty;

  const extras = [];
  let extrasTotal = 0;

  const optVitres = document.getElementById('optVitres');
  if (optVitres && optVitres.checked) {
    extras.push({ name: "Baies vitrées & balcons", price: 5000 });
    extrasTotal += 5000;
  }
  const optParfum = document.getElementById('optParfum');
  if (optParfum && optParfum.checked) {
    extras.push({ name: "Traitement anti-acariens & Parfum Thiouraye", price: 2000 });
    extrasTotal += 2000;
  }
  const optGravats = document.getElementById('optGravats');
  if (optGravats && optGravats.checked) {
    extras.push({ name: "Évacuation gravats chantier", price: 10000 });
    extrasTotal += 10000;
  }
  const optExpress = document.getElementById('optExpress');
  if (optExpress && optExpress.checked) {
    extras.push({ name: "Intervention express (< 3h)", price: 3000 });
    extrasTotal += 3000;
  }

  const grandTotal = subtotal + extrasTotal;

  currentCleanEstimate = {
    categoryKey: catKey,
    categoryTitle: catData.title,
    formulaId: formulaObj.id,
    formulaName: formulaObj.name,
    unitPrice: unitPrice,
    qty: qty,
    extras: extras,
    extrasTotal: extrasTotal,
    grandTotal: grandTotal
  };

  const costElem = document.getElementById('cleanEstimateCost');
  if (costElem) costElem.textContent = grandTotal.toLocaleString('fr-FR') + ' FCFA';

  const breakdownElem = document.getElementById('cleanEstimateBreakdown');
  if (breakdownElem) {
    let text = `${unitPrice.toLocaleString('fr-FR')} F x ${qty}`;
    if (extrasTotal > 0) text += ` + ${extrasTotal.toLocaleString('fr-FR')} F options`;
    breakdownElem.textContent = text;
  }

  const dateInput = document.getElementById('cleanDate');
  if (dateInput && !dateInput.value) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    dateInput.value = tomorrow.toISOString().split('T')[0];
  }

  return grandTotal;
}

function handleCleaningSubmit(e) {
  e.preventDefault();
  calcCleaningEstimate();

  const name = document.getElementById('cleanClientName').value.trim();
  const phone = document.getElementById('cleanClientPhone').value.trim();
  const location = document.getElementById('cleanClientLocation').value.trim();
  const date = document.getElementById('cleanDate').value || 'Dès que possible';
  const timeSlotSelect = document.getElementById('cleanTimeSlot');
  const timeSlotText = timeSlotSelect ? timeSlotSelect.selectedOptions[0].text : 'Matinée';
  const notes = document.getElementById('cleanNotes').value.trim() || 'Aucune consigne particulière';

  const bookingRecord = {
    id: 'bk_' + Date.now(),
    client_name: name,
    client_phone: phone,
    location: location,
    preferred_date: date,
    time_slot: timeSlotText,
    category_title: currentCleanEstimate.categoryTitle,
    formula_name: currentCleanEstimate.formulaName,
    qty: currentCleanEstimate.qty,
    extras: currentCleanEstimate.extras,
    grand_total: currentCleanEstimate.grandTotal,
    notes: notes,
    status: 'pending'
  };
  cleaningBookings.unshift(bookingRecord);
  localStorage.setItem('batpro_cleaning_bookings', JSON.stringify(cleaningBookings));
  if (BatproCloud.isConfigured()) {
    BatproCloud.upsert('cleaning_bookings', bookingRecord);
  }

  let extrasTxt = "Aucune";
  if (currentCleanEstimate.extras.length > 0) {
    extrasTxt = currentCleanEstimate.extras.map(x => `• ${x.name} (+${x.price.toLocaleString('fr-FR')} F)`).join('\n');
  }

  const orderMsg = `*🧼 BATPRO SERVICES - RÉSERVATION NETTOYAGE & ENTRETIEN*\n` +
    `-----------------------------------------\n` +
    `👤 *Client :* ${name}\n` +
    `📞 *Téléphone :* ${phone}\n` +
    `📍 *Lieu d'intervention :* ${location}\n` +
    `📅 *Date souhaitée :* ${date} (${timeSlotText})\n\n` +
    `✨ *Prestation :* ${currentCleanEstimate.categoryTitle}\n` +
    `🏢 *Formule choisie :* ${currentCleanEstimate.formulaName}\n` +
    `🔢 *Quantité :* ${currentCleanEstimate.qty} unité(s)\n` +
    `➕ *Options complémentaires :*\n${extrasTxt}\n` +
    `📝 *Remarques :* ${notes}\n` +
    `-----------------------------------------\n` +
    `💰 *MONTANT TOTAL NET : ${currentCleanEstimate.grandTotal.toLocaleString('fr-FR')} FCFA*\n\n` +
    `_Demande envoyée via Batpro Sénégal • Paiement après intervention_`;

  window.open(`https://wa.me/221774501234?text=${encodeURIComponent(orderMsg)}`, '_blank');
  alert("✅ Votre réservation a été enregistrée et transmise ! L'équipe Batpro Services va confirmer le passage des techniciens à votre adresse.");
}

function openCleanDevisModal() {
  calcCleaningEstimate();

  const name = document.getElementById('cleanClientName').value.trim() || "Client Particulier / Chantier";
  const phone = document.getElementById('cleanClientPhone').value.trim() || "Non spécifié";
  const location = document.getElementById('cleanClientLocation').value.trim() || "Dakar & Régions";
  const date = document.getElementById('cleanDate').value || new Date().toISOString().split('T')[0];
  const timeSlotSelect = document.getElementById('cleanTimeSlot');
  const timeSlotText = timeSlotSelect ? timeSlotSelect.selectedOptions[0].text : 'Matinée';

  const randomRef = 'DEV-NET-' + Math.floor(1000 + Math.random() * 9000);
  document.getElementById('cleanDevisRef').textContent = 'RÉF : ' + randomRef;
  document.getElementById('cleanDevisDate').textContent = 'Date : ' + new Date().toLocaleDateString('fr-FR');
  document.getElementById('cleanDevisClientName').textContent = name;
  document.getElementById('cleanDevisClientPhone').textContent = 'Tél : ' + phone;
  document.getElementById('cleanDevisLocation').textContent = location;
  document.getElementById('cleanDevisDateTime').textContent = `Intervention : ${date} • ${timeSlotText}`;

  let html = `
    <div class="flex justify-between items-center py-1.5 border-b border-slate-800 text-slate-200">
      <div>
        <span class="font-bold text-white">${escapeHtml(currentCleanEstimate.formulaName)}</span>
        <span class="text-[10px] text-slate-400 block">${escapeHtml(currentCleanEstimate.categoryTitle)} • Quantité : ${currentCleanEstimate.qty}</span>
      </div>
      <span class="font-mono font-bold text-white">${(currentCleanEstimate.unitPrice * currentCleanEstimate.qty).toLocaleString('fr-FR')} FCFA</span>
    </div>
  `;

  if (currentCleanEstimate.extras.length > 0) {
    currentCleanEstimate.extras.forEach(x => {
      html += `
        <div class="flex justify-between items-center py-1 border-b border-slate-800/60 text-slate-300 text-[11px]">
          <span>Option : ${escapeHtml(x.name)}</span>
          <span class="font-mono text-slate-200">+ ${x.price.toLocaleString('fr-FR')} FCFA</span>
        </div>
      `;
    });
  }

  document.getElementById('cleanDevisItemsTable').innerHTML = html;
  document.getElementById('cleanDevisTotal').textContent = currentCleanEstimate.grandTotal.toLocaleString('fr-FR') + ' FCFA';

  document.getElementById('cleanDevisModal').classList.remove('hidden');
}

function closeCleanDevisModal() {
  document.getElementById('cleanDevisModal').classList.add('hidden');
}

function printCleanDevis() {
  document.body.classList.add('printing-clean');
  window.print();
  setTimeout(() => document.body.classList.remove('printing-clean'), 500);
}

function shareCleanDevisWhatsapp() {
  const name = document.getElementById('cleanDevisClientName').textContent;
  const ref = document.getElementById('cleanDevisRef').textContent;
  const total = document.getElementById('cleanDevisTotal').textContent;
  const loc = document.getElementById('cleanDevisLocation').textContent;

  const txt = `*📄 BATPRO SERVICES SÉNÉGAL - DEVIS PROFORMA*\n` +
    `-----------------------------------------\n` +
    `${ref}\n` +
    `👤 *Client :* ${name}\n` +
    `📍 *Lieu :* ${loc}\n` +
    `✨ *Prestation :* ${currentCleanEstimate.formulaName} (Qté: ${currentCleanEstimate.qty})\n` +
    `💰 *TOTAL NET À PAYER : ${total}*\n` +
    `-----------------------------------------\n` +
    `Moyens acceptés : Wave, Orange Money, Cash.\n` +
    `_Équipe certifiée Batpro Sénégal_`;

  window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank');
}

// ---------------------------------------------------------------------------
// 2. MONÉTISATION BATPRO PRO (WAVE / ORANGE MONEY VIA PAYDUNYA + STRIPE + DÉMO)
// ---------------------------------------------------------------------------
let selectedProPlanType = 'mensuel';
let selectedProPlanAmount = 2000;

const PRO_METHOD_META = {
  Wave: {
    contactLabel: 'Votre numéro mobile sénégalais *',
    contactPlaceholder: 'Ex: 77 123 45 67',
    txPlaceholder: 'Ex: TX-WAVE-89412',
    btnLabel: 'Payer via Wave',
    btnClass: 'w-full py-2.5 px-3 rounded-xl font-bold bg-gradient-to-r from-sky-500 to-cyan-600 hover:opacity-95 text-white transition shadow-lg flex items-center justify-center gap-2 text-xs',
    hintClass: 'bg-sky-950/40 border border-sky-500/30 rounded-xl px-3 py-2 text-[11px] text-sky-200 leading-relaxed',
    hintHtml: '📱 <strong>Wave Sénégal :</strong> paiement rapide via lien Wave Business ou PayDunya avec confirmation automatique.',
    activeBorder: 'border-2 border-sky-400'
  },
  OrangeMoney: {
    contactLabel: 'Votre numéro mobile sénégalais *',
    contactPlaceholder: 'Ex: 77 123 45 67',
    txPlaceholder: 'Ex: OM-241218-9921',
    btnLabel: 'Payer via Orange Money',
    btnClass: 'w-full py-2.5 px-3 rounded-xl font-bold bg-gradient-to-r from-orange-500 to-amber-600 hover:opacity-95 text-white transition shadow-lg flex items-center justify-center gap-2 text-xs',
    hintClass: 'bg-amber-950/40 border border-amber-500/30 rounded-xl px-3 py-2 text-[11px] text-amber-200 leading-relaxed',
    hintHtml: '🟠 <strong>Orange Money Sénégal :</strong> validation par lien PayDunya / Orange Money ou saisie du code de transaction.',
    activeBorder: 'border-2 border-amber-400'
  },
  Stripe: {
    contactLabel: 'E-mail ou téléphone (reçu Stripe) *',
    contactPlaceholder: 'Ex: client@exemple.com ou +33 6 12 34 56 78',
    txPlaceholder: 'Ex: cs_live_... ou pi_3Q...',
    btnLabel: 'Payer par Carte (Stripe)',
    btnClass: 'w-full py-2.5 px-3 rounded-xl font-bold bg-gradient-to-r from-indigo-500 to-violet-600 hover:opacity-95 text-white transition shadow-lg flex items-center justify-center gap-2 text-xs',
    hintClass: 'bg-indigo-950/40 border border-indigo-500/30 rounded-xl px-3 py-2 text-[11px] text-indigo-200 leading-relaxed',
    hintHtml: '💳 <strong>Stripe (Visa, Mastercard, Apple Pay) :</strong> idéal pour la diaspora et les paiements par carte bancaire.',
    activeBorder: 'border-2 border-indigo-400'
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
    labelEl.classList.remove('border-2', 'border-sky-400', 'border-amber-400', 'border-indigo-400', 'border', 'border-sky-500/40', 'border-amber-500/40', 'border-indigo-500/40');
    if (m === method) {
      meta.activeBorder.split(' ').forEach(c => labelEl.classList.add(c));
    } else {
      labelEl.classList.add('border', m === 'Wave' ? 'border-sky-500/40' : (m === 'OrangeMoney' ? 'border-amber-500/40' : 'border-indigo-500/40'));
    }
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
  document.querySelectorAll('.pro-plan-card').forEach(el => el.classList.remove('ring-2', 'ring-white'));
  const target = document.getElementById('proPlan-' + type);
  if (target) target.classList.add('ring-2', 'ring-white');
}

function updateProUIState() {
  const badge = document.getElementById('userProBadge');
  const statusHint = document.getElementById('proPaymentBackendNotice');
  if (badge) {
    if (isUserPro) {
      badge.classList.remove('hidden');
      badge.textContent = proSubscriptionMode === 'verified' ? '👑 PRO CERTIFIÉ' : '👑 PRO (DÉMO)';
    } else {
      badge.classList.add('hidden');
    }
  }
  if (statusHint) {
    const cfg = BatproCloud.getConfig();
    const hasDirectLinks = Boolean(cfg.stripeLink || cfg.wavePayLink || cfg.omPayLink);
    if (cfg.paymentEndpoint || BatproCloud.isConfigured()) {
      statusHint.innerHTML = `<span class="text-emerald-400 font-bold">🛡️ Paiement serveur actif :</span> payez en 1 clic (Wave, Orange Money, Stripe) ou vérifiez votre référence de transaction.`;
    } else if (hasDirectLinks) {
      statusHint.innerHTML = `<span class="text-sky-400 font-bold">🔗 Liens marchands directs actifs :</span> cliquez sur <strong>Payer</strong> pour régler via votre lien configuré, puis validez.`;
    } else {
      statusHint.innerHTML = `<span class="text-amber-400 font-bold">ℹ️ Aucun serveur ou lien configuré :</span> connectez PayDunya/Stripe dans ⚙️ Paramètres ou testez avec le <strong>Mode Démo Local</strong>.`;
    }
  }
  onProPayMethodChange(getSelectedProPayMethod());
}

async function startProCheckout() {
  const contact = document.getElementById('proPhoneInput').value.trim();
  const method = getSelectedProPayMethod();

  if (!contact) {
    alert(method === 'Stripe'
      ? "Veuillez renseigner votre e-mail ou téléphone pour le reçu Stripe."
      : "Veuillez renseigner votre numéro de téléphone mobile sénégalais.");
    return;
  }

  const cfg = BatproCloud.getConfig();
  const baseReturnUrl = window.location.href.split('?')[0].split('#')[0];

  // 1. Parcours lien marchand direct configuré sans serveur (ou sans endpoint)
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
        window.open(targetUrl, '_blank', 'noopener');
        alert(`🔗 Page de paiement ${method} ouverte (${selectedProPlanAmount.toLocaleString('fr-FR')} FCFA).\n\nUne fois le règlement effectué, saisissez la référence reçue puis cliquez sur « Vérifier & Activer PRO ».`);
      } else {
        // Code USSD Orange Money (#144#...)
        alert(`🟠 Paiement Orange Money (${selectedProPlanAmount.toLocaleString('fr-FR')} FCFA)\n\nComposez le code marchand : ${targetUrl}\nPuis saisissez votre référence de transaction SMS et cliquez sur « Vérifier & Activer PRO ».`);
      }
      return;
    }

    alert(`ℹ️ Aucun lien ou serveur ${method} n'est encore configuré.\n\nAllez dans ⚙️ Paramètres pour ajouter votre URL Edge Function (PayDunya / Stripe) ou vos liens directs Wave / Orange Money / Stripe, ou cliquez sur « Mode Démo Local » pour tester maintenant.`);
    return;
  }

  // 2. Parcours Checkout serveur (Supabase Edge Function -> PayDunya Wave/OM ou Stripe Checkout)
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

  if (result && result.ok && result.checkoutUrl) {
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
    window.location.href = result.checkoutUrl;
    return;
  }

  alert(`⚠️ Impossible d'ouvrir le paiement ${method} : ${result?.message || 'Vérifiez la configuration PayDunya / Stripe sur votre Edge Function.'}`);
}

async function confirmProSubscription() {
  const phone = document.getElementById('proPhoneInput').value.trim();
  const txRef = (document.getElementById('proTxRefInput')?.value || '').trim();
  const method = getSelectedProPayMethod();

  if (!phone) {
    alert(method === 'Stripe'
      ? "Veuillez renseigner votre e-mail ou téléphone pour le reçu Stripe."
      : "Veuillez renseigner votre numéro de téléphone mobile sénégalais.");
    return;
  }

  const cfg = BatproCloud.getConfig();
  if (cfg.paymentEndpoint || BatproCloud.isConfigured()) {
    if (!txRef) {
      alert(`Veuillez saisir la référence de transaction ${method} (ou cliquez d'abord sur « ${PRO_METHOD_META[method]?.btnLabel || 'Payer'} »).`);
      return;
    }
    const result = await BatproCloud.verifyProSubscription(phone, txRef, selectedProPlanType, selectedProPlanAmount, method);
    if (result && result.verified) {
      isUserPro = true;
      proSubscriptionMode = 'verified';
      localStorage.setItem('batpro_is_pro', 'true');
      localStorage.setItem('batpro_pro_mode', 'verified');
      localStorage.removeItem('batpro_pending_tx');
      updateProUIState();
      alert(`✅ Paiement confirmé par le serveur (${selectedProPlanAmount.toLocaleString('fr-FR')} FCFA via ${method}). Votre licence Batpro PRO Certifié est active !`);
      closeProModal();
    } else {
      alert(`❌ Paiement non encore confirmé côté serveur : ${result?.message || 'Référence introuvable ou en attente.'}`);
    }
  } else {
    activateProDemoMode(phone, method);
  }
}

async function handlePaymentReturnFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const status = params.get('payment_status');
  const sessionId = params.get('session_id') || params.get('tx_ref') || params.get('token');
  if (!status && !sessionId) return;

  if (status === 'cancel') {
    window.history.replaceState({}, document.title, window.location.pathname);
    alert("ℹ️ Paiement annulé. Vous pouvez réessayer à tout moment depuis Batpro PRO.");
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
        localStorage.setItem('batpro_is_pro', 'true');
        localStorage.setItem('batpro_pro_mode', 'verified');
        localStorage.removeItem('batpro_pending_tx');
        updateProUIState();
        alert(`✅ Paiement ${method} confirmé automatiquement ! Votre licence Batpro PRO Certifié est active.`);
      }
    }
  }
}

function activateProDemoMode(phone = '', method = getSelectedProPayMethod()) {
  isUserPro = true;
  proSubscriptionMode = 'demo';
  localStorage.setItem('batpro_is_pro', 'true');
  localStorage.setItem('batpro_pro_mode', 'demo');
  updateProUIState();
  alert(`🧪 Mode Aperçu / Démo PRO activé localement (${phone || 'Test appareil'} - ${method}).\n\nRemarque : Pour encaisser de vrais paiements clients, connectez PayDunya / Stripe dans Paramètres.`);
  closeProModal();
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
    lbl1.textContent = "Longueur du mur (mètres)";
    lbl2.textContent = "Hauteur du mur (mètres)";
  } else if (type === 'dalle') {
    lbl1.textContent = "Surface de la dalle (m²)";
    lbl2.textContent = "Épaisseur de la dalle (cm, ex: 12)";
  } else if (type === 'crepissage') {
    lbl1.textContent = "Surface totale des murs à crépir (m²)";
    lbl2.textContent = "Nombre de couches (1 ou 2)";
  }
  calculateMaterials();
}

function calculateMaterials() {
  const type = document.getElementById('calcType').value;
  const dim1 = parseFloat(document.getElementById('calcDim1').value) || 0;
  const dim2 = parseFloat(document.getElementById('calcDim2').value) || 0;
  const container = document.getElementById('calcList');
  const totalCostEl = document.getElementById('calcTotalCost');
  if (!container || !totalCostEl) return;

  const items = [];
  const CIMENT_PRIX_SAC = 3800;
  const BRIQUE15_PRIX = 350;
  const BRIQUE20_PRIX = 450;
  const SABLE_PRIX_M3 = 6000;
  const GRAVIER_PRIX_M3 = 14000;
  const FER10_PRIX_BARRE = 3700;
  const FER8_PRIX_BARRE = 2600;

  if (type === 'cloture') {
    const perimetre = dim1;
    const hauteur = dim2;
    const surface = perimetre * hauteur;
    const nbBriques = Math.round(surface * 13.5);
    const nbPoteaux = Math.ceil(perimetre / 3) + 1;
    const sacsBriques = Math.ceil(nbBriques / 55);
    const sacsPoteaux = nbPoteaux * 2;
    const nbSacsCiment = sacsBriques + sacsPoteaux;
    const m3Sable = (nbSacsCiment * 0.16).toFixed(1);
    const m3Gravier = (nbPoteaux * 0.25).toFixed(1);
    const barresFer10 = nbPoteaux * 4;
    const barresFer8 = nbPoteaux * 2;

    items.push({ name: "Parpaings de 15 cm", qty: `${nbBriques} unités`, cost: nbBriques * BRIQUE15_PRIX });
    items.push({ name: "Ciment Sococim / Dangote (50kg)", qty: `${nbSacsCiment} sacs`, cost: nbSacsCiment * CIMENT_PRIX_SAC });
    items.push({ name: "Fer HA 10 (Poteaux & Chaînage)", qty: `${barresFer10} barres`, cost: barresFer10 * FER10_PRIX_BARRE });
    items.push({ name: "Fer HA 8 (Cadres étriers)", qty: `${barresFer8} barres`, cost: barresFer8 * FER8_PRIX_BARRE });
    items.push({ name: "Sable de dune / carrière", qty: `${m3Sable} m³`, cost: Math.round(m3Sable * SABLE_PRIX_M3) });
    items.push({ name: "Gravier concassé", qty: `${m3Gravier} m³`, cost: Math.round(m3Gravier * GRAVIER_PRIX_M3) });
  } else if (type === 'mur15' || type === 'mur20') {
    const surface = dim1 * dim2;
    const nbBriques = Math.round(surface * 13.5);
    const prixBrique = (type === 'mur15') ? BRIQUE15_PRIX : BRIQUE20_PRIX;
    const nbSacsCiment = Math.ceil(nbBriques / 55);
    const m3Sable = (nbSacsCiment * 0.15).toFixed(1);

    items.push({ name: `Briques de ${type === 'mur15' ? '15 cm' : '20 cm'}`, qty: `${nbBriques} unités`, cost: nbBriques * prixBrique });
    items.push({ name: "Ciment Sococim / Dangote (50kg)", qty: `${nbSacsCiment} sacs`, cost: nbSacsCiment * CIMENT_PRIX_SAC });
    items.push({ name: "Sable de dune / carrière", qty: `${m3Sable} m³`, cost: Math.round(m3Sable * SABLE_PRIX_M3) });
  } else if (type === 'dalle') {
    const surface = dim1;
    const epaisseurM = (dim2 || 12) / 100;
    const volumeBeton = surface * epaisseurM;
    const nbSacsCiment = Math.ceil(volumeBeton * 7);
    const m3Sable = (volumeBeton * 0.5).toFixed(1);
    const m3Gravier = (volumeBeton * 0.8).toFixed(1);
    const barresFer = Math.ceil(surface * 1.5);

    items.push({ name: "Ciment 42.5R (Dosage 350kg/m³)", qty: `${nbSacsCiment} sacs`, cost: nbSacsCiment * CIMENT_PRIX_SAC });
    items.push({ name: "Gravier concassé", qty: `${m3Gravier} m³`, cost: Math.round(m3Gravier * GRAVIER_PRIX_M3) });
    items.push({ name: "Sable propre", qty: `${m3Sable} m³`, cost: Math.round(m3Sable * SABLE_PRIX_M3) });
    items.push({ name: "Fer à béton HA 10 (barres de 12m)", qty: `${barresFer} barres`, cost: barresFer * FER10_PRIX_BARRE });
  } else if (type === 'crepissage') {
    const surface = dim1 * (dim2 || 1);
    const nbSacsCiment = Math.ceil(surface / 16);
    const m3Sable = (nbSacsCiment * 0.18).toFixed(1);

    items.push({ name: "Ciment pour enduit (50kg)", qty: `${nbSacsCiment} sacs`, cost: nbSacsCiment * CIMENT_PRIX_SAC });
    items.push({ name: "Sable fin tamisé", qty: `${m3Sable} m³`, cost: Math.round(m3Sable * SABLE_PRIX_M3) });
  }

  const totalCost = items.reduce((sum, item) => sum + item.cost, 0);
  lastCalculatedItems = items;
  lastCalculatedTotal = totalCost;

  container.innerHTML = items.map(it => `
    <div class="bg-slate-800 p-2.5 rounded-lg border border-slate-700">
      <span class="text-slate-400 block text-[10px]">${escapeHtml(it.name)}</span>
      <span class="text-white font-bold text-xs">${escapeHtml(it.qty)}</span>
      <span class="block text-emerald-400 font-semibold text-[10px] mt-0.5">${it.cost.toLocaleString('fr-FR')} FCFA</span>
    </div>
  `).join('');

  totalCostEl.textContent = totalCost.toLocaleString('fr-FR') + ' FCFA';
}

function openDevisModal() {
  if (lastCalculatedItems.length === 0) calculateMaterials();

  document.getElementById('devisDate').textContent = "Établi le " + new Date().toLocaleDateString('fr-FR');
  const laborCost = Math.round(lastCalculatedTotal * 0.35);
  const contingency = Math.round((lastCalculatedTotal + laborCost) * 0.05);
  const grandTotal = lastCalculatedTotal + laborCost + contingency;

  document.getElementById('devisItemsTable').innerHTML = lastCalculatedItems.map(it => `
    <div class="flex justify-between py-1 border-b border-slate-800">
      <span class="text-slate-300">${escapeHtml(it.name)} (${escapeHtml(it.qty)})</span>
      <span class="font-bold text-white">${it.cost.toLocaleString('fr-FR')} FCFA</span>
    </div>
  `).join('');

  document.getElementById('devisLaborCost').textContent = laborCost.toLocaleString('fr-FR') + ' FCFA';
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
  const grandTotal = document.getElementById('devisGrandTotal').textContent;
  const devisMsg = `*🇸🇳 BATPRO - DEVIS ESTIMATIF CHANTIER*\n` +
    `-----------------------------------------\n` +
    `📅 Date : ${new Date().toLocaleDateString('fr-FR')}\n` +
    `🏗️ Type : ${document.getElementById('calcType').selectedOptions[0].text}\n\n` +
    `📦 *FOURNITURES & MATÉRIAUX :*\n` +
    lastCalculatedItems.map(it => `• ${it.name} : ${it.qty} (${it.cost.toLocaleString('fr-FR')} FCFA)`).join('\n') +
    `\n\n👷 *Main d'œuvre estimée :* ${document.getElementById('devisLaborCost').textContent}\n` +
    `🛡️ *Aléas (5%) :* ${document.getElementById('devisContingency').textContent}\n` +
    `-----------------------------------------\n` +
    `💰 *TOTAL GLOBAL CLÉ EN MAIN :* ${grandTotal}\n\n` +
    `_Devis généré sur Batpro Sénégal_`;

  window.open(`https://wa.me/?text=${encodeURIComponent(devisMsg)}`, '_blank');
}

// ---------------------------------------------------------------------------
// 4. SCAN REÇU (VISION GEMINI RÉELLE + FALLBACK DÉMO) & ASSISTANT IA
// ---------------------------------------------------------------------------
function openScanModal() {
  document.getElementById('scanModal').classList.remove('hidden');
}

function closeScanModal() {
  document.getElementById('scanModal').classList.add('hidden');
}

async function handleReceiptSelected(e) {
  const file = e.target.files[0];
  if (!file) return;

  document.getElementById('scanFileName').textContent = 'Reçu chargé : ' + file.name;
  const output = document.getElementById('scanAiOutput');
  const text = document.getElementById('scanAiText');
  output.classList.remove('hidden');
  text.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-amber-400 mr-1.5"></i> Compression & analyse par Gemini Vision en cours...';

  const apiKey = localStorage.getItem('batpro_gemini_key');
  try {
    const compressedDataUrl = await compressImageFile(file, 1024, 0.78);
    if (apiKey) {
      const base64Data = compressedDataUrl.split(',')[1];
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: "Analyse cette facture ou reçu de quincaillerie au Sénégal. Extrais les matériaux (ciment, fer, sable, briques, etc.), leurs quantités, les prix unitaires et le montant total en FCFA sous forme de liste concise. Indique si un prix semble anormal par rapport au marché sénégalais." },
              { inline_data: { mime_type: "image/jpeg", data: base64Data } }
            ]
          }]
        })
      });
      const data = await res.json();
      const extracted = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (extracted) {
        text.innerHTML = `<div class="whitespace-pre-line">${escapeHtml(extracted)}</div>`;
        return;
      }
    }
  } catch (err) {
    console.warn("Erreur analyse Vision, affichage exemple démo:", err);
  }

  setTimeout(() => {
    text.innerHTML = `
      <strong>Aperçu exemple (démo locale — ajoutez votre clé Gemini dans ⚙️ Paramètres pour analyser de vraies photos) :</strong><br>
      • 50 sacs Ciment Sococim 42.5 = 190 000 FCFA<br>
      • 1 camion de sable 8m³ = 48 000 FCFA<br>
      • 2 rouleaux fil de fer = 12 000 FCFA<br>
      <span class="text-emerald-400 font-bold block mt-1">Total exemple : 250 000 FCFA.</span>
    `;
  }, 600);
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
    const transcript = event.results[0][0].transcript;
    document.getElementById('aiInput').value = transcript;
    stopVoiceInput();
    sendAiMessage();
  };

  recognition.onerror = () => stopVoiceInput();
  recognition.onend = () => stopVoiceInput();
}

function toggleVoiceInput() {
  if (!recognition) {
    alert("La reconnaissance vocale n'est pas supportée sur ce navigateur. Vous pouvez taper au clavier.");
    return;
  }
  if (isRecording) {
    recognition.stop();
    stopVoiceInput();
  } else {
    try {
      recognition.start();
      isRecording = true;
      document.getElementById('voiceBtn').classList.add('bg-rose-600', 'text-white', 'animate-pulse');
      document.getElementById('voiceStatus').innerHTML = '<span class="text-rose-400 font-bold">🎙️ Écoute en cours... Parlez !</span>';
    } catch (e) {
      console.error(e);
    }
  }
}

function stopVoiceInput() {
  isRecording = false;
  const btn = document.getElementById('voiceBtn');
  if (btn) btn.classList.remove('bg-rose-600', 'text-white', 'animate-pulse');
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
    <div class="flex items-start justify-end gap-2.5">
      <div class="bg-brand-600 rounded-2xl rounded-tr-none p-3 text-white max-w-[85%] text-xs shadow-md">
        ${escapeHtml(text)}
      </div>
      <div class="w-7 h-7 rounded-lg bg-slate-700 flex-shrink-0 flex items-center justify-center text-slate-300 text-xs font-bold">
        Vous
      </div>
    </div>
  `;
  chatBox.scrollTop = chatBox.scrollHeight;

  const loadingId = 'aiLoading_' + Date.now();
  chatBox.innerHTML += `
    <div id="${loadingId}" class="flex items-start gap-2.5">
      <div class="w-7 h-7 rounded-lg bg-brand-600 flex-shrink-0 flex items-center justify-center text-white text-xs font-bold">
        IA
      </div>
      <div class="bg-slate-700/80 rounded-2xl rounded-tl-none p-3 text-slate-300 max-w-[85%] text-xs border border-slate-600/50 flex items-center gap-2">
        <i class="fa-solid fa-spinner fa-spin text-amber-400"></i> Calcul et analyse BTP en cours...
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
              text: `Tu es Batpro IA, l'assistant expert BTP, maçonnerie et génie civil au Sénégal. Réponds de façon très pratique, claire et concise aux maçons et chefs de chantier sénégalais. Utilise les termes locaux (ciment Sococim/Dangote 50kg, parpaings de 15/20, camions de sable/gravier, prix en FCFA). Question : ${text}`
            }]
          }]
        })
      });
      const data = await res.json();
      responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || "Réponse non disponible de l'API.";
    } catch {
      responseText = "Erreur de connexion à l'API Gemini. Vérifiez votre clé ou votre connexion internet.";
    }
  } else {
    await new Promise(r => setTimeout(r, 600));
    responseText = generateLocalAiResponse(text);
  }

  const loader = document.getElementById(loadingId);
  if (loader) {
    loader.outerHTML = `
      <div class="flex items-start gap-2.5">
        <div class="w-7 h-7 rounded-lg bg-brand-600 flex-shrink-0 flex items-center justify-center text-white text-xs font-bold">
          IA
        </div>
        <div class="bg-slate-700/80 rounded-2xl rounded-tl-none p-3 text-slate-200 max-w-[85%] text-xs border border-slate-600/50 leading-relaxed whitespace-pre-line">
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
    return `🏗️ **Pour une dalle en béton armé au Sénégal (dosage standard 350 kg/m³) :**\n• Comptez **7 sacs de ciment de 50kg** par m³ de béton coulé.\n• Proportion par gâchée de 1 sac de ciment : 1 sac (50kg) + 2 brouettes rases de sable + 3 brouettes de gravier (15/25) + ~25L d'eau.\n• Pour les aciers : fer HA 10 pour le quadrillage inférieur et HA 8 pour la répartition.`;
  } else if (q.includes('clôture') || q.includes('terrain')) {
    return `🏰 **Conseil pour clôture de terrain au Sénégal :**\n• Pour un terrain classique de 150m² à 300m² (ex: 50m de périmètre sur 2.2m de haut) :\n• Prévoir des poteaux raidisseurs verticaux (4 fers HA 10) tous les 3 mètres maximum.\n• Utilisez des parpaings creux de 15 pour le remplissage et un bon chaînage haut pour bloquer les murs contre le vent et les fissures.`;
  } else if (q.includes('parpaing') || q.includes('brique') || q.includes('mur')) {
    return `🧱 **Règle pratique pour les murs en parpaings au Sénégal :**\n• Comptez **12.5 à 13 briques par m²** de mur (+5% de casse).\n• **1 sac de ciment de 50kg** permet de maçonner environ **50 à 60 briques de 15** avec les joints de mortier.\n• N'oubliez pas les raidisseurs verticaux tous les 3.5m à 4m maximum et le chaînage haut.`;
  } else if (q.includes('prix') || q.includes('tarif') || q.includes('combien')) {
    return `💰 **Fourchettes moyennes des tarifs BTP au Sénégal (Dakar/Thiès) :**\n• **Chef maçon :** 10 000 à 15 000 FCFA / jour\n• **Maçon qualifié :** 7 000 à 9 000 FCFA / jour\n• **Ferrailleur / Coffreur :** 8 000 à 11 000 FCFA / jour\n• **Manœuvre :** 4 500 à 6 000 FCFA / jour\n• **Sac de ciment (50kg) :** ~3 700 à 3 900 FCFA\n• **Brique de 15 creuse :** ~350 FCFA pièce.`;
  }
  return `👷 **Conseil Batpro BTP :**\nVotre demande a bien été reçue. Pour calculer vos matériaux avec exactitude, utilisez le **Calculateur Automatique** ou cliquez sur **Devis Officiel** pour générer une estimation complète incluant la main d'œuvre !`;
}

// ---------------------------------------------------------------------------
// 5. OPTION 2 : CONTRATS & ACCORDS DE TÂCHERONNAGE EXPRESS
// ---------------------------------------------------------------------------
function selectContractType(type) {
  currentContractType = type;

  document.querySelectorAll('.contract-type-btn').forEach(btn => {
    btn.classList.remove('border-purple-500', 'bg-purple-900/30');
    btn.classList.add('border-slate-600', 'bg-slate-800/30');
  });

  const activeBtn = document.getElementById('ctype-' + type);
  if (activeBtn) {
    activeBtn.classList.remove('border-slate-600', 'bg-slate-800/30');
    activeBtn.classList.add('border-purple-500', 'bg-purple-900/30');
  }

  const formTitle = document.getElementById('contractFormTitle');
  const p1Label = document.getElementById('party1Label');
  const p2Label = document.getElementById('party2Label');
  const mLabel = document.getElementById('montantLabel');

  if (type === 'tacheronage') {
    if (formTitle) formTitle.textContent = "Accord de Tâcheronnage (Forfait global)";
    if (p1Label) p1Label.textContent = "Chef de Chantier / Donneur d'Ordre";
    if (p2Label) p2Label.textContent = "Artisan / Tâcheron exécutant";
    if (mLabel) mLabel.innerHTML = 'Montant forfait total (FCFA) <span class="text-red-400">*</span>';
  } else if (type === 'journalier') {
    if (formTitle) formTitle.textContent = "Contrat d'Engagement Journalier";
    if (p1Label) p1Label.textContent = "Chef de Chantier / Employeur";
    if (p2Label) p2Label.textContent = "Ouvrier Journalier";
    if (mLabel) mLabel.innerHTML = 'Tarif journalier ou enveloppe hebdomadaire (FCFA) <span class="text-red-400">*</span>';
  } else if (type === 'client_entrepreneur') {
    if (formTitle) formTitle.textContent = "Accord Client Propriétaire ↔ Entrepreneur BTP";
    if (p1Label) p1Label.textContent = "Maître d'Ouvrage (Propriétaire / Client)";
    if (p2Label) p2Label.textContent = "Entrepreneur / Chef de Chantier responsable";
    if (mLabel) mLabel.innerHTML = 'Budget total des travaux convenu (FCFA) <span class="text-red-400">*</span>';
  }
}

function addContractPhase() {
  const container = document.getElementById('contractPhasesContainer');
  if (!container) return;
  const row = document.createElement('div');
  row.className = 'flex gap-2 items-center';
  row.innerHTML = `
    <input type="text" placeholder="Nouvelle étape / phase" class="contract-phase-name flex-1 bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white outline-none focus:ring-2 focus:ring-purple-500">
    <input type="number" placeholder="Montant FCFA" class="contract-phase-amount w-36 bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white outline-none focus:ring-2 focus:ring-purple-500">
    <button type="button" onclick="this.closest('.flex').remove()" class="text-red-400 hover:text-red-300 px-2"><i class="fa-solid fa-xmark"></i></button>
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
    id: "ctr_" + Date.now(),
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
    montant: parseFloat(document.getElementById('contractMontant').value) || 0,
    acompte: parseFloat(document.getElementById('contractAcompte').value) || 0,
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
      <div class="text-center py-8 text-slate-500 text-sm bg-slate-800/40 rounded-2xl border border-slate-700/60">
        <i class="fa-solid fa-file-circle-plus text-3xl mb-2 opacity-40"></i>
        <p>Aucun contrat enregistré</p>
        <p class="text-xs mt-1">Générez votre premier contrat ci-dessus</p>
      </div>
    `;
    return;
  }

  listContainer.innerHTML = contracts.map(ctr => {
    const resteAPayer = Math.max(0, (ctr.montant || 0) - (ctr.acompte || 0));
    return `
      <div class="bg-slate-800/80 rounded-2xl p-4 border border-purple-500/30 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-[10px] font-black px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">${escapeHtml(ctr.ref)}</span>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900 text-slate-300">${escapeHtml(ctr.typeLabel)}</span>
            <span class="text-[10px] text-slate-400">📅 ${escapeHtml(ctr.dateCreated)}</span>
          </div>
          <h4 class="text-sm font-extrabold text-white">${escapeHtml(ctr.objet)}</h4>
          <p class="text-xs text-slate-300">
            <span class="text-purple-300 font-semibold">${escapeHtml(ctr.party1Name)}</span> ↔ <span class="text-sky-300 font-semibold">${escapeHtml(ctr.party2Name)}</span>
            ${ctr.chantierTitle ? ` • <span class="text-emerald-400">🏗️ ${escapeHtml(ctr.chantierTitle)}</span>` : ''}
          </p>
          <div class="flex flex-wrap gap-3 text-[11px] pt-1">
            <span class="text-amber-400 font-bold">Montant : ${(ctr.montant || 0).toLocaleString('fr-FR')} FCFA</span>
            <span class="text-emerald-400">Acompte : ${(ctr.acompte || 0).toLocaleString('fr-FR')} FCFA</span>
            <span class="text-slate-300">Reste : ${resteAPayer.toLocaleString('fr-FR')} FCFA</span>
          </div>
        </div>
        <div class="flex items-center gap-2 flex-shrink-0">
          <button onclick="openContractPreviewModal('${escapeHtml(ctr.id)}')" class="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 transition">
            <i class="fa-solid fa-eye"></i> Aperçu / PDF
          </button>
          <button onclick="shareContractWhatsapp('${escapeHtml(ctr.id)}')" class="px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 border border-emerald-500/40 text-xs font-bold transition" title="Partager sur WhatsApp">
            <i class="fa-brands fa-whatsapp text-sm"></i>
          </button>
          <button onclick="deleteContract('${escapeHtml(ctr.id)}')" class="px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-rose-950/60 text-slate-400 hover:text-rose-400 border border-slate-700 text-xs transition" title="Supprimer">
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
          <div class="text-[10px] font-bold uppercase tracking-widest text-purple-700">République du Sénégal • BTP & Construction</div>
          <h2 class="text-lg sm:text-xl font-black uppercase text-slate-900">${escapeHtml(ctr.typeLabel)}</h2>
          <p class="text-[11px] text-slate-600">Document généré via Batpro Sénégal • Certificat N° <strong>${escapeHtml(ctr.ref)}</strong></p>
        </div>
        <div class="text-left sm:text-right text-[11px]">
          <div><strong>Date d'établissement :</strong> ${escapeHtml(ctr.dateCreated)}</div>
          <div><strong>Chantier :</strong> ${escapeHtml(ctr.chantierTitle || 'Non rattaché')}</div>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
        <div>
          <div class="text-[10px] uppercase font-bold text-purple-700 mb-1">Partie A (Donneur d'ordre)</div>
          <div class="font-bold text-slate-900 text-sm">${escapeHtml(ctr.party1Name)}</div>
          <div class="text-slate-600">Tél : ${escapeHtml(ctr.party1Tel || 'Non renseigné')}</div>
        </div>
        <div>
          <div class="text-[10px] uppercase font-bold text-sky-700 mb-1">Partie B (Exécutant / Co-contractant)</div>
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
          <h4 class="font-black text-slate-900 uppercase border-b border-slate-200 pb-1 mb-1">Article 2 — Montant et Échéancier Financier</h4>
          <p>
            Le montant total convenu pour l'exécution intégrale des travaux s'élève à
            <strong class="text-slate-950">${(ctr.montant || 0).toLocaleString('fr-FR')} FCFA</strong>.<br>
            • Acompte versé à la signature : <strong>${(ctr.acompte || 0).toLocaleString('fr-FR')} FCFA</strong><br>
            • Solde restant à payer selon avancement : <strong>${reste.toLocaleString('fr-FR')} FCFA</strong>
          </p>
          ${phasesHtml}
        </div>

        <div>
          <h4 class="font-black text-slate-900 uppercase border-b border-slate-200 pb-1 mb-1">Article 3 — Délais et Pénalités de Retard</h4>
          <p>
            Début des travaux prévu le : <strong>${escapeHtml(ctr.dateDebut || 'À la signature')}</strong>
            ${ctr.dateFin ? ` — Livraison estimée le : <strong>${escapeHtml(ctr.dateFin)}</strong>` : ''}.<br>
            <strong>Pénalité :</strong> ${escapeHtml(penaliteLabels[ctr.penalite] || ctr.penalite)}
          </p>
        </div>

        <div>
          <h4 class="font-black text-slate-900 uppercase border-b border-slate-200 pb-1 mb-1">Article 4 — Qualité, Sécurité et Garantie Malfaçons</h4>
          <p>
            L'exécutant s'engage à réaliser les ouvrages selon les règles de l'art du BTP au Sénégal (respect des dosages, niveaux et aplombs).
            Toute malfaçon constatée devra être reprise sans frais supplémentaires pendant la période de garantie de :
            <strong>${escapeHtml(garantieLabels[ctr.garantie] || ctr.garantie)}</strong>.
          </p>
        </div>

        ${ctr.clauses ? `
          <div>
            <h4 class="font-black text-slate-900 uppercase border-b border-slate-200 pb-1 mb-1">Article 5 — Clauses Spéciales & Observations</h4>
            <p>${escapeHtml(ctr.clauses)}</p>
          </div>
        ` : ''}

        <div>
          <h4 class="font-black text-slate-900 uppercase border-b border-slate-200 pb-1 mb-1">Article ${ctr.clauses ? '6' : '5'} — Résiliation & Règlement des Différends</h4>
          <p>
            En cas d'abandon de chantier ou de manquement grave, le présent accord pourra être résilié après constat contradictoire.
            Les parties privilégient le règlement à l'amiable avant toute juridiction compétente au Sénégal.
          </p>
        </div>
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
          <span class="font-bold text-slate-700">Signature Témoin /<br>Chef de chantier</span>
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
  const phasesTxt = (ctr.phases || []).map(p => `  - ${p.name} : ${(p.amount || 0).toLocaleString('fr-FR')} FCFA`).join('\n');

  const msg = `*🇸🇳 BATPRO SÉNÉGAL — ${ctr.typeLabel.toUpperCase()}*\n` +
    `📄 Réf : ${ctr.ref} (${ctr.dateCreated})\n` +
    `🏗️ Chantier : ${ctr.chantierTitle}\n` +
    `-----------------------------------------\n` +
    `👤 *Partie A :* ${ctr.party1Name} (${ctr.party1Tel || 'N/A'})\n` +
    `👷 *Partie B :* ${ctr.party2Name} (${ctr.party2Tel || 'N/A'})\n\n` +
    `🔨 *Objet des travaux :*\n${ctr.objet}\n\n` +
    `💰 *Conditions financières :*\n` +
    `• Montant total : *${(ctr.montant || 0).toLocaleString('fr-FR')} FCFA*\n` +
    `• Acompte signature : ${(ctr.acompte || 0).toLocaleString('fr-FR')} FCFA\n` +
    `• Solde restant : ${reste.toLocaleString('fr-FR')} FCFA\n` +
    (phasesTxt ? `\n📋 *Phasage :*\n${phasesTxt}\n` : '') +
    `\n📅 *Délai :* Du ${ctr.dateDebut || 'démarrage'} au ${ctr.dateFin || 'fin des travaux'}\n` +
    `🛡️ *Garantie malfaçons :* ${ctr.garantie}\n\n` +
    `_Accord établi via Batpro Sénégal_`;

  const cleanTel = (ctr.party2Tel || '').replace(/[^0-9]/g, '');
  const url = cleanTel ? `https://wa.me/${cleanTel}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank');
}

function deleteContract(contractId) {
  if (!confirm("Voulez-vous vraiment supprimer ce contrat enregistré ?")) return;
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
  if (key) {
    localStorage.setItem('batpro_gemini_key', key);
  } else {
    localStorage.removeItem('batpro_gemini_key');
  }
  saveCloudConfig(false);
  alert("✅ Paramètres enregistrés !");
  closeConfigModal();
}

function saveCloudConfig(showAlert = true) {
  const urlEl = document.getElementById('supabaseUrlInput');
  const keyEl = document.getElementById('supabaseAnonKeyInput');
  const payEl = document.getElementById('paymentEndpointInput');
  const stripeEl = document.getElementById('stripeLinkInput');
  const waveEl = document.getElementById('wavePayLinkInput');
  const omEl = document.getElementById('omPayLinkInput');

  const fieldMap = [
    [urlEl, 'batpro_supabase_url'],
    [keyEl, 'batpro_supabase_key'],
    [payEl, 'batpro_payment_endpoint'],
    [stripeEl, 'batpro_stripe_link'],
    [waveEl, 'batpro_wave_link'],
    [omEl, 'batpro_om_link']
  ];
  fieldMap.forEach(([el, storageKey]) => {
    if (!el) return;
    const val = el.value.trim();
    if (val) localStorage.setItem(storageKey, val);
    else localStorage.removeItem(storageKey);
  });

  updateCloudStatusUI();
  updateProUIState();
  if (showAlert) alert("☁️ Configuration Cloud enregistrée !");
}

async function testAndSyncCloudNow() {
  saveCloudConfig(false);
  if (!BatproCloud.isConfigured()) {
    alert("⚠️ Veuillez saisir l'URL Supabase et la clé publique Anon Key.");
    return;
  }

  const pushed = await BatproCloud.pushAllLocal();
  const pulled = await BatproCloud.pullAll();

  if (pulled.ok) {
    renderWorkers();
    renderChantiers();
    renderContrats();
    updateGlobalFlashStats();
    updateCloudStatusUI();
    alert(`✅ Synchronisation Cloud réussie !\nOuvriers : ${pulled.counts.workers} • Chantiers : ${pulled.counts.chantiers} • Contrats : ${pulled.counts.contracts}`);
  } else {
    alert(`⚠️ Impossible de joindre les tables Supabase (Push=${pushed}). Assurez-vous d'avoir exécuté supabase/schema.sql dans votre projet Supabase.`);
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
  alert("Mode local activé (synchronisation Cloud déconnectée).");
}

// ---------------------------------------------------------------------------
// 7. INITIALISATION DE L'APPLICATION & SERVICE WORKER PWA
// ---------------------------------------------------------------------------
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(err => console.log('SW registration error:', err));
  });
}

window.addEventListener('online', updateCloudStatusUI);
window.addEventListener('offline', updateCloudStatusUI);

document.addEventListener('DOMContentLoaded', async () => {
  renderWorkers();
  renderChantiers();
  renderContrats();
  calculateMaterials();
  onCleaningCategoryChange();
  updateGlobalFlashStats();
  updateProUIState();
  updateCloudStatusUI();
  await handlePaymentReturnFromUrl();

  if (BatproCloud.isConfigured() && navigator.onLine) {
    const res = await BatproCloud.pullAll();
    if (res.ok) {
      renderWorkers();
      renderChantiers();
      renderContrats();
      updateGlobalFlashStats();
    }
  }
});
