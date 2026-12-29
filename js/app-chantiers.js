// ============================================================================
// BATPRO SÉNÉGAL - CHANTIERS, POINTAGE, STOCKS, JOURNAL & PORTAIL PROPRIÉTAIRE
// ============================================================================

function renderChantiers() {
  updateGlobalFlashStats();
  const container = document.getElementById('chantiersGrid');
  const authBanner = document.getElementById('chantiersAuthNotice');
  if (authBanner) {
    if (BatproCloud.isConfigured() && !BatproCloud.isAuthenticated()) {
      authBanner.classList.remove('hidden');
    } else {
      authBanner.classList.add('hidden');
    }
  }
  if (!container) return;

  if (chantiers.length === 0) {
    container.innerHTML = `
      <div class="col-span-full py-12 text-center bg-white rounded-2xl border border-slate-200 shadow-sm px-4">
        <i class="fa-solid fa-trowel-bricks text-3xl text-slate-300 mb-3"></i>
        <p class="text-slate-800 font-bold text-sm">Aucun chantier enregistré</p>
        <p class="text-xs text-slate-500 mt-1">Créez votre premier chantier pour suivre le pointage, les stocks et le budget.</p>
        <button onclick="openNewChantierModal()" class="mt-4 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow-sm">
          + Nouveau chantier
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = chantiers.map(c => {
    const assignedIds = c.assignedWorkers || [];
    const teamCount = assignedIds.length;
    const att = c.workerAttendance || {};
    let chantierDays = 0;
    assignedIds.forEach(wId => {
      const rec = att[wId] || { days: 0, halfDays: 0 };
      chantierDays += (rec.days || 0) + (rec.halfDays || 0) * 0.5;
    });

    const workerNames = assignedIds
      .map(wId => (workers.find(w => w.id === wId) || {}).name)
      .filter(Boolean)
      .slice(0, 2)
      .join(', ') + (teamCount > 2 ? ` +${teamCount - 2}` : '');

    const mats = c.materials || [];
    let lowStockCount = 0;
    let cimentInfo = '0 sac';
    let ferInfo = '0 barre';

    mats.forEach(m => {
      const rem = Math.max(0, (m.initial || 0) + (m.delivered || 0) - (m.used || 0));
      if (rem <= (m.alertThreshold || 0)) lowStockCount++;
      if (m.id === 'ciment') cimentInfo = `${rem} sacs`;
      if (m.id === 'fer10' || m.id === 'fer12') ferInfo = `${rem} barres`;
    });

    return `
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition space-y-4 cursor-pointer" onclick="openChantierDetail('${escapeHtml(c.id)}')">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-1.5 mb-1.5">
              <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-brand-50 text-brand-700 border border-brand-200">
                📍 ${escapeHtml(c.zone)}
              </span>
              <span class="text-[11px] font-mono font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200" title="Code secret du portail client">
                🔑 ${escapeHtml(c.clientCode || '—')}
              </span>
            </div>
            <h3 class="text-base font-bold text-slate-900 truncate">${escapeHtml(c.title)}</h3>
            <p class="text-xs text-slate-500">Client : <span class="text-slate-700 font-medium">${escapeHtml(c.client)}</span></p>
          </div>
          <span class="text-xs font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 shrink-0">
            ${c.progress || 0}%
          </span>
        </div>

        <div class="space-y-1.5">
          <div class="flex justify-between text-[11px] text-slate-500 font-medium">
            <span>Étape : <strong class="text-slate-800">${escapeHtml(c.stepName)}</strong></span>
            <span>${teamCount} ouvrier(s) • ${chantierDays} j</span>
          </div>
          <div class="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div class="bg-brand-600 h-2 rounded-full transition-all" style="width: ${c.progress || 0}%"></div>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-2 text-xs">
          <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
            <span class="text-slate-500 text-[10px] font-semibold block">Équipe</span>
            <span class="font-bold text-slate-900 block mt-0.5">${teamCount} ouvrier(s)</span>
            <span class="text-[10px] text-slate-500 truncate block">${escapeHtml(workerNames) || 'Aucun'}</span>
          </div>
          <div class="bg-slate-50 p-2.5 rounded-xl border ${lowStockCount > 0 ? 'border-rose-200 bg-rose-50/40' : 'border-slate-200/80'}">
            <span class="text-slate-500 text-[10px] font-semibold block">Stocks</span>
            <span class="font-bold text-slate-900 block mt-0.5 text-[11px]">${cimentInfo}</span>
            <span class="text-[10px] ${lowStockCount > 0 ? 'text-rose-600 font-semibold' : 'text-slate-500'} block">${lowStockCount > 0 ? `${lowStockCount} alerte(s)` : ferInfo}</span>
          </div>
          <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
            <span class="text-slate-500 text-[10px] font-semibold block">Dépensé</span>
            <span class="font-bold text-slate-900 block mt-0.5">${c.spent ? c.spent.toLocaleString('fr-FR') + ' F' : '0 F'}</span>
            <span class="text-[10px] text-slate-500 block">/ ${c.budget ? (c.budget / 1000000).toFixed(1) + 'M F' : '—'}</span>
          </div>
        </div>

        <div class="grid grid-cols-4 gap-1.5 text-[11px] pt-2 border-t border-slate-100" onclick="event.stopPropagation()">
          <button onclick="openChantierAtTab('${escapeHtml(c.id)}', 'pointage')" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold transition">Pointage</button>
          <button onclick="openChantierAtTab('${escapeHtml(c.id)}', 'stocks')" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold transition">Stocks</button>
          <button onclick="openChantierAtTab('${escapeHtml(c.id)}', 'depenses')" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold transition">Achats</button>
          <button onclick="openChantierAtTab('${escapeHtml(c.id)}', 'journal')" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold transition">Journal</button>
        </div>
      </div>
    `;
  }).join('');
}

function openChantierAtTab(id, subTab) {
  openChantierDetail(id, subTab);
}

function quickOpenPointage() {
  if (!chantiers.length) {
    switchTab('chantiers');
    openNewChantierModal();
    return;
  }
  openChantierDetail(activeChantierId || chantiers[0].id, 'pointage');
}

function quickOpenStocks() {
  if (!chantiers.length) {
    switchTab('chantiers');
    openNewChantierModal();
    return;
  }
  const lowChantier = chantiers.find(c => (c.materials || []).some(m => ((m.initial || 0) + (m.delivered || 0) - (m.used || 0)) <= (m.alertThreshold || 0)));
  openChantierDetail(activeChantierId || (lowChantier ? lowChantier.id : chantiers[0].id), 'stocks');
}

function quickOpenDepenses() {
  if (!chantiers.length) {
    switchTab('chantiers');
    openNewChantierModal();
    return;
  }
  openChantierDetail(activeChantierId || chantiers[0].id, 'depenses');
}

function updateGlobalFlashStats() {
  let totalAssigned = 0;
  let totalDays = 0;
  let totalStockValue = 0;
  let totalAlerts = 0;
  let totalSpent = 0;
  let totalBudget = 0;

  chantiers.forEach(c => {
    const assigned = c.assignedWorkers || [];
    totalAssigned += assigned.length;
    const att = c.workerAttendance || {};
    assigned.forEach(wId => {
      const rec = att[wId] || { days: 0, halfDays: 0 };
      totalDays += (rec.days || 0) + (rec.halfDays || 0) * 0.5;
    });

    totalSpent += (c.spent || 0);
    totalBudget += (c.budget || 0);

    (c.materials || []).forEach(m => {
      const rem = Math.max(0, (m.initial || 0) + (m.delivered || 0) - (m.used || 0));
      totalStockValue += rem * (m.unitPrice || 0);
      if (rem <= (m.alertThreshold || 0)) totalAlerts++;
    });
  });

  const dWorkers = document.getElementById('dashTotalWorkersPointage');
  const dDays = document.getElementById('dashTotalDaysPointed');
  if (dWorkers) dWorkers.textContent = `${totalAssigned} Affecté(s)`;
  if (dDays) dDays.textContent = `${totalDays} j pointés`;

  const dStockVal = document.getElementById('dashTotalStockValue');
  const dStockAlert = document.getElementById('dashStockAlertsText');
  if (dStockVal) dStockVal.textContent = totalStockValue.toLocaleString('fr-FR') + ' FCFA';
  if (dStockAlert) {
    dStockAlert.textContent = totalAlerts > 0 ? `⚠️ ${totalAlerts} alerte(s) seuil bas` : 'Stocks normaux';
    dStockAlert.className = totalAlerts > 0 ? 'text-[11px] text-rose-600 font-semibold mt-0.5' : 'text-[11px] text-emerald-700 mt-0.5';
  }

  const dSpent = document.getElementById('dashTotalSpent');
  const dBudget = document.getElementById('dashBudgetRemaining');
  if (dSpent) dSpent.textContent = totalSpent.toLocaleString('fr-FR') + ' FCFA';
  if (dBudget) dBudget.textContent = `Budget : ${totalBudget.toLocaleString('fr-FR')} FCFA`;

  const dContracts = document.getElementById('dashTotalContracts');
  if (dContracts) dContracts.textContent = `${contracts.length} Contrat(s)`;
}

function openChantierDetail(id, defaultSubTab = 'pointage') {
  activeChantierId = id;
  const c = chantiers.find(item => item.id === id);
  if (!c) return;

  document.getElementById('cdTitle').textContent = c.title;
  document.getElementById('cdClient').textContent = c.client;
  document.getElementById('cdClientCode').textContent = c.clientCode || '—';
  document.getElementById('cdZoneBadge').textContent = '📍 ' + c.zone;
  document.getElementById('cdStepBadge').textContent = c.stepName;
  document.getElementById('cdBudget').textContent = (c.budget || 0).toLocaleString('fr-FR') + ' FCFA';
  document.getElementById('cdSpent').textContent = (c.spent || 0).toLocaleString('fr-FR') + ' FCFA';

  const rem = (c.budget || 0) - (c.spent || 0);
  document.getElementById('cdRemaining').textContent = rem.toLocaleString('fr-FR') + ' FCFA';
  document.getElementById('cdProgressBar').style.width = (c.progress || 0) + '%';
  document.getElementById('cdProgressText').textContent = (c.progress || 0) + '%';

  const wBadge = document.getElementById('csubWorkersBadge');
  if (wBadge) wBadge.textContent = (c.assignedWorkers || []).length;

  const lowAlerts = (c.materials || []).filter(m => Math.max(0, (m.initial || 0) + (m.delivered || 0) - (m.used || 0)) <= (m.alertThreshold || 0)).length;
  const sBadge = document.getElementById('csubStocksAlertBadge');
  if (sBadge) {
    if (lowAlerts > 0) {
      sBadge.textContent = lowAlerts;
      sBadge.classList.remove('hidden');
    } else {
      sBadge.classList.add('hidden');
    }
  }

  renderChantierPointage(c);
  renderChantierExpenses(c);
  renderChantierLogs(c);
  renderChantierStocks(c);
  switchChantierSubTab(defaultSubTab);

  document.getElementById('chantierDetailModal').classList.remove('hidden');
}

function closeChantierDetail() {
  document.getElementById('chantierDetailModal').classList.add('hidden');
}

function shareClientCodeWhatsapp() {
  const c = chantiers.find(item => item.id === activeChantierId);
  if (!c) return;

  const codeMsg = `*🇸🇳 BATPRO - CODE D'ACCÈS PORTAIL CLIENT*\n` +
    `-----------------------------------------\n` +
    `Bonjour ${c.client},\n\n` +
    `Voici votre code confidentiel pour suivre l'avancement et les photos de votre chantier *"${c.title}"* :\n\n` +
    `🔑 *CODE D'ACCÈS :* ${c.clientCode}\n\n` +
    `Rendez-vous sur Batpro dans l'onglet *"Portail Client"* et ne partagez ce code qu'aux personnes autorisées.\n\n` +
    `_Transmis par votre chef de chantier_`;

  const cleanPhone = (c.clientPhone || '').replace(/[^0-9]/g, '');
  const url = cleanPhone ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(codeMsg)}` : `https://wa.me/?text=${encodeURIComponent(codeMsg)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

function switchChantierSubTab(subTabId) {
  document.querySelectorAll('.csub-view').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.csub-btn').forEach(btn => {
    btn.classList.remove('bg-slate-900', 'text-white');
    btn.classList.add('bg-slate-100', 'text-slate-700');
  });

  const view = document.getElementById('cview-' + subTabId);
  if (view) view.classList.remove('hidden');

  const btn = document.getElementById('csub-' + subTabId);
  if (btn) {
    btn.classList.add('bg-slate-900', 'text-white');
    btn.classList.remove('bg-slate-100', 'text-slate-700');
  }
}

