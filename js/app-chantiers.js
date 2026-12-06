// ============================================================================
// BATPRO SÉNÉGAL - CHANTIERS, POINTAGE, STOCKS, JOURNAL & ESPACE PROPRIÉTAIRE
// ============================================================================

function renderChantiers() {
  updateGlobalFlashStats();
  const container = document.getElementById('chantiersGrid');
  if (!container) return;

  if (chantiers.length === 0) {
    container.innerHTML = `
      <div class="col-span-full py-12 text-center bg-slate-800/50 rounded-2xl border border-slate-700">
        <i class="fa-solid fa-trowel-bricks text-4xl text-slate-500 mb-3"></i>
        <p class="text-slate-300 font-bold">Aucun chantier créé pour le moment.</p>
        <button onclick="openNewChantierModal()" class="mt-3 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold">Créer votre premier chantier</button>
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
    let cimentInfo = 'N/A';
    let ferInfo = 'N/A';

    mats.forEach(m => {
      const rem = Math.max(0, (m.initial || 0) + (m.delivered || 0) - (m.used || 0));
      if (rem <= (m.alertThreshold || 0)) lowStockCount++;
      if (m.id === 'ciment') cimentInfo = `${rem} sacs`;
      if (m.id === 'fer10' || m.id === 'fer12') ferInfo = `${rem} barres`;
    });

    return `
      <div class="bg-slate-800 rounded-2xl p-5 border border-slate-700 shadow-xl space-y-4 cursor-pointer hover:border-brand-500/60 transition" onclick="openChantierDetail('${escapeHtml(c.id)}')">
        <div class="flex items-start justify-between gap-2">
          <div>
            <div class="flex flex-wrap items-center gap-1.5 mb-1">
              <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-brand-500/20 text-brand-400 border border-brand-500/30">
                📍 ${escapeHtml(c.zone)}
              </span>
              <span class="text-[10px] font-mono text-emerald-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-700" title="Code d'accès propriétaire">
                🔑 ${escapeHtml(c.clientCode || 'CODE-CHANTIER')}
              </span>
            </div>
            <h3 class="text-base font-extrabold text-white">${escapeHtml(c.title)}</h3>
            <p class="text-xs text-slate-400">Client : <span class="text-slate-200 font-medium">${escapeHtml(c.client)}</span></p>
          </div>
          <span class="text-xs font-black text-amber-400 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-700 whitespace-nowrap">
            ${c.progress || 0}% Fait
          </span>
        </div>

        <div class="space-y-1">
          <div class="flex justify-between text-[11px] text-slate-400 font-semibold">
            <span>Étape : <strong class="text-emerald-400">${escapeHtml(c.stepName)}</strong></span>
            <span class="text-brand-400 font-bold">${teamCount} ouvriers • ${chantierDays} j pointés</span>
          </div>
          <div class="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden">
            <div class="bg-gradient-to-r from-brand-600 to-emerald-500 h-2.5 rounded-full" style="width: ${c.progress || 0}%"></div>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <div class="bg-slate-900/90 p-2.5 rounded-xl border border-brand-500/30">
            <span class="text-brand-400 text-[10px] font-bold block">👷 Équipe & Pointage</span>
            <span class="font-extrabold text-white block mt-0.5">${teamCount} ouvriers (${chantierDays} j)</span>
            <span class="text-[10px] text-slate-400 truncate block">${escapeHtml(workerNames) || 'Aucun affecté'}</span>
          </div>
          <div class="bg-slate-900/90 p-2.5 rounded-xl border ${lowStockCount > 0 ? 'border-rose-500/50' : 'border-emerald-500/30'}">
            <div class="flex items-center justify-between">
              <span class="text-emerald-400 text-[10px] font-bold">📦 Stocks Clés</span>
              ${lowStockCount > 0
                ? `<span class="text-[9px] font-black px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 animate-pulse">⚠️ ${lowStockCount} Bas</span>`
                : `<span class="text-[9px] font-bold text-emerald-400">✅ OK</span>`
              }
            </div>
            <span class="font-bold text-white block mt-0.5 text-[11px]">Ciment : ${cimentInfo}</span>
            <span class="text-[10px] text-slate-400 block">Fer : ${ferInfo}</span>
          </div>
          <div class="bg-slate-900/90 p-2.5 rounded-xl border border-amber-500/30">
            <span class="text-amber-400 text-[10px] font-bold block">💰 Budget & Achats</span>
            <span class="font-extrabold text-amber-300 block mt-0.5">${c.spent ? c.spent.toLocaleString('fr-FR') + ' F' : '0 F'}</span>
            <span class="text-[10px] text-slate-400 block">Sur ${c.budget ? (c.budget / 1000000).toFixed(1) + 'M F' : '--'}</span>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px] pt-2 border-t border-slate-700/60" onclick="event.stopPropagation()">
          <button onclick="openChantierAtTab('${escapeHtml(c.id)}', 'pointage')" class="py-2 px-2 rounded-xl bg-brand-600/20 hover:bg-brand-600/40 text-brand-300 border border-brand-500/40 flex items-center justify-center gap-1 font-bold transition">
            <i class="fa-solid fa-clipboard-user"></i> Pointage
          </button>
          <button onclick="openChantierAtTab('${escapeHtml(c.id)}', 'stocks')" class="py-2 px-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/40 flex items-center justify-center gap-1 font-bold transition">
            <i class="fa-solid fa-boxes-stacked"></i> Stocks ${lowStockCount > 0 ? `(${lowStockCount}⚠️)` : ''}
          </button>
          <button onclick="openChantierAtTab('${escapeHtml(c.id)}', 'depenses')" class="py-2 px-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 border border-amber-500/40 flex items-center justify-center gap-1 font-bold transition">
            <i class="fa-solid fa-coins"></i> Matériaux
          </button>
          <button onclick="openChantierAtTab('${escapeHtml(c.id)}', 'journal')" class="py-2 px-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/40 text-sky-300 border border-sky-500/40 flex items-center justify-center gap-1 font-bold transition">
            <i class="fa-solid fa-camera"></i> Journal
          </button>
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
  const targetId = activeChantierId || chantiers[0].id;
  openChantierDetail(targetId, 'pointage');
}

