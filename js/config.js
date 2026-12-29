// ============================================================================
// BATPRO SÉNÉGAL - CONFIGURATION, CATALOGUES, SÉCURITÉ & ÉTAT GLOBAL
// ============================================================================

const APP_VERSION = 'v12_secure_clean_ui';

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeUrl(url, fallback = '') {
  if (!url || typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (
    trimmed.startsWith('./') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('idb://') ||
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed, window.location.origin);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function generateSecureClientCode(prefix = 'BT') {
  const cleanPrefix = (prefix || 'BT').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'BT';
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(10);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let token = '';
  for (let i = 0; i < bytes.length; i++) {
    if (i === 4) token += '-';
    token += alphabet[bytes[i] % alphabet.length];
  }
  return `${cleanPrefix}-${token}`;
}

// Profils d'exemple affichés uniquement si la base Cloud Supabase n'est pas encore connectée
const SAMPLE_WORKERS = [
  {
    id: "w1",
    name: "Modou Ndiaye",
    role: "Chef maçon",
    phone: "+221774501234",
    rate: 12000,
    zone: "Grand Yoff / HLM",
    exp: 12,
    isAvailable: true,
    isVerified: false,
    isSample: true,
    paymentPref: "Wave",
    equip: "Casque, Niveau laser, Truelle de finition",
    desc: "Chef d'équipe. Gros œuvre, coulage de dalles, lecture de plans architecte.",
    avatar: "./assets/workers/w1.jpg",
    portfolio: []
  },
  {
    id: "w2",
    name: "Ibrahima Sarr",
    role: "Maçon",
    phone: "+221782345678",
    rate: 8000,
    zone: "Pikine / Guédiawaye",
    exp: 8,
    isAvailable: true,
    isVerified: false,
    isSample: true,
    paymentPref: "Wave",
    equip: "Casque, Chaussures de sécurité, Truelle",
    desc: "Pose de briques de 15 et 20, chaînages et coffrages droits.",
    avatar: "./assets/workers/w2.jpg",
    portfolio: []
  },
  {
    id: "w3",
    name: "Moussa Diop",
    role: "Ferrailleur",
    phone: "+221761122334",
    rate: 9000,
    zone: "Rufisque / Bargny",
    exp: 6,
    isAvailable: true,
    isVerified: false,
    isSample: true,
    paymentPref: "Orange Money",
    equip: "Griffe à fer, Pince à ligaturer, Gants cuir",
    desc: "Façonnage et ligaturage fer à béton (HA 8, 10, 12, 14), semelles, poutres et poteaux.",
    avatar: "./assets/workers/w3.jpg",
    portfolio: []
  },
  {
    id: "w4",
    name: "Cheikh Fall",
    role: "Carreleur",
    phone: "+221709988776",
    rate: 10000,
    zone: "Almadies / Ngor / Yoff",
    exp: 10,
    isAvailable: false,
    isVerified: false,
    isSample: true,
    paymentPref: "Wave",
    equip: "Carrelette 1m20, Meuleuse, Ventouses",
    desc: "Pose grands formats (60x60, 80x80) en grès cérame et faïence, étanchéité terrasses.",
    avatar: "./assets/workers/w4.jpg",
    portfolio: []
  },
  {
    id: "w5",
    name: "Abdoulaye Ba",
    role: "Peintre BTP",
    phone: "+221778899001",
    rate: 7500,
    zone: "Pikine / Guédiawaye",
    exp: 7,
    isAvailable: true,
    isVerified: false,
    isSample: true,
    paymentPref: "Orange Money",
    equip: "Échafaudage mobile, Rouleaux, Enduit",
    desc: "Enduit de lissage, peinture façade et intérieure.",
    avatar: "./assets/workers/w5.jpg",
    portfolio: []
  },
  {
    id: "w6",
    name: "Oumar Gueye",
    role: "Manœuvre",
    phone: "+221775544332",
    rate: 5000,
    zone: "Grand Yoff / HLM",
    exp: 4,
    isAvailable: true,
    isVerified: false,
    isSample: true,
    paymentPref: "Espèces",
    equip: "Pelle, Brouette, Pioche, Bottes",
    desc: "Préparation de mortier, béton, approvisionnement parpaings et fouilles.",
    avatar: "./assets/workers/w6.jpg",
    portfolio: []
  },
  {
    id: "w7",
    name: "Pape Ndiaye",
    role: "Plombier",
    phone: "+221776123456",
    rate: 9500,
    zone: "Thiès",
    exp: 9,
    isAvailable: true,
    isVerified: false,
    isSample: true,
    paymentPref: "Wave",
    equip: "Chalumeau, Sertisseuse multicouche, Clés",
    desc: "Plomberie sanitaire et évacuations EU/EV, suppresseurs et fosses septiques.",
    avatar: "./assets/workers/w7.jpg",
    portfolio: []
  },
  {
    id: "w8",
    name: "Alioune Badara Seck",
    role: "Électricien BTP",
    phone: "+221783451122",
    rate: 10500,
    zone: "Diamniadio / Sebikotane",
    exp: 11,
    isAvailable: true,
    isVerified: false,
    isSample: true,
    paymentPref: "Wave",
    equip: "Multimètre, Rainureuse, Tableaux",
    desc: "Électricité bâtiment, saignées, tirage de câbles et tableaux modulaires.",
    avatar: "./assets/workers/w8.jpg",
    portfolio: []
  }
];

const STANDARD_BTP_MATERIALS = [
  { id: "ciment", name: "Ciment Sococim / Dangote 42.5", category: "Ciment", unit: "Sacs (50kg)", initial: 0, delivered: 0, used: 0, alertThreshold: 20, unitPrice: 3800, icon: "fa-cube" },
  { id: "fer10", name: "Fer à béton HA 10 (FE500)", category: "Ferraillage", unit: "Barres (12m)", initial: 0, delivered: 0, used: 0, alertThreshold: 15, unitPrice: 3900, icon: "fa-bars" },
  { id: "fer8", name: "Fer à béton HA 8 (Cadres)", category: "Ferraillage", unit: "Barres (12m)", initial: 0, delivered: 0, used: 0, alertThreshold: 20, unitPrice: 2600, icon: "fa-bars-staggered" },
  { id: "sable", name: "Sable fin de dune (Lac Rose)", category: "Granulats", unit: "Camions (16m³)", initial: 0, delivered: 0, used: 0, alertThreshold: 1, unitPrice: 70000, icon: "fa-mound" },
  { id: "gravier", name: "Gravier basalte Diack 5/15", category: "Granulats", unit: "Camions (16m³)", initial: 0, delivered: 0, used: 0, alertThreshold: 1, unitPrice: 112000, icon: "fa-shapes" },
  { id: "briques15", name: "Briques de 15 creuses", category: "Maçonnerie", unit: "Pièces", initial: 0, delivered: 0, used: 0, alertThreshold: 300, unitPrice: 350, icon: "fa-cubes-stacked" }
];

// Nettoyage des anciens flags non sécurisés
localStorage.removeItem('batpro_is_pro');
localStorage.removeItem('batpro_pro_mode');

if (localStorage.getItem('batpro_version') !== APP_VERSION) {
  // Retirer les anciens chantiers de démonstration à code court non sécurisé
  try {
    const oldChantiers = JSON.parse(localStorage.getItem('batpro_chantiers') || '[]');
    const filteredChantiers = oldChantiers.filter(
      c => c && c.id !== 'c1' && c.id !== 'c2' && c.clientCode && c.clientCode.length >= 10
    );
    localStorage.setItem('batpro_chantiers', JSON.stringify(filteredChantiers));
  } catch {
    localStorage.setItem('batpro_chantiers', '[]');
  }
  localStorage.setItem('batpro_version', APP_VERSION);
}

const isCloudBootConfigured = Boolean(
  (window.BATPRO_ENV && window.BATPRO_ENV.SUPABASE_URL && window.BATPRO_ENV.SUPABASE_ANON_KEY) ||
  (localStorage.getItem('batpro_supabase_url') && localStorage.getItem('batpro_supabase_key'))
);

let workers = [];
try {
  const storedWorkers = JSON.parse(localStorage.getItem('batpro_workers') || 'null');
  if (Array.isArray(storedWorkers) && storedWorkers.length > 0) {
    workers = storedWorkers;
  } else if (!isCloudBootConfigured) {
    workers = JSON.parse(JSON.stringify(SAMPLE_WORKERS));
  }
} catch {
  workers = isCloudBootConfigured ? [] : JSON.parse(JSON.stringify(SAMPLE_WORKERS));
}

// Migration des anciennes URL Unsplash sur les profils d'exemple
let workersMigrated = false;
workers.forEach(w => {
  const def = SAMPLE_WORKERS.find(d => d.id === w.id);
  if (def) {
    if (!w.avatar || w.avatar.includes('images.unsplash.com')) {
      w.avatar = def.avatar;
      workersMigrated = true;
    }
    if (typeof w.isSample === 'undefined') {
      w.isSample = true;
      workersMigrated = true;
    }
  }
});
if (workersMigrated) {
  localStorage.setItem('batpro_workers', JSON.stringify(workers));
}

let chantiers = [];
try {
  const storedChantiers = JSON.parse(localStorage.getItem('batpro_chantiers') || '[]');
  chantiers = Array.isArray(storedChantiers) ? storedChantiers : [];
} catch {
  chantiers = [];
}

chantiers.forEach(c => {
  if (!c.materials || !c.materials.length) {
    c.materials = JSON.parse(JSON.stringify(STANDARD_BTP_MATERIALS));
  }
  if (!c.stockMovements) c.stockMovements = [];
  if (!c.contracts) c.contracts = [];
  if (!c.expenses) c.expenses = [];
  if (!c.logs) c.logs = [];
});

let contracts = [];
try {
  const storedContracts = JSON.parse(localStorage.getItem('batpro_contracts') || '[]');
  contracts = Array.isArray(storedContracts) ? storedContracts : [];
} catch {
  contracts = [];
}

let userWorkerId = localStorage.getItem('batpro_my_worker_id') || '';
let isUserPro = false;
let proSubscriptionMode = 'free';
let currentUploadedAvatar = '';
let currentLogPhoto = '';
let currentReceiptDataUrl = '';
let activeChantierId = null;
let activeWorkerId = null;
let activeOwnerChantier = null;
let currentRoleFilter = 'all';
let currentContractType = 'tacheronage';
let currentPreviewContractId = null;
let ownerFailedAttempts = 0;
let ownerLockUntil = 0;