// ---------------------------------------------------------------------------
// POINTAGE & PAIE OUVRIERS
// ---------------------------------------------------------------------------
function renderChantierPointage(c) {
  const container = document.getElementById('chantierWorkersList');
  const assigned = c.assignedWorkers || [];
  if (!c.workerAttendance) c.workerAttendance = {};

  if (assigned.length === 0) {
    container.innerHTML = `
      <div class="p-6 text-center bg-slate-50 rounded-xl border border-slate-200 space-y-2">
        <p class="text-slate-600 font-semibold text-xs">Aucun ouvrier affecté à ce chantier.</p>
        <button onclick="openAssignWorkerModal()" class="px-3.5 py-2 rounded-lg bg-brand-600 text-white font-bold text-xs">
          + Affecter un ouvrier
        </button>
      </div>
    `;
    document.getElementById('pointageTotalCost').textContent = '0 FCFA';
    return;
  }

  const fallbackAvatar = './assets/workers/w1.jpg';

  container.innerHTML = assigned.map(wId => {
    const w = workers.find(item => item.id === wId);
    if (!w) return '';

    if (!c.workerAttendance[wId]) {
      c.workerAttendance[wId] = { days: 1, halfDays: 0, absences: 0, advances: 0 };
    }
    const att = c.workerAttendance[wId];
    const grossPay = (att.days * w.rate) + (att.halfDays * Math.round(w.rate / 2));
    const netPay = Math.max(0, grossPay - (att.advances || 0));
    const avatarVal = sanitizeUrl(w.avatar || fallbackAvatar, fallbackAvatar);
    const isIdb = avatarVal.startsWith('idb://');

    return `
      <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-3">
            <img src="${isIdb ? fallbackAvatar : escapeHtml(avatarVal)}" ${isIdb ? `data-media-ref="${escapeHtml(avatarVal)}"` : ''} class="w-11 h-11 rounded-xl object-cover border border-slate-200">
            <div>
              <span class="font-bold text-slate-900 text-sm block">${escapeHtml(w.name)}</span>
              <span class="text-[11px] text-brand-700 font-semibold">${escapeHtml(w.role)} • ${(w.rate || 0).toLocaleString('fr-FR')} FCFA/j</span>
            </div>
          </div>
          <div class="text-right">
            <span class="text-slate-500 text-[10px] block">Net à payer</span>
            <span class="text-sm font-black text-emerald-700">${netPay.toLocaleString('fr-FR')} FCFA</span>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200 text-xs">
          <div class="bg-white p-2 rounded-xl border border-slate-200">
            <span class="text-slate-500 text-[10px] block mb-1">Jours travaillés</span>
            <div class="flex items-center justify-between">
              <button type="button" onclick="adjustAttendance('${escapeHtml(w.id)}', 'days', -1)" class="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-800">-</button>
              <span class="font-bold text-slate-900 text-sm">${att.days} j</span>
              <button type="button" onclick="adjustAttendance('${escapeHtml(w.id)}', 'days', 1)" class="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-800">+</button>
            </div>
          </div>

          <div class="bg-white p-2 rounded-xl border border-slate-200">
            <span class="text-slate-500 text-[10px] block mb-1">Demi-journées</span>
            <div class="flex items-center justify-between">
              <button type="button" onclick="adjustAttendance('${escapeHtml(w.id)}', 'halfDays', -1)" class="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-800">-</button>
              <span class="font-bold text-amber-700 text-sm">${att.halfDays}</span>
              <button type="button" onclick="adjustAttendance('${escapeHtml(w.id)}', 'halfDays', 1)" class="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-800">+</button>
            </div>
          </div>

          <div class="bg-white p-2 rounded-xl border border-slate-200">
            <span class="text-slate-500 text-[10px] block mb-1">Absences</span>
            <div class="flex items-center justify-between">
              <button type="button" onclick="adjustAttendance('${escapeHtml(w.id)}', 'absences', -1)" class="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-800">-</button>
              <span class="font-bold text-rose-600 text-sm">${att.absences} j</span>
              <button type="button" onclick="adjustAttendance('${escapeHtml(w.id)}', 'absences', 1)" class="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-800">+</button>
            </div>
          </div>

          <div class="bg-white p-2 rounded-xl border border-slate-200">
            <span class="text-slate-500 text-[10px] block mb-1">Acomptes (F)</span>
            <input type="number" step="1000" value="${att.advances || 0}" onchange="updateAdvance('${escapeHtml(w.id)}', this.value)" class="w-full bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-slate-900 text-xs font-bold text-center">
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
          <span class="text-slate-500">Brut : ${grossPay.toLocaleString('fr-FR')} F — Acomptes : ${(att.advances || 0).toLocaleString('fr-FR')} F</span>
          <div class="flex items-center gap-1.5">
            <button onclick="shareWorkerPaySlip('${escapeHtml(w.id)}')" class="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 font-semibold flex items-center gap-1 border border-slate-200">
              <i class="fa-solid fa-receipt text-amber-600"></i> Fiche WhatsApp
            </button>
            <button onclick="payViaWave('${escapeHtml(w.phone)}', ${netPay})" class="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold flex items-center gap-1">
              Payer Wave
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  hydrateMediaImages(container);
  calcPointageTotal();
}

function adjustAttendance(workerId, field, delta) {
  const c = chantiers.find(item => item.id === activeChantierId);
  if (!c || !c.workerAttendance || !c.workerAttendance[workerId]) return;

  const current = c.workerAttendance[workerId][field] || 0;
  c.workerAttendance[workerId][field] = Math.max(0, current + delta);
  saveChantiersState(c);
  renderChantierPointage(c);
  renderChantiers();
}

function updateAdvance(workerId, val) {
  const c = chantiers.find(item => item.id === activeChantierId);
  if (!c || !c.workerAttendance || !c.workerAttendance[workerId]) return;

  c.workerAttendance[workerId].advances = Math.max(0, parseInt(val) || 0);
  saveChantiersState(c);
  renderChantierPointage(c);
}

function calcPointageTotal() {
  const c = chantiers.find(item => item.id === activeChantierId);
  if (!c || !c.assignedWorkers || !c.workerAttendance) return 0;

  let grandNetTotal = 0;
  c.assignedWorkers.forEach(wId => {
    const w = workers.find(item => item.id === wId);
    const att = c.workerAttendance[wId];
    if (w && att) {
      const gross = (att.days * w.rate) + (att.halfDays * Math.round(w.rate / 2));
      const net = Math.max(0, gross - (att.advances || 0));
      grandNetTotal += net;
    }
  });

  document.getElementById('pointageTotalCost').textContent = grandNetTotal.toLocaleString('fr-FR') + ' FCFA';
  return grandNetTotal;
}

function saveDailyPointage() {
  const total = calcPointageTotal();
  if (total === 0) {
    alert("Le total du décompte de pointage est de 0 FCFA.");
    return;
  }

  const c = chantiers.find(item => item.id === activeChantierId);
  if (!c) return;

  const newExp = {
    id: "e_" + Date.now(),
    category: "Main d'œuvre",
    desc: `Paie et décompte ouvriers (${c.assignedWorkers.length} ouvrier(s))`,
    amount: total,
    date: new Date().toLocaleDateString('fr-FR')
  };

  if (!c.expenses) c.expenses = [];
  c.expenses.unshift(newExp);
  c.spent = (c.spent || 0) + total;

  saveChantiersState(c);
  alert(`✅ Décompte de ${total.toLocaleString('fr-FR')} FCFA imputé sur les dépenses du chantier.`);
  openChantierDetail(c.id, 'pointage');
  renderChantiers();
}

function shareWorkerPaySlip(workerId) {
  const c = chantiers.find(item => item.id === activeChantierId);
  const w = workers.find(item => item.id === workerId);
  if (!c || !w || !c.workerAttendance || !c.workerAttendance[workerId]) return;

  const att = c.workerAttendance[workerId];
  const gross = (att.days * w.rate) + (att.halfDays * Math.round(w.rate / 2));
  const net = Math.max(0, gross - (att.advances || 0));

  const slipMsg = `*🇸🇳 BATPRO - DÉCOMPTE DE PAIE OUVRIER*\n` +
    `-----------------------------------------\n` +
    `👷 *Ouvrier :* ${w.name} (${w.role})\n` +
    `🏗️ *Chantier :* ${c.title}\n` +
    `📅 *Date :* ${new Date().toLocaleDateString('fr-FR')}\n` +
    `💰 *Tarif journalier :* ${w.rate.toLocaleString('fr-FR')} FCFA/j\n\n` +
    `• Jours travaillés : ${att.days} j\n` +
    `• Demi-journées : ${att.halfDays}\n` +
    `• Absences : ${att.absences} j\n` +
    `• Brut : ${gross.toLocaleString('fr-FR')} FCFA\n` +
    `• Acomptes : ${(att.advances || 0).toLocaleString('fr-FR')} FCFA\n` +
    `-----------------------------------------\n` +
    `💵 *NET À PAYER :* ${net.toLocaleString('fr-FR')} FCFA\n\n` +
    `_Établi par le chef de chantier via Batpro Sénégal_`;

  const cleanPhone = (w.phone || '').replace(/[^0-9]/g, '');
  window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(slipMsg)}`, '_blank', 'noopener,noreferrer');
}

function payViaWave(phone, amount) {
  const cleanPhone = (phone || '').replace(/[^0-9]/g, '');
  alert(`🌊 Ouverture de Wave : transfert de ${amount.toLocaleString('fr-FR')} FCFA vers ${cleanPhone}.`);
  window.location.href = `wave://send?phone=${cleanPhone}&amount=${amount}`;
}

// ---------------------------------------------------------------------------
// DÉPENSES & JOURNAL PHOTO
// ---------------------------------------------------------------------------
function renderChantierExpenses(c) {
  const container = document.getElementById('chantierExpensesList');
  const expenses = c.expenses || [];

  if (expenses.length === 0) {
    container.innerHTML = `<div class="p-6 text-center bg-slate-50 rounded-xl text-slate-500 text-xs border border-slate-200">Aucune dépense enregistrée.</div>`;
    return;
  }

  container.innerHTML = expenses.map(e => `
    <div class="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
      <div>
        <span class="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 mr-1.5">${escapeHtml(e.category)}</span>
        <span class="text-slate-900 font-medium">${escapeHtml(e.desc)}</span>
        <span class="text-slate-500 text-[10px] block mt-0.5">${escapeHtml(e.date)}</span>
      </div>
      <span class="font-bold text-slate-900 text-sm whitespace-nowrap">${(e.amount || 0).toLocaleString('fr-FR')} FCFA</span>
    </div>
  `).join('');
}

function handleAddChantierExpense(e) {
  e.preventDefault();
  const c = chantiers.find(item => item.id === activeChantierId);
  if (!c) return;

  const cat = document.getElementById('expCat').value;
  const desc = document.getElementById('expDesc').value.trim();
  const amount = Math.max(0, parseInt(document.getElementById('expAmount').value) || 0);

  const newExp = {
    id: "e_" + Date.now(),
    category: cat,
    desc: desc,
    amount: amount,
    date: new Date().toLocaleDateString('fr-FR')
  };

  if (!c.expenses) c.expenses = [];
  c.expenses.unshift(newExp);
  c.spent = (c.spent || 0) + amount;

  saveChantiersState(c);
  document.getElementById('expDesc').value = '';
  document.getElementById('expAmount').value = '';

  openChantierDetail(c.id, 'depenses');
  renderChantiers();
}

function renderChantierLogs(c) {
  const container = document.getElementById('chantierLogsList');
  const logs = c.logs || [];

  if (logs.length === 0) {
    container.innerHTML = `<div class="p-6 text-center bg-slate-50 rounded-xl text-slate-500 text-xs border border-slate-200">Aucune note publiée dans le journal.</div>`;
    return;
  }

  container.innerHTML = logs.map(l => {
    const safePhoto = sanitizeUrl(l.photo || '');
    const isIdb = safePhoto.startsWith('idb://');
    return `
      <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
        <div class="flex items-center justify-between text-[11px]">
          <span class="font-bold text-slate-700">📅 ${escapeHtml(l.date)}</span>
          <span class="text-slate-500">${safePhoto.startsWith('http') ? '☁️ Synchronisée en ligne' : '📱 Enregistrée sur appareil'}</span>
        </div>
        <p class="text-slate-800 leading-relaxed text-xs">${escapeHtml(l.text)}</p>
        ${safePhoto ? `<img src="${isIdb ? '' : escapeHtml(safePhoto)}" ${isIdb ? `data-media-ref="${escapeHtml(safePhoto)}"` : ''} class="rounded-xl w-full max-h-48 object-cover border border-slate-200">` : ''}
      </div>
    `;
  }).join('');

  hydrateMediaImages(container);
}

async function previewLogPhoto(e) {
  const file = e.target.files[0];
  if (!file) return;
  const label = document.getElementById('logPhotoName');
  if (label) label.textContent = 'Compression en cours...';
  try {
    currentLogPhoto = await persistPhotoAsset(file, 'logs', 1024);
    if (label) {
      label.textContent = currentLogPhoto.startsWith('http')
        ? `☁️ Photo envoyée en ligne (${file.name})`
        : `✅ Photo prête (${file.name})`;
    }
  } catch (err) {
    currentLogPhoto = '';
    if (label) label.textContent = 'Erreur photo : ' + err.message;
  }
}

function handleAddChantierLog(e) {
  e.preventDefault();
  const c = chantiers.find(item => item.id === activeChantierId);
  if (!c) return;

  const text = document.getElementById('logText').value.trim();

  const newLog = {
    id: "l_" + Date.now(),
    date: new Date().toLocaleDateString('fr-FR'),
    text: text,
    photo: currentLogPhoto || ''
  };

  if (!c.logs) c.logs = [];
  c.logs.unshift(newLog);

  saveChantiersState(c);
  document.getElementById('logText').value = '';
  currentLogPhoto = '';
  document.getElementById('logPhotoName').textContent = '';

  renderChantierLogs(c);
}

function sendChantierWhatsappReport() {
  const c = chantiers.find(item => item.id === activeChantierId);
  if (!c) return;

  const cleanPhone = (c.clientPhone || '').replace(/[^0-9]/g, '');
  const topMats = (c.materials || []).slice(0, 4).map(m => {
    const rem = Math.max(0, (m.initial || 0) + (m.delivered || 0) - (m.used || 0));
    return `${rem} ${m.unit.split(' ')[0]} ${m.name.split(' ')[0]}`;
  }).join(', ');

  const reportMsg = `*🇸🇳 BATPRO - RAPPORT DE CHANTIER*\n` +
    `-----------------------------------------\n` +
    `🏗️ *Projet :* ${c.title}\n` +
    `📍 *Lieu :* ${c.zone}\n` +
    `👤 *Client :* ${c.client}\n` +
    `📅 *Date :* ${new Date().toLocaleDateString('fr-FR')}\n` +
    `📈 *Avancement :* ${c.progress}% (${c.stepName})\n` +
    `👷 *Ouvriers :* ${(c.assignedWorkers && c.assignedWorkers.length) || 0}\n` +
    `📦 *Stocks :* ${topMats || '—'}\n` +
    `💰 *Dépenses :* ${(c.spent || 0).toLocaleString('fr-FR')} FCFA\n` +
    `🔑 *Code de suivi :* ${c.clientCode}\n\n` +
    `📝 *Dernière note :*\n${c.logs && c.logs[0] ? c.logs[0].text : 'Travaux en cours.'}\n\n` +
    `_Transmis via Batpro Sénégal_`;

  const targetUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(reportMsg)}`
    : `https://wa.me/?text=${encodeURIComponent(reportMsg)}`;

  window.open(targetUrl, '_blank', 'noopener,noreferrer');
}