function quickOpenStocks() {
  if (!chantiers.length) {
    switchTab('chantiers');
    openNewChantierModal();
    return;
  }
  const lowChantier = chantiers.find(c => (c.materials || []).some(m => ((m.initial || 0) + (m.delivered || 0) - (m.used || 0)) <= (m.alertThreshold || 0)));
  const targetId = activeChantierId || (lowChantier ? lowChantier.id : chantiers[0].id);
  openChantierDetail(targetId, 'stocks');
}

function quickOpenDepenses() {
  if (!chantiers.length) {
    switchTab('chantiers');
    openNewChantierModal();
    return;
  }
  const targetId = activeChantierId || chantiers[0].id;
  openChantierDetail(targetId, 'depenses');
}

function updateGlobalFlashStats() {
  let totalAssigned = 0;
  let totalDays = 0;
  let totalStockValue = 0;
  let totalAlerts = 0;
  let totalSpent = 0;
  let totalBudget = 0;
  const aggregatedMaterials = {};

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

      if (!aggregatedMaterials[m.id]) {
        aggregatedMaterials[m.id] = {
          id: m.id,
          name: m.name,
          unit: m.unit,
          icon: m.icon || 'fa-cube',
          remaining: 0,
          threshold: 0
        };
      }
      aggregatedMaterials[m.id].remaining += rem;
      aggregatedMaterials[m.id].threshold += (m.alertThreshold || 0);
    });
  });

  const availableWorkers = workers.filter(w => w.isAvailable).length;
  const qbWorkers = document.getElementById('quickBarWorkersCount');
  if (qbWorkers) qbWorkers.textContent = availableWorkers;

  const qbAlert = document.getElementById('quickStockAlertBadge');
  if (qbAlert) {
    if (totalAlerts > 0) {
      qbAlert.textContent = totalAlerts + ' ⚠️';
      qbAlert.classList.remove('hidden');
    } else {
      qbAlert.classList.add('hidden');
    }
  }

  const qbContracts = document.getElementById('quickBarContractsCount');
  if (qbContracts) qbContracts.textContent = contracts.length;

  const dWorkers = document.getElementById('dashTotalWorkersPointage');
  const dDays = document.getElementById('dashTotalDaysPointed');
  if (dWorkers) dWorkers.textContent = `${totalAssigned} Affectés`;
  if (dDays) dDays.textContent = `${totalDays} jours travaillés enregistrés`;

  const dStockVal = document.getElementById('dashTotalStockValue');
  const dStockAlert = document.getElementById('dashStockAlertsText');
  if (dStockVal) dStockVal.textContent = totalStockValue.toLocaleString('fr-FR') + ' FCFA';
  if (dStockAlert) {
    dStockAlert.textContent = totalAlerts > 0 ? `⚠️ ${totalAlerts} matériau(x) en seuil bas` : '✅ Tous les stocks sont suffisants';
    dStockAlert.className = totalAlerts > 0 ? 'text-[11px] text-rose-400 font-bold mt-0.5' : 'text-[11px] text-emerald-300 mt-0.5';
  }

  const dSpent = document.getElementById('dashTotalSpent');
  const dBudget = document.getElementById('dashBudgetRemaining');
  if (dSpent) dSpent.textContent = totalSpent.toLocaleString('fr-FR') + ' FCFA';
  if (dBudget) dBudget.textContent = `Sur ${totalBudget.toLocaleString('fr-FR')} F de budget`;

  const dContracts = document.getElementById('dashTotalContracts');
  if (dContracts) dContracts.textContent = `${contracts.length} Contrat(s)`;

  const strip = document.getElementById('globalStocksSummaryStrip');
  if (strip) {
    const items = Object.values(aggregatedMaterials).slice(0, 6);
    strip.innerHTML = items.map(item => {
      const isLow = item.remaining <= item.threshold;
      return `
        <div onclick="quickOpenStocks()" class="cursor-pointer bg-slate-900/90 hover:bg-slate-900 p-2.5 rounded-xl border ${isLow ? 'border-rose-500/50' : 'border-slate-700'} transition flex flex-col justify-between">
          <div class="flex items-center justify-between text-[10px] mb-1">
            <span class="text-slate-400 font-semibold truncate pr-1"><i class="fa-solid ${escapeHtml(item.icon)} text-amber-400 mr-1"></i>${escapeHtml(item.name.split(' ')[0])}</span>
            <span class="${isLow ? 'text-rose-400 font-black' : 'text-emerald-400 font-bold'}">${isLow ? '⚠️ Bas' : 'OK'}</span>
          </div>
          <div class="text-sm font-black ${isLow ? 'text-rose-300' : 'text-white'}">${item.remaining.toLocaleString('fr-FR')} <span class="text-[10px] font-normal text-slate-400">${escapeHtml(item.unit.split(' ')[0])}</span></div>
        </div>
      `;
    }).join('');
  }
}

function openChantierDetail(id, defaultSubTab = 'pointage') {
  activeChantierId = id;
  const c = chantiers.find(item => item.id === id);
  if (!c) return;

  document.getElementById('cdTitle').textContent = c.title;
  document.getElementById('cdClient').textContent = c.client;
  document.getElementById('cdClientCode').textContent = c.clientCode || 'ALMADIES-7782';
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
      sBadge.textContent = lowAlerts + ' ⚠️';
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

  const codeMsg = `*🇸🇳 BATPRO - CODE D'ACCÈS SÉCURISÉ PROPRIÉTAIRE*\n` +
    `-----------------------------------------\n` +
    `Bonjour ${c.client},\n\n` +
    `Voici votre code secret pour suivre en direct l'avancement, les photos certifiées et les dépenses de votre chantier *"${c.title}"* :\n\n` +
    `🔑 *CODE DE SUIVI :* ${c.clientCode || 'ALMADIES-7782'}\n\n` +
    `Connectez-vous sur l'application Batpro dans la rubrique *"Espace Propriétaire"* pour voir les photos du jour.\n\n` +
    `_Transmis par votre chef de chantier Batpro Sénégal_`;

  const cleanPhone = (c.clientPhone || '').replace(/[^0-9]/g, '');
  const url = cleanPhone ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(codeMsg)}` : `https://wa.me/?text=${encodeURIComponent(codeMsg)}`;
  window.open(url, '_blank');
}

