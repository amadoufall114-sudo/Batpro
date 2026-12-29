// ============================================================================
// BATPRO SÉNÉGAL - NAVIGATION & BOURSE DES OUVRIERS ("DANE SA DOOLE")
// ============================================================================

function switchTab(tabId) {
  if (tabId === 'candidature') {
    openWorkerRegisterModal();
    return;
  }
  if (tabId === 'ia' || tabId === 'contrats') {
    switchTab('contrats_ia');
    switchToolsSubTab(tabId === 'ia' ? 'devis' : 'contrats');
    return;
  }

  document.querySelectorAll('.tab-view').forEach(el => el.classList.add('hidden'));
  const target = document.getElementById('view-' + tabId);
  if (target) target.classList.remove('hidden');

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('bg-slate-900', 'text-white', 'shadow-sm');
    btn.classList.add('text-slate-600', 'hover:text-slate-900', 'hover:bg-slate-100');
  });
  const currentDTab = document.getElementById('dtab-' + tabId);
  if (currentDTab) {
    currentDTab.classList.add('bg-slate-900', 'text-white', 'shadow-sm');
    currentDTab.classList.remove('text-slate-600', 'hover:text-slate-900', 'hover:bg-slate-100');
  }

  document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
    btn.classList.remove('text-brand-600', 'font-bold');
    btn.classList.add('text-slate-500');
  });
  const currentMTab = document.getElementById('mtab-' + tabId);
  if (currentMTab) {
    currentMTab.classList.add('text-brand-600', 'font-bold');
    currentMTab.classList.remove('text-slate-500');
  }

  if (tabId === 'recrutement') renderWorkers();
  if (tabId === 'chantiers') renderChantiers();
  if (tabId === 'contrats_ia') {
    calculateMaterials();
    renderContrats();
  }
}

function switchToolsSubTab(subId) {
  document.querySelectorAll('.tools-subview').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.tools-subtab-btn').forEach(btn => {
    btn.classList.remove('bg-white', 'text-slate-900', 'shadow-sm');
    btn.classList.add('text-slate-600');
  });

  const view = document.getElementById('subview-' + subId);
  if (view) view.classList.remove('hidden');

  const btn = document.getElementById('subtab-' + subId);
  if (btn) {
    btn.classList.add('bg-white', 'text-slate-900', 'shadow-sm');
    btn.classList.remove('text-slate-600');
  }

  if (subId === 'devis') calculateMaterials();
  if (subId === 'contrats') renderContrats();
}

function filterByRole(role, btnEl = null) {
  currentRoleFilter = role;
  document.querySelectorAll('.role-pill').forEach(btn => {
    btn.classList.remove('bg-slate-900', 'text-white', 'border-slate-900');
    btn.classList.add('bg-white', 'text-slate-700', 'border-slate-200', 'hover:bg-slate-50');
  });
  const activeBtn = btnEl || (window.event && window.event.target);
  if (activeBtn) {
    activeBtn.classList.remove('bg-white', 'text-slate-700', 'border-slate-200', 'hover:bg-slate-50');
    activeBtn.classList.add('bg-slate-900', 'text-white', 'border-slate-900');
  }
  renderWorkers();
}

