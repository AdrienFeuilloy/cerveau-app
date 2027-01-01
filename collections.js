// Collections : calculs purs (sans réseau ni écran), testés dans tests/collections.test.mjs.
// Les données sont celles de JSON_COLLECTIONS.json : { collections, items, tombstones } ; chaque objet garde son `updatedAt`
// et la fusion se fait élément par élément, pour que deux appareils (ou deux applis) n'écrasent jamais l'un l'autre.

export const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
export const money = n => (n || n === 0) && n !== '' ? Number(n).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }) : '';
export const fmtDate = ts => ts ? new Date(ts).toLocaleDateString('fr-FR') : '';
export const todayISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; // jour local, pas UTC
export const TYPES = {
  livre:       { label: 'Livres',          icon: '📖', creator: 'Auteur',       color: '#7c3aed' },
  bd:          { label: 'BD',              icon: '💬', creator: 'Auteurs',      color: '#db2777' },
  manga:       { label: 'Mangas',          icon: '🏯', creator: 'Mangaka',      color: '#e11d48' },
  musique:     { label: 'Musique',         icon: '💿', creator: 'Artiste',      color: '#0891b2' },
  film:        { label: 'Films & séries',  icon: '🎬', creator: 'Réalisateur',  color: '#ea580c' },
  jeu_video:   { label: 'Jeux vidéo',      icon: '🎮', creator: 'Studio',       color: '#16a34a' },
  jeu_societe: { label: 'Jeux de société', icon: '🎲', creator: 'Auteur',       color: '#ca8a04' },
  lego:        { label: 'LEGO & briques',  icon: '🧱', creator: 'Marque',       color: '#dc2626' },
  figurine:    { label: 'Figurines',       icon: '🗿', creator: 'Fabricant',    color: '#4f46e5' },
  autre:       { label: 'Autre',           icon: '📦', creator: 'Créateur',     color: '#64748b' },
};
export const STATUS = { possede: 'Possédé', souhait: 'Souhaité', precommande: 'Précommandé' };
export const PROGRESS = { '': '—', a_faire: 'À lire / voir / jouer', en_cours: 'En cours', termine: 'Terminé' };
export const CONDITION = { '': '—', neuf: 'Neuf', tres_bon: 'Très bon', bon: 'Bon', moyen: 'Moyen', abime: 'Abîmé' };
export const cleanCode = c => String(c || '').replace(/[^0-9Xx]/g, '').toUpperCase();
export function isbn10to13(i) { if (i.length !== 10) return i; const b = '978' + i.slice(0, 9); let s = 0; for (let k = 0; k < 12; k++) s += +b[k] * (k % 2 ? 3 : 1); return b + ((10 - s % 10) % 10); }
export const isBookCode = c => /^97[89]\d{10}$/.test(c) || /^\d{9}[\dX]$/.test(c);
export function isbn13to10(i) { if (!/^978\d{10}$/.test(i)) return ''; const b = i.slice(3, 12); let s = 0; for (let k = 0; k < 9; k++) s += (10 - k) * +b[k]; const c = (11 - s % 11) % 11; return b + (c === 10 ? 'X' : String(c)); }
export const wordsOf = t => norm(t).split(/[^a-z0-9]+/).filter(w => w.length > 1 && !['the', 'of', 'and', 'le', 'la', 'les', 'de', 'des', 'du'].includes(w));
export const seqOf = t => (String(t || '').match(/\d+/g) || []).filter(n => n.length < 4).map(n => String(+n)).sort();
export const numsOf = t => new Set(seqOf(t));
export const sameVolume = (ours, theirs) => { const a = seqOf(ours); return !a.length || a.join() === seqOf(theirs).join(); };
export const volScore = (ours, theirs) => sameVolume(ours, theirs) ? 2 : -1;

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const emptyData = () => ({ app: 'collections', schema: 1, updatedAt: 0, collections: [], items: [], tombstones: {} });
export const collType = c => TYPES[c?.type] || TYPES.autre;