function switchChantierSubTab(subTabId) {
  document.querySelectorAll('.csub-view').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.csub-btn').forEach(btn => {
    btn.classList.remove('bg-brand-600', 'text-white');
    btn.classList.add('bg-slate-700/60', 'text-slate-300');
  });

  const view = document.getElementById('cview-' + subTabId);
  if (view) view.classList.remove('hidden');

  const btn = document.getElementById('csub-' + subTabId);
  if (btn) {
    btn.classList.add('bg-brand-600', 'text-white');
    btn.classList.remove('bg-slate-700/60', 'text-slate-300');
  }
}

// ---------------------------------------------------------------------------
// POINTAGE AVANCÉ & PAIE OUVRIERS
// ---------------------------------------------------------------------------
function renderChantierPointage(c) {
  const container = document.getElementById('chantierWorkersList');
  const assigned = c.assignedWorkers || [];
  if (!c.workerAttendance) c.workerAttendance = {};

  if (assigned.length === 0) {
    container.innerHTML = `
      <div class="p-6 text-center bg-slate-900/60 rounded-xl border border-slate-700 space-y-2">
        <i class="fa-solid fa-users-slash text-2xl text-slate-500"></i>
        <p class="text-slate-300 font-semibold text-xs">Aucun ouvrier n'est encore affecté à ce chantier.</p>
        <button onclick="openAssignWorkerModal()" class="px-3.5 py-1.5 rounded-lg bg-brand-600 text-white font-bold text-xs">
          + Affecter un ouvrier depuis la Bourse
        </button>
      </div>
    `;
    document.getElementById('pointageTotalCost').textContent = '0 FCFA';
    return;
  }

  const fallbackAvatar = 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150';

  container.innerHTML = assigned.map(wId => {
    const w = workers.find(item => item.id === wId);
    if (!w) return '';

    if (!c.workerAttendance[wId]) {
      c.workerAttendance[wId] = { days: 1, halfDays: 0, absences: 0, advances: 0 };
    }
    const att = c.workerAttendance[wId];
    const grossPay = (att.days * w.rate) + (att.halfDays * Math.round(w.rate / 2));
    const netPay = Math.max(0, grossPay - (att.advances || 0));
    const avatarVal = w.avatar || fallbackAvatar;
    const isIdb = avatarVal.startsWith('idb://');

    return `
      <div class="bg-slate-900/90 p-4 rounded-2xl border border-slate-700 space-y-3">
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-3">
            <img src="${isIdb ? fallbackAvatar : escapeHtml(avatarVal)}" ${isIdb ? `data-media-ref="${escapeHtml(avatarVal)}"` : ''} class="w-11 h-11 rounded-xl object-cover border border-slate-600">
            <div>
              <span class="font-extrabold text-white text-sm block">${escapeHtml(w.name)}</span>
              <span class="text-[11px] text-brand-400 font-semibold">${escapeHtml(w.role)} • ${(w.rate || 0).toLocaleString('fr-FR')} FCFA/jour</span>
            </div>
          </div>
          <div class="text-right">
            <span class="text-slate-400 text-[10px] block">Net à payer</span>
            <span class="text-sm font-black text-emerald-400">${netPay.toLocaleString('fr-FR')} FCFA</span>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800 text-xs">
          <div class="bg-slate-800/80 p-2 rounded-xl border border-slate-700/60">
            <span class="text-slate-400 text-[10px] block mb-1">🟢 Jours travaillés</span>
            <div class="flex items-center justify-between">
              <button type="button" onclick="adjustAttendance('${escapeHtml(w.id)}', 'days', -1)" class="w-6 h-6 rounded-lg bg-slate-700 hover:bg-slate-600 font-bold text-white">-</button>
              <span class="font-black text-white text-sm">${att.days} j</span>
              <button type="button" onclick="adjustAttendance('${escapeHtml(w.id)}', 'days', 1)" class="w-6 h-6 rounded-lg bg-slate-700 hover:bg-slate-600 font-bold text-white">+</button>
            </div>
          </div>

          <div class="bg-slate-800/80 p-2 rounded-xl border border-slate-700/60">
            <span class="text-slate-400 text-[10px] block mb-1">🟡 Demi-journées</span>
            <div class="flex items-center justify-between">
              <button type="button" onclick="adjustAttendance('${escapeHtml(w.id)}', 'halfDays', -1)" class="w-6 h-6 rounded-lg bg-slate-700 hover:bg-slate-600 font-bold text-white">-</button>
              <span class="font-black text-amber-400 text-sm">${att.halfDays}</span>
              <button type="button" onclick="adjustAttendance('${escapeHtml(w.id)}', 'halfDays', 1)" class="w-6 h-6 rounded-lg bg-slate-700 hover:bg-slate-600 font-bold text-white">+</button>
            </div>
          </div>

          <div class="bg-slate-800/80 p-2 rounded-xl border border-slate-700/60">
            <span class="text-slate-400 text-[10px] block mb-1">🔴 Jours Absents</span>
            <div class="flex items-center justify-between">
              <button type="button" onclick="adjustAttendance('${escapeHtml(w.id)}', 'absences', -1)" class="w-6 h-6 rounded-lg bg-slate-700 hover:bg-slate-600 font-bold text-white">-</button>
              <span class="font-black text-rose-400 text-sm">${att.absences} j</span>
              <button type="button" onclick="adjustAttendance('${escapeHtml(w.id)}', 'absences', 1)" class="w-6 h-6 rounded-lg bg-slate-700 hover:bg-slate-600 font-bold text-white">+</button>
            </div>
          </div>

          <div class="bg-slate-800/80 p-2 rounded-xl border border-slate-700/60">
            <span class="text-slate-400 text-[10px] block mb-1">💵 Acomptes versés</span>
            <input type="number" step="1000" value="${att.advances || 0}" onchange="updateAdvance('${escapeHtml(w.id)}', this.value)" class="w-full bg-slate-900 border border-slate-600 rounded px-1.5 py-0.5 text-white text-xs font-bold text-center">
          </div>
        </div>

        <div class="flex items-center justify-between pt-1 text-[11px]">
          <span class="text-slate-400">Brut : ${grossPay.toLocaleString('fr-FR')} FCFA - Acomptes : ${(att.advances || 0).toLocaleString('fr-FR')} FCFA</span>
          <div class="flex items-center gap-1.5">
            <button onclick="shareWorkerPaySlip('${escapeHtml(w.id)}')" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold flex items-center gap-1 border border-slate-700">
              <i class="fa-solid fa-receipt text-amber-400"></i> Fiche WhatsApp
            </button>
            <button onclick="payViaWave('${escapeHtml(w.phone)}', ${netPay})" class="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold flex items-center gap-1">
              <i class="fa-solid fa-money-bill-wave"></i> Payer Wave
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

  c.workerAttendance[workerId].advances = parseInt(val) || 0;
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
    desc: `Paie et décompte journalier ouvriers (${c.assignedWorkers.length} ouvriers)`,
    amount: total,
    date: new Date().toLocaleDateString('fr-FR')
  };

  if (!c.expenses) c.expenses = [];
  c.expenses.unshift(newExp);
  c.spent = (c.spent || 0) + total;

  saveChantiersState(c);
  alert(`✅ Décompte de ${total.toLocaleString('fr-FR')} FCFA validé et imputé sur les dépenses du chantier !`);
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

  const slipMsg = `*🇸🇳 BATPRO - DÉCOMPTE & REÇU DE PAIE OUVRIER*\n` +
    `-----------------------------------------\n` +
    `👷 *Ouvrier :* ${w.name} (${w.role})\n` +
    `🏗️ *Chantier :* ${c.title}\n` +
    `📅 *Date :* ${new Date().toLocaleDateString('fr-FR')}\n` +
    `💰 *Tarif journalier :* ${w.rate.toLocaleString('fr-FR')} FCFA/j\n\n` +
    `📊 *RÉCAPITULATIF DU TRAVAIL :*\n` +
    `• Jours travaillés complets : ${att.days} j\n` +
    `• Demi-journées : ${att.halfDays}\n` +
    `• Jours d'absence : ${att.absences} j\n` +
    `• Salaire Brut : ${gross.toLocaleString('fr-FR')} FCFA\n` +
    `• Acomptes déjà perçus : ${(att.advances || 0).toLocaleString('fr-FR')} FCFA\n` +
    `-----------------------------------------\n` +
    `💵 *SOLDE NET À PAYER :* ${net.toLocaleString('fr-FR')} FCFA\n\n` +
    `_Certifié par le chef de chantier sur Batpro Sénégal_`;

  const cleanPhone = (w.phone || '').replace(/[^0-9]/g, '');
  window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(slipMsg)}`, '_blank');
}

function payViaWave(phone, amount) {
  const cleanPhone = (phone || '').replace(/[^0-9]/g, '');
  alert(`🌊 Redirection vers Wave : transfert de ${amount.toLocaleString('fr-FR')} FCFA vers le numéro ${cleanPhone}.\nSi l'application Wave est installée sur votre smartphone, elle s'ouvrira directement.`);
  window.location.href = `wave://send?phone=${cleanPhone}&amount=${amount}`;
}

// ---------------------------------------------------------------------------
// DÉPENSES & JOURNAL PHOTO (AVEC COMPRESSION + INDEXEDDB + CLOUD)
// ---------------------------------------------------------------------------
function renderChantierExpenses(c) {
  const container = document.getElementById('chantierExpensesList');
  const expenses = c.expenses || [];

  if (expenses.length === 0) {
    container.innerHTML = `
      <div class="p-6 text-center bg-slate-900/60 rounded-xl text-slate-500">
        Aucune dépense enregistrée pour le moment.
      </div>
    `;
    return;
  }

  container.innerHTML = expenses.map(e => `
    <div class="bg-slate-900/80 p-3 rounded-xl border border-slate-700 flex items-center justify-between text-xs">
      <div>
        <span class="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 mr-1.5">
          ${escapeHtml(e.category)}
        </span>
        <span class="text-white font-medium">${escapeHtml(e.desc)}</span>
        <span class="text-slate-500 text-[10px] block mt-0.5">${escapeHtml(e.date)}</span>
      </div>
      <span class="font-bold text-amber-400 text-sm whitespace-nowrap">${(e.amount || 0).toLocaleString('fr-FR')} FCFA</span>
    </div>
  `).join('');
}

function handleAddChantierExpense(e) {
  e.preventDefault();
  const c = chantiers.find(item => item.id === activeChantierId);
  if (!c) return;

  const cat = document.getElementById('expCat').value;
  const desc = document.getElementById('expDesc').value.trim();
  const amount = parseInt(document.getElementById('expAmount').value) || 0;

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
    container.innerHTML = `
      <div class="p-6 text-center bg-slate-900/60 rounded-xl text-slate-500">
        Aucune note publiée dans le journal de bord.
      </div>
    `;
    return;
  }

  container.innerHTML = logs.map(l => {
    const isIdb = (l.photo || '').startsWith('idb://');
    return `
      <div class="bg-slate-900/80 p-4 rounded-xl border border-slate-700 space-y-2">
        <div class="flex items-center justify-between text-[11px]">
          <span class="font-bold text-sky-400">📅 ${escapeHtml(l.date)}</span>
          <span class="text-slate-500">${(l.photo || '').startsWith('http') ? '☁️ Certifiée Cloud' : '📱 Note certifiée'}</span>
        </div>
        <p class="text-slate-200 leading-relaxed text-xs">${escapeHtml(l.text)}</p>
        ${l.photo ? `<img src="${isIdb ? '' : escapeHtml(l.photo)}" ${isIdb ? `data-media-ref="${escapeHtml(l.photo)}"` : ''} class="rounded-xl w-full max-h-48 object-cover border border-slate-700">` : ''}
      </div>
    `;
  }).join('');

  hydrateMediaImages(container);
}