function renderWorkers() {
  const container = document.getElementById('workersGrid');
  if (!container) return;

  const zoneFilter = document.getElementById('filterZone')?.value || 'all';
  const availableOnly = document.getElementById('filterAvailableOnly')?.checked || false;
  const searchQuery = (document.getElementById('searchWorkerInput')?.value || '').toLowerCase().trim();

  const filtered = workers.filter(w => {
    if (currentRoleFilter !== 'all' && w.role !== currentRoleFilter) return false;
    if (zoneFilter !== 'all' && !(w.zone || '').includes(zoneFilter)) return false;
    if (availableOnly && !w.isAvailable) return false;
    if (searchQuery) {
      const matchName = (w.name || '').toLowerCase().includes(searchQuery);
      const matchRole = (w.role || '').toLowerCase().includes(searchQuery);
      const matchDesc = (w.desc || '').toLowerCase().includes(searchQuery);
      const matchEquip = (w.equip || '').toLowerCase().includes(searchQuery);
      if (!matchName && !matchRole && !matchDesc && !matchEquip) return false;
    }
    return true;
  });

  const realWorkers = workers.filter(w => !w.isSample);
  const availReal = realWorkers.filter(w => w.isAvailable).length;
  const liveCountEl = document.getElementById('liveWorkerCount');
  if (liveCountEl) {
    if (BatproCloud.isConfigured()) {
      liveCountEl.textContent = availReal > 0
        ? `${availReal} ouvrier(s) inscrit(s) disponibles en ligne`
        : `Annuaire en ligne connecté — Aucun ouvrier inscrit pour le moment`;
    } else {
      liveCountEl.textContent = `Profils d'exemple locaux (connectez Supabase pour afficher de vrais profils partagés)`;
    }
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="col-span-full py-12 text-center bg-white rounded-2xl border border-slate-200 shadow-sm px-4">
        <i class="fa-solid fa-user-slash text-3xl text-slate-300 mb-3"></i>
        <p class="text-slate-800 font-bold text-sm">Aucun ouvrier trouvé</p>
        <p class="text-xs text-slate-500 mt-1">
          ${workers.length === 0
            ? "Aucun artisan n'est encore inscrit dans l'annuaire en ligne. Soyez le premier à créer votre fiche !"
            : "Modifiez vos filtres ou désactivez « Disponibles uniquement »."}
        </p>
        ${workers.length === 0 ? `<button onclick="openWorkerRegisterModal()" class="mt-4 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold">Publier ma fiche ouvrier</button>` : ''}
      </div>
    `;
    return;
  }

  const fallbackAvatar = './assets/workers/w1.jpg';

  container.innerHTML = filtered.map(w => {
    const cleanPhone = (w.phone || '').replace(/[^0-9]/g, '');
    const waUrl = `https://wa.me/${cleanPhone}?text=Bonjour%20${encodeURIComponent(w.name)}%2C%20je%20vous%20contacte%20depuis%20Batpro%20pour%20un%20chantier%20BTP.`;
    const avatarVal = sanitizeUrl(w.avatar || fallbackAvatar, fallbackAvatar);
    const isIdb = avatarVal.startsWith('idb://');

    const statusBadge = w.isAvailable
      ? `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Disponible</span>`
      : `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">Occupé</span>`;

    const trustBadge = w.isVerified
      ? `<span class="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200"><i class="fa-solid fa-circle-check"></i> Vérifié</span>`
      : (w.isSample
        ? `<span class="inline-flex items-center text-[10px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">Exemple</span>`
        : '');

    return `
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition flex flex-col justify-between">
        <div class="cursor-pointer" onclick="openWorkerDetail('${escapeHtml(w.id)}')">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="relative shrink-0">
                <img src="${isIdb ? fallbackAvatar : escapeHtml(avatarVal)}" ${isIdb ? `data-media-ref="${escapeHtml(avatarVal)}"` : ''} onerror="this.src='${fallbackAvatar}'" alt="${escapeHtml(w.name)}" class="w-12 h-12 rounded-xl object-cover border border-slate-200 bg-slate-100">
                <span class="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full ${w.isAvailable ? 'bg-emerald-500' : 'bg-slate-400'} border-2 border-white"></span>
              </div>
              <div class="min-w-0">
                <h3 class="font-bold text-slate-900 text-sm truncate">${escapeHtml(w.name)}</h3>
                <div class="flex flex-wrap items-center gap-1.5 mt-1">
                  <span class="text-[11px] font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md border border-brand-200">
                    ${escapeHtml(w.role)}
                  </span>
                  ${trustBadge}
                </div>
              </div>
            </div>
            <div class="shrink-0">${statusBadge}</div>
          </div>

          <div class="mt-4 space-y-2 text-xs text-slate-600">
            <div class="flex items-center justify-between">
              <span class="text-slate-500 truncate pr-2"><i class="fa-solid fa-location-dot text-brand-600 mr-1.5"></i>${escapeHtml(w.zone)}</span>
              <span class="font-bold text-slate-900 shrink-0">${(w.rate || 0).toLocaleString('fr-FR')} FCFA<span class="text-[11px] text-slate-400 font-normal">/j</span></span>
            </div>
            <div class="text-[11px] text-slate-500 flex items-center justify-between">
              <span>${w.exp || 0} ans d'expérience</span>
              <span class="text-sky-700 font-medium">${escapeHtml(w.paymentPref || 'Wave')}</span>
            </div>
            ${w.desc ? `<p class="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">${escapeHtml(w.desc)}</p>` : ''}
          </div>
        </div>

        <div class="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
          <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="py-2 px-3 rounded-xl font-semibold bg-emerald-600 hover:bg-emerald-700 text-white text-xs flex items-center justify-center gap-1.5 transition">
            <i class="fa-brands fa-whatsapp text-sm"></i> WhatsApp
          </a>
          <button onclick="openWorkerDetail('${escapeHtml(w.id)}')" class="py-2 px-3 rounded-xl font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs flex items-center justify-center gap-1.5 transition">
            <i class="fa-solid fa-address-card text-slate-500"></i> Voir fiche
          </button>
        </div>
      </div>
    `;
  }).join('');

  hydrateMediaImages(container);
  if (typeof updateGlobalFlashStats === 'function') updateGlobalFlashStats();
}