function openAssignWorkerModal() {
  const select = document.getElementById('workerToAssignSelect');
  const c = chantiers.find(item => item.id === activeChantierId);
  const alreadyAssigned = c ? (c.assignedWorkers || []) : [];

  const availableToAssign = workers.filter(w => !alreadyAssigned.includes(w.id));
  select.innerHTML = availableToAssign.length
    ? availableToAssign.map(w => `<option value="${escapeHtml(w.id)}">${escapeHtml(w.name)} - ${escapeHtml(w.role)} (${(w.rate || 0).toLocaleString('fr-FR')} FCFA/j)</option>`).join('')
    : `<option value="">Aucun ouvrier disponible à ajouter</option>`;

  document.getElementById('assignWorkerModal').classList.remove('hidden');
}

function closeAssignWorkerModal() {
  document.getElementById('assignWorkerModal').classList.add('hidden');
}

function confirmAssignWorker() {
  const workerId = document.getElementById('workerToAssignSelect').value;
  const c = chantiers.find(item => item.id === activeChantierId);
  if (!c || !workerId) return;

  if (!c.assignedWorkers) c.assignedWorkers = [];
  if (!c.workerAttendance) c.workerAttendance = {};

  if (!c.assignedWorkers.includes(workerId)) {
    c.assignedWorkers.push(workerId);
    c.workerAttendance[workerId] = { days: 1, halfDays: 0, absences: 0, advances: 0 };
  }

  saveChantiersState(c);
  closeAssignWorkerModal();
  openChantierDetail(c.id, 'pointage');
  renderChantiers();
}