async function previewLogPhoto(e) {
  const file = e.target.files[0];
  if (!file) return;
  const label = document.getElementById('logPhotoName');
  if (label) label.textContent = 'Compression & sauvegarde en cours...';
  try {
    currentLogPhoto = await persistPhotoAsset(file, 'logs', 1024);
    if (label) {
      label.textContent = currentLogPhoto.startsWith('http')
        ? `☁️ Photo compressée & envoyée sur le Cloud (${file.name})`
        : `✅ Photo compressée prête (${file.name})`;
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

  const reportMsg = `*🇸🇳 BATPRO - RAPPORT QUOTIDIEN DE CHANTIER*\n` +
    `-----------------------------------------\n` +
    `🏗️ *Projet :* ${c.title}\n` +
    `📍 *Lieu :* ${c.zone}\n` +
    `👤 *Client :* ${c.client}\n` +
    `📅 *Date :* ${new Date().toLocaleDateString('fr-FR')}\n` +
    `📈 *Avancement :* ${c.progress}% (${c.stepName})\n` +
    `👷 *Ouvriers sur site :* ${(c.assignedWorkers && c.assignedWorkers.length) || 0}\n` +
    `📦 *Stocks Clés sur site :* ${topMats || 'Conforme'}\n` +
    `💰 *Dépenses totales à ce jour :* ${(c.spent || 0).toLocaleString('fr-FR')} FCFA\n` +
    `🔑 *Votre code de suivi direct :* ${c.clientCode || 'ALMADIES-7782'}\n\n` +
    `📝 *Dernière note des travaux :*\n${c.logs && c.logs[0] ? c.logs[0].text : 'Travaux en cours selon le planning.'}\n\n` +
    `_Transmis via Batpro Sénégal - Gestion BTP_`;

  const targetUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(reportMsg)}`
    : `https://wa.me/?text=${encodeURIComponent(reportMsg)}`;

  window.open(targetUrl, '_blank');
}

function openAssignWorkerModal() {
  const select = document.getElementById('workerToAssignSelect');
  const c = chantiers.find(item => item.id === activeChantierId);
  const alreadyAssigned = c ? (c.assignedWorkers || []) : [];

  select.innerHTML = workers
    .filter(w => !alreadyAssigned.includes(w.id))
    .map(w => `<option value="${escapeHtml(w.id)}">${escapeHtml(w.name)} - ${escapeHtml(w.role)} (${(w.rate || 0).toLocaleString('fr-FR')} FCFA/j - ${escapeHtml(w.zone)})</option>`)
    .join('');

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

  c.assignedWorkers.push(workerId);
  c.workerAttendance[workerId] = { days: 1, halfDays: 0, absences: 0, advances: 0 };

  saveChantiersState(c);
  closeAssignWorkerModal();
  openChantierDetail(c.id, 'pointage');
  renderChantiers();
}

function openNewChantierModal() {
  if (!isUserPro && chantiers.length >= 2) {
    alert("En version Gratuite, vous êtes limité à 2 chantiers. Passez à Batpro PRO pour débloquer les chantiers illimités !");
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
  const budget = parseInt(document.getElementById('cBudget').value) || 0;
  const stepVal = parseInt(document.getElementById('cStep').value);

  const stepNames = [
    "1. Fondation & Fouilles",
    "2. Élévation des murs (Parpaings)",
    "3. Dalle & Chaînages",
    "4. Crépissage & Réseaux",
    "5. Carrelage & Finitions"
  ];

  const cleanSlug = title.substring(0, 4).toUpperCase().replace(/[^A-Z]/g, 'BAT');
  const uniqueCode = `${cleanSlug}-${Math.floor(1000 + Math.random() * 9000)}`;

  const newC = {
    id: "c_" + Date.now(),
    title: title,
    client: client,
    clientPhone: clientPhone,
    clientCode: uniqueCode,
    zone: zone,
    budget: budget,
    spent: 0,
    step: stepVal,
    stepName: stepNames[stepVal - 1],
    progress: stepVal * 20 - 10,
    assignedWorkers: ["w1", "w2"],
    workerAttendance: {
      w1: { days: 1, halfDays: 0, absences: 0, advances: 0 },
      w2: { days: 1, halfDays: 0, absences: 0, advances: 0 }
    },
    expenses: [],
    logs: [{
      id: "l_init",
      date: new Date().toLocaleDateString('fr-FR'),
      text: `Ouverture officielle du chantier "${title}" par le chef de chantier.`,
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
// ESPACE PROPRIÉTAIRE / DIASPORA CERTIFIÉ (LOCAL + CLOUD TEMPS RÉEL)
// ---------------------------------------------------------------------------
async function handleOwnerLogin(e) {
  e.preventDefault();
  const code = document.getElementById('ownerAccessCodeInput').value.trim().toUpperCase();

  let found = null;
  let fromCloud = false;

  if (BatproCloud.isConfigured()) {
    found = await BatproCloud.fetchChantierByClientCode(code);
    if (found) fromCloud = true;
  }
  if (!found) {
    found = chantiers.find(c => (c.clientCode || '').toUpperCase() === code);
  }

  if (!found) {
    alert("❌ Code de chantier invalide. Vérifiez le code fourni par votre chef de chantier (ex: ALMADIES-7782 ou LIBERTE-9921).");
    return;
  }

  activeOwnerChantier = found;
  document.getElementById('ownerLoginBox').classList.add('hidden');
  document.getElementById('ownerDashboardView').classList.remove('hidden');

  document.getElementById('opTitle').textContent = found.title + (fromCloud ? ' (☁️ Temps Réel)' : '');
  document.getElementById('opClient').textContent = found.client;
  document.getElementById('opZone').textContent = '📍 ' + found.zone;
  document.getElementById('opStep').textContent = found.stepName;
  document.getElementById('opProgress').textContent = (found.progress || 0) + '%';
  document.getElementById('opProgressLabel').textContent = (found.progress || 0) + '%';
  document.getElementById('opProgressBar').style.width = (found.progress || 0) + '%';
  document.getElementById('opBudget').textContent = (found.budget || 0).toLocaleString('fr-FR') + ' FCFA';
  document.getElementById('opSpent').textContent = (found.spent || 0).toLocaleString('fr-FR') + ' FCFA';

  const photosGrid = document.getElementById('opPhotosGrid');
  const validPhotos = (found.logs || []).filter(l => l.photo);
  if (validPhotos.length > 0) {
    photosGrid.innerHTML = validPhotos.map(l => {
      const isIdb = (l.photo || '').startsWith('idb://');
      return `
        <div class="relative group rounded-2xl overflow-hidden border border-slate-700 bg-slate-900 shadow">
          <img src="${isIdb ? '' : escapeHtml(l.photo)}" ${isIdb ? `data-media-ref="${escapeHtml(l.photo)}"` : ''} class="w-full h-36 object-cover group-hover:scale-105 transition duration-300">
          <div class="absolute bottom-0 inset-x-0 bg-slate-900/90 p-2 text-[10px] text-slate-200 backdrop-blur">
            <span class="text-emerald-400 font-bold block">${escapeHtml(l.date)}</span>
            <p class="truncate">${escapeHtml(l.text)}</p>
          </div>
        </div>
      `;
    }).join('');
    hydrateMediaImages(photosGrid);
  } else {
    photosGrid.innerHTML = `
      <div class="col-span-full py-8 text-center bg-slate-900/60 rounded-xl text-slate-500 text-xs">
        Aucune photo certifiée disponible pour le moment.
      </div>
    `;
  }

  const logsList = document.getElementById('opLogsList');
  logsList.innerHTML = (found.logs || []).map(l => `
    <div class="bg-slate-900/80 p-3.5 rounded-xl border border-slate-700 space-y-1">
      <div class="flex justify-between items-center text-[10px]">
        <span class="text-emerald-400 font-bold">📅 ${escapeHtml(l.date)}</span>
        <span class="text-slate-500">Vérifié sur site</span>
      </div>
      <p class="text-slate-200 leading-relaxed text-xs">${escapeHtml(l.text)}</p>
    </div>
  `).join('');

  renderOwnerStocks(found);
}

function handleOwnerLogout() {
  activeOwnerChantier = null;
  document.getElementById('ownerDashboardView').classList.add('hidden');
  document.getElementById('ownerLoginBox').classList.remove('hidden');
}

function handleOwnerContactWhatsapp() {
  if (!activeOwnerChantier) return;
  const msg = `Salam conducteur de travaux, je vous contacte depuis mon Espace Propriétaire Batpro au sujet de mon chantier "${activeOwnerChantier.title}".`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
}

// ---------------------------------------------------------------------------
// GESTION DES STOCKS & MATÉRIAUX DU CHANTIER
// ---------------------------------------------------------------------------
function renderChantierStocks(c) {
  if (!c) return;
  if (!c.materials || !c.materials.length) {
    c.materials = JSON.parse(JSON.stringify(STANDARD_BTP_MATERIALS));
  }
  if (!c.stockMovements) c.stockMovements = [];

  let totalValue = 0;
  let alertCount = 0;
  const alertItems = [];

  c.materials.forEach(m => {
    const remaining = (m.initial || 0) + (m.delivered || 0) - (m.used || 0);
    m.remaining = Math.max(0, remaining);
    totalValue += m.remaining * (m.unitPrice || 0);

    if (m.remaining <= (m.alertThreshold || 0)) {
      alertCount++;
      alertItems.push(`${m.name} (${m.remaining} ${m.unit} restants / seuil ${m.alertThreshold})`);
    }
  });

  const totalTypesElem = document.getElementById('stockTotalTypes');
  if (totalTypesElem) totalTypesElem.textContent = `${c.materials.length} catégories actives`;

  const totalValElem = document.getElementById('stockTotalValue');
  if (totalValElem) totalValElem.textContent = totalValue.toLocaleString('fr-FR') + ' FCFA';

  const alertCountElem = document.getElementById('stockAlertCount');
  const iconBox = document.getElementById('stockAlertIconBox');
  if (alertCountElem) {
    alertCountElem.textContent = alertCount > 0 ? `${alertCount} en alerte` : '0 alerte';
    if (alertCount > 0) {
      alertCountElem.className = 'text-amber-400 font-black text-sm';
      if (iconBox) iconBox.className = 'w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-lg font-bold animate-pulse';
    } else {
      alertCountElem.className = 'text-emerald-400 font-black text-sm';
      if (iconBox) iconBox.className = 'w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-lg font-bold';
    }
  }

  const banner = document.getElementById('stockAlertBanner');
  const alertMsgElem = document.getElementById('stockAlertMsg');
  if (banner && alertMsgElem) {
    if (alertCount > 0) {
      alertMsgElem.textContent = alertItems.join(' • ');
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }
  }

  const grid = document.getElementById('chantierStockGrid');
  if (grid) {
    grid.innerHTML = c.materials.map(m => {
      const isAlert = m.remaining <= (m.alertThreshold || 0);
      const isCritical = m.remaining <= ((m.alertThreshold || 0) / 2);
      const totalStockEver = (m.initial || 0) + (m.delivered || 0);
      const percentRemaining = totalStockEver > 0 ? Math.min(100, Math.round((m.remaining / totalStockEver) * 100)) : 0;

      let badgeClass = "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";
      let badgeText = "🟢 En stock";
      if (isCritical) {
        badgeClass = "bg-rose-500/10 text-rose-400 border-rose-500/30 animate-pulse";
        badgeText = "🔴 Rupture proche";
      } else if (isAlert) {
        badgeClass = "bg-amber-500/10 text-amber-400 border-amber-500/30";
        badgeText = "🟡 Seuil critique";
      }

      return `
        <div class="bg-slate-900/90 p-3.5 rounded-2xl border ${isCritical ? 'border-rose-500/50' : (isAlert ? 'border-amber-500/50' : 'border-slate-700')} flex flex-col justify-between space-y-2.5 shadow-md">
          <div class="space-y-1.5">
            <div class="flex items-start justify-between gap-1.5">
              <div class="flex items-center gap-2">
                <div class="w-8 h-8 rounded-lg bg-slate-800 text-amber-400 flex items-center justify-center text-sm">
                  <i class="fa-solid ${escapeHtml(m.icon || 'fa-box')}"></i>
                </div>
                <div>
                  <span class="font-bold text-white text-xs block leading-tight">${escapeHtml(m.name)}</span>
                  <span class="text-[10px] text-slate-400">${escapeHtml(m.category)}</span>
                </div>
              </div>
              <span class="text-[9px] font-black px-2 py-0.5 rounded-full border ${badgeClass} whitespace-nowrap">
                ${badgeText}
              </span>
            </div>

            <div class="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/60 flex items-baseline justify-between">
              <div>
                <span class="text-[10px] text-slate-400 block">Stock restant :</span>
                <span class="text-lg font-black ${isAlert ? 'text-amber-400' : 'text-emerald-400'}">${m.remaining.toLocaleString('fr-FR')}</span>
                <span class="text-[11px] font-bold text-slate-300 ml-1">${escapeHtml(m.unit)}</span>
              </div>
              <div class="text-right">
                <span class="text-[10px] text-slate-400 block">Valeur stock :</span>
                <span class="text-xs font-bold text-slate-200">${(m.remaining * (m.unitPrice || 0)).toLocaleString('fr-FR')} F</span>
              </div>
            </div>

            <div class="space-y-1">
              <div class="flex justify-between text-[10px] text-slate-400">
                <span>Disponibilité</span>
                <span class="font-bold text-slate-300">${percentRemaining}%</span>
              </div>
              <div class="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div class="h-1.5 rounded-full ${isCritical ? 'bg-rose-500' : (isAlert ? 'bg-amber-400' : 'bg-emerald-500')}" style="width: ${percentRemaining}%"></div>
              </div>
            </div>

            <div class="text-[10px] text-slate-400 flex justify-between pt-0.5 border-t border-slate-800">
              <span>Initial: <strong>${m.initial}</strong></span>
              <span>Reçu: <strong class="text-emerald-400">+${m.delivered || 0}</strong></span>
              <span>Utilisé: <strong class="text-rose-400">-${m.used || 0}</strong></span>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-1.5 pt-1">
            <button type="button" onclick="quickStockAction('${escapeHtml(m.id)}', 'entry')" class="py-1.5 px-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 font-bold text-[10px] flex items-center justify-center gap-1 transition">
              <i class="fa-solid fa-plus text-[9px]"></i> + Livraison
            </button>
            <button type="button" onclick="quickStockAction('${escapeHtml(m.id)}', 'exit')" class="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-300 border border-slate-700 font-bold text-[10px] flex items-center justify-center gap-1 transition">
              <i class="fa-solid fa-minus text-[9px]"></i> - Utiliser
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  const matSelect = document.getElementById('smMaterial');
  if (matSelect) {
    matSelect.innerHTML = c.materials.map(m => `
      <option value="${escapeHtml(m.id)}" data-unit="${escapeHtml(m.unit)}" data-price="${m.unitPrice || 0}">
        ${escapeHtml(m.name)} (${m.remaining} ${escapeHtml(m.unit)} restants)
      </option>
    `).join('');
    updateStockUnitLabel();
  }

  const historyContainer = document.getElementById('chantierStockHistory');
  const movements = c.stockMovements || [];
  if (historyContainer) {
    if (movements.length === 0) {
      historyContainer.innerHTML = `
        <div class="p-4 text-center bg-slate-900/60 rounded-xl text-slate-500 text-xs">
          Aucun mouvement de stock enregistré récemment.
        </div>
      `;
    } else {
      historyContainer.innerHTML = movements.slice(0, 10).map(sm => {
        const matObj = c.materials.find(m => m.id === sm.matId) || { name: sm.matId, unit: '' };
        const isEntry = sm.type === 'entry';
        return `
          <div class="bg-slate-900/80 p-2.5 rounded-xl border border-slate-700 flex items-center justify-between text-xs">
            <div class="flex items-center gap-2.5">
              <div class="w-7 h-7 rounded-lg ${isEntry ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'} flex items-center justify-center text-xs font-bold">
                <i class="fa-solid ${isEntry ? 'fa-arrow-down' : 'fa-arrow-up'}"></i>
              </div>
              <div>
                <div class="flex items-center gap-1.5">
                  <span class="font-bold text-white">${escapeHtml(matObj.name)} :</span>
                  <span class="font-black ${isEntry ? 'text-emerald-400' : 'text-rose-400'}">
                    ${isEntry ? '+' : '-'}${sm.qty} ${escapeHtml(matObj.unit)}
                  </span>
                </div>
                <span class="text-[10px] text-slate-400 block">${escapeHtml(sm.reason)} • Par : <strong class="text-slate-300">${escapeHtml(sm.actor)}</strong></span>
              </div>
            </div>
            <div class="text-right flex items-center gap-2">
              <div>
                <span class="text-[10px] text-slate-500 block">${escapeHtml(sm.date)}</span>
                ${sm.cost ? `<span class="text-[10px] font-bold text-amber-400">${sm.cost.toLocaleString('fr-FR')} F</span>` : ''}
              </div>
              <button onclick="deleteStockMovement('${escapeHtml(sm.id)}')" title="Annuler ce mouvement" class="text-slate-500 hover:text-rose-400 p-1">
                <i class="fa-solid fa-trash-can text-xs"></i>
              </button>
            </div>
          </div>
        `;
      }).join('');
    }
  }
}

function onStockTypeChange() {
  const type = document.getElementById('smType').value;
  const costBox = document.getElementById('smCostBox');
  if (costBox) {
    if (type === 'entry') costBox.classList.remove('hidden');
    else costBox.classList.add('hidden');
  }
}

function updateStockUnitLabel() {
  const select = document.getElementById('smMaterial');
  const label = document.getElementById('smUnitLabel');
  if (select && label && select.selectedOptions[0]) {
    const unit = select.selectedOptions[0].getAttribute('data-unit') || '';
    label.textContent = unit ? `(${unit})` : '';
  }
}

function quickStockAction(matId, type) {
  const typeSelect = document.getElementById('smType');
  const matSelect = document.getElementById('smMaterial');
  if (typeSelect) typeSelect.value = type;
  if (matSelect) matSelect.value = matId;
  onStockTypeChange();
  updateStockUnitLabel();

  const qtyInput = document.getElementById('smQty');
  if (qtyInput) {
    qtyInput.focus();
    qtyInput.scrollIntoView({ behavior: 'smooth' });
  }
}

function handleStockMovementSubmit(e) {
  e.preventDefault();
  const c = chantiers.find(item => item.id === activeChantierId);
  if (!c) return;

  const type = document.getElementById('smType').value;
  const matId = document.getElementById('smMaterial').value;
  const qty = parseFloat(document.getElementById('smQty').value) || 0;
  const actor = document.getElementById('smActor').value.trim();
  const reason = document.getElementById('smReason').value.trim();
  const syncExpense = document.getElementById('smSyncExpense') && document.getElementById('smSyncExpense').checked;
  const costAmount = parseFloat(document.getElementById('smCostAmount').value) || 0;

  if (qty <= 0) {
    alert("Veuillez saisir une quantité supérieure à 0.");
    return;
  }

  const mat = c.materials.find(m => m.id === matId);
  if (!mat) return;

  const currentStock = (mat.initial || 0) + (mat.delivered || 0) - (mat.used || 0);
  if (type === 'exit' && qty > currentStock) {
    const confirmExit = confirm(`⚠️ Attention : Vous demandez la sortie de ${qty} ${mat.unit}, mais il ne reste que ${currentStock} ${mat.unit} en stock. Voulez-vous continuer quand même ?`);
    if (!confirmExit) return;
  }

  if (type === 'entry') {
    mat.delivered = (mat.delivered || 0) + qty;
  } else {
    mat.used = (mat.used || 0) + qty;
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
  alert(`✅ Mouvement de stock enregistré avec succès (${type === 'entry' ? '+' : '-'}${qty} ${mat.unit} de ${mat.name}) !`);
}

function deleteStockMovement(movId) {
  const c = chantiers.find(item => item.id === activeChantierId);
  if (!c || !c.stockMovements) return;

  const idx = c.stockMovements.findIndex(m => m.id === movId);
  if (idx === -1) return;

  if (!confirm("Voulez-vous vraiment annuler ce mouvement de stock ?")) return;

  const sm = c.stockMovements[idx];
  const mat = c.materials.find(m => m.id === sm.matId);
  if (mat) {
    if (sm.type === 'entry') {
      mat.delivered = Math.max(0, (mat.delivered || 0) - sm.qty);
    } else {
      mat.used = Math.max(0, (mat.used || 0) - sm.qty);
    }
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

  let itemsTxt = "";
  if (lowMaterials.length > 0) {
    itemsTxt = lowMaterials.map(m => {
      const rem = Math.max(0, (m.initial || 0) + (m.delivered || 0) - (m.used || 0));
      return `• *${m.name}* : Stock restant : ${rem} ${m.unit} (Besoin réapprovisionnement)`;
    }).join('\n');
  } else {
    itemsTxt = "• Ciment Sococim 42.5 (50 sacs)\n• Sable fin de dune (1 camion)\n• Fer à béton HA 10 (30 barres)";
  }

  const msg = `*🇸🇳 BATPRO - BON DE COMMANDE QUINCAILLERIE*\n` +
    `-----------------------------------------\n` +
    `🏗️ *Chantier :* ${c.title}\n` +
    `📍 *Lieu de livraison :* ${c.zone}\n` +
    `📅 *Date :* ${new Date().toLocaleDateString('fr-FR')}\n\n` +
    `📦 *MATÉRIAUX COMMANDÉS EN URGENCE :*\n` +
    `${itemsTxt}\n\n` +
    `Merci de nous envoyer votre devis et délai de livraison sur site.\n` +
    `_Transmis via Batpro Sénégal_`;

  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
}

function renderOwnerStocks(c) {
  const grid = document.getElementById('opStocksGrid');
  if (!grid || !c) return;

  const mats = c.materials || [];
  if (mats.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full py-4 text-center text-slate-500">
        Inventaire en cours d'initialisation par le conducteur de travaux.
      </div>
    `;
    return;
  }

  grid.innerHTML = mats.map(m => {
    const rem = Math.max(0, (m.initial || 0) + (m.delivered || 0) - (m.used || 0));
    const isLow = rem <= (m.alertThreshold || 0);

    return `
      <div class="bg-slate-900/90 p-3 rounded-xl border border-slate-700/80 space-y-1">
        <div class="flex items-center gap-1.5 text-amber-400 text-xs">
          <i class="fa-solid ${escapeHtml(m.icon || 'fa-box')}"></i>
          <span class="font-bold text-white truncate text-[11px]">${escapeHtml(m.name)}</span>
        </div>
        <div class="flex items-baseline justify-between pt-1">
          <span class="text-base font-black ${isLow ? 'text-amber-400' : 'text-emerald-400'}">${rem}</span>
          <span class="text-[10px] text-slate-400">${escapeHtml(m.unit.split(' ')[0])}</span>
        </div>
        <span class="text-[9px] block ${isLow ? 'text-amber-300' : 'text-slate-400'} font-medium">
          ${isLow ? '⚠️ Réapprov. requis' : '✅ En stock sur site'}
        </span>
      </div>
    `;
  }).join('');
}
