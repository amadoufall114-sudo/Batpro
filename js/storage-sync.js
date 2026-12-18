// ============================================================================
// BATPRO SÉNÉGAL - STOCKAGE MÉDIAS (COMPRESSION + INDEXEDDB) & CLOUD SYNC
// ============================================================================

const MEDIA_DB_NAME = 'BatproMediaDB';
const MEDIA_STORE_NAME = 'images';
const mediaMemoryCache = {};

// ---------------------------------------------------------------------------
// 1. COMPRESSION D'IMAGES CLIENT (CANVAS) POUR ÉCONOMISER DATA & STOCKAGE
// ---------------------------------------------------------------------------
function compressImageFile(file, maxDimension = 1024, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Impossible de lire le fichier image."));
    reader.onload = (evt) => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format d'image invalide."));
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > height && width > maxDimension) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else if (height >= width && height > maxDimension) {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function dataUrlToBlob(dataUrl) {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(parts[1]);
  const arr = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    arr[i] = binary.charCodeAt(i);
  }
  return new Blob([arr], { type: mime });
}

// ---------------------------------------------------------------------------
// 2. INDEXEDDB MÉDIA STORE (ÉVITE DE SATURER LOCALSTORAGE À 5 MO)
// ---------------------------------------------------------------------------
function openMediaDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("IndexedDB non supporté"));
      return;
    }
    const req = indexedDB.open(MEDIA_DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(MEDIA_STORE_NAME)) {
        db.createObjectStore(MEDIA_STORE_NAME);
      }
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveMediaLocally(dataUrl, prefix = 'img') {
  const mediaKey = `idb://${prefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  mediaMemoryCache[mediaKey] = dataUrl;
  try {
    const db = await openMediaDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE_NAME, 'readwrite');
      tx.objectStore(MEDIA_STORE_NAME).put(dataUrl, mediaKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return mediaKey;
  } catch (err) {
    console.warn("IndexedDB indisponible, repli sur DataURL direct:", err);
    return dataUrl;
  }
}

async function resolveMediaSrc(ref) {
  if (!ref) return '';
  if (!ref.startsWith('idb://')) return ref;
  if (mediaMemoryCache[ref]) return mediaMemoryCache[ref];
  try {
    const db = await openMediaDB();
    const val = await new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE_NAME, 'readonly');
      const req = tx.objectStore(MEDIA_STORE_NAME).get(ref);
      req.onsuccess = () => resolve(req.result || '');
      req.onerror = () => reject(req.error);
    });
    if (val) mediaMemoryCache[ref] = val;
    return val || '';
  } catch {
    return '';
  }
}

async function persistPhotoAsset(file, folder = 'logs', maxDim = 1024) {
  const compressedDataUrl = await compressImageFile(file, maxDim, 0.72);
  // Si Supabase Cloud est configuré, tenter l'upload Storage pour partage multi-appareils
  if (BatproCloud.isConfigured()) {
    const uploadedUrl = await BatproCloud.uploadPhoto(compressedDataUrl, folder);
    if (uploadedUrl) return uploadedUrl;
  }
  // Sinon stockage haute capacité dans IndexedDB
  return await saveMediaLocally(compressedDataUrl, folder);
}

function hydrateMediaImages(rootEl = document) {
  const imgs = rootEl.querySelectorAll('img[data-media-ref]');
  imgs.forEach(async (img) => {
    const ref = img.getAttribute('data-media-ref');
    if (!ref) return;
    const resolved = await resolveMediaSrc(ref);
    if (resolved) {
      img.src = resolved;
    }
  });
}

// ---------------------------------------------------------------------------
// 3. COUCHE SYNCHRONISATION CLOUD SUPABASE (REST API ZERO-DEPENDENCY)
// ---------------------------------------------------------------------------
const BatproCloud = {
  getConfig() {
    return {
      url: (localStorage.getItem('batpro_supabase_url') || '').replace(/\/+$/, ''),
      anonKey: localStorage.getItem('batpro_supabase_key') || '',
      paymentEndpoint: (localStorage.getItem('batpro_payment_endpoint') || '').trim(),
      stripeLink: (localStorage.getItem('batpro_stripe_link') || '').trim(),
      wavePayLink: (localStorage.getItem('batpro_wave_link') || '').trim(),
      omPayLink: (localStorage.getItem('batpro_om_link') || '').trim()
    };
  },

  isConfigured() {
    const cfg = this.getConfig();
    return Boolean(cfg.url && cfg.anonKey);
  },

  headers(extra = {}) {
    const cfg = this.getConfig();
    return {
      'apikey': cfg.anonKey,
      'Authorization': `Bearer ${cfg.anonKey}`,
      'Content-Type': 'application/json',
      ...extra
    };
  },

  async uploadPhoto(dataUrl, folder = 'chantiers') {
    if (!this.isConfigured()) return null;
    const cfg = this.getConfig();
    try {
      const blob = dataUrlToBlob(dataUrl);
      const filePath = `${folder}/${Date.now()}_${Math.floor(Math.random() * 10000)}.jpg`;
      const res = await fetch(`${cfg.url}/storage/v1/object/chantier-photos/${filePath}`, {
        method: 'POST',
        headers: {
          'apikey': cfg.anonKey,
          'Authorization': `Bearer ${cfg.anonKey}`,
          'Content-Type': 'image/jpeg',
          'x-upsert': 'true'
        },
        body: blob
      });
      if (!res.ok) return null;
      return `${cfg.url}/storage/v1/object/public/chantier-photos/${filePath}`;
    } catch (err) {
      console.warn("Échec upload photo Cloud, fallback local:", err);
      return null;
    }
  },

  mapWorkerToDb(w) {
    return {
      id: w.id,
      name: w.name,
      role: w.role,
      phone: w.phone,
      rate: Number(w.rate) || 8000,
      zone: w.zone,
      exp: Number(w.exp) || 3,
      is_available: Boolean(w.isAvailable),
      rating: w.rating || 4.8,
      reviews_count: w.reviewsCount || 0,
      payment_pref: w.paymentPref || 'Wave',
      equip: w.equip || '',
      desc: w.desc || '',
      avatar: (w.avatar && !w.avatar.startsWith('idb://')) ? w.avatar : '',
      portfolio: (w.portfolio || []).filter(p => !p.startsWith('idb://')),
      updated_at: new Date().toISOString()
    };
  },

  mapWorkerFromDb(row) {
    return {
      id: row.id,
      name: row.name,
      role: row.role,
      phone: row.phone,
      rate: row.rate,
      zone: row.zone,
      exp: row.exp,
      isAvailable: row.is_available,
      rating: row.rating,
      reviewsCount: row.reviews_count,
      paymentPref: row.payment_pref,
      equip: row.equip,
      desc: row.desc,
      avatar: row.avatar,
      portfolio: row.portfolio || []
    };
  },

  mapChantierToDb(c) {
    return {
      id: c.id,
      title: c.title,
      client: c.client,
      client_phone: c.clientPhone || '',
      client_code: c.clientCode || '',
      zone: c.zone,
      budget: Number(c.budget) || 0,
      spent: Number(c.spent) || 0,
      step: c.step || 1,
      step_name: c.stepName || '',
      progress: c.progress || 0,
      assigned_workers: c.assignedWorkers || [],
      worker_attendance: c.workerAttendance || {},
      expenses: c.expenses || [],
      logs: c.logs || [],
      materials: c.materials || [],
      stock_movements: c.stockMovements || [],
      contracts: c.contracts || [],
      updated_at: new Date().toISOString()
    };
  },

  mapChantierFromDb(row) {
    return {
      id: row.id,
      title: row.title,
      client: row.client,
      clientPhone: row.client_phone,
      clientCode: row.client_code,
      zone: row.zone,
      budget: Number(row.budget) || 0,
      spent: Number(row.spent) || 0,
      step: row.step || 1,
      stepName: row.step_name || '',
      progress: row.progress || 0,
      assignedWorkers: row.assigned_workers || [],
      workerAttendance: row.worker_attendance || {},
      expenses: row.expenses || [],
      logs: row.logs || [],
      materials: (row.materials && row.materials.length) ? row.materials : JSON.parse(JSON.stringify(STANDARD_BTP_MATERIALS)),
      stockMovements: row.stock_movements || [],
      contracts: row.contracts || []
    };
  },

  mapContractToDb(ctr) {
    return {
      id: ctr.id,
      ref: ctr.ref,
      type: ctr.type,
      type_label: ctr.typeLabel,
      date_created: ctr.dateCreated,
      chantier_id: ctr.chantierId || '',
      chantier_title: ctr.chantierTitle || '',
      objet: ctr.objet,
      party1_name: ctr.party1Name,
      party1_tel: ctr.party1Tel || '',
      party2_name: ctr.party2Name,
      party2_tel: ctr.party2Tel || '',
      party2_zone: ctr.party2Zone || '',
      montant: Number(ctr.montant) || 0,
      acompte: Number(ctr.acompte) || 0,
      date_debut: ctr.dateDebut || '',
      date_fin: ctr.dateFin || '',
      penalite: ctr.penalite || 'aucune',
      garantie: ctr.garantie || '6mois',
      phases: ctr.phases || [],
      clauses: ctr.clauses || '',
      updated_at: new Date().toISOString()
    };
  },

  mapContractFromDb(row) {
    return {
      id: row.id,
      ref: row.ref,
      type: row.type,
      typeLabel: row.type_label,
      dateCreated: row.date_created,
      chantierId: row.chantier_id,
      chantierTitle: row.chantier_title,
      objet: row.objet,
      party1Name: row.party1_name,
      party1Tel: row.party1_tel,
      party2Name: row.party2_name,
      party2Tel: row.party2_tel,
      party2Zone: row.party2_zone,
      montant: Number(row.montant) || 0,
      acompte: Number(row.acompte) || 0,
      dateDebut: row.date_debut,
      dateFin: row.date_fin,
      penalite: row.penalite,
      garantie: row.garantie,
      phases: row.phases || [],
      clauses: row.clauses || ''
    };
  },

  async upsert(table, payload) {
    if (!this.isConfigured()) return false;
    const cfg = this.getConfig();
    try {
      const res = await fetch(`${cfg.url}/rest/v1/${table}`, {
        method: 'POST',
        headers: this.headers({ 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify(payload)
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async remove(table, id) {
    if (!this.isConfigured()) return false;
    const cfg = this.getConfig();
    try {
      const res = await fetch(`${cfg.url}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: this.headers()
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async pullAll() {
    if (!this.isConfigured()) return { ok: false, reason: 'not_configured' };
    const cfg = this.getConfig();
    try {
      const [wRes, cRes, ctrRes] = await Promise.all([
        fetch(`${cfg.url}/rest/v1/workers?select=*`, { headers: this.headers() }),
        fetch(`${cfg.url}/rest/v1/chantiers?select=*`, { headers: this.headers() }),
        fetch(`${cfg.url}/rest/v1/contracts?select=*`, { headers: this.headers() })
      ]);

      if (!wRes.ok || !cRes.ok || !ctrRes.ok) {
        return { ok: false, reason: 'http_error' };
      }

      const [wRows, cRows, ctrRows] = await Promise.all([wRes.json(), cRes.json(), ctrRes.json()]);

      if (Array.isArray(wRows) && wRows.length > 0) {
        workers = wRows.map(this.mapWorkerFromDb);
        localStorage.setItem('batpro_workers', JSON.stringify(workers));
      }
      if (Array.isArray(cRows) && cRows.length > 0) {
        chantiers = cRows.map(this.mapChantierFromDb);
        localStorage.setItem('batpro_chantiers', JSON.stringify(chantiers));
      }
      if (Array.isArray(ctrRows) && ctrRows.length > 0) {
        contracts = ctrRows.map(this.mapContractFromDb);
        localStorage.setItem('batpro_contracts', JSON.stringify(contracts));
      }

      return { ok: true, counts: { workers: wRows.length, chantiers: cRows.length, contracts: ctrRows.length } };
    } catch (err) {
      return { ok: false, reason: String(err) };
    }
  },

  async pushAllLocal() {
    if (!this.isConfigured()) return false;
    // Upload des photos hors-ligne (idb://) encore en attente avant synchronisation Cloud
    for (const c of chantiers) {
      let changed = false;
      for (const log of (c.logs || [])) {
        if (log.photo && log.photo.startsWith('idb://')) {
          const dataUrl = await resolveMediaSrc(log.photo);
          if (dataUrl && dataUrl.startsWith('data:')) {
            const cloudUrl = await this.uploadPhoto(dataUrl, 'logs');
            if (cloudUrl) {
              log.photo = cloudUrl;
              changed = true;
            }
          }
        }
      }
      if (changed) localStorage.setItem('batpro_chantiers', JSON.stringify(chantiers));
    }
    for (const w of workers) {
      if (w.avatar && w.avatar.startsWith('idb://')) {
        const dataUrl = await resolveMediaSrc(w.avatar);
        if (dataUrl && dataUrl.startsWith('data:')) {
          const cloudUrl = await this.uploadPhoto(dataUrl, 'avatars');
          if (cloudUrl) {
            w.avatar = cloudUrl;
            localStorage.setItem('batpro_workers', JSON.stringify(workers));
          }
        }
      }
    }

    const okW = await this.upsert('workers', workers.map(w => this.mapWorkerToDb(w)));
    const okC = await this.upsert('chantiers', chantiers.map(c => this.mapChantierToDb(c)));
    const okCtr = await this.upsert('contracts', contracts.map(ctr => this.mapContractToDb(ctr)));
    return okW && okC && okCtr;
  },

  async fetchChantierByClientCode(code) {
    if (!this.isConfigured()) return null;
    const cfg = this.getConfig();
    try {
      const res = await fetch(`${cfg.url}/rest/v1/rpc/get_chantier_by_client_code`, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify({ p_code: code })
      });
      if (!res.ok) return null;
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0) {
        return this.mapChantierFromDb(rows[0]);
      }
      return null;
    } catch {
      return null;
    }
  },

  async createProCheckout(contact, planType, amountFcfa, payMethod, returnUrl) {
    const cfg = this.getConfig();
    if (!cfg.paymentEndpoint) {
      return { ok: false, noEndpoint: true, message: "Endpoint serveur non configuré." };
    }
    try {
      const res = await fetch(cfg.paymentEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_checkout',
          phone: contact,
          transactionRef: '',
          planType,
          amountFcfa,
          payMethod,
          returnUrl
        })
      });
      return await res.json();
    } catch (err) {
      return { ok: false, message: String(err) };
    }
  },

  async verifyProSubscription(phone, txRef, planType, amountFcfa, payMethod) {
    const cfg = this.getConfig();
    // 1. Endpoint Edge Function personnalisé (PayDunya / Wave / Stripe API) si configuré
    if (cfg.paymentEndpoint) {
      const res = await fetch(cfg.paymentEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', phone, transactionRef: txRef, planType, amountFcfa, payMethod })
      });
      return await res.json();
    }
    // 2. Sinon vérification via table Supabase pro_subscriptions via RPC sécurisé
    if (this.isConfigured()) {
      const res = await fetch(`${cfg.url}/rest/v1/rpc/check_pro_status`, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify({ p_phone: phone, p_ref: txRef || '' })
      });
      if (res.ok) {
        const isPaid = await res.json();
        return { verified: Boolean(isPaid), source: 'supabase_rpc' };
      }
    }
    return { verified: false, demoOnly: true };
  }
};

