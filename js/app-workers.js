// ============================================================================
// BATPRO SÉNÉGAL - NAVIGATION & BOURSE DES OUVRIERS ("DANE SA DOOLE")
// ============================================================================

function switchTab(tabId) {
  document.querySelectorAll('.tab-view').forEach(el => el.classList.add('hidden'));
  const target = document.getElementById('view-' + tabId);
  if (target) target.classList.remove('hidden');

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('bg-brand-600', 'text-white');
    btn.classList.add('text-slate-300');
  });
  const currentDTab = document.getElementById('dtab-' + tabId);
  if (currentDTab) {
    currentDTab.classList.add('bg-brand-600', 'text-white');
    currentDTab.classList.remove('text-slate-300');
  }

  document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
    btn.classList.remove('text-brand-500');
    btn.classList.add('text-slate-400');
  });
  const currentMTab = document.getElementById('mtab-' + tabId);
  if (currentMTab) {
    currentMTab.classList.add('text-brand-500');
    currentMTab.classList.remove('text-slate-400');
  }

  if (tabId === 'recrutement') renderWorkers();
  if (tabId === 'chantiers') renderChantiers();
  if (tabId === 'candidature') syncWorkerProfileView();
  if (tabId === 'ia') calculateMaterials();
  if (tabId === 'nettoyage') calcCleaningEstimate();
  if (tabId === 'contrats') renderContrats();
}