export function blankItem(collectionId, status = 'possede', now = Date.now()) {
  return { id: uid(), collectionId, title: '', subtitle: '', creators: '', series: '', volume: '', publisher: '', year: '', isbn: '', format: '', genre: '', language: '', tags: [], description: '',
    status, progress: '', condition: '', rating: 0, pricePaid: '', value: '', acquiredAt: '', location: '', notes: '', copies: 1, cover: null, loan: null, source: 'manuel', createdAt: now, updatedAt: now };
}

export function mergeData(a, b) {
  const out = emptyData();
  out.tombstones = { ...(a.tombstones || {}) };
  for (const [k, v] of Object.entries(b.tombstones || {})) out.tombstones[k] = Math.max(out.tombstones[k] || 0, v);
  const mergeList = (la, lb) => {
    const m = new Map();
    for (const x of [...(la || []), ...(lb || [])]) { const cur = m.get(x.id); if (!cur || (x.updatedAt || 0) > (cur.updatedAt || 0)) m.set(x.id, x); }
    return [...m.values()].filter(x => !((out.tombstones[x.id] || 0) >= (x.updatedAt || 0))).sort((p, q) => (p.createdAt || 0) - (q.createdAt || 0) || String(p.id).localeCompare(q.id));
  };
  out.collections = mergeList(a.collections, b.collections);
  out.items = mergeList(a.items, b.items);
  out.updatedAt = Math.max(a.updatedAt || 0, b.updatedAt || 0);
  return out;
}
export const canon = d => JSON.stringify({ c: [...(d.collections || [])].sort((a, b) => a.id < b.id ? -1 : 1), i: [...(d.items || [])].sort((a, b) => a.id < b.id ? -1 : 1), t: Object.keys(d.tombstones || {}).sort().map(k => [k, d.tombstones[k]]) });

// Filtre (texte, statut) puis tri. ui = { q, filter: all|possede|souhait|pret|encours, sort }
export function filterItems(list, ui) {
  const q = norm(ui.q);
  let out = list;
  if (q) out = out.filter(it => norm([it.title, it.subtitle, it.creators, it.series, it.publisher, it.isbn, it.genre, (it.tags || []).join(' '), it.location, it.notes, it.loan?.to].join(' ')).includes(q));
  if (ui.filter === 'possede') out = out.filter(it => it.status === 'possede');
  if (ui.filter === 'souhait') out = out.filter(it => it.status === 'souhait' || it.status === 'precommande');
  if (ui.filter === 'pret') out = out.filter(it => it.loan);
  if (ui.filter === 'encours') out = out.filter(it => it.progress === 'en_cours' || it.progress === 'a_faire');
  if (ui.filter === 'fini') out = out.filter(it => it.progress === 'termine');
  const cmp = {
    recent: (a, b) => (b.createdAt || 0) - (a.createdAt || 0),
    title: (a, b) => norm(a.title).localeCompare(norm(b.title), 'fr', { numeric: true }),
    creator: (a, b) => norm(a.creators).localeCompare(norm(b.creators), 'fr') || norm(a.title).localeCompare(norm(b.title), 'fr', { numeric: true }),
    series: (a, b) => norm(a.series || a.title).localeCompare(norm(b.series || b.title), 'fr') || (parseFloat(a.volume) || 0) - (parseFloat(b.volume) || 0),
    year: (a, b) => (parseInt(b.year) || 0) - (parseInt(a.year) || 0),
    rating: (a, b) => (b.rating || 0) - (a.rating || 0),
  }[ui.sort] || (() => 0);
  return [...out].sort(cmp);
}