// Helpers unifiés de sauvegarde locale + synchronisation non-bloquante Cloud
function saveWorkersState(changedWorker = null) {
  localStorage.setItem('batpro_workers', JSON.stringify(workers));
  if (BatproCloud.isConfigured()) {
    const payload = changedWorker ? BatproCloud.mapWorkerToDb(changedWorker) : workers.map(w => BatproCloud.mapWorkerToDb(w));
    BatproCloud.upsert('workers', payload);
  }
}

function saveChantiersState(changedChantier = null) {
  try {
    localStorage.setItem('batpro_chantiers', JSON.stringify(chantiers));
  } catch (err) {
    alert("⚠️ Mémoire navigateur presque pleine. Configurez Supabase Cloud dans Paramètres ou exportez vos données JSON.");
  }
  if (BatproCloud.isConfigured()) {
    const payload = changedChantier ? BatproCloud.mapChantierToDb(changedChantier) : chantiers.map(c => BatproCloud.mapChantierToDb(c));
    BatproCloud.upsert('chantiers', payload);
  }
}

function saveContractsState(changedContract = null, deletedId = null) {
  localStorage.setItem('batpro_contracts', JSON.stringify(contracts));
  if (BatproCloud.isConfigured()) {
    if (deletedId) {
      BatproCloud.remove('contracts', deletedId);
    } else if (changedContract) {
      BatproCloud.upsert('contracts', BatproCloud.mapContractToDb(changedContract));
    }
  }
}