function openNewChantierModal() {
  if (BatproCloud.isConfigured() && !BatproCloud.isAuthenticated()) {
    alert("Connectez-vous à votre compte Chef de Chantier pour créer et sauvegarder votre chantier en toute sécurité.");
    openAuthModal();
    return;
  }
  if (!isUserPro && chantiers.length >= 2) {
    alert("En offre gratuite, vous pouvez gérer jusqu'à 2 chantiers. Passez à Batpro PRO pour des chantiers illimités.");
    openProModal();
    return;
  }
  document.getElementById('newChantierModal').classList.remove('hidden');
}

function closeNewChantierModal() {
  document.getElementById('newChantierModal').classList.add('hidden');
}

function handleNewChantier(e) {
  e.preventDefault();
  const title = document.getElementById('cTitle').value.trim();
  const client = document.getElementById('cClient').value.trim() || 'Client Particulier';
  const clientPhone = document.getElementById('cClientPhone').value.trim() || '';
  const zone = document.getElementById('cZone').value.trim();
  const budget = Math.max(0, parseInt(document.getElementById('cBudget').value) || 0);
  const stepVal = parseInt(document.getElementById('cStep').value) || 1;

  const stepNames = [
    "1. Fondation & Fouilles",
    "2. Élévation des murs (Parpaings)",
    "3. Dalle & Chaînages",
    "4. Crépissage & Réseaux",
    "5. Carrelage & Finitions"
  ];

  const uniqueCode = generateSecureClientCode(title.substring(0, 2));

  const newC = {
    id: "c_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
    title: title,
    client: client,
    clientPhone: clientPhone,
    clientCode: uniqueCode,
    zone: zone,
    budget: budget,
    spent: 0,
    step: stepVal,
    stepName: stepNames[stepVal - 1] || stepNames[0],
    progress: stepVal * 20 - 10,
    assignedWorkers: [],
    workerAttendance: {},
    expenses: [],
    logs: [{
      id: "l_init",
      date: new Date().toLocaleDateString('fr-FR'),
      text: `Ouverture du chantier "${title}".`,
      photo: ""
    }],
    materials: JSON.parse(JSON.stringify(STANDARD_BTP_MATERIALS)),
    stockMovements: [],
    contracts: []
  };

  chantiers.unshift(newC);
  saveChantiersState(newC);
  closeNewChantierModal();
  renderChantiers();
  renderContrats();
}