// Tomes manquants dans les séries numérotées (un trou = un numéro absent sous le plus grand possédé)
// Seulement pour ce qui se lit dans l'ordre : le 8 de Mario Kart 8 n'est pas un tome
export function seriesGaps(items, collections) {
  const g = new Map(), lus = collections && new Set(collections.filter(c => /^(livre|bd|manga)$/.test(c.type)).map(c => c.id));
  for (const it of items) {
    if (lus && !lus.has(it.collectionId)) continue;
    const v = parseInt(it.volume); if (!it.series || !v || v > 500) continue;
    const k = it.collectionId + '|' + norm(it.series);
    if (!g.has(k)) g.set(k, { series: it.series, collectionId: it.collectionId, vols: new Set(), sample: it });
    g.get(k).vols.add(v);
  }
  return [...g.values()].map(s => { const max = Math.max(...s.vols); const missing = []; for (let i = 1; i < max; i++) if (!s.vols.has(i)) missing.push(i); return { ...s, max, missing }; }).filter(s => s.missing.length);
}
export function missingAsWishes(g, now = Date.now()) {
  const s = g.sample;
  return g.missing.map(v => ({ ...blankItem(g.collectionId, 'souhait', now), title: `${g.series} — Tome ${v}`, series: g.series, volume: String(v), creators: s.creators, publisher: s.publisher, format: s.format, source: 'serie' }));
}

export function findDuplicate(it, pool) {
  return pool.find(x => x.id !== it.id && ((it.isbn && x.isbn === it.isbn) || (x.collectionId === it.collectionId && norm(x.title) === norm(it.title) && String(x.volume || '') === String(it.volume || ''))));
}
// « Naruto, tome 12 » → { series: 'Naruto', volume: '12' }
export function splitVolume(title) {
  const m = String(title || '').match(/^(.*?)(?:,|\s[-–—:]\s|\s)(?:t\.?|tome|vol\.?|volume|n°|#)\s*(\d+)\b/i);
  return m ? { series: m[1].replace(/[\s,;:–—-]+$/, ''), volume: m[2] } : null; // la virgule avant « tome » ne fait pas partie de la série
}

// Prêts dont la date de retour est passée (les plus en retard d'abord)
export function pretsEnRetard(items, today = todayISO()) {
  return items.filter(i => i.loan?.due && i.loan.due < today).sort((a, b) => a.loan.due < b.loan.due ? -1 : 1);
}

// Chiffres de l'écran « Statistiques »
export function stats(items, collections, now = new Date()) {
  const owned = items.filter(i => i.status === 'possede');
  const paid = owned.reduce((s, i) => s + (parseFloat(i.pricePaid) || 0), 0);
  const value = owned.reduce((s, i) => s + (parseFloat(i.value || i.pricePaid) || 0), 0);
  const byColl = collections.map(c => ({ c, n: owned.filter(i => i.collectionId === c.id).length, envies: items.filter(i => i.collectionId === c.id && i.status !== 'possede').length })).sort((a, b) => b.n - a.n);
  const cr = {}; for (const i of owned) for (const a of (i.creators || '').split(',').map(x => x.trim()).filter(Boolean)) cr[a] = (cr[a] || 0) + 1;
  const topCr = Object.entries(cr).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const months = [];
  for (let k = 11; k >= 0; k--) { const m = new Date(now.getFullYear(), now.getMonth() - k, 1); months.push({ key: `${m.getFullYear()}-${m.getMonth()}`, label: m.toLocaleDateString('fr-FR', { month: 'short' }), n: 0 }); }
  for (const i of items) { const m = new Date(i.createdAt); const f = months.find(x => x.key === `${m.getFullYear()}-${m.getMonth()}`); if (f) f.n++; }
  return { owned: owned.length, paid, value, byColl, topCr, months, done: owned.filter(i => i.progress === 'termine').length };
}

/* ---------- CSV ---------- */
export const CSV_COLS = ['collection', 'title', 'subtitle', 'creators', 'series', 'volume', 'publisher', 'year', 'isbn', 'format', 'genre', 'language', 'tags', 'status', 'progress', 'condition', 'rating', 'pricePaid', 'value', 'acquiredAt', 'location', 'copies', 'loan_to', 'loan_due', 'notes', 'description'];
export function toCSV(items, collName = () => '') {
  const q = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '﻿' + [CSV_COLS.join(','), ...items.map(it => CSV_COLS.map(k => q(k === 'collection' ? collName(it.collectionId) : k === 'tags' ? (it.tags || []).join('; ') : k === 'loan_to' ? it.loan?.to : k === 'loan_due' ? it.loan?.due : it[k])).join(','))].join('\n');
}
export function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split('\n')[0]; const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : first.includes('\t') && !first.includes(',') ? '\t' : ',';
  const rows = []; let row = [], cur = '', inq = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inq) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else inq = false; } else cur += ch; }
    else if (ch === '"') inq = true; else if (ch === sep) { row.push(cur); cur = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const head = rows.shift().map(h => norm(h).replace(/\s+/g, '_'));
  return rows.filter(r => r.some(x => x.trim())).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
}