function filterByRole(role) {
  currentRoleFilter = role;
  document.querySelectorAll('.role-pill').forEach(btn => {
    btn.classList.remove('bg-brand-600', 'text-white');
    btn.classList.add('bg-slate-700', 'text-slate-300');
  });
  if (window.event && window.event.target) {
    window.event.target.classList.remove('bg-slate-700', 'text-slate-300');
    window.event.target.classList.add('bg-brand-600', 'text-white');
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

  const availCount = workers.filter(w => w.isAvailable).length;
  const liveCountEl = document.getElementById('liveWorkerCount');
  if (liveCountEl) {
    liveCountEl.textContent = `${availCount} ouvriers qualifiés sénégalais disponibles immédiatement pour chantiers`;
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="col-span-full py-12 text-center bg-slate-800/50 rounded-2xl border border-slate-700">
        <i class="fa-solid fa-user-slash text-4xl text-slate-500 mb-3"></i>
        <p class="text-slate-300 font-bold">Aucun ouvrier trouvé avec ces critères.</p>
        <p class="text-xs text-slate-500 mt-1">Désactivez le filtre "Dispos" ou modifiez votre recherche.</p>
      </div>
    `;
    return;
  }

  const fallbackAvatar = 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150';

  container.innerHTML = filtered.map(w => {
    const cleanPhone = (w.phone || '').replace(/[^0-9]/g, '');
    const waUrl = `https://wa.me/${cleanPhone}?text=Bonjour%20${encodeURIComponent(w.name)}%2C%20je%20vous%20contacte%20depuis%20Batpro%20pour%20un%20chantier%20BTP.`;
    const avatarVal = w.avatar || fallbackAvatar;
    const isIdb = avatarVal.startsWith('idb://');

    return `
      <div class="bg-slate-800 rounded-2xl p-4 border ${w.isAvailable ? 'border-emerald-500/40 shadow-emerald-500/5' : 'border-slate-700 opacity-80'} shadow-lg flex flex-col justify-between transition hover:border-brand-500/50">
        <div class="cursor-pointer" onclick="openWorkerDetail('${escapeHtml(w.id)}')">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center space-x-3">
              <div class="relative">
                <img src="${isIdb ? fallbackAvatar : escapeHtml(avatarVal)}" ${isIdb ? `data-media-ref="${escapeHtml(avatarVal)}"` : ''} onerror="this.src='${fallbackAvatar}'" alt="${escapeHtml(w.name)}" class="w-12 h-12 rounded-xl object-cover border border-slate-600 bg-slate-700">
                ${w.isAvailable ? '<span class="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-slate-800 pulse-available" title="Disponible"></span>' : '<span class="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-red-500 border-2 border-slate-800" title="En chantier"></span>'}
              </div>
              <div>
                <h3 class="font-bold text-white text-sm flex items-center gap-1.5">
                  ${escapeHtml(w.name)}
                </h3>
                <div class="flex items-center gap-1.5 mt-0.5">
                  <span class="inline-block text-[11px] font-bold text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded border border-brand-500/20">
                    ${escapeHtml(w.role)}
                  </span>
                  <span class="text-[10px] text-amber-400 flex items-center">
                    <i class="fa-solid fa-star text-[9px] mr-0.5"></i> ${escapeHtml(w.rating || '4.8')}
                  </span>
                </div>
              </div>
            </div>

            <div>
              ${w.isAvailable ? `
                <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> DISPO
                </span>
              ` : `
                <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-700 text-slate-400">
                  OCCUPÉ
                </span>
              `}
            </div>
          </div>

          <div class="mt-3.5 space-y-1.5 text-xs text-slate-300">
            <div class="flex items-center justify-between">
              <span class="text-slate-400"><i class="fa-solid fa-location-dot text-brand-500 mr-1.5"></i> ${escapeHtml(w.zone)}</span>
              <span class="font-bold text-amber-400">${(w.rate || 0).toLocaleString('fr-FR')} FCFA <span class="text-[10px] text-slate-400 font-normal">/jour</span></span>
            </div>
            <div class="text-[11px] text-slate-400 flex items-center justify-between">
              <span><i class="fa-solid fa-business-time mr-1 text-slate-500"></i> ${w.exp || 0} ans d'expérience</span>
              <span class="text-sky-400 font-medium">Wave: ${escapeHtml(w.paymentPref || 'Oui')}</span>
            </div>
            <p class="text-[11px] text-slate-300 mt-2 line-clamp-2 italic bg-slate-900/60 p-2 rounded-lg border border-slate-700/60">
              "${escapeHtml(w.desc)}"
            </p>
          </div>
        </div>

        <div class="mt-4 pt-3 border-t border-slate-700/70 grid grid-cols-2 gap-2">
          <a href="${waUrl}" target="_blank" class="py-2.5 px-3 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-500 text-white text-xs flex items-center justify-center gap-1.5 transition shadow-md shadow-emerald-600/20">
            <i class="fa-brands fa-whatsapp text-sm"></i> WhatsApp
          </a>
          <button onclick="openWorkerDetail('${escapeHtml(w.id)}')" class="py-2.5 px-3 rounded-xl font-bold bg-slate-700 hover:bg-slate-600 text-slate-100 text-xs flex items-center justify-center gap-1.5 transition">
            <i class="fa-solid fa-address-card text-xs text-amber-400"></i> Profil & Recruter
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

  const fallbackAvatar = 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150';
  document.getElementById('wdAvatar').src = await resolveMediaSrc(w.avatar) || fallbackAvatar;
  document.getElementById('wdName').textContent = w.name;
  document.getElementById('wdRole').textContent = w.role;
  document.getElementById('wdZone').textContent = w.zone;
  document.getElementById('wdRate').textContent = (w.rate || 0).toLocaleString('fr-FR') + ' FCFA / jour';
  document.getElementById('wdExp').textContent = (w.exp || 0) + ' ans';
  document.getElementById('wdPayment').textContent = w.paymentPref || 'Wave / Espèces';
  document.getElementById('wdDesc').textContent = w.desc || 'Artisan expérimenté disponible pour tous types de travaux BTP.';

  const badge = document.getElementById('wdBadge');
  badge.className = w.isAvailable
    ? 'absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-slate-800'
    : 'absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-red-500 border-2 border-slate-800';

  const starsContainer = document.getElementById('wdStars');
  starsContainer.innerHTML = `
    <i class="fa-solid fa-star"></i>
    <i class="fa-solid fa-star"></i>
    <i class="fa-solid fa-star"></i>
    <i class="fa-solid fa-star"></i>
    <i class="fa-solid fa-star-half-stroke"></i>
    <span class="text-white font-bold ml-1.5">${escapeHtml(w.rating || '4.9')} (${escapeHtml(w.reviewsCount || '15')} avis)</span>
  `;

  const cleanPhone = (w.phone || '').replace(/[^0-9]/g, '');
  document.getElementById('wdWaBtn').href = `https://wa.me/${cleanPhone}?text=Bonjour%20${encodeURIComponent(w.name)}%2C%20je%20souhaite%20vous%20recruter%20via%20Batpro%20pour%20un%20chantier.`;
  document.getElementById('wdCallBtn').href = `tel:${w.phone}`;

  const select = document.getElementById('wdChantierSelect');
  select.innerHTML = chantiers.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.title)} (${escapeHtml(c.zone)})</option>`).join('');

  const portGrid = document.getElementById('wdPortfolioGrid');
  if (w.portfolio && w.portfolio.length > 0) {
    portGrid.innerHTML = w.portfolio.map(p => `
      <img src="${p.startsWith('idb://') ? '' : escapeHtml(p)}" ${p.startsWith('idb://') ? `data-media-ref="${escapeHtml(p)}"` : ''} class="w-full h-20 rounded-xl object-cover border border-slate-700 hover:scale-105 transition cursor-pointer">
    `).join('');
    hydrateMediaImages(portGrid);
  } else {
    portGrid.innerHTML = `
      <div class="col-span-full py-4 text-center bg-slate-900/60 rounded-xl text-slate-500 text-[11px]">
        Photos de réalisations disponibles sur demande WhatsApp.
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
  if (!targetC || !activeWorkerId) return;

  if (!targetC.assignedWorkers) targetC.assignedWorkers = [];
  if (!targetC.workerAttendance) targetC.workerAttendance = {};

  if (!targetC.assignedWorkers.includes(activeWorkerId)) {
    targetC.assignedWorkers.push(activeWorkerId);
    targetC.workerAttendance[activeWorkerId] = { days: 1, halfDays: 0, absences: 0, advances: 0 };
    saveChantiersState(targetC);
    renderChantiers();
    alert(`✅ Ouvrier affecté avec succès au chantier "${targetC.title}" !`);
  } else {
    alert("Cet ouvrier fait déjà partie de l'équipe de ce chantier.");
  }
  closeWorkerDetail();
}

