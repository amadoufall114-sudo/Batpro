// ============================================================================
// BATPRO SÉNÉGAL - CONFIGURATION, CATALOGUES, DONNÉES INITIALES & ÉTAT GLOBAL
// ============================================================================

const APP_VERSION = 'v9_cloud_media_modular';

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Seed Data: Ouvriers Sénégalais Authentiques (Dane sa Doole)
const DEFAULT_WORKERS = [
  {
    id: "w1",
    name: "Modou Ndiaye",
    role: "Chef maçon",
    phone: "+221774501234",
    rate: 12000,
    zone: "Grand Yoff / HLM",
    exp: 12,
    isAvailable: true,
    rating: 4.9,
    reviewsCount: 18,
    paymentPref: "Wave",
    equip: "Casque, Niveau laser, Truelle de finition",
    desc: "Chef d'équipe chevronné. Spécialiste gros œuvre, coulage de dalles rapides, lecture de plans architecte. Équipe de maçons et manœuvres disponible.",
    avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80",
    portfolio: [
      "https://images.unsplash.com/photo-1541888946425-d0fbb1861593?w=300",
      "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=300"
    ]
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
    rating: 4.8,
    reviewsCount: 14,
    paymentPref: "Wave",
    equip: "Casque, Chaussures de sécurité, Truelle",
    desc: "Poseur de briques rapide (jusqu'à 250 briques de 15 par jour). Maçonnerie soignée, chaînages et coffrages droits.",
    avatar: "https://images.unsplash.com/photo-1531384441138-2736e62e0919?w=300&auto=format&fit=crop&q=80",
    portfolio: [
      "https://images.unsplash.com/photo-1541888946425-d0fbb1861593?w=300"
    ]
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
    rating: 4.9,
    reviewsCount: 11,
    paymentPref: "Orange Money",
    equip: "Griffe à fer, Pince à ligaturer, Gants cuir",
    desc: "Expert façonnage et ligaturage de fer à béton (HA 8, 10, 12, 14). Confection de semelles isolées, poutres et poteaux.",
    avatar: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=300&auto=format&fit=crop&q=80",
    portfolio: [
      "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=300"
    ]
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
    rating: 4.7,
    reviewsCount: 22,
    paymentPref: "Wave",
    equip: "Carrelette laser 1m20, Meuleuse, Ventouses",
    desc: "Pose grands formats (60x60, 80x80, 120x120) en grès cérame et faïence. Étanchéité salles de bain, terrasses et piscines.",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80",
    portfolio: []
  },
  {
    id: "w5",
    name: "Abdoulaye Ba",
    role: "Peintre",
    phone: "+221778899001",
    rate: 7500,
    zone: "Keur Massar / Parcelles",
    exp: 7,
    isAvailable: true,
    rating: 4.6,
    reviewsCount: 9,
    paymentPref: "Orange Money",
    equip: "Échafaudage mobile, Pistolet Airless, Enduit",
    desc: "Application enduit de lissage (Sika/Mastic), peinture façade et décorative (Stucco, Sablé). Finition impeccable sans bavure.",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80",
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
    rating: 4.8,
    reviewsCount: 16,
    paymentPref: "Espèces",
    equip: "Pelle, Brouette, Pioche, Bottes de chantier",
    desc: "Endurant, très ponctuel. Préparation de mortier, coulage béton, approvisionnement parpaings, fouilles de fondations et déblai.",
    avatar: "https://images.unsplash.com/photo-1522529599102-193c0d76b5b6?w=300&auto=format&fit=crop&q=80",
    portfolio: []
  },
  {
    id: "w7",
    name: "Pape Ndiaye",
    role: "Plombier",
    phone: "+221776123456",
    rate: 9500,
    zone: "Thiès / Mbour / Saly",
    exp: 9,
    isAvailable: true,
    rating: 4.9,
    reviewsCount: 13,
    paymentPref: "Wave",
    equip: "Chalumeau, Sertisseuse multicouche, Clés",
    desc: "Plomberie sanitaire et évacuations EU/EV. Raccordement suppresseurs, fosses septiques et châteaux d'eau.",
    avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300&auto=format&fit=crop&q=80",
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
    rating: 5.0,
    reviewsCount: 19,
    paymentPref: "Wave",
    equip: "Multimètre, Rainureuse, Tableaux",
    desc: "Électricité bâtiment, saignées, tirage de câbles, pose de tableaux modulaires et conformité Senelec.",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&auto=format&fit=crop&q=80",
    portfolio: []
  }
];