// Une ligne de CSV (Libib ou autre) → objet ; null si pas de titre. `cid` = collection choisie.
const pick = (r, ...keys) => { for (const k of keys) if (r[k]) return r[k]; return ''; };
export const typeOf = s => { s = norm(s); return /manga/.test(s) ? 'manga' : /bd|comic|bande/.test(s) ? 'bd' : /music|cd|vinyl|album/.test(s) ? 'musique' : /movie|film|dvd|blu/.test(s) ? 'film' : /video_?game|jeu.?video|game/.test(s) ? 'jeu_video' : /lego/.test(s) ? 'lego' : 'livre'; };
export function csvItem(r, cid) {
  const title = pick(r, 'title', 'titre', 'name', 'nom'); if (!title) return null;
  const first = pick(r, 'first_name'), last = pick(r, 'last_name'), st = norm(pick(r, 'status', 'statut'));
  const it = { ...blankItem(cid), title, subtitle: pick(r, 'subtitle', 'sous-titre'), creators: pick(r, 'creators', 'creator', 'authors', 'author', 'auteur', 'auteurs', 'artist', 'artiste') || [first, last].filter(Boolean).join(' '),
    series: pick(r, 'series', 'serie'), volume: pick(r, 'volume', 'tome'), publisher: pick(r, 'publisher', 'editeur'), year: (pick(r, 'publish_date', 'year', 'annee', 'date').match(/\d{4}/) || [''])[0],
    isbn: cleanCode(pick(r, 'ean_isbn13', 'isbn13', 'isbn', 'ean', 'upc_isbn10', 'upc')), format: pick(r, 'format'), genre: pick(r, 'genre'), tags: pick(r, 'tags').split(/[;,]/).map(s => s.trim()).filter(Boolean),
    description: pick(r, 'description', 'resume'), notes: [pick(r, 'notes'), pick(r, 'review')].filter(Boolean).join('\n'), rating: Math.min(5, Math.round(parseFloat(pick(r, 'rating', 'note')) || 0)), pricePaid: pick(r, 'price', 'pricepaid', 'prix'), value: pick(r, 'value', 'valeur'),
    location: pick(r, 'location', 'emplacement'), copies: parseInt(pick(r, 'copies')) || 1,
    status: /wish|souhait/.test(st) ? 'souhait' : 'possede', progress: /complet|termin|finished|read/.test(st) ? 'termine' : /progress|cours/.test(st) ? 'en_cours' : /not.?begun|a.?lire/.test(st) ? 'a_faire' : '', source: 'import' };
  if (!it.series) Object.assign(it, splitVolume(title) || {});
  return it;
}

// Propositions de l'accueil : jeux possédés, disponibles et pas terminés ; ceux en cours d'abord, puis un ordre tiré au sort (stable pour une même graine)
export function propositions(items, collections, graine = '') {
  const jeux = new Set(collections.filter(c => /^jeu_/.test(c.type)).map(c => c.id));
  const rang = id => { let h = 2166136261; for (const ch of graine + id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h ^= h >>> 15; return Math.imul(h, 2246822519) >>> 0; };
  return items.filter(i => i.status === 'possede' && jeux.has(i.collectionId) && !i.loan && !i.tri && i.progress !== 'termine')
    .sort((a, b) => (b.progress === 'en_cours') - (a.progress === 'en_cours') || rang(a.id) - rang(b.id));
}