// ---------------------------------------------------------------------------
// PORTAIL PROPRIÉTAIRE / DIASPORA (CONTRÔLE SERVEUR + ANTI-BRUTE-FORCE)
// ---------------------------------------------------------------------------
async function handleOwnerLogin(e) {
  e.preventDefault();

  if (Date.now() < ownerLockUntil) {
    const secs = Math.ceil((ownerLockUntil - Date.now()) / 1000);
    alert(`⏳ Trop de tentatives incorrectes. Réessayez dans ${secs} seconde(s).`);
    return;
  }

  const code = document.getElementById('ownerAccessCodeInput').value.trim().toUpperCase();
  if (code.length < 8) {
    alert("Code invalide : le code de suivi doit contenir au moins 8 caractères.");
    return;
  }

  let found = null;
  let fromCloud = false;

  if (BatproCloud.isConfigured()) {
    found = await BatproCloud.fetchChantierByClientCode(code);
    if (found) fromCloud = true;
  } else {
    found = chantiers.find(c => (c.clientCode || '').toUpperCase() === code);
  }

  if (!found) {
    ownerFailedAttempts++;
    if (ownerFailedAttempts >= 5) {
      ownerLockUntil = Date.now() + 30000;
      ownerFailedAttempts = 0;
    }
    alert("❌ Code introuvable. Vérifiez le code confidentiel fourni par votre chef de chantier.");
    return;
  }

  ownerFailedAttempts = 0;
  activeOwnerChantier = found;
  document.getElementById('ownerLoginBox').classList.add('hidden');
  document.getElementById('ownerDashboardView').classList.remove('hidden');

  document.getElementById('opTitle').textContent = found.title;
  document.getElementById('opSyncSource').textContent = fromCloud ? '☁️ Synchronisé en ligne' : '📱 Aperçu local';
  document.getElementById('opClient').textContent = found.client;
  document.getElementById('opZone').textContent = '📍 ' + found.zone;
  document.getElementById('opStep').textContent = found.stepName;
  document.getElementById('opProgress').textContent = (found.progress || 0) + '%';
  document.getElementById('opProgressLabel').textContent = (found.progress || 0) + '%';
  document.getElementById('opProgressBar').style.width = (found.progress || 0) + '%';
  document.getElementById('opBudget').textContent = (found.budget || 0).toLocaleString('fr-FR') + ' FCFA';
  document.getElementById('opSpent').textContent = (found.spent || 0).toLocaleString('fr-FR') + ' FCFA';

  const photosGrid = document.getElementById('opPhotosGrid');
  const validPhotos = (found.logs || []).filter(l => sanitizeUrl(l.photo || ''));
  if (validPhotos.length > 0) {
    photosGrid.innerHTML = validPhotos.map(l => {
      const safePhoto = sanitizeUrl(l.photo);
      const isIdb = safePhoto.startsWith('idb://');
      return `
        <div class="relative group rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm">
          <img src="${isIdb ? '' : escapeHtml(safePhoto)}" ${isIdb ? `data-media-ref="${escapeHtml(safePhoto)}"` : ''} class="w-full h-36 object-cover">
          <div class="absolute bottom-0 inset-x-0 bg-slate-900/80 p-2 text-[10px] text-white backdrop-blur-sm">
            <span class="text-emerald-300 font-bold block">${escapeHtml(l.date)}</span>
            <p class="truncate">${escapeHtml(l.text)}</p>
          </div>
        </div>
      `;
    }).join('');
    hydrateMediaImages(photosGrid);
  } else {
    photosGrid.innerHTML = `
      <div class="col-span-full py-8 text-center bg-slate-50 rounded-xl text-slate-500 text-xs border border-slate-200">
        Aucune photo publiée pour le moment.
      </div>
    `;
  }

  const logsList = document.getElementById('opLogsList');
  logsList.innerHTML = (found.logs || []).map(l => `
    <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1">
      <div class="flex justify-between items-center text-[10px]">
        <span class="text-slate-700 font-bold">📅 ${escapeHtml(l.date)}</span>
        <span class="text-slate-500">Publié par le chef de chantier</span>
      </div>
      <p class="text-slate-800 leading-relaxed text-xs">${escapeHtml(l.text)}</p>
    </div>
  `).join('');

  renderOwnerStocks(found);
}