function updateCloudStatusUI() {
  const badges = [document.getElementById('cloudStatusBadge'), document.getElementById('configCloudStateText')];
  const configured = BatproCloud.isConfigured();
  const online = navigator.onLine;

  if (badges[0]) {
    if (configured && online) {
      badges[0].className = 'px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1 cursor-pointer';
      badges[0].innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Cloud Actif';
    } else if (configured && !online) {
      badges[0].className = 'px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1 cursor-pointer';
      badges[0].innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span> Cloud (Hors-ligne)';
    } else {
      badges[0].className = 'px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-700/80 text-slate-300 border border-slate-600 flex items-center gap-1 cursor-pointer hover:bg-slate-700';
      badges[0].innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span> Mode Local';
    }
  }
  if (badges[1]) {
    badges[1].textContent = configured
      ? "🟢 Connecté à Supabase (Synchronisation multi-appareils active)"
      : "🟡 Mode local sur cet appareil uniquement (Connectez Supabase pour synchroniser propriétaire & diaspora)";
  }
}

// ---------------------------------------------------------------------------
// 4. SAUVEGARDE & PORTABILITÉ JSON (EXPORT / IMPORT SANS SERVEUR)
// ---------------------------------------------------------------------------
function exportAppDataJson() {
  const backup = {
    app: 'Batpro Senegal',
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    workers,
    chantiers,
    contracts,
    cleaningBookings
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `batpro-sauvegarde-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importAppDataJson(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (evt) => {
    try {
      const data = JSON.parse(evt.target.result);
      if (Array.isArray(data.workers)) {
        workers = data.workers;
        localStorage.setItem('batpro_workers', JSON.stringify(workers));
      }
      if (Array.isArray(data.chantiers)) {
        chantiers = data.chantiers;
        localStorage.setItem('batpro_chantiers', JSON.stringify(chantiers));
      }
      if (Array.isArray(data.contracts)) {
        contracts = data.contracts;
        localStorage.setItem('batpro_contracts', JSON.stringify(contracts));
      }
      if (Array.isArray(data.cleaningBookings)) {
        cleaningBookings = data.cleaningBookings;
        localStorage.setItem('batpro_cleaning_bookings', JSON.stringify(cleaningBookings));
      }
      renderWorkers();
      renderChantiers();
      renderContrats();
      updateGlobalFlashStats();
      alert("✅ Sauvegarde importée et restaurée avec succès !");
    } catch {
      alert("❌ Fichier de sauvegarde JSON invalide.");
    }
  };
  reader.readAsText(file);
}

function resetDemoData() {
  if (!confirm("⚠️ Voulez-vous restaurer les données de démonstration initiales ? Vos ajouts locaux non exportés seront remplacés.")) return;
  workers = JSON.parse(JSON.stringify(DEFAULT_WORKERS));
  chantiers = JSON.parse(JSON.stringify(DEFAULT_CHANTIERS));
  contracts = JSON.parse(JSON.stringify(DEFAULT_CONTRACTS));
  localStorage.setItem('batpro_workers', JSON.stringify(workers));
  localStorage.setItem('batpro_chantiers', JSON.stringify(chantiers));
  localStorage.setItem('batpro_contracts', JSON.stringify(contracts));
  renderWorkers();
  renderChantiers();
  renderContrats();
  updateGlobalFlashStats();
  alert("✅ Données de démonstration réinitialisées.");
}