const STANDARD_BTP_MATERIALS = [
  { id: "ciment", name: "Ciment Sococim / Dangote 42.5", category: "Ciment", unit: "Sacs (50kg)", initial: 50, delivered: 100, used: 125, alertThreshold: 30, unitPrice: 3800, icon: "fa-cube" },
  { id: "fer10", name: "Fer à béton HA 10 (FE500)", category: "Ferraillage", unit: "Barres (12m)", initial: 60, delivered: 40, used: 75, alertThreshold: 20, unitPrice: 3900, icon: "fa-bars" },
  { id: "fer8", name: "Fer à béton HA 8 (Cadres)", category: "Ferraillage", unit: "Barres (12m)", initial: 80, delivered: 30, used: 95, alertThreshold: 25, unitPrice: 2600, icon: "fa-bars-staggered" },
  { id: "sable", name: "Sable fin de dune (Lac Rose)", category: "Granulats", unit: "Camions (16m³)", initial: 1, delivered: 2, used: 2, alertThreshold: 1, unitPrice: 70000, icon: "fa-mound" },
  { id: "gravier", name: "Gravier basalte Diack 5/15", category: "Granulats", unit: "Camions (16m³)", initial: 1, delivered: 2, used: 2.5, alertThreshold: 1, unitPrice: 112000, icon: "fa-shapes" },
  { id: "briques15", name: "Briques de 15 creuses", category: "Maçonnerie", unit: "Pièces", initial: 1500, delivered: 2000, used: 2800, alertThreshold: 400, unitPrice: 350, icon: "fa-cubes-stacked" }
];