function handleOwnerLogout() {
  activeOwnerChantier = null;
  document.getElementById('ownerAccessCodeInput').value = '';
  document.getElementById('ownerDashboardView').classList.add('hidden');
  document.getElementById('ownerLoginBox').classList.remove('hidden');
}

function handleOwnerContactWhatsapp() {
  if (!activeOwnerChantier) return;
  const msg = `Bonjour, je vous contacte depuis mon Portail Client Batpro au sujet du chantier "${activeOwnerChantier.title}".`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
}

// ---------------------------------------------------------------------------
// GESTION DES STOCKS & MATÉRIAUX DU CHANTIER
// ---------------------------------------------------------------------------
function renderChantierStocks(c) {
  if (!c) return;
  if (!c.materials || !c.materials.length) {
    c.materials = JSON.parse(JSON.stringify(STANDARD_BTP_MATERIALS));
  }

  const select = document.getElementById('smMatSelect');
  if (select) {
    select.innerHTML = c.materials.map(m => {
      const rem = Math.max(0, (m.initial || 0) + (m.delivered || 0) - (m.used || 0));
      return `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (Reste : ${rem} ${escapeHtml(m.unit)})</option>`;
    }).join('');
  }

  const grid = document.getElementById('chantierStocksGrid');
  if (grid) {
    grid.innerHTML = c.materials.map(m => {
      const rem = Math.max(0, (m.initial || 0) + (m.delivered || 0) - (m.used || 0));
      const total = Math.max(1, (m.initial || 0) + (m.delivered || 0));
      const pct = Math.min(100, Math.round((rem / total) * 100));
      const isLow = rem <= (m.alertThreshold || 0);

      return `
        <div class="bg-slate-50 p-3.5 rounded-xl border ${isLow ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200'} space-y-2">
          <div class="flex items-start justify-between gap-2">
            <div>
              <span class="font-bold text-slate-900 text-xs block">${escapeHtml(m.name)}</span>
              <span class="text-[10px] text-slate-500">${escapeHtml(m.category)}</span>
            </div>
            <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full ${isLow ? 'bg-rose-100 text-rose-700' : 'bg-emerald-50 text-emerald-700'}">
              ${isLow ? '⚠️ Seuil bas' : 'OK'}
            </span>
          </div>

          <div class="flex items-baseline justify-between">
            <span class="text-lg font-black ${isLow ? 'text-rose-700' : 'text-slate-900'}">${rem} <span class="text-[11px] font-normal text-slate-500">${escapeHtml(m.unit)}</span></span>
          </div>

          <div class="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
            <div class="${isLow ? 'bg-rose-500' : 'bg-emerald-500'} h-1.5 rounded-full" style="width: ${pct}%"></div>
          </div>

          <div class="flex justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-200">
            <span>Entrées : <strong class="text-slate-800">${(m.initial || 0) + (m.delivered || 0)}</strong></span>
            <span>Sorties : <strong class="text-slate-800">${m.used || 0}</strong></span>
          </div>
        </div>
      `;
    }).join('');
  }

  const hist = document.getElementById('chantierStockHistory');
  const movs = c.stockMovements || [];
  if (hist) {
    if (movs.length === 0) {
      hist.innerHTML = `<div class="p-4 text-center bg-slate-50 rounded-xl text-slate-500 text-xs border border-slate-200">Aucun mouvement de stock enregistré.</div>`;
    } else {
      hist.innerHTML = movs.slice(0, 10).map(sm => {
        const mat = c.materials.find(m => m.id === sm.matId) || { name: sm.matId, unit: '' };
        const isEntry = sm.type === 'entry';
        return `
          <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-7 h-7 rounded-lg flex-shrink-0 flex items-center justify-center font-bold ${isEntry ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}">
                <i class="fa-solid ${isEntry ? 'fa-arrow-down' : 'fa-arrow-up'} text-[10px]"></i>
              </span>
              <div class="min-w-0">
                <div class="font-bold text-slate-900 truncate">
                  ${isEntry ? '+' : '-'}${sm.qty} ${escapeHtml(mat.unit.split(' ')[0])} ${escapeHtml(mat.name)}
                </div>
                <div class="text-[10px] text-slate-500 truncate">
                  ${escapeHtml(sm.date)} • ${escapeHtml(sm.actor)} — ${escapeHtml(sm.reason)}
                </div>
              </div>
            </div>
            <button onclick="deleteStockMovement('${escapeHtml(sm.id)}')" class="text-slate-400 hover:text-rose-600 p-1" title="Annuler ce mouvement">
              <i class="fa-solid fa-trash-can text-[11px]"></i>
            </button>
          </div>
        `;
      }).join('');
    }
  }
}