async function openWorkerDetail(workerId) {
  activeWorkerId = workerId;
  const w = workers.find(item => item.id === workerId);
  if (!w) return;

  const fallbackAvatar = './assets/workers/w1.jpg';
  document.getElementById('wdAvatar').src = (await resolveMediaSrc(w.avatar)) || fallbackAvatar;
  document.getElementById('wdName').textContent = w.name;
  document.getElementById('wdRole').textContent = w.role;
  document.getElementById('wdZone').textContent = w.zone;
  document.getElementById('wdRate').textContent = (w.rate || 0).toLocaleString('fr-FR') + ' FCFA / jour';
  document.getElementById('wdExp').textContent = (w.exp || 0) + ' ans';
  document.getElementById('wdPayment').textContent = w.paymentPref || 'Wave / Espèces';
  document.getElementById('wdDesc').textContent = w.desc || 'Aucune description ajoutée.';

  const badge = document.getElementById('wdBadge');
  badge.className = w.isAvailable
    ? 'absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white'
    : 'absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-slate-400 border-2 border-white';

  const statusText = document.getElementById('wdStars');
  if (statusText) {
    statusText.innerHTML = w.isVerified
      ? `<span class="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200"><i class="fa-solid fa-circle-check"></i> Profil vérifié par Batpro</span>`
      : (w.isSample
        ? `<span class="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">Profil d'exemple (démonstration)</span>`
        : `<span class="text-[11px] text-slate-500">Profil déclaré par l'ouvrier</span>`);
  }

  const cleanPhone = (w.phone || '').replace(/[^0-9]/g, '');
  document.getElementById('wdWaBtn').href = `https://wa.me/${cleanPhone}?text=Bonjour%20${encodeURIComponent(w.name)}%2C%20je%20souhaite%20vous%20contacter%20via%20Batpro%20pour%20un%20chantier.`;
  document.getElementById('wdCallBtn').href = `tel:${cleanPhone}`;

  const select = document.getElementById('wdChantierSelect');
  if (select) {
    select.innerHTML = chantiers.length
      ? chantiers.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.title)} (${escapeHtml(c.zone)})</option>`).join('')
      : `<option value="">Créez d'abord un chantier dans l'onglet Chantiers</option>`;
  }

  const portGrid = document.getElementById('wdPortfolioGrid');
  if (w.portfolio && w.portfolio.length > 0) {
    portGrid.innerHTML = w.portfolio.map(p => {
      const safeP = sanitizeUrl(p);
      if (!safeP) return '';
      return `<img src="${safeP.startsWith('idb://') ? '' : escapeHtml(safeP)}" ${safeP.startsWith('idb://') ? `data-media-ref="${escapeHtml(safeP)}"` : ''} class="w-full h-20 rounded-xl object-cover border border-slate-200">`;
    }).join('');
    hydrateMediaImages(portGrid);
  } else {
    portGrid.innerHTML = `
      <div class="col-span-full py-4 text-center bg-slate-50 rounded-xl text-slate-500 text-[11px] border border-slate-100">
        Aucune photo de chantier publiée pour le moment.
      </div>
    `;
  }

  document.getElementById('workerDetailModal').classList.remove('hidden');
}

function closeWorkerDetail() {
  document.getElementById('workerDetailModal').classList.add('hidden');
}

function handleAssignWorkerFromModal() {
  const chantierId = document.getElementById('wdChantierSelect').value;
  const targetC = chantiers.find(c => c.id === chantierId);
  if (!targetC || !activeWorkerId) {
    alert("Veuillez d'abord créer un chantier dans l'onglet Chantiers.");
    return;
  }

  if (!targetC.assignedWorkers) targetC.assignedWorkers = [];
  if (!targetC.workerAttendance) targetC.workerAttendance = {};

  if (!targetC.assignedWorkers.includes(activeWorkerId)) {
    targetC.assignedWorkers.push(activeWorkerId);
    targetC.workerAttendance[activeWorkerId] = { days: 1, halfDays: 0, absences: 0, advances: 0 };
    saveChantiersState(targetC);
    renderChantiers();
    alert(`✅ Ouvrier affecté au chantier "${targetC.title}" !`);
  } else {
    alert("Cet ouvrier est déjà affecté à ce chantier.");
  }
  closeWorkerDetail();
}

function openWorkerRegisterModal() {
  syncWorkerProfileView();
  document.getElementById('workerRegisterModal').classList.remove('hidden');
}

function closeWorkerRegisterModal() {
  document.getElementById('workerRegisterModal').classList.add('hidden');
}

async function toggleWorkerAvailability() {
  const myWorker = workers.find(w => w.id === userWorkerId && !w.isSample);
  if (!myWorker) {
    alert("Remplissez et enregistrez d'abord votre fiche ci-dessous.");
    return;
  }
  myWorker.isAvailable = !myWorker.isAvailable;
  await saveWorkersState(myWorker);
  syncWorkerProfileView();
  renderWorkers();
}

async function syncWorkerProfileView() {
  const myWorker = workers.find(w => w.id === userWorkerId && !w.isSample) || {};
  const btn = document.getElementById('mainStatusToggle');
  const text = document.getElementById('mainStatusText');
  const notice = document.getElementById('statusNotice');

  const isAvail = myWorker.isAvailable !== false;
  if (btn && text && notice) {
    if (isAvail) {
      btn.className = "w-full py-3 px-4 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm";
      text.textContent = "🟢 Statut : Disponible aujourd'hui";
      notice.textContent = "Votre fiche apparaîtra comme disponible.";
    } else {
      btn.className = "w-full py-3 px-4 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 text-white shadow-sm";
      text.textContent = "🔴 Statut : Occupé / En chantier";
      notice.textContent = "Votre fiche apparaîtra comme occupée.";
    }
  }

  document.getElementById('wName').value = myWorker.name || '';
  document.getElementById('wRole').value = myWorker.role || 'Maçon';
  document.getElementById('wPhone').value = myWorker.phone || '';
  document.getElementById('wRate').value = myWorker.rate || 8000;
  document.getElementById('wZone').value = myWorker.zone || 'Dakar';
  document.getElementById('wExp').value = myWorker.exp || 3;
  document.getElementById('wDesc').value = myWorker.desc || '';
  document.getElementById('wPaymentPref').value = myWorker.paymentPref || 'Wave';
  document.getElementById('wEquip').value = myWorker.equip || '';
  const fallbackAvatar = './assets/workers/w1.jpg';
  document.getElementById('wAvatarPreview').src = (await resolveMediaSrc(myWorker.avatar)) || fallbackAvatar;
  currentUploadedAvatar = myWorker.avatar || '';
}

async function handleAvatarUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const assetRef = await persistPhotoAsset(file, 'avatars', 420);
    currentUploadedAvatar = assetRef;
    document.getElementById('wAvatarPreview').src = await resolveMediaSrc(assetRef);
  } catch (err) {
    alert("Erreur photo : " + err.message);
  }
}

async function handleWorkerSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('wName').value.trim();
  const role = document.getElementById('wRole').value;
  const phone = document.getElementById('wPhone').value.trim();
  const rate = parseInt(document.getElementById('wRate').value) || 8000;
  const zone = document.getElementById('wZone').value.trim();
  const exp = parseInt(document.getElementById('wExp').value) || 0;
  const desc = document.getElementById('wDesc').value.trim();
  const paymentPref = document.getElementById('wPaymentPref').value;
  const equip = document.getElementById('wEquip').value.trim();

  let myWorker = workers.find(w => w.id === userWorkerId && !w.isSample);
  if (!myWorker) {
    userWorkerId = 'w_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    localStorage.setItem('batpro_my_worker_id', userWorkerId);
    myWorker = { id: userWorkerId, isAvailable: true, isVerified: false, isSample: false };
    workers = [myWorker, ...workers.filter(w => !w.isSample)];
  }

  myWorker.name = name;
  myWorker.role = role;
  myWorker.phone = phone;
  myWorker.rate = rate;
  myWorker.zone = zone;
  myWorker.exp = exp;
  myWorker.desc = desc;
  myWorker.paymentPref = paymentPref;
  myWorker.equip = equip;
  myWorker.isSample = false;
  if (currentUploadedAvatar) {
    myWorker.avatar = currentUploadedAvatar;
  }
  myWorker.isAvailable = true;

  await saveWorkersState(myWorker);
  closeWorkerRegisterModal();
  renderWorkers();

  if (BatproCloud.isConfigured()) {
    alert("✅ Votre fiche ouvrier a été publiée en ligne ! Les chefs de chantier peuvent maintenant la consulter.");
  } else {
    alert("ℹ️ Fiche enregistrée localement sur cet appareil uniquement. Pour qu'elle soit visible par les chefs de chantier, connectez Supabase dans ⚙️ Paramètres.");
  }
}