function toggleWorkerAvailability() {
  const myWorker = workers.find(w => w.id === userWorkerId) || workers[0];
  myWorker.isAvailable = !myWorker.isAvailable;
  saveWorkersState(myWorker);
  syncWorkerProfileView();
  renderWorkers();
}

async function syncWorkerProfileView() {
  const myWorker = workers.find(w => w.id === userWorkerId) || workers[0];
  const btn = document.getElementById('mainStatusToggle');
  const text = document.getElementById('mainStatusText');
  const notice = document.getElementById('statusNotice');

  if (myWorker.isAvailable) {
    btn.className = "w-full max-w-sm py-4 px-6 rounded-2xl font-black text-sm md:text-base transition-all duration-300 transform active:scale-95 shadow-xl flex items-center justify-center space-x-3 bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30";
    text.textContent = "🟢 JE SUIS DISPONIBLE AUJOURD'HUI";
    notice.className = "text-center text-xs text-emerald-400 mt-3 font-semibold";
    notice.textContent = "Actif : Vous êtes visible par tous les chefs de chantier et recruteurs.";
  } else {
    btn.className = "w-full max-w-sm py-4 px-6 rounded-2xl font-black text-sm md:text-base transition-all duration-300 transform active:scale-95 shadow-xl flex items-center justify-center space-x-3 bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30";
    text.textContent = "🔴 JE SUIS OCCUPÉ / EN CHANTIER";
    notice.className = "text-center text-xs text-rose-400 mt-3 font-semibold";
    notice.textContent = "En pause : Votre profil indique que vous n'êtes pas libre actuellement.";
  }

  document.getElementById('wName').value = myWorker.name || '';
  document.getElementById('wRole').value = myWorker.role || 'Maçon';
  document.getElementById('wPhone').value = myWorker.phone || '';
  document.getElementById('wRate').value = myWorker.rate || 8000;
  document.getElementById('wZone').value = myWorker.zone || 'Dakar';
  document.getElementById('wExp').value = myWorker.exp || 5;
  document.getElementById('wDesc').value = myWorker.desc || '';
  document.getElementById('wPaymentPref').value = myWorker.paymentPref || 'Wave';
  document.getElementById('wEquip').value = myWorker.equip || '';
  const fallbackAvatar = 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150';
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
    alert("Erreur lors de la compression de la photo : " + err.message);
  }
}

function handleWorkerSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('wName').value.trim();
  const role = document.getElementById('wRole').value;
  const phone = document.getElementById('wPhone').value.trim();
  const rate = parseInt(document.getElementById('wRate').value) || 8000;
  const zone = document.getElementById('wZone').value.trim();
  const exp = parseInt(document.getElementById('wExp').value) || 3;
  const desc = document.getElementById('wDesc').value.trim();
  const paymentPref = document.getElementById('wPaymentPref').value;
  const equip = document.getElementById('wEquip').value.trim();

  let myWorker = workers.find(w => w.id === userWorkerId);
  if (!myWorker) {
    userWorkerId = 'w_' + Date.now();
    localStorage.setItem('batpro_my_worker_id', userWorkerId);
    myWorker = { id: userWorkerId, isAvailable: true };
    workers.unshift(myWorker);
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
  if (currentUploadedAvatar) {
    myWorker.avatar = currentUploadedAvatar;
  }
  myWorker.isAvailable = true;

  saveWorkersState(myWorker);
  alert("✅ Fiche enregistrée avec succès ! Vous apparaissez maintenant comme DISPONIBLE dans la Bourse des Ouvriers.");
  switchTab('recrutement');
}