function toggleStockMoveType(type) {
  document.getElementById('smType').value = type;
  const btnEntry = document.getElementById('smBtnEntry');
  const btnExit = document.getElementById('smBtnExit');
  const costBox = document.getElementById('smCostBox');

  if (type === 'entry') {
    btnEntry.className = 'flex-1 py-2 px-3 rounded-lg font-bold bg-emerald-600 text-white text-xs flex items-center justify-center gap-1.5';
    btnExit.className = 'flex-1 py-2 px-3 rounded-lg font-semibold bg-white text-slate-700 border border-slate-200 text-xs flex items-center justify-center gap-1.5';
    if (costBox) costBox.classList.remove('hidden');
  } else {
    btnExit.className = 'flex-1 py-2 px-3 rounded-lg font-bold bg-amber-600 text-white text-xs flex items-center justify-center gap-1.5';
    btnEntry.className = 'flex-1 py-2 px-3 rounded-lg font-semibold bg-white text-slate-700 border border-slate-200 text-xs flex items-center justify-center gap-1.5';
    if (costBox) costBox.classList.add('hidden');
  }
}

function handleAddStockMovement(e) {
  e.preventDefault();
  const c = chantiers.find(item => item.id === activeChantierId);
  if (!c) return;

  const type = document.getElementById('smType').value;
  const matId = document.getElementById('smMatSelect').value;
  const qty = parseFloat(document.getElementById('smQty').value);
  const actor = document.getElementById('smActor').value.trim();
  const reason = document.getElementById('smReason').value.trim();
  const syncExpense = document.getElementById('smSyncExpense')?.checked;
  const costAmount = parseInt(document.getElementById('smCostAmount')?.value) || 0;

  if (!qty || qty <= 0) {
    alert("Veuillez saisir une quantité valide.");
    return;
  }

  const mat = c.materials.find(m => m.id === matId);
  if (!mat) return;

  if (type === 'exit') {
    const currentRem = Math.max(0, (mat.initial || 0) + (mat.delivered || 0) - (mat.used || 0));
    if (qty > currentRem) {
      if (!confirm(`⚠️ Stock actuel : ${currentRem} ${mat.unit}. Sortir ${qty} malgré tout ?`)) return;
    }
    mat.used = (mat.used || 0) + qty;
  } else {
    mat.delivered = (mat.delivered || 0) + qty;
  }

  const newMov = {
    id: "sm_" + Date.now(),
    date: new Date().toLocaleDateString('fr-FR'),
    type: type,
    matId: matId,
    qty: qty,
    actor: actor,
    reason: reason,
    cost: (type === 'entry' && costAmount > 0) ? costAmount : null
  };

  if (!c.stockMovements) c.stockMovements = [];
  c.stockMovements.unshift(newMov);

  if (type === 'entry' && syncExpense && costAmount > 0) {
    const newExp = {
      id: "e_" + Date.now(),
      category: mat.category || "Matériaux",
      desc: `Achat ${qty} ${mat.unit} ${mat.name} (${actor})`,
      amount: costAmount,
      date: new Date().toLocaleDateString('fr-FR')
    };
    if (!c.expenses) c.expenses = [];
    c.expenses.unshift(newExp);
    c.spent = (c.spent || 0) + costAmount;
    renderChantierExpenses(c);

    const rem = (c.budget || 0) - (c.spent || 0);
    document.getElementById('cdSpent').textContent = (c.spent || 0).toLocaleString('fr-FR') + ' FCFA';
    document.getElementById('cdRemaining').textContent = rem.toLocaleString('fr-FR') + ' FCFA';
  }

  saveChantiersState(c);
  document.getElementById('smQty').value = '';
  document.getElementById('smReason').value = '';
  if (document.getElementById('smCostAmount')) document.getElementById('smCostAmount').value = '';

  renderChantierStocks(c);
  renderChantiers();
  alert(`✅ Mouvement enregistré (${type === 'entry' ? '+' : '-'}${qty} ${mat.unit}).`);
}