const DEFAULT_CHANTIERS = [
  {
    id: "c1",
    title: "Villa R+1 Almadies 2",
    client: "El Hadj Ousmane Kane",
    clientPhone: "+221776543210",
    clientCode: "ALMADIES-7782",
    zone: "Almadies 2 / Rufisque",
    budget: 18500000,
    spent: 7420000,
    step: 3,
    stepName: "Dalle 1er étage & Chaînage",
    progress: 60,
    assignedWorkers: ["w1", "w2", "w3", "w6"],
    workerAttendance: {
      w1: { days: 8, halfDays: 1, absences: 1, advances: 15000 },
      w2: { days: 7, halfDays: 0, absences: 2, advances: 10000 },
      w3: { days: 6, halfDays: 2, absences: 0, advances: 0 },
      w6: { days: 8, halfDays: 0, absences: 0, advances: 5000 }
    },
    expenses: [
      { id: "e1", category: "Ciment", desc: "100 sacs Ciment Sococim 42.5", amount: 380000, date: "16/11/2026" },
      { id: "e2", category: "Sable & Gravier", desc: "2 Camions gravier 8m3", amount: 224000, date: "15/11/2026" },
      { id: "e3", category: "Ferraillage", desc: "Barres fer HA 10 et 12 (40 barres)", amount: 152000, date: "14/11/2026" },
      { id: "e4", category: "Main d'œuvre", desc: "Paie équipe (4 ouvriers)", amount: 34000, date: "16/11/2026" }
    ],
    logs: [
      { id: "l1", date: "17/11/2026", text: "Coulage du béton de la dalle principale entamé à 8h avec 4 ouvriers. Fin du coulage à 17h30. Arrosage prévu demain matin.", photo: "https://images.unsplash.com/photo-1541888946425-d0fbb1861593?w=500" },
      { id: "l2", date: "15/11/2026", text: "Pose des étais et coffrage bois du plancher terminé. Contrôle des niveaux et ferraillage validé.", photo: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=500" }
    ],
    materials: [
      { id: "ciment", name: "Ciment Sococim 42.5", category: "Ciment", unit: "Sacs (50kg)", initial: 50, delivered: 100, used: 125, alertThreshold: 30, unitPrice: 3800, icon: "fa-cube" },
      { id: "fer10", name: "Fer à béton HA 10 (FE500)", category: "Ferraillage", unit: "Barres (12m)", initial: 60, delivered: 40, used: 75, alertThreshold: 20, unitPrice: 3900, icon: "fa-bars" },
      { id: "fer8", name: "Fer à béton HA 8 (Cadres)", category: "Ferraillage", unit: "Barres (12m)", initial: 80, delivered: 30, used: 95, alertThreshold: 25, unitPrice: 2600, icon: "fa-bars-staggered" },
      { id: "sable", name: "Sable fin de dune (Lac Rose)", category: "Granulats", unit: "Camions (16m³)", initial: 1, delivered: 2, used: 2, alertThreshold: 1, unitPrice: 70000, icon: "fa-mound" },
      { id: "gravier", name: "Gravier basalte Diack 5/15", category: "Granulats", unit: "Camions (16m³)", initial: 1, delivered: 2, used: 2.5, alertThreshold: 1, unitPrice: 112000, icon: "fa-shapes" },
      { id: "briques15", name: "Briques de 15 creuses", category: "Maçonnerie", unit: "Pièces", initial: 1500, delivered: 2000, used: 2800, alertThreshold: 400, unitPrice: 350, icon: "fa-cubes-stacked" }
    ],
    stockMovements: [
      { id: "sm1", date: "16/11/2026", type: "entry", matId: "ciment", qty: 100, actor: "Quincaillerie Cheikh Anta", reason: "Livraison 100 sacs Sococim 42.5R", cost: 380000 },
      { id: "sm2", date: "16/11/2026", type: "exit", matId: "ciment", qty: 40, actor: "Modou Ndiaye (Chef maçon)", reason: "Béton coulage poteaux RDC" },
      { id: "sm3", date: "17/11/2026", type: "exit", matId: "ciment", qty: 45, actor: "Équipe maçons", reason: "Coulage dalle 1er étage" },
      { id: "sm4", date: "17/11/2026", type: "exit", matId: "fer10", qty: 35, actor: "Moussa Diop", reason: "Ferraillage poutres et chaînage" }
    ],
    contracts: ["ctr_demo_1"]
  },
  {
    id: "c2",
    title: "Immeuble R+3 Liberté 6",
    client: "Mme Fatou Diouf",
    clientPhone: "+221775432198",
    clientCode: "LIBERTE-9921",
    zone: "Grand Yoff / Liberté",
    budget: 45000000,
    spent: 12800000,
    step: 2,
    stepName: "Élévation des murs RDC",
    progress: 35,
    assignedWorkers: ["w1", "w2", "w5"],
    workerAttendance: {
      w1: { days: 6, halfDays: 0, absences: 0, advances: 12000 },
      w2: { days: 5, halfDays: 1, absences: 1, advances: 8000 },
      w5: { days: 6, halfDays: 0, absences: 0, advances: 0 }
    },
    expenses: [
      { id: "e20", category: "Briques", desc: "2800 briques de 15 creuses", amount: 980000, date: "12/11/2026" },
      { id: "e21", category: "Ciment", desc: "60 sacs ciment Dangote", amount: 228000, date: "14/11/2026" }
    ],
    logs: [
      { id: "l20", date: "14/11/2026", text: "Élévation des murs extérieurs parpaings de 15 en cours. Bonne cadence de pose.", photo: "https://images.unsplash.com/photo-1541888946425-d0fbb1861593?w=500" }
    ],
    materials: [
      { id: "ciment", name: "Ciment Dangote 42.5", category: "Ciment", unit: "Sacs (50kg)", initial: 100, delivered: 60, used: 130, alertThreshold: 35, unitPrice: 3800, icon: "fa-cube" },
      { id: "fer12", name: "Fer à béton HA 12", category: "Ferraillage", unit: "Barres (12m)", initial: 90, delivered: 30, used: 80, alertThreshold: 20, unitPrice: 5600, icon: "fa-bars" },
      { id: "briques15", name: "Briques de 15 creuses", category: "Maçonnerie", unit: "Pièces", initial: 2000, delivered: 2800, used: 3900, alertThreshold: 500, unitPrice: 350, icon: "fa-cubes-stacked" },
      { id: "sable", name: "Sable de dune", category: "Granulats", unit: "Camions (16m³)", initial: 2, delivered: 1, used: 2, alertThreshold: 1, unitPrice: 70000, icon: "fa-mound" }
    ],
    stockMovements: [
      { id: "sm20", date: "12/11/2026", type: "entry", matId: "briques15", qty: 2800, actor: "Briquetterie Rufisque", reason: "2800 briques de 15 pour élévation", cost: 980000 },
      { id: "sm21", date: "14/11/2026", type: "entry", matId: "ciment", qty: 60, actor: "Dépôt Dangote Grand Yoff", reason: "60 sacs pour mortier de pose", cost: 228000 },
      { id: "sm22", date: "15/11/2026", type: "exit", matId: "briques15", qty: 1100, actor: "Ibrahima Sarr", reason: "Pose murs extérieurs côté rue" }
    ],
    contracts: []
  }
];

const DEFAULT_CONTRACTS = [
  {
    id: "ctr_demo_1",
    ref: "CTR-2026-8421",
    type: "tacheronage",
    typeLabel: "Accord de Tâcheronnage",
    dateCreated: "17/11/2026",
    chantierId: "c1",
    chantierTitle: "Villa R+1 Almadies 2",
    objet: "Maçonnerie complète élévation murs R+1 en parpaings de 15 creux + coffrage poteaux et chaînage haut",
    party1Name: "Amadou Fall (Chef de Chantier)",
    party1Tel: "+221 77 450 12 34",
    party2Name: "Ibrahima Sarr",
    party2Tel: "+221 78 234 56 78",
    party2Zone: "Pikine / Almadies",
    montant: 450000,
    acompte: 150000,
    dateDebut: "2026-11-20",
    dateFin: "2026-12-10",
    penalite: "2pct",
    garantie: "6mois",
    phases: [
      { name: "Phase 1 : Acompte démarrage chantier", amount: 150000 },
      { name: "Phase 2 : Mi-hauteur & Linteaux", amount: 150000 },
      { name: "Solde : Réception travaux sans réserve", amount: 150000 }
    ],
    clauses: "Les matériaux (ciment, parpaings, fer, sable) sont fournis sur site par le donneur d'ordre. L'artisan s'engage à respecter l'aplomb, les niveaux et la propreté du poste."
  }
];

const CLEANING_CATALOG = {
  fin_chantier: {
    title: "Nettoyage Fin de Chantier",
    icon: "fa-broom",
    formulas: [
      { id: "studio_f2", name: "Studio / Appartement F1-F2 (< 50 m²)", price: 18000 },
      { id: "f3_f4", name: "Appartement F3 ou F4 (80 à 120 m²)", price: 25000 },
      { id: "villa", name: "Grande Villa R+1 / R+2 (200 à 350 m²)", price: 45000 },
      { id: "immeuble", name: "Immeuble complet / Locaux professionnels", price: 90000 }
    ]
  },
  salons_canapes: {
    title: "Canapés, Salons & Matelas",
    icon: "fa-couch",
    formulas: [
      { id: "fauteuil", name: "Fauteuil individuel (1 place)", price: 3500 },
      { id: "canape_3", name: "Canapé droit (2 à 3 places)", price: 10000 },
      { id: "salon_5", name: "Salon complet standard (5 places)", price: 15000 },
      { id: "salon_7", name: "Grand salon complet ou d'angle (7 places)", price: 20000 },
      { id: "matelas_2", name: "Matelas 2 places (Traitement anti-acariens vapeur)", price: 8000 }
    ]
  },
  pressing_auto: {
    title: "Pressing Automobile à Domicile",
    icon: "fa-car-side",
    formulas: [
      { id: "citadine", name: "Petite Citadine compacte (Yaris, i10, Picanto...)", price: 7000 },
      { id: "berline", name: "Berline standard (Peugeot, Corolla, Mercedes C...)", price: 8000 },
      { id: "suv", name: "SUV / 4x4 / Pick-up (Prado, Fortuner, Duster...)", price: 12000 },
      { id: "minibus", name: "Grand Minibus / Monospace (7 à 9 places)", price: 15000 }
    ]
  },
  tapis_moquettes: {
    title: "Tapis & Moquettes",
    icon: "fa-rug",
    formulas: [
      { id: "tapis_petit", name: "Petit tapis chambre / Descente de lit", price: 2000 },
      { id: "tapis_moyen", name: "Tapis standard de salon (env. 2m x 3m)", price: 3500 },
      { id: "tapis_grand", name: "Grand tapis salon épais / Poils longs", price: 5500 },
      { id: "moquette_piece", name: "Moquette intégrale collée (par pièce)", price: 8000 }
    ]
  }
};

// LocalStorage State Management & Migration (non-destructif sur les données utilisateur récentes)
if (localStorage.getItem('batpro_version') !== APP_VERSION) {
  if (!localStorage.getItem('batpro_workers')) {
    localStorage.setItem('batpro_workers', JSON.stringify(DEFAULT_WORKERS));
  }
  if (!localStorage.getItem('batpro_chantiers')) {
    localStorage.setItem('batpro_chantiers', JSON.stringify(DEFAULT_CHANTIERS));
  }
  if (!localStorage.getItem('batpro_contracts')) {
    localStorage.setItem('batpro_contracts', JSON.stringify(DEFAULT_CONTRACTS));
  }
  localStorage.setItem('batpro_version', APP_VERSION);
}

let workers = JSON.parse(localStorage.getItem('batpro_workers') || 'null') || JSON.parse(JSON.stringify(DEFAULT_WORKERS));
let chantiers = JSON.parse(localStorage.getItem('batpro_chantiers') || 'null') || JSON.parse(JSON.stringify(DEFAULT_CHANTIERS));
let contracts = JSON.parse(localStorage.getItem('batpro_contracts') || 'null') || JSON.parse(JSON.stringify(DEFAULT_CONTRACTS));
let cleaningBookings = JSON.parse(localStorage.getItem('batpro_cleaning_bookings') || '[]');

// Garanties de rétrocompatibilité
chantiers.forEach(c => {
  if (!c.materials || !c.materials.length) {
    c.materials = JSON.parse(JSON.stringify(STANDARD_BTP_MATERIALS));
  }
  if (!c.stockMovements) c.stockMovements = [];
  if (!c.contracts) c.contracts = [];
  if (!c.expenses) c.expenses = [];
  if (!c.logs) c.logs = [];
});

let userWorkerId = localStorage.getItem('batpro_my_worker_id') || 'w1';
let isUserPro = localStorage.getItem('batpro_is_pro') === 'true';
let proSubscriptionMode = localStorage.getItem('batpro_pro_mode') || (isUserPro ? 'demo' : 'free');
let currentUploadedAvatar = '';
let currentLogPhoto = '';
let currentReceiptDataUrl = '';
let activeChantierId = null;
let activeWorkerId = null;
let activeOwnerChantier = null;
let currentRoleFilter = 'all';
let currentContractType = 'tacheronage';
let currentPreviewContractId = null;

let currentCleanEstimate = {
  categoryKey: 'fin_chantier',
  categoryTitle: 'Nettoyage Fin de Chantier',
  formulaId: 'f3_f4',
  formulaName: 'Appartement F3 ou F4 (80 à 120 m²)',
  unitPrice: 25000,
  qty: 1,
  extras: [],
  extrasTotal: 0,
  grandTotal: 25000
};
