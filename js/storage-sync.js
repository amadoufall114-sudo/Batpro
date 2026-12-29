// ============================================================================
// BATPRO SÉNÉGAL - STOCKAGE MÉDIAS (COMPRESSION + INDEXEDDB), AUTH & CLOUD SYNC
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
// 2. INDEXEDDB MÉDIA STORE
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
  if (!ref.startsWith('idb://')) return sanitizeUrl(ref);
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
  if (file && file.size > 10 * 1024 * 1024) {
    throw new Error("Image trop volumineuse (10 Mo max avant compression).");
  }
  const compressedDataUrl = await compressImageFile(file, maxDim, 0.72);
  if (BatproCloud.isConfigured() && BatproCloud.isAuthenticated()) {
    const uploadedUrl = await BatproCloud.uploadPhoto(compressedDataUrl, folder);
    if (uploadedUrl) return uploadedUrl;
  }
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
// 3. COUCHE CLOUD SUPABASE + AUTHENTIFICATION SÉCURISÉE (RLS STRICT)
// ---------------------------------------------------------------------------
const BatproCloud = {
  getConfig() {
    const env = window.BATPRO_ENV || {};
    return {
      url: (env.SUPABASE_URL || localStorage.getItem('batpro_supabase_url') || '').replace(/\/+$/, ''),
      anonKey: (env.SUPABASE_ANON_KEY || localStorage.getItem('batpro_supabase_key') || '').trim(),
      paymentEndpoint: (env.PAYMENT_ENDPOINT || localStorage.getItem('batpro_payment_endpoint') || '').trim(),
      stripeLink: (env.STRIPE_LINK || localStorage.getItem('batpro_stripe_link') || '').trim(),
      wavePayLink: (env.WAVE_LINK || localStorage.getItem('batpro_wave_link') || '').trim(),
      omPayLink: (env.OM_LINK || localStorage.getItem('batpro_om_link') || '').trim(),
      fromGlobalEnv: Boolean(env.SUPABASE_URL && env.SUPABASE_ANON_KEY)
    };
  },

  isConfigured() {
    const cfg = this.getConfig();
    return Boolean(cfg.url && cfg.anonKey);
  },

  getAuthSession() {
    try {
      const s = JSON.parse(localStorage.getItem('batpro_auth_session') || 'null');
      if (s && s.access_token && s.user) return s;
    } catch {}
    return null;
  },

  saveAuthSession(sessionData) {
    if (!sessionData || !sessionData.access_token) {
      localStorage.removeItem('batpro_auth_session');
      return;
    }
    const expiresAtMs = sessionData.expires_at
      ? sessionData.expires_at * 1000
      : Date.now() + (sessionData.expires_in || 3600) * 1000;
    localStorage.setItem('batpro_auth_session', JSON.stringify({
      access_token: sessionData.access_token,
      refresh_token: sessionData.refresh_token || '',
      expires_at_ms: expiresAtMs,
      user: sessionData.user || null
    }));
  },

  isAuthenticated() {
    const s = this.getAuthSession();
    return Boolean(s && s.access_token && (!s.expires_at_ms || s.expires_at_ms > Date.now() + 10000));
  },

  getCurrentUser() {
    const s = this.getAuthSession();
    return s ? s.user : null;
  },

  headers(extra = {}) {
    const cfg = this.getConfig();
    const session = this.getAuthSession();
    const token = (session && session.access_token) ? session.access_token : cfg.anonKey;
    return {
      'apikey': cfg.anonKey,
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...extra
    };
  },

  async ensureValidSession() {
    const cfg = this.getConfig();
    const session = this.getAuthSession();
    if (!cfg.url || !cfg.anonKey || !session) return false;
    if (session.expires_at_ms && session.expires_at_ms > Date.now() + 30000) return true;
    if (!session.refresh_token) {
      this.saveAuthSession(null);
      return false;
    }
    try {
      const res = await fetch(`${cfg.url}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: { 'apikey': cfg.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: session.refresh_token })
      });
      if (!res.ok) {
        this.saveAuthSession(null);
        return false;
      }
      const data = await res.json();
      this.saveAuthSession(data);
      return true;
    } catch {
      return false;
    }
  },

  async signUp(email, password) {
    const cfg = this.getConfig();
    if (!this.isConfigured()) return { ok: false, message: "Supabase n'est pas encore configuré." };
    const res = await fetch(`${cfg.url}/auth/v1/signup`, {
      method: 'POST',
      headers: { 'apikey': cfg.anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, message: data.msg || data.error_description || data.message || "Erreur d'inscription." };
    if (data.access_token) this.saveAuthSession(data);
    return { ok: true, needsEmailConfirm: !data.access_token, user: data.user };
  },

  async signIn(email, password) {
    const cfg = this.getConfig();
    if (!this.isConfigured()) return { ok: false, message: "Supabase n'est pas encore configuré." };
    const res = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { 'apikey': cfg.anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok || !data.access_token) {
      return { ok: false, message: data.error_description || data.msg || "Identifiants invalides." };
    }
    this.saveAuthSession(data);
    return { ok: true, user: data.user };
  },

  async signOut() {
    const cfg = this.getConfig();
    const session = this.getAuthSession();
    if (cfg.url && cfg.anonKey && session?.access_token) {
      try {
        await fetch(`${cfg.url}/auth/v1/logout`, {
          method: 'POST',
          headers: this.headers()
        });
      } catch {}
    }
    this.saveAuthSession(null);
  },

  async uploadPhoto(dataUrl, folder = 'chantiers') {
    if (!this.isConfigured() || !this.isAuthenticated()) return null;
    await this.ensureValidSession();
    const cfg = this.getConfig();
    const session = this.getAuthSession();
    if (!session?.access_token) return null;
    try {
      const blob = dataUrlToBlob(dataUrl);
      const userPrefix = session.user?.id ? `${session.user.id}/` : '';
      const filePath = `${folder}/${userPrefix}${Date.now()}_${Math.floor(Math.random() * 10000)}.jpg`;
      const res = await fetch(`${cfg.url}/storage/v1/object/chantier-photos/${filePath}`, {
        method: 'POST',
        headers: {
          'apikey': cfg.anonKey,
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'image/jpeg',
          'x-upsert': 'false'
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
    const user = this.getCurrentUser();
    const record = {
      id: w.id,
      name: w.name,
      role: w.role,
      phone: w.phone,
      rate: Number(w.rate) || 8000,
      zone: w.zone,
      exp: Number(w.exp) || 0,
      is_available: Boolean(w.isAvailable),
      is_verified: false,
      payment_pref: w.paymentPref || 'Wave',
      equip: w.equip || '',
      desc: w.desc || '',
      avatar: (w.avatar && !w.avatar.startsWith('idb://') && !w.avatar.startsWith('./assets/')) ? w.avatar : '',
      portfolio: (w.portfolio || []).filter(p => typeof p === 'string' && p.startsWith('http')),
      status: 'active',
      updated_at: new Date().toISOString()
    };
    if (user?.id) record.owner_id = user.id;
    return record;
  },

  mapWorkerFromDb(row) {
    return {
      id: row.id,
      ownerId: row.owner_id || null,
      name: row.name,
      role: row.role,
      phone: row.phone,
      rate: row.rate,
      zone: row.zone,
      exp: row.exp,
      isAvailable: row.is_available,
      isVerified: Boolean(row.is_verified),
      isSample: false,
      paymentPref: row.payment_pref,
      equip: row.equip,
      desc: row.desc,
      avatar: row.avatar || './assets/workers/w1.jpg',
      portfolio: row.portfolio || []
    };
  },

  mapChantierToDb(c) {
    const user = this.getCurrentUser();
    const record = {
      id: c.id,
      title: c.title,
      client: c.client,
      client_phone: c.clientPhone || '',
      client_code: c.clientCode || generateSecureClientCode('BT'),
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
    if (user?.id) record.owner_id = user.id;
    return record;
  },

  mapChantierFromDb(row) {
    return {
      id: row.id,
      ownerId: row.owner_id || null,
      title: row.title,
      client: row.client,
      clientPhone: row.client_phone || '',
      clientCode: row.client_code || '',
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
    const user = this.getCurrentUser();
    const record = {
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
    if (user?.id) record.owner_id = user.id;
    return record;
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

  async upsert(table, payload, useMerge = true) {
    if (!this.isConfigured()) return false;
    await this.ensureValidSession();
    const cfg = this.getConfig();
    try {
      const prefer = useMerge ? 'resolution=merge-duplicates,return=minimal' : 'return=minimal';
      const res = await fetch(`${cfg.url}/rest/v1/${table}`, {
        method: 'POST',
        headers: this.headers({ 'Prefer': prefer }),
        body: JSON.stringify(payload)
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async updateRow(table, id, patch) {
    if (!this.isConfigured() || !this.isAuthenticated()) return false;
    await this.ensureValidSession();
    const cfg = this.getConfig();
    try {
      const res = await fetch(`${cfg.url}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: this.headers({ 'Prefer': 'return=minimal' }),
        body: JSON.stringify(patch)
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async remove(table, id) {
    if (!this.isConfigured() || !this.isAuthenticated()) return false;
    await this.ensureValidSession();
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

  async pullPublicWorkers() {
    if (!this.isConfigured()) return { ok: false, reason: 'not_configured' };
    const cfg = this.getConfig();
    try {
      const wRes = await fetch(`${cfg.url}/rest/v1/workers?status=eq.active&select=*&order=updated_at.desc`, {
        headers: { 'apikey': cfg.anonKey, 'Authorization': `Bearer ${cfg.anonKey}` }
      });
      if (!wRes.ok) return { ok: false, reason: 'http_error' };
      const wRows = await wRes.json();
      if (Array.isArray(wRows)) {
        workers = wRows.map(r => this.mapWorkerFromDb(r));
        localStorage.setItem('batpro_workers', JSON.stringify(workers));
      }
      return { ok: true, count: wRows.length };
    } catch (err) {
      return { ok: false, reason: String(err) };
    }
  },

  async pullAll() {
    if (!this.isConfigured()) return { ok: false, reason: 'not_configured' };
    const cfg = this.getConfig();
    const workersRes = await this.pullPublicWorkers();
    if (!workersRes.ok) return workersRes;

    let cCount = 0;
    let ctrCount = 0;

    if (await this.ensureValidSession()) {
      try {
        const [cRes, ctrRes] = await Promise.all([
          fetch(`${cfg.url}/rest/v1/chantiers?select=*&order=updated_at.desc`, { headers: this.headers() }),
          fetch(`${cfg.url}/rest/v1/contracts?select=*&order=updated_at.desc`, { headers: this.headers() })
        ]);
        if (cRes.ok) {
          const cRows = await cRes.json();
          if (Array.isArray(cRows)) {
            chantiers = cRows.map(r => this.mapChantierFromDb(r));
            localStorage.setItem('batpro_chantiers', JSON.stringify(chantiers));
            cCount = cRows.length;
          }
        }
        if (ctrRes.ok) {
          const ctrRows = await ctrRes.json();
          if (Array.isArray(ctrRows)) {
            contracts = ctrRows.map(r => this.mapContractFromDb(r));
            localStorage.setItem('batpro_contracts', JSON.stringify(contracts));
            ctrCount = ctrRows.length;
          }
        }
      } catch {}
    }

    return { ok: true, counts: { workers: workersRes.count, chantiers: cCount, contracts: ctrCount } };
  },

  async pushAllLocal() {
    if (!this.isConfigured() || !this.isAuthenticated()) return false;
    await this.ensureValidSession();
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
    const realWorkers = workers.filter(w => !w.isSample);
    const okW = realWorkers.length ? await this.upsert('workers', realWorkers.map(w => this.mapWorkerToDb(w))) : true;
    const okC = chantiers.length ? await this.upsert('chantiers', chantiers.map(c => this.mapChantierToDb(c))) : true;
    const okCtr = contracts.length ? await this.upsert('contracts', contracts.map(ctr => this.mapContractToDb(ctr))) : true;
    return okW && okC && okCtr;
  },

  async fetchChantierByClientCode(code) {
    if (!this.isConfigured()) return null;
    const cfg = this.getConfig();
    try {
      const res = await fetch(`${cfg.url}/rest/v1/rpc/get_chantier_by_client_code`, {
        method: 'POST',
        headers: {
          'apikey': cfg.anonKey,
          'Authorization': `Bearer ${cfg.anonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ p_code: code })
      });
      if (!res.ok) return null;
      const row = await res.json();
      if (row && typeof row === 'object' && row.id) {
        return this.mapChantierFromDb(row);
      }
      if (Array.isArray(row) && row.length > 0) {
        return this.mapChantierFromDb(row[0]);
      }
      return null;
    } catch {
      return null;
    }
  },

  async createProCheckout(contact, planType, amountFcfa, payMethod, returnUrl) {
    const cfg = this.getConfig();
    if (!cfg.paymentEndpoint) {
      return { ok: false, noEndpoint: true, message: "Endpoint serveur de paiement non configuré." };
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
    if (cfg.paymentEndpoint) {
      const res = await fetch(cfg.paymentEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', phone, transactionRef: txRef, planType, amountFcfa, payMethod })
      });
      return await res.json();
    }
    if (this.isConfigured()) {
      const res = await fetch(`${cfg.url}/rest/v1/rpc/check_pro_status`, {
        method: 'POST',
        headers: {
          'apikey': cfg.anonKey,
          'Authorization': `Bearer ${cfg.anonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ p_phone: phone, p_ref: txRef || '' })
      });
      if (res.ok) {
        const isPaid = await res.json();
        return { verified: Boolean(isPaid), source: 'supabase_rpc' };
      }
    }
    return { verified: false, message: "Serveur de vérification paiement non configuré." };
  }
};

// Helpers unifiés de sauvegarde locale + synchronisation Cloud sécurisée
async function saveWorkersState(changedWorker = null) {
  localStorage.setItem('batpro_workers', JSON.stringify(workers));
  if (BatproCloud.isConfigured() && changedWorker && !changedWorker.isSample) {
    const payload = BatproCloud.mapWorkerToDb(changedWorker);
    if (BatproCloud.isAuthenticated()) {
      await BatproCloud.upsert('workers', payload);
    } else {
      // Nouvelle fiche soumise sans compte : INSERT strict (is_verified=false)
      await BatproCloud.upsert('workers', payload, false);
    }
  }
}

function saveChantiersState(changedChantier = null) {
  try {
    localStorage.setItem('batpro_chantiers', JSON.stringify(chantiers));
  } catch {
    alert("⚠️ Mémoire navigateur presque pleine. Exportez vos données JSON ou connectez Supabase.");
  }
  if (BatproCloud.isConfigured() && BatproCloud.isAuthenticated()) {
    const payload = changedChantier ? BatproCloud.mapChantierToDb(changedChantier) : chantiers.map(c => BatproCloud.mapChantierToDb(c));
    BatproCloud.upsert('chantiers', payload);
  }
}

function saveContractsState(changedContract = null, deletedId = null) {
  localStorage.setItem('batpro_contracts', JSON.stringify(contracts));
  if (BatproCloud.isConfigured() && BatproCloud.isAuthenticated()) {
    if (deletedId) {
      BatproCloud.remove('contracts', deletedId);
    } else if (changedContract) {
      BatproCloud.upsert('contracts', BatproCloud.mapContractToDb(changedContract));
    }
  }
}

function updateCloudStatusUI() {
  const badge = document.getElementById('cloudStatusBadge');
  const configText = document.getElementById('configCloudStateText');
  const authBtn = document.getElementById('headerAuthBtn');
  const banner = document.getElementById('cloudNoticeBanner');
  const configured = BatproCloud.isConfigured();
  const authed = BatproCloud.isAuthenticated();
  const online = navigator.onLine;
  const user = BatproCloud.getCurrentUser();

  if (badge) {
    if (configured && online) {
      badge.className = 'hidden md:flex px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 items-center gap-1.5 cursor-pointer hover:bg-emerald-100 transition whitespace-nowrap';
      badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-500"></span> ${authed ? 'En ligne (Connecté)' : 'Base en ligne'}`;
    } else if (configured && !online) {
      badge.className = 'hidden md:flex px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 items-center gap-1.5 cursor-pointer whitespace-nowrap';
      badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-amber-500"></span> Hors-ligne';
    } else {
      badge.className = 'hidden md:flex px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 items-center gap-1.5 cursor-pointer hover:bg-amber-100 transition whitespace-nowrap';
      badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-amber-500"></span> Aperçu local';
    }
  }

  if (banner) {
    if (configured) {
      banner.classList.add('hidden');
    } else {
      banner.classList.remove('hidden');
    }
  }

  if (authBtn) {
    if (authed && user?.email) {
      authBtn.innerHTML = `<i class="fa-solid fa-user-check text-emerald-600"></i> <span class="hidden sm:inline max-w-[110px] truncate">${escapeHtml(user.email.split('@')[0])}</span>`;
      authBtn.title = `Connecté : ${user.email}`;
    } else {
      authBtn.innerHTML = `<i class="fa-solid fa-right-to-bracket text-slate-600"></i> <span class="hidden sm:inline">Connexion</span>`;
      authBtn.title = "Connexion Chef de Chantier / Artisan";
    }
  }

  if (configText) {
    configText.textContent = configured
      ? "🟢 Connecté à Supabase (base partagée en ligne active)."
      : "🟡 Base Supabase non connectée : mode aperçu local uniquement (données non partagées entre visiteurs).";
  }
}

// ---------------------------------------------------------------------------
// 4. SAUVEGARDE & PORTABILITÉ JSON
// ---------------------------------------------------------------------------
function exportAppDataJson() {
  const backup = {
    app: 'Batpro Senegal',
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    workers: workers.filter(w => !w.isSample),
    chantiers,
    contracts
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
      renderWorkers();
      renderChantiers();
      renderContrats();
      updateGlobalFlashStats();
      alert("✅ Sauvegarde importée avec succès !");
    } catch {
      alert("❌ Fichier de sauvegarde JSON invalide.");
    }
  };
  reader.readAsText(file);
}