function deleteStockMovement(movId) {
  const c = chantiers.find(item => item.id === activeChantierId);
  if (!c || !c.stockMovements) return;

  const idx = c.stockMovements.findIndex(m => m.id === movId);
  if (idx === -1) return;
  if (!confirm("Annuler ce mouvement de stock ?")) return;

  const sm = c.stockMovements[idx];
  const mat = c.materials.find(m => m.id === sm.matId);
  if (mat) {
    if (sm.type === 'entry') mat.delivered = Math.max(0, (mat.delivered || 0) - sm.qty);
    else mat.used = Math.max(0, (mat.used || 0) - sm.qty);
  }

  c.stockMovements.splice(idx, 1);
  saveChantiersState(c);
  renderChantierStocks(c);
  renderChantiers();
}

function orderStockWhatsapp() {
  const c = chantiers.find(item => item.id === activeChantierId);
  if (!c) return;

  const lowMaterials = (c.materials || []).filter(m => {
    const rem = (m.initial || 0) + (m.delivered || 0) - (m.used || 0);
    return rem <= (m.alertThreshold || 0);
  });

  const itemsTxt = lowMaterials.length > 0
    ? lowMaterials.map(m => {
        const rem = Math.max(0, (m.initial || 0) + (m.delivered || 0) - (m.used || 0));
        return `• *${m.name}* : Stock restant : ${rem} ${m.unit}`;
      }).join('\n')
    : "• Ciment Sococim 42.5 (50 sacs)\n• Sable fin de dune (1 camion)\n• Fer à béton HA 10 (30 barres)";

  const msg = `*🇸🇳 BATPRO - COMMANDE QUINCAILLERIE*\n` +
    `-----------------------------------------\n` +
    `🏗️ *Chantier :* ${c.title}\n` +
    `📍 *Lieu :* ${c.zone}\n` +
    `📅 *Date :* ${new Date().toLocaleDateString('fr-FR')}\n\n` +
    `📦 *MATÉRIAUX DEMANDÉS :*\n${itemsTxt}\n\n` +
    `Merci de confirmer prix et livraison.\n_Transmis via Batpro Sénégal_`;

  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
}

function renderOwnerStocks(c) {
  const grid = document.getElementById('opStocksGrid');
  if (!grid || !c) return;

  const mats = c.materials || [];
  if (mats.length === 0) {
    grid.innerHTML = `<div class="col-span-full py-4 text-center text-slate-500 text-xs">Inventaire en cours de saisie par le chef de chantier.</div>`;
    return;
  }

  grid.innerHTML = mats.map(m => {
    const rem = Math.max(0, (m.initial || 0) + (m.delivered || 0) - (m.used || 0));
    const isLow = rem <= (m.alertThreshold || 0);

    return `
      <div class="bg-slate-50 p-3 rounded-xl border ${isLow ? 'border-rose-200 bg-rose-50/40' : 'border-slate-200'} space-y-1">
        <div class="flex items-center gap-1.5 text-brand-600 text-xs">
          <i class="fa-solid ${escapeHtml(m.icon || 'fa-box')}"></i>
          <span class="font-bold text-slate-900 truncate text-[11px]">${escapeHtml(m.name)}</span>
        </div>
        <div class="flex items-baseline justify-between pt-1">
          <span class="text-base font-black ${isLow ? 'text-rose-700' : 'text-emerald-700'}">${rem}</span>
          <span class="text-[10px] text-slate-500">${escapeHtml(m.unit.split(' ')[0])}</span>
        </div>
        <span class="text-[10px] block ${isLow ? 'text-rose-600 font-semibold' : 'text-slate-500'}">
          ${isLow ? '⚠️ Seuil bas' : 'En stock'}
        </span>
      </div>
    `;
  }).join('');
}
