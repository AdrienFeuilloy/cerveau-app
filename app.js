/* ==========================================================
   Cerveau — second cerveau (méthode PARA)
   Les notes sont de simples fichiers Markdown dans un dépôt GitHub privé :
   lisibles et modifiables tels quels (GitHub, Obsidian, éditeur de texte).
   Synchro par l'API Git de GitHub : un commit par lot, fusion note par note.
   ========================================================== */

import { SEP, TAILLES, COULEURS, ORDRE, cle, parent, nom, dans, enfants, trier, ranger, bouger, remap, remapObj, couleurDe, nettoyer, parentDe, sousTaches, dedenter } from './dossiers.js';
import { bonjour, accueilVocal, phrase, parle, accueil, moment, prochaine, defi, minutes, presque, resteTxt, MESSAGES, TONS, message, PERSONA, hash, pick, choisir, complicite, episode } from './runa.js';
import { compter, somme, pastille, courbe, barres, demi, anneau, segments, ilotDe, poserIlots, placeur, etiquette } from './graphes.js';
import { TUILES, NUES, epingle, demiOk, largeur, visible, ordre, decaler } from './tuiles.js';
import { DOSSIER as CARTES, motChoisi, lierMot, lierTitre, lierNieme, lierAuto, contexte, proches, corpsCarte, ajouterMention } from './cartes.js';
import { lireNotes, deplacer, nouveauDossier, renommerDossier, supprimerDossier } from './rangement.js';
import { STATUTS_PH, TYPES_PH, corpsProjet, nomClient, societe, euros, duree, majClient, creerProjet, majProjet, parts, ACOMPTE, ecoule, pause, noterTemps, noterJournal, relances, caisse } from './phant.js';
import { QUESTIONNAIRES, FICHES, ficheText } from './fiches.js';
import { fete } from './fetes.js';
import { solde, accueilCadeau, humeurApres } from './cadeaux.js';
import { initCollections, collectionsHost, collectionsTitle, mountCollections, collectionsInfo, collectionsTargets, capturerCollection, collectionsSearch, openObject } from './collections-ui.js';
import { motProche, comprendre, pourListe, articles, rayon, suiteLigne, ferie, conges, courrier, recapFaites, lisible } from './saisie.js';

/* ---------- Outils ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const P = 'sc.'; // préfixe du stockage local (même domaine que les autres applis GitHub Pages)
const read = (k, d = null) => { try { const v = localStorage.getItem(P + k); return v ? JSON.parse(v) : d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) { console.warn('stockage', e); if (k === 'notes') setTimeout(() => toast('Téléphone plein : garde l’appli ouverte jusqu’à la synchro')); } };
const now = () => Date.now();
const todayISO = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const today = () => todayISO();
const isISO = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const frDate = (iso, opt = { day: 'numeric', month: 'short', year: 'numeric' }) => isISO(iso) ? new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', opt) : '';
const daysTo = iso => Math.round((new Date(iso + 'T12:00:00') - new Date(today() + 'T12:00:00')) / 864e5);
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return todayISO(d); };
const nextMonday = () => { const d = new Date(today() + 'T12:00:00'); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return todayISO(d); };
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const cherchable = s => norm(s + ' ' + lisible(s)); // une date se retrouve en clair (« 30 décembre ») comme en ISO
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const plural = (n, s, p = s + 's') => `${n} ${n > 1 ? p : s}`;
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const dueLabel = iso => { const n = daysTo(iso); return n === 0 ? "aujourd'hui" : n === 1 ? 'demain' : n === -1 ? 'hier' : n < 0 ? `retard ${-n} j` : n < 7 ? new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long' }) : frDate(iso, { day: 'numeric', month: 'short' }); };
const plain = s => String(s || '').replace(/==([^=\n]+)==/g, '$1').replace(/\s*🆔\s*[\w-]+/gu, '').replace(/⏰\s*\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/gu, '').replace(/!\[\[[^\]]*\]\]|!\[[^\]]*\]\([^)]*\)/g, '📷').replace(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g, (m, a, b) => b || a).replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[📅✅]\s*\d{4}-\d{2}-\d{2}/gu, '').replace(/[*`]/g, '').replace(/\s+/g, ' ').trim();
const cleanTitle = s => String(s || '').replace(/[\\/:*?"<>|#^[\]]/g, ' ').replace(/^[.\s]+/, '').replace(/\s+/g, ' ').trim().slice(0, 80).trim();
function ping(el) {
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2 + 'px', y = r.top + r.height / 2 + 'px';
  for (const c of ['ping', 'ping']) { const d = document.createElement('div'); d.className = c; d.style.left = x; d.style.top = y; if (c === 'pingt') d.textContent = 'Validé'; document.body.appendChild(d); setTimeout(() => d.remove(), 1700); }
}
setInterval(() => { const c = document.querySelector('[data-clock]'); if (c) c.textContent = new Date().toLocaleTimeString('fr-FR'); }, 1000);
const vibrate = () => { try { navigator.vibrate?.(8); } catch { } };

const ICON = {
  rune: '<path d="M7 3v18M7 3l10 6.5L7 16l10.5 5"/>', sowilo: '<path d="M17 3 8 11.5l8 1L7 21"/>', berkano: '<path d="M7 3v18M7 3l9 4.5L7 12l9 4.5L7 21"/>', dagaz: '<path d="M5 4v16L19 4v16z"/>', ansuz: '<path d="M8 3v18M8 3l9 5.5M8 9.5l9 5.5"/>', othala: '<path d="M12 3l6 6-6 6-6-6zM12 15l-6 6M12 15l6 6"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  today: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  inbox: '<path d="M4 13l2.2-7.4A1.5 1.5 0 0 1 7.6 4.5h8.8a1.5 1.5 0 0 1 1.4 1.1L20 13v5.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"/><path d="M4 13h4.5l1.5 2.5h4l1.5-2.5H20"/>',
  proj: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r=".6"/>',
  task: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8.5 12.2 2.4 2.4 4.8-5"/>',
  notes: '<path d="M6 3.5h9l3 3V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20z"/><path d="M9 10h6M9 13.5h6M9 17h3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  set: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  journal: '<path d="M6 4h11a1 1 0 0 1 1 1v15H7a1 1 0 0 1-1-1z"/><path d="M6 17h12M10 8h5"/>',
  net: '<circle cx="6" cy="7" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="17.5" r="2.5"/><path d="M7.2 8.7 10.6 15.4M16.9 7.7 13.3 15.3M8 6.8l8-.6"/>',
  review: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4.5h-4.5"/>',
  chat: '<path d="M5 5.5h14a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1h-7l-4.5 3.5V17H5a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1z"/><path d="M9 11.2h.01M12 11.2h.01M15 11.2h.01"/>',
  home: '<path d="M4 11 12 4l8 7"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>',
  palette: '<path d="M12 4a8 8 0 1 0 0 16c1.2 0 1.8-.8 1.8-1.7 0-1.3-1-1.5-1-2.6 0-.9.7-1.5 1.7-1.5H16a4 4 0 0 0 4-4C20 6.9 16.4 4 12 4z"/><circle cx="8" cy="11" r=".8"/><circle cx="11" cy="7.8" r=".8"/><circle cx="15" cy="8.5" r=".8"/>',
  brush: '<path d="M20 4 11 13"/><path d="M9.5 12.5c-2.2 0-3.5 1.6-3.5 3.5 0 1.1-.6 2-2 2.5 3.5 1.5 8 .5 8-4a2 2 0 0 0-2.5-2z"/>',
  globe: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.3 3.5 5 3.5 8s-1 5.7-3.5 8c-2.5-2.3-3.5-5-3.5-8S9.5 6.3 12 4z"/>',
  puzzle: '<path d="M10 5a2 2 0 1 1 4 0v1h3.5a.5.5 0 0 1 .5.5V10h-1a2 2 0 1 0 0 4h1v3.5a.5.5 0 0 1-.5.5H14v-1a2 2 0 1 0-4 0v1H6.5a.5.5 0 0 1-.5-.5V14h1a2 2 0 1 0 0-4H6V6.5a.5.5 0 0 1 .5-.5H10z"/>',
  tool: '<path d="M14.5 6a4 4 0 0 0 4.7 5.2l-7.8 7.8a2 2 0 0 1-2.8-2.8l7.8-7.8A4 4 0 0 0 14.5 6z"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  tag: '<path d="M4 12V5a1 1 0 0 1 1-1h7l8 8-8 8z"/><circle cx="8.5" cy="8.5" r="1"/>',
  camera: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.2"/>',
  points: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>', suite: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>', jouer: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>', tri: '<path d="M7 5v14m0 0-3-3m3 3 3-3M13 7h7M13 12h5M13 17h3"/>', liste: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  coll: '<path d="M5 4.5h4v15H5zM10 4.5h4v15h-4z"/><path d="m15.2 6 3.8-.9 3 13.6-3.8.9z"/>',
  help: '<circle cx="12" cy="12" r="8"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7"/><path d="M12 16.5h.01"/>',
};
const ico = (n, size) => `<svg class="i" viewBox="0 0 24 24"${size ? ` style="width:${size}px;height:${size}px"` : ''} aria-hidden="true">${ICON[n]}</svg>`;

/* ---------- Réglages (sur cet appareil) ---------- */
const cfg = Object.assign({ owner: 'AdrienFeuilloy', repo: 'donnees-privees', branch: 'main', token: '', root: 'Cerveau', theme: 'auto' }, read('config', {}) || {});
// Connexion propre à Cerveau : rien n'est lu ni écrit dans le stockage des autres applis du même domaine.
const saveCfg = () => write('config', cfg);
const ghReady = () => !!(cfg.owner && cfg.repo && cfg.token);
/* Accès retiré (jeton refusé, ou login changé depuis un autre appareil) : on efface de cet appareil
   le jeton, les clés et les notes déjà sur GitHub. Les notes pas encore envoyées sont mises de côté, invisibles,
   et reviennent (puis partent sur GitHub) à la prochaine connexion. */
let freshLogin = false; // jeton venant d'être déchiffré au login : s'il est refusé, on ne recharge pas (sinon boucle)
function lockOut(why) {
  write('gardees', { ...read('gardees', {}), ...Object.fromEntries(Object.entries(notes).filter(([, n]) => n.dirty)) }); notes = {};
  Object.assign(meta, { head: null, tree: null, treeSha: null, files: {} }); persist();
  for (const k of ['token', 'calKey', 'aiKey', 'acces']) delete cfg[k]; saveCfg();
  try { for (const k of ['chat', 'ext', 'chrono']) localStorage.removeItem(P + k); sessionStorage.clear(); sessionStorage.setItem(P + 'out', why); } catch { }
  idbDo('media', 'readwrite', o => o.clear()).catch(() => { }).finally(() => location.replace(location.pathname)); // photos en cache ; celles à envoyer restent dans « pending »
}
function applyTheme() {
  const dark = cfg.theme === 'dark' || (cfg.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('meta[name=theme-color]')?.setAttribute('content', dark ? '#0c1210' : '#f1eee6');
}
applyTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

/* ---------- Organisation PARA ---------- */
const KINDS = [
  { id: 'boite', dir: '0-Boite', label: 'Boîte de réception', short: 'Boîte', n: '0' },
  { id: 'projet', dir: '1-Projets', label: 'Projets', short: 'Projets', n: '1' },
  { id: 'domaine', dir: '2-Domaines', label: 'Domaines', short: 'Domaines', n: '2' },
  { id: 'ressource', dir: '3-Ressources', label: 'Ressources', short: 'Ressources', n: '3' },
  { id: 'archive', dir: '4-Archives', label: 'Archives', short: 'Archives', n: '4' },
  { id: 'journal', dir: 'Journal', label: 'Journal', short: 'Journal', n: 'J' },
  { id: 'fil', dir: 'Fils', label: 'Fils de discussion', short: 'Fil', n: 'F', hidden: true },
];
const KIND = id => KINDS.find(k => k.id === id);
const SPHERES = [{ id: 'Perso', v: '--perso' }, { id: 'Salarié', v: '--salarie' }, { id: 'PhantStudio', v: '--phant' }];
const sc = s => { const x = SPHERES.find(y => y.id === s); return x ? `var(${x.v})` : 'var(--mut)'; };
const STATUTS = [['actif', 'En cours'], ['en pause', 'En pause'], ['terminé', 'Terminés']];
const TIPS = '3-Ressources/Astuces', isTip = x => x.path.startsWith(R() + TIPS + '/'); // Trucs et astuces : un sous-dossier des ressources
const tagsOf = x => [].concat(x.fm.tags || []).map(t => String(t).replace(/^#/, '').trim()).filter(Boolean);
const PROJ_BODY = '## Objectif\n\n\n## Tâches\n- [ ] \n\n## Notes\n';
const TASK = /^(\s*)[-*+] \[([ xX])\] ?(.*)$/;

/* ---------- Chemins ---------- */
const R = () => cfg.root ? cfg.root.replace(/^\/+|\/+$/g, '') + '/' : '';
const isNotePath = p => p.endsWith('.md') && p.startsWith(R()) && !/(^|\/)\./.test(p) && p !== 'README.md';
const segs = p => p.slice(R().length).split('/');
const kindOf = p => { const s = segs(p); return s.length > 1 ? (KINDS.find(k => k.dir === s[0])?.id || 'autre') : 'autre'; };
const subOf = p => segs(p).slice(1, -1).join(' / ');
const titleOf = p => p.split('/').pop().replace(/\.md$/i, '');
const folderOf = p => p.split('/').slice(0, -1).join('/');
const dirOf = kind => R() + KIND(kind).dir;
const JDIR = () => R() + '3-Ressources/Journal'; // le Journal est un dossier des Ressources
const isJ = p => p.startsWith(JDIR() + '/');
function uniquePath(dir, title, except) {
  title = cleanTitle(title) || 'Sans titre';
  let p = `${dir}/${title}.md`, i = 2;
  while (notes[p] && p !== except) p = `${dir}/${title} (${i++}).md`;
  return p;
}
function firstLine(text) {
  const l = String(text || '').split('\n').map(x => x.replace(TASK, '$3').replace(/^#+\s*/, '').trim()).find(Boolean) || '';
  const p = plain(l).replace(/https?:\/\/(www\.)?/, '');
  return p.length > 60 ? p.slice(0, 60).replace(/\s+\S*$/, '') + '…' : p;
}

/* ---------- En-tête YAML (compatible Obsidian) ---------- */
const unq = s => /^"(.*)"$/.test(s) ? (() => { try { return JSON.parse(s); } catch { return s.slice(1, -1); } })() : /^'(.*)'$/.test(s) ? s.slice(1, -1) : s;
function parse(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text);
  if (!m) return { fm: {}, order: [], body: text.replace(/^(\r?\n)+/, '') };
  const fm = {}, order = []; let last = null;
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([\p{L}\p{N}_-]+):\s*(.*)$/u.exec(line);
    if (kv) { last = kv[1]; order.push(last); const v = kv[2].trim(); fm[last] = /^\[.*\]$/.test(v) ? v.slice(1, -1).split(',').map(s => unq(s.trim())).filter(Boolean) : unq(v); continue; }
    const li = /^\s*-\s+(.*)$/.exec(line);
    if (li && last) { if (!Array.isArray(fm[last])) fm[last] = fm[last] ? [fm[last]] : []; fm[last].push(unq(li[1].trim())); }
  }
  return { fm, order, body: text.slice(m[0].length).replace(/^(\r?\n)+/, '') };
}
function build(fm, body, order = []) {
  const keys = [...new Set([...order, ...Object.keys(fm)])].filter(k => { const v = fm[k]; return v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length); });
  const q = s => { s = String(s); return /^[\p{L}\p{N} ._+()-]*$/u.test(s) && !/^\s|\s$/.test(s) && !/^(true|false|null|yes|no|~)$/i.test(s) ? s : JSON.stringify(s); };
  const fmt = v => Array.isArray(v) ? '[' + v.map(q).join(', ') + ']' : isISO(v) ? v : q(v);
  body = String(body || '').replace(/^(\r?\n)+/, '');
  return keys.length ? `---\n${keys.map(k => `${k}: ${fmt(fm[k])}`).join('\n')}\n---\n\n${body}` : body;
}

/* ==========================================================
   Stockage local + synchro GitHub (API Git)
   notes : { chemin: { text, sha (version GitHub connue), dirty, v, at } }
   ========================================================== */
let notes = read('notes', {}) || {};
const meta = Object.assign({ head: null, tree: null, treeSha: null, last: 0, dirty: false, deleted: {}, seeded: false, files: {}, media: [] }, read('sync', {}) || {});
function persist() {
  meta.dirty = Object.values(notes).some(n => n.dirty) || Object.keys(meta.deleted).length > 0 || meta.media.length > 0;
  write('notes', notes); write('sync', meta);
}
function createNote(p, text) {
  const prev = meta.deleted[p]; delete meta.deleted[p];
  notes[p] = { text, sha: prev || null, dirty: true, v: 1, at: now() };
  persist(); schedule(); suivreLiens(p, '', text); return p;
}
function saveNote(p, text) {
  const n = notes[p]; if (!n) return createNote(p, text);
  if (n.text === text) return p;
  const avant = n.text; n.text = text; n.dirty = true; n.v = (n.v || 0) + 1; n.at = now();
  persist(); schedule(); suivreLiens(p, avant, text); return p;
}
function deleteNote(p) {
  const n = notes[p]; if (!n) return;
  if (n.sha) meta.deleted[p] = n.sha;
  delete notes[p]; persist(); schedule();
}
function moveNote(from, to) {
  if (from === to || !notes[from]) return from;
  const text = notes[from].text;
  deleteNote(from); createNote(to, text);
  [cur, ...pile].forEach(c => { if (c?.path === from) c.path = to; });
  const id = i => i === 'n:' + from ? 'n:' + to : i === 'p:' + from ? 'p:' + to : i, cles = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [id(k), v]));
  UI.bento = cles(UI.bento); UI.cache = cles(UI.cache); UI.pins = (UI.pins || []).map(p => p === from ? to : p); UI.ord = Object.fromEntries(Object.entries(UI.ord || {}).map(([d, l]) => [d, l.map(id)])); saveUI();
  if (titleOf(from) !== titleOf(to)) relink(titleOf(from), titleOf(to));
  return to;
}
// Un renommage met à jour les [[liens]] des autres notes (comme Obsidian)
function relink(a, b) {
  const re = new RegExp('\\[\\[' + escRe(a) + '(?=\\]\\]|\\||#)', 'g');
  for (const [p, n] of Object.entries(notes)) { if (re.test(n.text)) { re.lastIndex = 0; saveNote(p, n.text.replace(re, '[[' + b)); } re.lastIndex = 0; }
}
function setFm(p, patch) {
  const n = notes[p]; if (!n) return;
  const { fm, order, body } = parse(n.text);
  saveNote(p, build({ ...fm, ...patch }, body, order));
}

/* ---------- API GitHub ---------- */
const API = () => `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;
async function gh(path, opt = {}) {
  const r = await fetch(API() + path, { method: opt.method || 'GET', body: opt.body ? JSON.stringify(opt.body) : undefined, cache: 'no-store', signal: AbortSignal.timeout(opt.body ? 12e4 : 6e4),
    headers: { Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } }).catch(e => { e.reseau = true; throw e; }); // distingue une coupure réseau d'une erreur de l'appli
  if (!r.ok) {
    let m = ''; try { m = (await r.json()).message || ''; } catch { }
    const e = new Error(({ 401: 'Jeton invalide ou expiré', 403: 'Accès refusé par GitHub', 404: 'Dépôt ou branche introuvable', 409: 'Le dépôt est vide' }[r.status] || 'Erreur GitHub ' + r.status) + (m ? ' (' + m + ')' : ''));
    e.status = r.status; throw e;
  }
  return r.status === 204 ? null : r.json();
}
const b64d = s => { const bin = atob(String(s).replace(/\s/g, '')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); };
async function blobSha(text) {
  const enc = new TextEncoder(), body = enc.encode(text), head = enc.encode(`blob ${body.length}\0`);
  const all = new Uint8Array(head.length + body.length); all.set(head); all.set(body, head.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1', all))].map(b => b.toString(16).padStart(2, '0')).join('');
}
/* ---------- Images : rangées dans <dossier>/Fichiers/, insérées dans les notes avec ![[nom.jpg]] (comme Obsidian) ---------- */
const isImgName = n => /\.(jpe?g|png|gif|webp|heic|avif)$/i.test(n);
const isMedia = p => p.startsWith(R() + 'Fichiers/') && !p.endsWith('.md');
const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', heic: 'image/heic', avif: 'image/avif', pdf: 'application/pdf', txt: 'text/plain', csv: 'text/csv' };
function idb() {
  return new Promise((res, rej) => { const r = indexedDB.open('cerveau', 1); r.onupgradeneeded = () => { for (const s of ['share', 'media', 'pending']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
const idbDo = (s, mode, f) => idb().then(d => new Promise((res, rej) => { const q = f(d.transaction(s, mode).objectStore(s)); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }));
const idbGet = (s, k) => idbDo(s, 'readonly', o => o.get(k)).catch(() => null);
const idbPut = (s, k, v) => idbDo(s, 'readwrite', o => o.put(v, k));
const idbDel = (s, k) => idbDo(s, 'readwrite', o => o.delete(k)).catch(() => { });
const blobToB64 = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(String(f.result).split(',')[1]); f.readAsDataURL(b); });
// Photo réduite (1600 px, JPEG) avant l'envoi : le dépôt reste léger
async function shrink(file) {
  const ext0 = ((file.name || '').split('.').pop() || (file.type || '').split('/')[1] || 'jpg').toLowerCase().replace('jpeg', 'jpg');
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .82));
    return b && (b.size < file.size || !/^(jpg|png|webp)$/.test(ext0)) ? { blob: b, ext: 'jpg' } : { blob: file, ext: ext0 };
  } catch { return { blob: file, ext: ext0 }; }
}
const MAXF = 10 * 1024 * 1024; // shortcut: 10 Mo par fichier (le dépôt grossit à chaque envoi), à revoir si besoin
// Image réduite ou fichier tel quel ; null si trop gros
async function prep(f) {
  if (isImgName(f.name || '') || /^image\//.test(f.type)) { const r = await shrink(f); return { ...r, url: URL.createObjectURL(r.blob) }; }
  if (f.size > MAXF) { toast(`« ${f.name} » dépasse 10 Mo`); return null; }
  const ext = ((f.name || '').split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'bin';
  return { blob: f, ext: ext === 'md' ? 'txt' : ext, label: f.name || 'fichier' };
}
// Zone où l'on peut déposer ou coller des fichiers
function dropZone(el, onFiles) {
  const has = e => [...(e.dataTransfer?.types || [])].includes('Files');
  el.addEventListener('dragover', e => { if (has(e)) { e.preventDefault(); el.classList.add('dropping'); } });
  el.addEventListener('dragleave', e => { if (e.target === el) el.classList.remove('dropping'); });
  el.addEventListener('drop', e => { if (!has(e)) return; e.preventDefault(); el.classList.remove('dropping'); onFiles([...e.dataTransfer.files]); });
  el.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length) { e.preventDefault(); onFiles(f); } });
}
function pickFiles(onFiles) { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.onchange = () => onFiles([...i.files]); i.click(); }
const thumb = (m, k) => `<span class="th">${m.url ? `<img src="${m.url}" alt="">` : `<span class="fl">📎<small>${esc(m.label)}</small></span>`}<button type="button" data-rm="${k}" aria-label="Retirer">×</button></span>`;
async function addMedia(blob, ext, n = 1, label) {
  const d = new Date(), st = label ? label.replace(/\.[^.]*$/, '').replace(/[^\w\-À-ÿ]+/g, '-').slice(0, 60) || 'fichier' : `${today()}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}`;
  let name = label ? `${st}.${ext}` : `${st}-${n}.${ext}`, i = n; while (meta.files[`${R()}Fichiers/${name}`] || meta.media.includes(`${R()}Fichiers/${name}`)) name = `${st}-${++i}.${ext}`;
  const path = `${R()}Fichiers/${name}`;
  await idbPut('media', path, blob); await idbPut('pending', path, blob);
  meta.media.push(path); persist();
  return name;
}
const urls = new Map();
async function mediaURL(name) {
  if (urls.has(name)) return urls.get(name);
  const path = [...meta.media, ...Object.keys(meta.files)].find(p => p.split('/').pop() === name);
  if (!path) return null;
  let blob = await idbGet('media', path);
  if (!blob && meta.files[path] && ghReady()) {
    const j = await gh(`/git/blobs/${meta.files[path]}`), bin = atob(j.content.replace(/\s/g, '')), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    blob = new Blob([u], { type: MIME[path.split('.').pop().toLowerCase()] || 'application/octet-stream' });
    idbPut('media', path, blob).catch(() => { });
  }
  if (!blob) return null;
  const url = URL.createObjectURL(blob); urls.set(name, url); return url;
}
function hydrate(root) {
  if (!root) return;
  $$('img[data-att]:not([src])', root).forEach(async im => {
    try { const u = await mediaURL(unesc(im.dataset.att)); if (u) { im.src = u; im.onclick = () => window.open(u, '_blank'); } else im.replaceWith(Object.assign(document.createElement('span'), { className: 'att-miss', textContent: '📷 ' + im.dataset.att })); }
    catch { }
  });
  $$('a[data-file]', root).forEach(a => a.onclick = async e => {
    e.preventDefault(); const n = unesc(a.dataset.file);
    try { const u = await mediaURL(n); if (!u) return toast('Fichier introuvable (pas encore synchronisé ?)'); const l = document.createElement('a'); l.href = u; l.download = n; l.click(); } catch { toast('Pas de réseau'); }
  });
}

/* ---------- Ce que les autres applis rangent dans le même dépôt : lu, jamais modifié ----------
   JSON_VIOLETTE.json : menu de la semaine · data.json : projets PhantStudio · JSON_AGENDA.json : agenda (titres chiffrés)
   Seul le strict nécessaire est gardé sur l'appareil (pas d'adresses, pas de montants). */
const EXT_V = 3; // à augmenter quand slimExt garde autre chose
const EXT_FILES = ['JSON_VIOLETTE.json', 'data.json', 'JSON_AGENDA.json'];
const VIOLETTE_URL = 'https://adrienfeuilloy.github.io/gestion-hub/violette.html', PHANT_URL = 'https://adrienfeuilloy.github.io/phant-suivi/ancien.html';
const HUB = 'https://adrienfeuilloy.github.io/gestion-hub/';
const APPS = [['Hub Gestion quotidien', 'home', HUB, 'Hub'], ['Accueil Phant', 'brush', 'https://adrienfeuilloy.github.io/phant-suivi/accueil/', 'Accueil'], ['Site PhantStudio', 'globe', 'https://adrienfeuilloy.github.io/site-phantstudio/', 'Site'], ['Ponctuel', 'puzzle', 'https://adrienfeuilloy.github.io/ponctuel/', 'Ponctuel']];
let ext = read('ext', {}) || {};
function slimExt(f, d) {
  if (f === 'JSON_VIOLETTE.json') return { plans: d.weeklyMealPlans || {}, meals: d.settings?.meals || {} };
  if (f === 'data.json') { const fictif = new Set((d.projects || []).filter(p => p.fictif).map(p => p.id)); return { // projets d'entraînement du suivi : hors compteurs
    clients: (d.clients || []).filter(c => !c.fictif).map(c => ({ id: c.id, n: [c.firstname, c.lastname].filter(Boolean).join(' '), co: c.company || '' })),
    projects: (d.projects || []).filter(p => !p.fictif).map(p => ({ id: p.id, name: p.name, clientId: p.clientId, status: p.status || '', deadline: p.deadline || '', depuis: (p.statusChangedAt || p.createdAt || '').slice(0, 10), paye: !!p.balancePaidAt, tot: (d.sessions || []).reduce((a, x) => a + (x.projectId === p.id ? x.durationSeconds || 0 : 0), 0) })),
    sessions: (d.sessions || []).filter(x => x.date >= addDays(today(), -40) && !fictif.has(x.projectId)).map(x => ({ p: x.projectId, d: x.date, s: x.durationSeconds || 0 })),
  }; }
  if (f === 'JSON_AGENDA.json') return { salt: d.salt, iter: d.iter, events: d.events || [], at: d.updatedAt || '' };
  return null;
}
async function pullExt(shas) {
  let changed = false;
  for (const f of EXT_FILES) {
    const sha = shas[f];
    if (!sha) { if (ext[f]) { delete ext[f]; changed = true; } continue; }
    if (ext[f]?.sha === sha && ext[f].v === EXT_V) continue;
    try { const j = await gh(`/git/blobs/${sha}`); ext[f] = { sha, v: EXT_V, d: slimExt(f, JSON.parse(b64d(j.content))) }; changed = true; if (f === 'JSON_AGENDA.json') calPlain = {}; }
    catch (e) { console.warn('lecture', f, e); }
  }
  if (changed) write('ext', ext);
}

async function remoteTree(commitSha) {
  const c = await gh(`/git/commits/${commitSha}`);
  const t = await gh(`/git/trees/${c.tree.sha}?recursive=1`);
  const map = {}, files = {}, ext = {};
  for (const e of t.tree || []) if (e.type === 'blob') { if (isNotePath(e.path)) map[e.path] = e.sha; else if (isMedia(e.path)) files[e.path] = e.sha; else if (EXT_FILES.includes(e.path)) ext[e.path] = e.sha; }
  return { map, files, ext, treeSha: c.tree.sha };
}
async function fetchBlobs(list) {
  const out = {}; let i = 0;
  const worker = async () => { while (i < list.length) { const [p, sha] = list[i++]; const j = await gh(`/git/blobs/${sha}`); out[p] = j.encoding === 'base64' ? b64d(j.content) : j.content; } };
  await Promise.all(Array.from({ length: Math.min(6, list.length) }, worker));
  return out;
}
// Dépôt tout neuf (sans aucun commit) : on y dépose un premier fichier pour pouvoir utiliser l'API Git
async function initEmptyRepo() {
  const content = btoa(unescape(encodeURIComponent('# Cerveau\n\nMes notes (méthode PARA). Dépôt privé.\n')));
  await gh('/contents/README.md', { method: 'PUT', body: { message: 'Cerveau : création du dépôt', content, branch: cfg.branch } });
}
let conflicts = [];
const recues = new Set(); // notes changées par la dernière synchro (l'écran ouvert doit les relire)
// Fusion ligne à ligne de deux versions d'une note à partir de leur ancêtre commun : null si une même ligne a changé des deux côtés
function merge3(base, mine, theirs) {
  const hunks = (a, b) => { // ce qui a changé de a vers b : { s, e } lignes remplacées dans a, l lignes de b
    const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = []; let i = 0, j = 0, h = null;
    const flush = () => { if (h) out.push(h); h = null; };
    while (i < n || j < m) {
      if (i < n && j < m && a[i] === b[j]) { flush(); i++; j++; }
      else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) { h = h || { s: i, e: i, l: [] }; h.l.push(b[j++]); }
      else { h = h || { s: i, e: i, l: [] }; h.e = ++i; }
    }
    flush(); return out;
  };
  const B = base.split('\n'), A = hunks(B, mine.split('\n')), T = hunks(B, theirs.split('\n')), all = [...A];
  for (const t of T) {
    const same = A.find(a => a.s === t.s && a.e === t.e && a.l.join('\n') === t.l.join('\n'));
    if (same) continue;
    if (A.some(a => (a.s < t.e && t.s < a.e) || (a.s === t.s && (a.s === a.e || t.s === t.e)))) return null;
    all.push(t);
  }
  all.sort((x, y) => x.s - y.s || (x.e - x.s) - (y.e - y.s));
  const out = []; let k = 0;
  for (const h of all) { out.push(...B.slice(k, h.s), ...h.l); k = h.e; }
  return out.concat(B.slice(k)).join('\n');
}
const garderCopie = (p, t) => createNote(uniquePath(folderOf(p), `${titleOf(p)} (autre appareil ${frDate(today(), { day: 'numeric', month: 'short' })})`), t);
async function pull(remote) {
  const need = [];
  for (const [p, sha] of Object.entries(remote)) {
    const n = notes[p];
    if (!n) { if (meta.deleted[p] === sha) continue; delete meta.deleted[p]; need.push(p); continue; }
    if (n.sha !== sha) need.push(p);
  }
  const texts = need.length ? await fetchBlobs(need.map(p => [p, remote[p]])) : {};
  for (const p of need) {
    const t = texts[p], sha = remote[p], n = notes[p];
    if (!n) { notes[p] = { text: t, sha, dirty: false, v: 0, at: 0 }; continue; }
    if (!n.dirty) { n.text = t; n.sha = sha; recues.add(p); continue; }
    if (n.text === t) { n.sha = sha; n.dirty = false; continue; }
    // Modifiée des deux côtés : on fusionne si les changements ne touchent pas les mêmes lignes
    if (n.sha) try {
      const j = await gh(`/git/blobs/${n.sha}`), m = merge3(j.encoding === 'base64' ? b64d(j.content) : j.content, n.text, t);
      if (m !== null) { n.text = m; n.sha = sha; n.v++; n.at = now(); recues.add(p); continue; }
    } catch (e) { /* ancienne version introuvable : on garde les deux versions */ }
    // Sinon on garde les deux versions, rien n'est perdu
    n.sha = sha; garderCopie(p, t);
    conflicts.push(titleOf(p));
  }
  for (const p of Object.keys(notes)) if (!(p in remote)) { const n = notes[p]; if (n.sha && !n.dirty) delete notes[p]; else if (n.sha) n.sha = null; }
  for (const p of Object.keys(meta.deleted)) if (!(p in remote)) delete meta.deleted[p];
}
let busy = false, again = false, essais = 0, timer = null, sstate = 'local', serr = '';
function paint(s, err = '') {
  sstate = s; serr = err;
  const txt = { local: 'Sur cet appareil', pending: 'En attente', busy: 'Synchro…', ok: 'À jour', err: 'Erreur' }[s];
  $$('[data-sync]').forEach(el => { el.className = 'sync ' + s; el.title = err || txt + (meta.last ? ' · ' + new Date(meta.last).toLocaleString('fr-FR') : ''); });
  $$('[data-synct]').forEach(el => el.textContent = err ? (err === 'Hors ligne' ? err : 'Erreur de synchro') : txt);
}
function schedule(ms = 1500) { clearTimeout(timer); if (!ghReady()) return paint('local'); paint('pending'); timer = setTimeout(sync, ms); }
async function sync() {
  if (!ghReady()) return paint('local');
  if (busy) { again = true; return; }
  let perdu = false; // photo en attente illisible sur cet appareil : on réessaie à la prochaine synchro, pas en boucle
  busy = true; paint('busy'); conflicts = [];
  try {
    const branch = encodeURIComponent(cfg.branch);
    for (let attempt = 0; attempt < 4; attempt++) {
      let ref;
      try { ref = await gh(`/git/ref/heads/${branch}`); }
      catch (e) { if ((e.status === 409 || e.status === 404) && attempt === 0 && !meta.head) { await initEmptyRepo(); continue; } throw e; }
      const head = ref.object.sha;
      let remote, treeSha;
      if (head === meta.head && meta.tree && meta.treeSha) { remote = { ...meta.tree }; treeSha = meta.treeSha; }
      else { let files, extShas; ({ map: remote, files, ext: extShas, treeSha } = await remoteTree(head)); meta.files = files; await pullExt(extShas); }
      await pull(remote);
      if (!meta.seeded) { if (!Object.keys(remote).length && !Object.keys(notes).some(isNotePath)) seed(); meta.seeded = true; }
      const ch = [];
      for (const [p, n] of Object.entries(notes)) if (n.dirty && isNotePath(p)) ch.push({ path: p, text: n.text, v: n.v });
      for (const p of Object.keys(meta.deleted)) if (p in remote) ch.push({ path: p, del: true });
      for (const p of meta.media) { const blob = await idbGet('pending', p); if (!blob) { perdu = true; continue; } const r = await gh('/git/blobs', { method: 'POST', body: { content: await blobToB64(blob), encoding: 'base64' } }); ch.push({ path: p, sha: r.sha, media: true }); }
      if (!ch.length) { meta.head = head; meta.tree = remote; meta.treeSha = treeSha; break; }
      const tree = await gh('/git/trees', { method: 'POST', body: { base_tree: treeSha, tree: ch.map(c => c.del ? { path: c.path, mode: '100644', type: 'blob', sha: null } : c.media ? { path: c.path, mode: '100644', type: 'blob', sha: c.sha } : { path: c.path, mode: '100644', type: 'blob', content: c.text }) } });
      const nc = await gh('/git/commits', { method: 'POST', body: { message: `Cerveau : ${plural(ch.filter(c => !c.media).length, 'note')}${ch.some(c => c.media) ? ` + ${plural(ch.filter(c => c.media).length, 'image')}` : ''} (${new Date().toLocaleString('fr-FR')})`, tree: tree.sha, parents: [head] } });
      try { await gh(`/git/refs/heads/${branch}`, { method: 'PATCH', body: { sha: nc.sha, force: false } }); }
      catch (e) { if ([409, 422].includes(e.status) && attempt < 3) continue; throw e; } // un autre appareil a écrit entre-temps : on recommence
      for (const c of ch) {
        if (c.del) { delete remote[c.path]; delete meta.deleted[c.path]; continue; }
        if (c.media) { meta.files[c.path] = c.sha; meta.media = meta.media.filter(x => x !== c.path); await idbDel('pending', c.path); continue; }
        const sha = await blobSha(c.text); remote[c.path] = sha;
        const n = notes[c.path]; if (n) { n.sha = sha; if (n.v === c.v) n.dirty = false; }
      }
      meta.head = nc.sha; meta.tree = remote; meta.treeSha = tree.sha;
      break;
    }
    meta.last = now(); essais = 0; persist(); freshLogin = false;
    paint(meta.dirty ? 'pending' : 'ok');
    if (meta.dirty && (!perdu || Object.values(notes).some(n => n.dirty))) again = true;
    if (conflicts.length) toast(`« ${conflicts[0]} » a changé sur deux appareils : les deux versions sont gardées.`);
    render(); relire(); viderPhq();
  } catch (e) {
    if (e.status === 401 && freshLogin) { freshLogin = false; cfg.token = ''; saveCfg(); paint('err', e.message); toast('Le jeton enregistré dans ton login a été supprimé sur GitHub : colle un nouveau jeton ici, Enregistrer, puis « Activer le login ».'); return settings(); }
    if (e.status === 401) return lockOut('Jeton GitHub refusé (supprimé ou expiré) : reconnecte-toi.'); console.error(e); persist();
    // Réseau pas encore réveillé au retour dans l'appli : on réessaie seul (3 s, 10 s, 30 s, puis chaque minute) et on ne prévient qu'au troisième échec
    if (e.reseau || e.name === 'TimeoutError') { clearTimeout(timer); timer = setTimeout(() => document.visibilityState === 'visible' && sync(), [3e3, 1e4, 3e4][essais] || 6e4); essais++; paint(essais < 3 ? 'pending' : 'err', essais < 3 ? '' : 'Hors ligne'); if (essais === 3) toast('Hors ligne : tes notes sont gardées et partiront au retour du réseau.'); }
    else { paint('err', e.message); toast('Synchro : ' + e.message); }
    render(); }
  finally { busy = false; if (again) { again = false; schedule(400); } }
}
addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(); else if (meta.dirty) { clearTimeout(timer); sync(); } });
addEventListener('beforeunload', e => { if (meta.dirty && ghReady()) { e.preventDefault(); e.returnValue = ''; } });
addEventListener('online', () => { sync(); viderPhq(); });

/* ---------- Structure de départ (une seule fois, si le dépôt n'a encore aucune note) ---------- */
function seed() {
  const d = today(), N = (p, t) => { notes[R() + p] = { text: t, sha: null, dirty: true, v: 1, at: now() }; };
  N('LISEZ-MOI.md', `# Mon second cerveau

Tout ce qui me passe par la tête atterrit ici, puis je le range selon la méthode **PARA** :

- **0-Boite** : la boîte de réception. On capture vite, sans réfléchir, et on trie plus tard.
- **1-Projets** : ce qui a un objectif et une fin (« Refaire le site », « Préparer les impôts »).
- **2-Domaines** : ce qui dure, sans date de fin : [[Perso]], [[Salarié]] et [[PhantStudio]].
- **3-Ressources** : ce que je veux garder pour plus tard (idées, tutos, références).
- **4-Archives** : les projets finis et ce qui ne sert plus, sans rien jeter.
- **Journal** : une note par jour, quand j'en ai envie.

## Les gestes
1. **Capturer** : le bouton ＋, ou « Partager → Cerveau » depuis n'importe quelle appli du téléphone.
2. **Trier** la boîte tous les jours ou deux.
3. **Agir** : « Aujourd'hui » montre ce qui est dû, tous domaines confondus.
4. **Revoir** chaque semaine : boîte vide, une prochaine tâche par projet, projets finis archivés.

## Écrire
- \`- [ ] Appeler le garage 📅 ${addDays(d, 5)}\` crée une tâche avec une échéance ;
- \`[[Nom d'une note]]\` crée un lien vers une autre note ;
- \`#idée\` ajoute une étiquette.

Ces fichiers s'ouvrent aussi tels quels dans Obsidian.
`);
  N('0-Boite/Bienvenue.md', build({ cree: d }, `Voici ta boîte de réception : tout ce que tu captures arrive ici, sans avoir à réfléchir où le ranger.

Touche « Trier » pour essayer de ranger cette note… ou supprime-la, elle a fait son travail.
`));
  N('1-Projets/Mettre en place mon second cerveau.md', build({ type: 'projet', domaine: 'Perso', statut: 'actif', echeance: addDays(d, 14), cree: d }, `## Objectif
Un seul endroit fiable pour tout ce qui compte, entre vie perso, boulot et [[PhantStudio]].

## Tâches
- [ ] Capturer une idée depuis le téléphone avec « Partager → Cerveau » 📅 ${d}
- [ ] Trier la boîte de réception 📅 ${addDays(d, 1)}
- [ ] Créer un projet pour chaque chantier en cours (perso, boulot, PhantStudio) 📅 ${addDays(d, 3)}
- [ ] Faire la première revue de la semaine 📅 ${addDays(d, 7)}
- [ ] Brancher Obsidian sur le dépôt GitHub (plus tard)

## Notes
`));
  const dom = (name, intro, items) => N(`2-Domaines/${name}.md`, build({ type: 'domaine', domaine: name, cree: d }, `${intro}\n\n## Tâches\n`));
  dom('Perso', 'La vie de famille et la maison : idées, envies, choses à ne pas oublier.', ['Famille', 'Maison', 'Santé', 'Finances', 'Loisirs']);
  dom('Salarié', 'Mon travail de salarié : ce que je dois suivre, les idées à proposer, les choses à ne pas oublier.', ['Missions en cours', 'Réunions et suivis', 'Montée en compétences']);
  dom('PhantStudio', "Mon activité d'illustration et d'identité graphique : clients, site, communication.", ['Clients et devis', 'Site et portfolio', 'Réseaux sociaux', 'Idées de créations']);
  persist();
}

/* ==========================================================
   Lecture des notes
   ========================================================== */
function info(path) {
  const n = notes[path], { fm, order, body } = parse(n.text), kind = kindOf(path);
  const stamp = Math.max(n.at || 0, Date.parse(fm.modifie || fm.cree || '') || 0, (kind === 'journal' || isJ(path)) && isISO(titleOf(path)) ? Date.parse(titleOf(path)) : 0);
  return { path, title: titleOf(path), kind, sub: subOf(path), fm, order, body, parent: kind === 'projet' ? parentDe(fm.parent) : '', dom: SPHERES.some(s => s.id === fm.domaine) ? fm.domaine : '', stamp, ask: fm.assistant === 'à traiter', asked: fm.assistant === 'fait' };
}
function tasksOf(x) {
  const out = [];
  notes[x.path].text.split('\n').forEach((l, i) => {
    const m = TASK.exec(l); if (!m) return;
    const rest = m[3], due = (/📅\s*(\d{4}-\d{2}-\d{2})/u.exec(rest) || [])[1] || '', doneAt = (/✅\s*(\d{4}-\d{2}-\d{2})/u.exec(rest) || [])[1] || '';
    const start = (/🛫\s*(\d{4}-\d{2}-\d{2})/u.exec(rest) || [])[1] || '';
    const rem = (/⏰\s*(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2})/u.exec(rest) || [])[1] || '';
    const text = rest.replace(/⏰\s*\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/gu, '').replace(/[📅✅⏳🛫]\s*\d{4}-\d{2}-\d{2}/gu, '').replace(/🆔\s*[\w-]+/gu, '').replace(/\s+/g, ' ').trim();
    const id = (/🆔\s*([\w-]+)/u.exec(rest) || [])[1] || '', repete = (/🔁\s*(\S+)/u.exec(rest) || [])[1] || '';
    if (text) out.push({ path: x.path, line: i, raw: l, done: m[2] !== ' ', text: text.replace(/🔁\s*\S+/gu, '').replace(/\s+/g, ' ').trim(), due, doneAt, note: x, id, rem, start, repete });
  });
  return out;
}
// Boîte : une note faite seulement de tâches datées ou cochées n'a plus besoin d'être triée (elle vit dans « À faire »)
const aTrier = x => x.ask || x.fm.type === 'liste' || !x.body.trim() || x.body.split('\n').some(l => l.trim() && !TASK.test(l)) || tasksOf(x).some(t => !t.done && !t.due);
function buildIndex() {
  const idx = Object.keys(notes).filter(isNotePath).map(info);
  return {
    idx, // type: liste (courses…) : des cases à cocher, pas des tâches · 🛫 date de début : la tâche reste cachée des listes jusqu'à ce jour-là
    tasks: idx.filter(x => x.kind !== 'archive' && x.fm.type !== 'liste').flatMap(tasksOf).filter(t => !(t.start > today())),
    box: idx.filter(x => x.kind === 'boite' && aTrier(x)).sort((a, b) => b.stamp - a.stamp),
    projs: idx.filter(x => x.kind === 'projet'), doms: idx.filter(x => x.kind === 'domaine'),
    asks: idx.filter(x => x.ask).sort((a, b) => (a.fm.demande || '').localeCompare(b.fm.demande || '')),
  };
}
const byTitle = (a, b) => a.title.localeCompare(b.title, 'fr');
const findByTitle = t => { const k = norm(t), ps = Object.keys(notes).filter(p => isNotePath(p) && norm(titleOf(p)) === k); return ps.find(p => kindOf(p) !== 'archive') || ps[0]; };
const backlinks = x => buildIndex().idx.filter(y => y.path !== x.path && y.kind !== 'fil' && new RegExp('\\[\\[' + escRe(x.title) + '(\\]\\]|\\||#)', 'i').test(notes[y.path].text));
function excerpt(x) {
  const l = x.body.split('\n').map(s => s.trim()).find(s => s && !/^#/.test(s) && !TASK.test(s) && !/^[-*]\s*$/.test(s));
  return l ? plain(l.replace(/^[-*+>]\s+/, '')).slice(0, 120) : '';
}
function toggleLine(path, idx, raw) {
  const n = notes[path]; if (!n) return;
  const L = n.text.split('\n'), i = L[idx] === raw ? idx : L.indexOf(raw);
  if (i < 0) { toast('La note a changé, réessaie'); return; }
  const m = TASK.exec(L[i]); if (!m) return;
  const done = m[2] !== ' ';
  L[i] = done ? L[i].replace(/\[[xX]\]/, '[ ]').replace(/\s*✅\s*\d{4}-\d{2}-\d{2}/u, '') : L[i].replace('[ ]', '[x]').replace(/\s*$/, '') + ' ✅ ' + today();
  if (!done) { const nx = suiteLigne(L[i], today()); if (nx) { L.splice(i + 1, 0, nx); toast('Elle revient : ' + dueLabel((/📅\s*(\d{4}-\d{2}-\d{2})/u.exec(nx) || [])[1])); } } // shortcut: décocher ne retire pas la suivante
  saveNote(path, L.join('\n'));
  const du = (/📅\s*(\d{4}-\d{2}-\d{2})/u.exec(m[3]) || [])[1], ctx = { retard: !done && !!du && du < today(), fini: !done && kindOf(path) === 'projet' && !L.some(l => /^\s*- \[ \]/.test(l)) };
  if (!done) { vibrate(); reagir(plain(m[3]).replace(/[📅✅⏳🛫⏰]\s*\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2})?|🆔\s*[\w-]+|🔁\s*\S+|[🔺⏫🔼🔽⏬]/gu, '').replace(/\s+/g, ' ').trim(), titleOf(path), ctx); }
  return !done;
}
// Ajoute un bloc sous un titre « ## … » d'une note (créé à la fin s'il n'existe pas)
function insertUnder(text, heading, block) {
  const L = text.split('\n'), re = new RegExp('^#{1,6}\\s+' + escRe(heading) + '\\s*$', 'i');
  const h = L.findIndex(l => re.test(l));
  if (h < 0) { while (L.length && !L[L.length - 1].trim()) L.pop(); L.push('', '## ' + heading, block, ''); return L.join('\n'); }
  let e = h + 1; while (e < L.length && !/^#{1,6}\s/.test(L[e])) e++;
  let at = e; while (at > h + 1 && !L[at - 1].trim()) at--;
  if (at > h + 1 && /^\s*[-*+] \[ \]\s*$/.test(L[at - 1])) L[at - 1] = block; // remplace la case vide du modèle
  else L.splice(at, 0, block);
  return L.join('\n');
}
function appendTo(path, { text, task, due }) {
  const n = notes[path]; if (!n) return;
  const lines = text.split('\n').map(s => s.trim()).filter(Boolean);
  let block;
  if (task) { const tl = text.split('\n').filter(l => TASK.test(l.trim()) || (/^\s+\S/.test(l) && lines.some(m => TASK.test(m)))).map(l => /^\s/.test(l) ? l.replace(/\s+$/, '') : l.trim()); block = (tl.length ? tl : [`- [ ] ${lines.join(' — ')}`]).map(l => due && TASK.test(l) && !/📅/u.test(l) ? `${l} 📅 ${due}` : l).join('\n'); }
  else block = lines.length === 1 && !/^[-*+#>]/.test(lines[0]) ? `- ${lines[0]}` : text.trim();
  saveNote(path, insertUnder(n.text, task ? 'Tâches' : 'Notes', block));
}

// Ajout direct sous un titre (ou en fin de note), sans passer par l'édition. Case à cocher si la section en a déjà, ou si elle est vide dans une note de cases.
function quickAdd(path, heading, entry, genre = '') {
  const n = notes[path], t = (entry || '').trim().replace(/[ \t]+$/gm, ''); if (!n || !t) return;
  const L = n.text.split('\n'), re = heading && new RegExp('^#{1,6}\\s+' + escRe(heading) + '\\s*$', 'i');
  const h = re ? L.findIndex(l => re.test(l)) : -1;
  let e = h < 0 ? L.length : h + 1; while (h >= 0 && e < L.length && !/^#{1,6}\s/.test(L[e])) e++;
  const sec = L.slice(h < 0 ? 0 : h + 1, e).filter(l => l.trim()), box = /\ntype:\s*liste\b/.test(n.text.split('\n---')[0]) || sec.some(l => TASK.test(l)) || (!sec.some(l => /^\s*[-*+] /.test(l)) && L.some(l => TASK.test(l))); // liste (courses…) : toujours des cases
  const pre = { case: '- [ ] ', puce: '- ', texte: '', citation: '> ' }[genre] ?? (box ? '- [ ] ' : '- '); // genre choisi, sinon deviné
  const block = t.includes('\n') || /^!\[\[/.test(t) ? t : pre + t; // plusieurs lignes ou fichier : texte tel quel
  if (h >= 0) return saveNote(path, insertUnder(n.text, heading, block));
  while (L.length && !L[L.length - 1].trim()) L.pop();
  L.push(block, ''); saveNote(path, L.join('\n'));
}

/* ---------- Saisie rapide : une ligne, l'appli comprend la date, l'heure et la liste ---------- */
const heureNow = () => new Date().toTimeString().slice(0, 5);
const lu = t => comprendre(t, today(), heureNow());
const quand = c => (c.due ? dueLabel(c.due) : '') + (c.heure ? ` à ${c.heure.replace(':', 'h').replace('h00', 'h')}` : '');
const ligneTache = (l, due = '') => { if (TASK.test(l)) return l; const c = due ? { texte: l, due } : lu(l); return `- [ ] ${c.texte}${c.due ? ' 📅 ' + c.due : ''}${c.repete ? ' 🔁 ' + c.repete : ''}${c.heure ? ` ⏰ ${c.due} ${c.heure}` : ''}`; };
const listes = I => I.idx.filter(x => x.fm.type === 'liste' && x.kind !== 'archive');
// Article déjà connu : décoché au lieu d'être ajouté en double. Sinon rangé dans son rayon, à défaut dans « Divers ».
function ajouterListe(path, A) {
  let t = notes[path]?.text; if (t == null) return;
  for (const a of A) {
    const L = t.split('\n'), i = L.findIndex(l => { const m = TASK.exec(l); return m && norm(plain(m[3])) === norm(a); });
    if (i >= 0) { L[i] = L[i].replace(/\[[xX]\]/, '[ ]').replace(/\s*✅\s*\d{4}-\d{2}-\d{2}/u, ''); t = L.join('\n'); continue; }
    const H = L.map(l => /^#{1,6}\s+(.+?)\s*$/.exec(l)?.[1]).filter(Boolean);
    t = insertUnder(t, rayon(a, H) || 'Divers', '- [ ] ' + a);
  }
  saveNote(path, t); toast(`${plural(A.length, 'article')} dans « ${titleOf(path)} »`);
}
function versListe(texte) { const X = listes(buildIndex()), l = pourListe(texte, X.map(x => x.title)); return l && { x: X.find(x => x.title === l.titre), articles: l.articles }; }
// Donne une date à une tâche sans rouvrir sa fiche
function dater(t, due) {
  const L = notes[t.path]?.text.split('\n') || [], i = L[t.line] === t.raw ? t.line : L.indexOf(t.raw); if (i < 0) return toast('La tâche a changé, réessaie');
  L[i] = L[i].replace(/\s*📅\s*\d{4}-\d{2}-\d{2}/u, '').replace(/(⏰\s*)\d{4}-\d{2}-\d{2}/u, '$1' + due).trimEnd() + ' 📅 ' + due; saveNote(t.path, L.join('\n')); toast(`Prévu ${dueLabel(due)}`);
}
// Tâches sans date : la première de chaque note, la plus ancienne d'abord. « Plus tard » la laisse dormir deux semaines.
const cleDort = t => t.path + '|' + t.text;
function dormante(T) {
  const vu = new Set(), D = UI.dort || {};
  return T.filter(t => { if (vu.has(t.path)) return false; vu.add(t.path); return !t.due && !(t.start > today()) && !(D[cleDort(t)] > today()); }).sort((a, b) => a.note.stamp - b.note.stamp)[0];
}

/* ---------- Affichage Markdown ---------- */
function inline(s) {
  // Images, liens et bouts de code sont mis de côté dès qu'ils sont fabriqués : les règles suivantes ne peuvent plus toucher leurs attributs.
  const keep = [], put = h => `\u0000${keep.push(h) - 1}\u0000`, plain = a => a.replace(/\u0000(\d+)\u0000/g, (m, i) => plain(keep[i]).replace(/<[^>]*>/g, ''));
  let t = esc(s).replace(/\u0000/g, '');
  t = t.replace(/`([^`]+)`/g, (m, c) => put(`<code>${c}</code>`))
    .replace(/\s*🆔\s*[\w-]+/gu, '')
    .replace(/!\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g, (m, a) => put(isImgName(unesc(a)) ? `<img class="att" data-att="${a.trim()}" alt="">` : `<a href="#" class="fchip" data-file="${a.trim()}">📎 ${a.trim()}</a>`))
    .replace(/!\[([^\]]*)\]\(([^)\s\u0000]+)\)/g, (m, alt, u) => { alt = plain(alt); return put(/^https?:/.test(unesc(u)) ? `<a href="#" class="ximg" data-ximg="${u}" data-alt="${alt}">🖼️ ${alt || 'Image web'} · toucher pour l’afficher</a>` : `<img class="att" data-att="${esc((() => { try { return decodeURIComponent(unesc(u)); } catch { return unesc(u); } })().split('/').pop())}" alt="${alt}">`); })
    .replace(/\[\[((?:&#\d+;|[^\]|#])+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g, (m, a, b) => put(`<a href="#" data-wl="${a.trim()}" class="${findByTitle(unesc(a.trim())) ? '' : 'miss'}">${b || a}</a>`))
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s\u0000]+)\)/g, (m, x, u) => put(`<a href="${u}" target="_blank" rel="noopener">${x}</a>`))
    .replace(/(^|[\s(])(https?:\/\/[^\s<)\u0000]+)/g, (m, p, u) => p + put(`<a href="${u}" target="_blank" rel="noopener">${u.length > 46 ? u.slice(0, 44) + '…' : u}</a>`))
    .replace(/⏰\s*(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})/gu, (m, d, h, mi) => `<span class="due rem">⏰ ${d === today() ? '' : frDate(d, { day: 'numeric', month: 'short' }) + ' '}${h}h${mi}</span>`)
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<i>$2</i>')
    .replace(/\|\|([^|]+)\|\|/g, (m, c) => put(`<button type="button" class="spoil" data-s="${c}" aria-label="Masqué, toucher pour afficher">••••</button>`))
    .replace(/==([^=]+)==/g, '<mark class="mark">$1</mark>')
    .replace(/(^|\s)#([\p{L}\p{N}_/-]+)/gu, '$1<span class="tg">#$2</span>')
    .replace(/📅\s*(\d{4}-\d{2}-\d{2})/gu, (m, d) => /✅/u.test(s) ? '' : `<span class="due ${d < today() ? 'late' : /^(demain|aujourd)/.test(dueLabel(d)) ? 'soon' : ''}">→ ${dueLabel(d)}</span>`) // tâche faite : plus de « retard »
    .replace(/✅\s*(\d{4}-\d{2}-\d{2})/gu, (m, d) => `<span class="due">✓ ${frDate(d, { day: 'numeric', month: 'short' })}</span>`);
  const back = x => x.replace(/\u0000(\d+)\u0000/g, (m, i) => back(keep[i]));
  return back(t);
}
// Lien web dans une puce : bouton « ＋ tâche » (un geste), la tâche garde le titre et le lien cliquable
const lienTache = (t, u) => t && u ? `<button type="button" class="l2t" data-l2t="${esc(t)}" data-u="${esc(u)}" aria-label="En faire une tâche">＋ tâche</button>` : '';
const premierLien = s => { const m = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/.exec(s); return m ? lienTache(m[1], m[2]) : ''; };
function lienEnTache(t, u) {
  t = t.replace(/[[\]]/g, '').replace(/\s+/g, ' ').trim();
  const dej = Object.keys(notes).find(p => notes[p].text.includes(`](${u})`) && new RegExp('^\\s*[-*+] \\[ \\] .*\\]\\(' + escRe(u) + '\\)', 'm').test(notes[p].text));
  if (dej) return toast(`Déjà en tâche dans « ${titleOf(dej)} »`);
  const nom = t.length > 70 ? t.slice(0, 69) + '…' : t, p = uniquePath(dirOf('boite'), 'Tâche - ' + nom);
  createNote(p, build({ cree: today() }, `- [ ] [${t}](${u})\n`));
  vibrate(); undoToast('Tâche ajoutée à la Boîte', () => { deleteNote(p); render(); }); render();
}
function md(src, offset = 0) {
  const L = src.split('\n'); let h = '', para = [], list = null, inQ = false, p0 = 0, p1 = 0;
  const fP = () => { if (para.length) { h += `<p data-ln="${p0}-${p1}">${para.map(inline).join('<br>')}</p>`; para = []; } };
  const fL = () => { if (list) { h += `</${list}>`; list = null; } };
  const oL = t => { if (list !== t) { fL(); h += `<${t}>`; list = t; } };
  for (let i = 0; i < L.length; i++) {
    const l = L[i]; let m;
    if (/^\s*```/.test(l)) { fP(); fL(); const c = [], c0 = i; i++; while (i < L.length && !/^\s*```/.test(L[i])) c.push(L[i++]); h += `<pre data-ln="${c0}-${Math.min(i, L.length - 1)}"><code>${esc(c.join('\n'))}</code></pre>`; continue; }
    if ((m = QQ.exec(l))) { fP(); fL(); const a = ANS.exec(L[i + 1] || ''); h += qzHTML(m, a ? a[1] : null, offset + i); inQ = true; if (a) i++; if (!QQ.test(L[i + 1] || '')) { h += qzEnd(); inQ = false; } continue; }
    if ((m = TASK.exec(l))) { fP(); fL(); const done = m[2] !== ' ', ind = Math.min(4, Math.floor(m[1].replace(/\t/g, '  ').length / 2)), id = (/🆔\s*([\w-]+)/u.exec(m[3]) || [])[1], n = id ? threadCount(id) : 0; h += `<div class="task ${done ? 'done' : ''}" style="margin-left:${ind * 22}px"><button class="ck" data-tl="${offset + i}" aria-label="${done ? 'Rouvrir' : 'Cocher'}"></button><span class="tx" data-thr="${offset + i}">${inline(m[3]) || '&nbsp;'}${m[3].trim() ? `<span class="thb${n ? ' on' : ''}">${n ? `🧵 ${n}` : '🧵'}</span>` : ''}</span></div>`; continue; }
    if ((m = /^(#{1,6})\s+(.*)$/.exec(l))) { fP(); fL(); const n = Math.min(5, m[1].length + 2); h += `<h${n} data-ln="${i}-${i}" data-lv="${m[1].length}">${inline(m[2])}</h${n}>`; continue; }
    if ((m = /^\s*[-*+]\s+(.*)$/.exec(l))) { fP(); oL('ul'); h += `<li data-ln="${i}-${i}">${inline(m[1])}${premierLien(m[1])}</li>`; continue; }
    if ((m = /^\s*\d+[.)]\s+(.*)$/.exec(l))) { fP(); oL('ol'); h += `<li data-ln="${i}-${i}">${inline(m[1])}${premierLien(m[1])}</li>`; continue; }
    if ((m = /^>\s?(.*)$/.exec(l))) { fP(); fL(); h += `<blockquote data-ln="${i}-${i}">${inline(m[1])}</blockquote>`; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { fP(); fL(); h += '<hr>'; continue; }
    if (!l.trim()) { fP(); fL(); continue; }
    fL(); if (!para.length) p0 = i; p1 = i; para.push(l);
  }
  fP(); fL(); return h;
}

/* ==========================================================
   Calques (page de note / feuille de formulaire) et toast
   ========================================================== */
let ov = null, ovClose = null, afterBack = null, opener = null, closing = false;
// Retour pas à pas : `cur` = note ou fil affiché ({ path, line, raw, txt }), `pile` = ceux ouverts dessous. Une entrée d'historique { ov: profondeur } par niveau.
// Ne jamais ajouter d'entrée (pushState) pendant un retour : sans geste de l'utilisateur, Chrome la saute et l'appli se ferme.
let cur = null; const pile = [], skip = [], drafts = new Map(), noop = () => { };
const same = (a, b) => !!a && !!b && a.path === b.path && a.txt === b.txt, dkey = c => c.path + '\n' + (c.txt || '');
const keepDraft = () => { const t = cur && $('#thT, #qaT', ov); if (t) t.value.trim() ? drafts.set(dkey(cur), t.value) : drafts.delete(dkey(cur)); };
function layer(title, html, { page = false, onClose, actions = '', re = null } = {}) {
  if (!ov) {
    ov = document.createElement('div'); ov.className = 'ov'; ov.hidden = true;
    ov.innerHTML = `<div class="pan" role="dialog" aria-modal="true" aria-labelledby="ovT" tabindex="-1"><div class="ph"><button class="ib" data-close>${ico('x')}</button><h2 id="ovT"></h2><div class="pa" style="display:flex;gap:2px"></div></div><div class="pb"></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) closeLayer(); });
  }
  const was = !ov.hidden;
  if (was) {
    keepDraft();
    if (ovClose) { const f = ovClose; ovClose = null; f(); }
    if (re && same(pile.at(-1), re)) { pile.pop(); skip.push(noop); history.back(); } // retour à la note du dessous (ex. après « Enregistrer »)
    else if (cur && !same(cur, re)) { pile.push({ ...cur, top: $('.pb', ov).scrollTop }); history.pushState({ ov: pile.length + 1 }, ''); }
  }
  cur = re;
  ov.classList.toggle('page', page);
  $('[data-close]', ov).innerHTML = ico(page ? 'back' : 'x'); $('[data-close]', ov).setAttribute('aria-label', page ? 'Retour' : 'Fermer');
  $('h2', ov).textContent = title;
  $('.pa', ov).innerHTML = actions;
  const b = $('.pb', ov); b.innerHTML = html; b.scrollTop = 0; hydrate(b);
  if (re && drafts.has(dkey(re))) { const t = $('#thT, #qaT', b); if (t) t.value = drafts.get(dkey(re)); }
  ovClose = onClose || null;
  if (!was) { opener = document.activeElement; ov.hidden = false; $('.app').inert = true; document.body.style.overflow = 'hidden'; history.pushState({ ov: 1 }, ''); $('.pan', ov).focus({ preventScroll: true }); }
  return $('.pan', ov);
}
function doClose() { keepDraft(); cur = null; ov.hidden = true; $('.app').inert = false; document.body.style.overflow = ''; $('.pb', ov).innerHTML = ''; const f = ovClose, o = opener; ovClose = null; opener = null; f?.(); if (o?.isConnected) o.focus({ preventScroll: true }); }
function closeLayer(then) {
  if (!ov || ov.hidden) { then?.(); return; }
  if (closing) return; // double appui : un seul retour
  if (history.state?.ov) { closing = true; afterBack = then || null; history.back(); } else { doClose(); then?.(); }
}
// Ferme tous les calques d'un coup ; leur entrée d'historique est réutilisée par l'écran suivant (track)
function leaveLayers(then) {
  const n = pile.length, end = () => { doClose(); then(); };
  pile.length = 0; if (n) { skip.push(end); history.go(-n); } else end();
}
addEventListener('popstate', () => {
  if (skip.length) return skip.shift()();
  closing = false;
  const s = history.state || {}, d = s.ov || 0, depth = ov && !ov.hidden ? pile.length + 1 : 0;
  if (d > depth || (s.net && !net)) { skip.push(noop); return history.go(s.net ? -1 : depth - d); } // bouton « Suivant » : ce calque n'existe plus
  if (depth > d) {
    let p; while (pile.length && pile.length + 1 > d) p = pile.pop();
    keepDraft(); const f = ovClose; ovClose = null; f?.(); cur = null; // enregistre l'éditeur avant de relire la note
    if (d) {
      if (p?.ouvre) p.ouvre();
      else if (p && notes[p.path]) p.raw == null ? openNote(p.path) : openThread(p.path, p.line, p.raw);
      if (!cur) return history.back(); // note supprimée entre-temps : un cran de plus
      $('.pb', ov).scrollTop = p.top;
    } else doClose();
  }
  if (net && !s.net && !d) net.close();
  if (!d && !s.net) restore(s.nav);
  const g = afterBack; afterBack = null; g?.();
});
addEventListener('keydown', e => { if (e.key === 'Escape' && ov && !ov.hidden) closeLayer(); });
// La note ouverte vient de changer par la synchro : on la réaffiche sans perdre la position ni le texte en cours
function relire() {
  const c = cur, id = c?.raw && (/🆔\s*([\w-]+)/u.exec(c.raw) || [])[1], vu = c && ov && !ov.hidden && [c.path, id && threadPath(id)].some(p => recues.has(p));
  recues.clear(); if (!vu || !notes[c.path]) return;
  const b = $('.pb', ov), top = b.scrollTop, a = document.activeElement, foc = a?.matches('#thT, #qaT') && [a.selectionStart, a.selectionEnd], sec = $('#qaS', b)?.value;
  c.raw == null ? openNote(c.path) : openThread(c.path, c.line, c.raw);
  b.scrollTop = top; const q = $('#qaS', b); if (q && [...q.options].some(o => o.value === sec)) q.value = sec;
  if (foc) { const t = $('#thT, #qaT', b); t?.focus({ preventScroll: true }); t?.setSelectionRange(...foc); }
}
let toastEl, toastT;
function toast(msg) {
  if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
  toastEl.textContent = msg; toastEl.classList.remove('undoable'); toastEl.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2800);
}

function undoToast(msg, undo) {
  toast(msg); clearTimeout(toastT);
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Annuler', className: 'undo' });
  b.onclick = () => { toastEl.classList.remove('show', 'undoable'); undo(); };
  toastEl.append(' ', b); toastEl.classList.add('undoable');
  toastT = setTimeout(() => toastEl.classList.remove('show', 'undoable'), 8000);
}

/* ==========================================================
   Écrans
   ========================================================== */
const UI = read('ui', {}) || {}; UI.open ||= {};
// Trois mondes bien séparés : ce qui est à FAIRE (cases à cocher), ce qui est à TRIER (boîte), ce qui est à GARDER (notes)
const VIEWS = { today: "Aujourd'hui", agenda: 'Agenda', afaire: 'À faire', boite: 'Boîte', notes: 'Retrouver' };
const ALIAS = { taches: ['afaire', 'date'], projets: ['afaire', 'projet'] };
let view = VIEWS[UI.view] ? UI.view : 'today', todoMode = UI.todoMode || 'date';
let sphere = UI.sphere || '', projFilter = 'actif', showDone = false, nq = '';
const saveUI = () => { UI.view = view; UI.sphere = sphere; UI.todoMode = todoMode; write('ui', UI); rafraichirCouche?.(); };
const inS = x => !sphere || x.dom === sphere;
const inS2 = t => inS(t.note) || (!t.note.dom && t.note.kind === 'boite'); // une tâche tout juste ajoutée (Boîte, sans domaine) ne disparaît pas quand une sphère est choisie
const inF = t => inS2(t) || !t.note.dom; // victoires : une tâche cochée dans la Boîte (note sans domaine) compte dans toutes les sphères
let TK = [];
const rsay = (t, lieu) => `<p class="rsay"><span class="rn">${runeSvg('raidho')}${avIm(lieu)}</span><span>${esc(t)}</span></p>`;
const dot = s => s ? `<span class="dot" style="--c:${sc(s)}"></span>` : '';
const lbl = (t, more = '', go = '', cls = '') => `<div class="lbl ${cls}"><b>${esc(t)}</b>${more ? `<a class="more" href="#" data-go="${go}">${esc(more)}</a>` : ''}</div>`;
const domsHTML = () => `<div class="doms" role="tablist">${[['', 'Tout'], ...SPHERES.map(s => [s.id, s.id])].map(([k, l]) => `<button class="${sphere === k ? 'on' : ''}" data-sph="${esc(k)}" style="--c:${k ? sc(k) : 'var(--ink)'}">${dot(k)}${esc(l)}</button>`).join('')}</div>`;
const bt = html => `<section class="bt">${html}</section>`; // tuile d'écran de liste
// « 2jour » → « tous les 2 jours », « lundi » → « chaque lundi »
const repeteClair = r => { const [, n, u] = /^(\d*)(.*)$/.exec(r), s = u === 'mois' ? u : u + 's'; return n ? `${u === 'semaine' ? 'toutes' : 'tous'} les ${n} ${s}` : u === 'semaine' ? 'toutes les semaines' : ['jour', 'mois'].includes(u) ? `tous les ${s}` : `chaque ${u}`; };
// Étiquette finale « · Cerveau » retirée seulement si le nom affiché dessous la dit déjà ; liens et reste du texte intacts
const sansDoublon = (t, ou) => { let m; while ((m = /^(.*\S)\s·\s([^·]+)$/u.exec(t)) && norm(ou).includes(norm(m[2].trim()))) t = m[1]; return t; };
function taskRow(t, ctx = true, date = true) { // date = false : le titre du groupe la donne déjà
  const i = TK.push(t) - 1, late = !t.done && t.due && t.due < today();
  const bits = [t.rem && !t.done ? `<span class="rem">${t.rem.slice(11, 16).replace(':', 'h')}</span>` : '', date && t.due && !t.done ? `<span class="${late ? 'late' : ''} tdate" data-tmenu="${i}">${dueLabel(t.due)}</span>` : '', t.repete && !t.done ? `<span>${esc(repeteClair(t.repete))}</span>` : '', t.done && t.doneAt ? `fait ${frDate(t.doneAt, { day: 'numeric', month: 'short' })}` : '', ctx ? esc(t.note.kind === 'boite' ? 'Boîte' : t.note.title) : ''].filter(Boolean);
  return `<div class="row wrap ${t.done ? 'done' : ''}"><button class="ck" data-tk="${i}" aria-label="${t.done ? 'Rouvrir' : 'Cocher'}"></button><span class="m clk" data-th="${i}" style="cursor:pointer"><span class="t">${inline(ctx ? sansDoublon(t.text, `${t.note.title} ${t.note.dom}`) : t.text)}${t.id && threadCount(t.id) ? ` <span class="thb on">🧵 ${threadCount(t.id)}</span>` : ''}</span>${bits.length ? `<span class="s meta">${ctx && t.note.dom ? dot(t.note.dom) + ' ' : ''}${bits.join(' · ')}</span>` : ''}</span>${late ? `<button class="pp" data-pp="${i}" aria-label="Reporter à demain">Demain</button>` : ''}<button class="tmore" data-tmenu="${i}" aria-label="Modifier la tâche">${ico('edit', 15)}</button></div>`;
}
// Modifier une tâche : texte, échéance, ou la supprimer (avec son fil)
function taskSheet(t) {
  const pan = layer('Tâche', `<div class="fld"><label for="tsT">Tâche</label><input id="tsT" value="${esc(t.text)}"></div>
    <span class="sub">Échéance</span>${dueChips('tsDue', t.due)}
    <div class="fld" style="margin-top:12px"><label for="tsR">Rappel ⏰ (heure, le jour de l’échéance ou aujourd’hui)</label><input id="tsR" type="time" value="${t.rem ? t.rem.slice(11, 16) : ''}"></div>
    <p class="hint">Dans <a href="#" data-open="${esc(t.path)}">« ${esc(t.note.title)} »</a></p>
    <div class="fld"><label for="tsTo">Ranger dans…</label><select id="tsTo"><option value="">${t.note.kind === 'boite' ? 'Reste dans la Boîte' : 'Ne pas déplacer'}</option>${targetOptions()}</select></div>
    <div class="btns"><button class="btn" id="tsOk">Enregistrer</button><button class="btn line" id="tsTh">🧵 Ouvrir le fil</button></div>
    <div class="btns" style="margin-top:4px">${t.note.kind === 'projet' && !t.note.parent ? '<button class="btn line" id="tsSub">⤴ Transformer en sous-projet</button>' : ''}<button class="btn bad" id="tsDel">Supprimer la tâche</button></div>`);
  const getDue = dueGroup(pan, 'tsDue');
  const locate = () => { const L = notes[t.path]?.text.split('\n') || [], i = L[t.line] === t.raw ? t.line : L.indexOf(t.raw); if (i < 0) toast('La tâche a changé, réessaie'); return [L, i]; };
  $('#tsOk', pan).onclick = () => {
    const [L, i] = locate(); if (i < 0) return;
    const m = TASK.exec(L[i]), rest = m[3], txt = $('#tsT', pan).value.replace(/\s+/g, ' ').trim() || t.text, due = getDue();
    const hr = $('#tsR', pan).value, keep = [...rest.matchAll(/([✅⏳🛫]\s*\d{4}-\d{2}-\d{2}|🆔\s*[\w-]+|🔁\s*\S+)/gu)].map(x => x[0]);
    if (hr) keep.unshift(`⏰ ${due || t.rem.slice(0, 10) || today()} ${hr}`);
    L[i] = `${m[1]}- [${m[2]}] ${txt}${due ? ' 📅 ' + due : ''}${keep.length ? ' ' + keep.join(' ') : ''}`;
    const to = $('#tsTo', pan).value;
    if (to && to !== t.path && notes[to]) { // rangement en un geste : la ligne (et son fil) passe dans la note choisie ; une note de la Boîte laissée vide disparaît
      const ligne = L[i]; L.splice(i, 1);
      appendTo(to, { text: ligne, task: true });
      if (t.note.kind === 'boite' && !parse(L.join('\n')).body.trim()) deleteNote(t.path); else saveNote(t.path, L.join('\n'));
      vibrate(); toast(`Rangée dans « ${titleOf(to)} »`); closeLayer(() => render()); return render();
    }
    saveNote(t.path, L.join('\n')); vibrate(); toast('Tâche modifiée'); closeLayer(() => render()); render();
  };
  $('#tsTh', pan).onclick = () => openThread(t.path, t.line, t.raw);
  const sb = $('#tsSub', pan); if (sb) sb.onclick = () => { const [L, i] = locate(); if (i >= 0) tacheEnSousProjet(t, L, i); };
  $('#tsDel', pan).onclick = () => {
    const tp = t.id && threadPath(t.id);
    if (!confirm(`Supprimer « ${plain(t.text)} »${tp ? ' et son fil' : ''} ?`)) return;
    const [L, i] = locate(); if (i < 0) return;
    L.splice(i, 1); saveNote(t.path, L.join('\n')); if (tp) deleteNote(tp);
    toast('Tâche supprimée'); closeLayer(() => render()); render();
  };
}
function projRow(p) {
  const ts = tasksOf(p), d = ts.filter(t => t.done).length, nx = ts.find(t => !t.done), pc = ts.length ? Math.round(d * 100 / ts.length) : 0;
  const late = isISO(p.fm.echeance) && p.fm.echeance < today() && p.fm.statut !== 'terminé';
  return `<button class="row" data-open="${esc(p.path)}"><span class="gl" style="color:${sc(p.dom)}">${ico('proj', 18)}</span><span class="m"><span class="t" style="font-family:var(--serif);font-size:16.5px">${esc(p.title)}</span><span class="s">${nx ? '→ ' + esc(plain(nx.text)) : ts.length ? 'Tout est fait' : 'Aucune tâche'}</span><span class="bar" style="--c:${sc(p.dom)}"><i style="width:${pc}%"></i></span></span><span class="r">${isISO(p.fm.echeance) ? `<span class="${late ? 'late' : ''}">${frDate(p.fm.echeance, { day: 'numeric', month: 'short' })}</span><br>` : ''}${ts.length ? `${d}/${ts.length}` : ''}</span></button>`;
}
// Pastilles « Aujourd'hui chez toi » : le menu de Violette et l'activité PhantStudio, lus dans les autres applis
// Repli discret « Violette et travail » : menu du jour (lu dans l'appli Violette) et horaires ; fermé par défaut, le choix est gardé
function persoHTML() {
  if (sphere && sphere !== 'Perso') return '';
  const v = ext['JSON_VIOLETTE.json']?.d, t = today(), LB = { breakfast: 'Matin', lunch: 'Midi', snack: 'Goûter', dinner: 'Soir', fresh: 'Frais' };
  const p = v?.plans[['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][new Date().getDay()]] || {};
  const meals = Object.keys(LB).filter(k => (p[k] || []).length).map(k => `<span class="vm"><i>${LB[k]}</i>${esc(p[k].map(x => x.name).join(', '))}</span>`).join('');
  return v ? `<div class="perso"><b><i class="dot"></i>Violette</b>${meals || '<span class="vm">Pas de menu prévu</span>'}</div>` : '';
}
function boulotHTML(stat) {
  if (sphere && sphere !== 'Perso') return '';
  const t = today(), w = travail(t), pris = x => x && !x.off;
  if (pris(w)) return stat('data-go="agenda"', 'Travail', w[0], `pause ${w[1]}`);
  let n = 1; while (n < 15 && !pris(travail(addDays(t, n)))) n++;
  return stat('data-go="agenda"', 'Travail', 'Repos', (w?.nom ? `${esc(w.nom)} · ` : '') + (n < 15 ? `reprise ${n === 1 ? 'demain' : frDate(addDays(t, n), n < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'long' })} ${travail(addDays(t, n))[0]}` : ''));
}
function todayPills() {
  const out = [];
  const ph = ext['data.json']?.d;
  if (ph && (!sphere || sphere === 'PhantStudio')) {
    const P = projetsPh(), cur = P.filter(p => /cours/i.test(p.status)), cl = id => ph.clients.find(c => c.id === id);
    const wk0 = addDays(today(), -((new Date().getDay() + 6) % 7)), hrs = ph.sessions.filter(x => x.d >= wk0).reduce((a, x) => a + x.s, 0) / 3600;
    out.push(`<button class="pill pha" data-act="clients"><span class="pl-h"><span class="pl-dot"></span>PhantStudio · ${plural(cur.length, 'projet')} en cours<span class="pl-go">›</span></span><span class="pl-b">${cur.slice(0, 4).map(p => { const c = cl(p.clientId); return `<span class="vm"><i>${esc(c?.co || c?.n || 'Client')}</i>${esc(p.name)}${isISO(p.deadline) ? ` · ${frDate(p.deadline, { day: 'numeric', month: 'short' })}` : ''}</span>`; }).join('') || '<span class="vm">Aucun projet en cours</span>'}<span class="vm"><i>Cette semaine</i>${hrs.toFixed(1).replace('.', ',').replace(',0', '')} h</span>${relances(P, today()).map(r => `<span class="vm"><i>${esc(r.t)}</i>${esc(r.s)}</span>`).join('')}</span></button>`);
  }
  return out.length ? `<div class="pills">${out.join('')}</div>` : '';
}

/* ---------- Agenda Google : titres chiffrés dans le dépôt, déchiffrés seulement sur tes appareils ---------- */
let calPlain = {}, calBusy = false;
async function calKeyFor(salt, iter) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(cfg.calKey), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: Uint8Array.from(atob(salt), c => c.charCodeAt(0)), iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
}
async function decryptAgenda() {
  const a = ext['JSON_AGENDA.json']?.d; if (!a || !cfg.calKey || calBusy) return;
  const todo = a.events.filter(e => !(e.id in calPlain) && e.s.slice(0, 10) >= addDays(today(), -1) && e.s.slice(0, 10) <= addDays(today(), 22)); if (!todo.length) return;
  calBusy = true;
  try {
    const key = await calKeyFor(a.salt, a.iter);
    for (const e of todo) {
      try { const raw = Uint8Array.from(atob(e.t), c => c.charCodeAt(0)); calPlain[e.id] = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, key, raw.slice(12))); }
      catch { calPlain[e.id] = null; }
    }
  } finally { calBusy = false; }
  render();
}
const evTime = e => e.ad ? '<span class="evad">Journée</span>' : e.s.slice(11, 16).replace(':', 'h');
function agendaHTML() {
  const a = ext['JSON_AGENDA.json']?.d;
  if (!a) return UI.noCal ? '' : `<div class="calset"><span>${ico('today', 16)} Relie ton agenda Google</span><button class="btn sm line" data-act="calguide">Voir comment</button><button class="ib" data-act="calhide" aria-label="Masquer">${ico('x')}</button></div>`;
  const evs = a.events.filter(e => e.s.slice(0, 10) === today() || (e.ad && e.s <= today() && (e.e || e.s) > today())).sort((x, y) => (x.ad ? '0' : x.s).localeCompare(y.ad ? '0' : y.s));
  const tomorrow = a.events.filter(e => e.s.slice(0, 10) === addDays(today(), 1)).length;
  if (cfg.calKey) decryptAgenda();
  return lbl(`Agenda du jour${evs.length ? ' · ' + evs.length : ''}`, cfg.calKey ? '' : 'Saisir la clé', 'calkey') + `<div class="list">${evs.length ? evs.map(e => evRow(e)).join('') : '<p class="empty">Aucun rendez-vous aujourd’hui.</p>'}</div>${tomorrow ? `<p class="hint cal-tm">Demain : ${plural(tomorrow, 'rendez-vous', 'rendez-vous')}</p>` : ''}`;
}
const calEvents = () => ext['JSON_AGENDA.json']?.d.events || [];
const evOn = (e, d) => e.s.slice(0, 10) === d || (e.ad && e.s.slice(0, 10) <= d && (e.e || e.s).slice(0, 10) > d);
const evSort = (x, y) => (x.ad ? '0' : x.s).localeCompare(y.ad ? '0' : y.s);
function evRow(e, day = today(), ask = true) {
  const t = cfg.calKey ? calPlain[e.id] : undefined, past = day === today() && !e.ad && (e.e || e.s).slice(11, 16) < new Date().toTimeString().slice(0, 5);
    return `<div class="row ev ${past ? 'past' : ''}${e.c ? ' fam' : ''}${ask ? ' lk' : ''}"${ask ? ' data-go="agenda" role="button" tabindex="0"' : ''}><span class="evt">${evTime(e)}${!e.ad && e.e ? `<small>${e.e.slice(11, 16).replace(':', 'h')}</small>` : ''}</span><span class="m"><span class="t">${t ? esc(t) : t === null ? '<span class="lock">🔒 Clé de l’agenda incorrecte</span>' : `<span class="lock">🔒 ${cfg.calKey ? 'déchiffrement…' : 'Titre chiffré'}</span>`}</span>${e.c ? '<span class="evfam">Famille</span>' : ''}</span>${t && ask && cfg.aiKey ? `<button class="btn sm line askbtn" data-cal="${esc(e.id)}">◆ Analyser</button>` : ''}</div>`;
}
// Vue Agenda : 3 semaines, jour par jour : rendez-vous Google et échéances de projets (pas les tâches)
function vAgenda(I) {
  if (cfg.calKey) decryptAgenda();
  const P = I.projs.filter(p => (p.fm.statut || 'actif') === 'actif' && isISO(p.fm.echeance) && inS(p));
  let h = domsHTML() + '@@R@@' + (ext['JSON_AGENDA.json'] ? '' : agendaHTML()), any = false;
  for (let i = 0; i <= 21; i++) {
    const d = addDays(today(), i), E = calEvents().filter(e => evOn(e, d)).sort(evSort), Pd = P.filter(p => p.fm.echeance === d);
    if (!E.length && !Pd.length) continue;
    any = true;
    h += bt(lbl(i === 0 ? 'Aujourd’hui' : i === 1 ? 'Demain' : cap1(frDate(d, { weekday: 'long', day: 'numeric', month: 'long' }))) + `<div class="list">${E.map(e => evRow(e, d, false)).join('')}${Pd.map(projRow).join('')}</div>`);
  }
  h = h.replace('@@R@@', rsay(parleH('agenda', any ? 1 : 0, today()), any ? 'agenda' : 'repos'));
  if (!any) h += `<p class="empty bt">Rien de prévu dans les 3 prochaines semaines.</p>`;
  if (ext['JSON_AGENDA.json'] && !cfg.calKey) h += `<div class="btns"><button class="btn line" data-act="calkey">Saisir la clé de l’agenda</button></div>`;
  return h;
}
// Rythme perso du récap : semaine 2 = semaine du 30/11/2026 (une semaine sur deux) ; bain de Violette tous les 3 jours, dernier le 03/12/2026
const SEM2 = '2026-11-30', BAIN0 = '2026-12-03';
const dayDiff = (a, b) => Math.round((new Date(a + 'T12:00:00') - new Date(b + 'T12:00:00')) / 864e5);
const mod = (n, m) => ((n % m) + m) % m;
// null le week-end ; { off: true } le mercredi de la semaine 2 ; sinon [heure de démarrage, début de la pause midi]
function travailDuJour(iso) {
  const wd = new Date(iso + 'T12:00:00').getDay();
  if (wd === 0 || wd === 6) return null;
  if (mod(Math.floor(dayDiff(iso, SEM2) / 7), 2) === 0) return wd === 3 ? { off: true } : [wd <= 2 ? '8h45' : '9h', '12h15'];
  return [ '9h', wd <= 3 ? '12h15' : '12h'];
}
// Congés : lignes « - Congés : AAAA-MM-JJ → AAAA-MM-JJ » dans une note de domaine ou de la Boîte (synchronisées comme le reste)
const CONGES = /^\s*[-*+]\s+Congés\s*:\s*(\d{4}-\d{2}-\d{2})(?:\s*→\s*(\d{4}-\d{2}-\d{2}))?/gmu;
const enConges = iso => Object.keys(notes).some(p => ['domaine', 'boite'].includes(kindOf(p)) && [...notes[p].text.matchAll(CONGES)].some(m => iso >= m[1] && iso <= (m[2] || m[1])));
// Horaires du jour, en tenant compte des jours fériés et des congés ({ off, nom })
function travail(iso) { const t = travailDuJour(iso), nom = t && (ferie(iso) || (enConges(iso) ? 'congés' : '')); return nom ? { off: true, nom } : t; }
const dureeConges = ([a, b]) => a === b ? `le ${frDate(a, { day: 'numeric', month: 'long' })}` : `du ${frDate(a, { day: 'numeric', month: 'long' })} au ${frDate(b, { day: 'numeric', month: 'long' })}`;
function noterConges(texte) {
  const c = conges(texte, today()); if (!c) return false;
  const l = `- Congés : ${c[0]}${c[1] === c[0] ? '' : ' → ' + c[1]}`, p = buildIndex().doms.find(d => d.title === 'Perso')?.path;
  if (p) appendTo(p, { text: l }); else createNote(uniquePath(dirOf('boite'), 'Congés'), build({ cree: today() }, l + '\n'));
  toast(`Congés notés ${dureeConges(c)}`); return true;
}
const joursAvantBain = iso => mod(-dayDiff(iso, BAIN0), 3);
// Veille du matin (écrite par l'automate dans 3-Ressources/Veille) : blocs { t: thème, items: [{ t, u, s }] }
function veilleBlocs(txt) {
  const out = []; let cur;
  for (const l of txt.split('\n')) {
    const h = /^## (.+)/.exec(l); if (h) { cur = { t: h[1], items: [] }; out.push(cur); continue; }
    const m = /^- \[(.+)\]\((https:\/\/[^)\s]+)\)(?: · (.+))?$/.exec(l);
    if (cur && m) cur.items.push({ t: m[1], u: m[2], s: m[3] || '' });
    else if (cur && /^- [^\[]/.test(l)) cur.items.push({ t: l.slice(2), u: '', s: '' });
  }
  return out.filter(b => b.items.length);
}
// Réponse en un clic d'une question du récap : une ligne dans le journal du jour
function noteJournal(ligne, section = 'Notes du jour') {
  const p = `${JDIR()}/${today()}.md`;
  if (!notes[p]) createNote(p, build({ cree: today() }, `## Notes du jour\n\n\n## Fait aujourd'hui\n`));
  saveNote(p, insertUnder(notes[p].text, section, `- ${ligne}`));
}
// Lignes « - » d'une section de la note du jour
const jSec = (text, h) => { const L = (text || '').split('\n'), re = new RegExp('^#{1,6}\\s+' + escRe(h) + '\\s*$', 'i'), i = L.findIndex(l => re.test(l)); if (i < 0) return []; let e = i + 1; while (e < L.length && !/^#{1,6}\s/.test(L[e])) e++; return L.slice(i + 1, e).filter(l => l.startsWith('- ')).map(l => l.slice(2)); };
// Météo du jour (Open-Meteo, sans clé) : position arrondie à 0,1°, gardée sur l'appareil seulement
const WMO = c => c === 0 ? ['☀️', 'dégagé'] : c <= 2 ? ['🌤️', 'peu nuageux'] : c === 3 ? ['☁️', 'couvert'] : c <= 48 ? ['🌫️', 'brouillard'] : c <= 57 ? ['🌦️', 'bruine'] : c <= 67 ? ['🌧️', 'pluie'] : c <= 77 ? ['❄️', 'neige'] : c <= 82 ? ['🌦️', 'averses'] : c <= 86 ? ['🌨️', 'averses de neige'] : ['⛈️', 'orage'];
const lieu = () => read('lieu', null) || new Promise(ok => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => { const l = [p.coords.latitude, p.coords.longitude].map(v => Math.round(v * 10) / 10); write('lieu', l); ok(l); }, () => ok(null), { timeout: 8000, maximumAge: 864e5 }) : ok(null));
async function meteoDuJour() {
  const c = read('meteo', null); if (c?.d === today()) return c.t;
  try {
    const l = await lieu(); if (!l) return '';
    const j = (await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${l[0]}&longitude=${l[1]}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto&forecast_days=1`, { referrerPolicy: 'no-referrer' })).json()).daily;
    const [e, w] = WMO(j.weather_code[0]), mm = j.precipitation_sum[0], t = `${e} ${w}, ${Math.round(j.temperature_2m_min[0])}° / ${Math.round(j.temperature_2m_max[0])}°${mm >= 0.2 ? `, ${Math.round(mm * 10) / 10} mm` : ''}`;
    write('meteo', { d: today(), t }); return t;
  } catch { return ''; }
}
// Résumé figé du jour dans la note du jour (section « Récap du jour », remplacée à chaque fois)
function archiveRecap() {
  const d = today(), p = `${JDIR()}/${d}.md`, I = buildIndex(), done = I.tasks.filter(t => t.done && t.doneAt === d);
  const m = read('meteo', null), L = [];
  if (m?.d === d && m.t) L.push(`- Météo : ${m.t}`);
  L.push(...recapFaites(done.map(t => ({ text: plain(t.text), projet: t.note.kind === 'projet' ? t.note.title : '' }))));
  if (!L.length) return;
  if (!notes[p]) createNote(p, build({ cree: d }, `## Notes du jour\n\n\n## Fait aujourd'hui\n`));
  const T = notes[p].text.split('\n'), re = /^#{1,6}\s+Récap du jour\s*$/i, h = T.findIndex(l => re.test(l));
  let out;
  if (h < 0) { while (T.length && !T[T.length - 1].trim()) T.pop(); out = [...T, '', '## Récap du jour', ...L, ''].join('\n'); }
  else { let e = h + 1; while (e < T.length && !/^#{1,6}\s/.test(T[e])) e++; out = [...T.slice(0, h + 1), ...L, '', ...T.slice(e)].join('\n'); }
  if (out !== notes[p].text) saveNote(p, out);
}
// Réponse à « La première chose de demain ? » : devient une tâche datée (après minuit, « demain » = le jour qui commence)
function prevoirDemain(v) {
  if (/^(rien|aucune?|je (ne )?sais pas|on verra|bof)(?!\p{L})/iu.test(v)) return '';
  const c = lu(v), due = c.due || addDays(today(), new Date().getHours() < 5 ? 0 : 1);
  createNote(uniquePath(dirOf('boite'), firstLine(c.texte)), build({ cree: today() }, ligneTache(c.due ? v : c.texte, c.due ? '' : due) + '\n'));
  return quand({ ...c, due });
}
// Données du récap (jour, rendez-vous, tâches du jour et en retard) : partagées par l'écran et par l'accueil vocal
function recapBase() {
  const I = buildIndex(), d = today(), d2 = addDays(d, 1), now = new Date().toTimeString().slice(0, 5);
  const evs = day => calEvents().filter(e => evOn(e, day)).sort(evSort);
  const E = evs(d), T = I.tasks.filter(t => !t.done && t.due && t.due <= d && inS2(t)).sort((a, b) => a.due.localeCompare(b.due)), late = T.filter(t => t.due < d);
  return { I, d, d2, now, evs, E, T, late };
}
// « Récap du jour » : le matin un briefing pour partir fort, le soir un récap terre à terre
function recapDay(force) {
  const { I, d, d2, now, evs, E, T, late } = recapBase(), mo = typeof force === 'string' ? force : moment(new Date().getHours());
  const hm = s => s.slice(11, 16).replace(':', 'h'), ttl = e => calPlain[e.id] || '🔒 titre chiffré';
  const O = p => `data-open="${esc(p)}"`, G = v => `data-go="${v}"`;
  const li = (a, b, cls = '', at = '') => `<li class="${cls}${at ? ' lk' : ''}" ${at}${at ? ' role="button" tabindex="0"' : ''}><i>${a}</i><span>${esc(b)}</span></li>`, ul = x => x ? `<ul>${x}</ul>` : '';
  const nums = (...a) => `<div class="nums">${a.map(([n, l, at = '']) => `<div class="${at ? 'lk' : ''}" ${at}${at ? ' role="button" tabindex="0"' : ''}><b>${n}</b><small>${l}</small></div>`).join('')}</div>`;
  const rhythm = day => { const tw = travail(day), nb = joursAvantBain(day); return (tw ? li('TRAV.', tw.off ? (tw.nom ? `Repos : ${tw.nom}` : 'Jour off') : `${tw[0]} → pause midi ${tw[1]}`) : '') + li('BAIN', nb === 0 ? 'Bain de Violette' : `Bain de Violette : ${nb === 1 ? 'demain' : frDate(addDays(day, nb), { weekday: 'long', day: 'numeric', month: 'long' })}`); };
  const jn = notes[`${JDIR()}/${d}.md`], jraw = jSec(jn?.text, 'Notes du jour'), jfait = jSec(jn?.text, "Fait aujourd'hui"), jl = jraw.map(l => plain(l)).filter(Boolean);
  const done = I.tasks.filter(t => t.done && t.doneAt === d && inF(t)), nin = presque(ninetyItems(I)), seed = d;
  const vp = Object.keys(notes).find(k => /\/Veille\/Veille du jour\.md$/.test(k)), vb = vp ? veilleBlocs(notes[vp].text) : [];
  const veilleH = vb.length ? `<div class="veille" hidden><h3>Veille du jour</h3>${vb.map(b => `<p class="vt">${esc(b.t)}</p>${ul(b.items.slice(0, 3).map(i => `<li><i>▸</i><span>${i.u ? `<a href="${esc(i.u)}" target="_blank" rel="noopener noreferrer">${esc(i.t)}</a>` : esc(i.t)}${i.s ? ` <small>${esc(i.s)}</small>` : ''}</span>${lienTache(i.t, i.u)}</li>`).join(''))}`).join('')}<div class="btns"><button class="btn line" data-open="${esc(vp)}">Tout voir</button></div></div>` : '';
  const ans = k => jraw.find(l => l.startsWith(k + ' : '))?.slice(k.length + 3);
  const chips = (q, titre, opts) => { const a = ans(q); return `<p class="vt">${esc(titre)}</p><div class="chips" data-q="${q}">${opts.map(o => `<button class="chip${a === o ? ' on' : ''}" data-v="${esc(o)}"${a ? ' disabled' : ''}>${esc(o)}</button>`).join('')}</div>`; };
  const wq = (k, titre) => { const a = ans(k); return a ? `<p class="vt">${esc(titre)}</p><p class="ans">✓ ${esc(a)}</p>` : `<div class="qa" data-k="${esc(k)}"><p class="vt">${esc(titre)}</p><textarea rows="2" aria-label="${esc(titre)}" placeholder="Ta réponse…"></textarea><button class="btn sm line qsend">Noter</button></div>`; };
  const q1 = t => plain(t.text).slice(0, 50), clair = e => calPlain[e.id];
  const pastE = E.filter(e => !e.ad && (e.e || e.s).slice(11, 16) < now && clair(e)), nextE = E.find(e => !e.ad && e.s.slice(11, 16) >= now && clair(e));
  const WQ = mo === 'matin'
    ? [['Intention', 'Si cette journée est réussie, qu’est-ce qui sera fait ce soir ?'], nextE && [`À propos de « ${clair(nextE)} »`, `Pour « ${clair(nextE)} » à ${hm(nextE.s)} : qu’est-ce que tu veux en sortir ?`], late[0] && [`À propos de « ${q1(late[0])} »`, `« ${q1(late[0])} » traîne : qu’est-ce qui te freine ?`]]
    : [['Fierté', 'Un truc dont tu es fier aujourd’hui, même petit ?'], pastE[0] && [`À propos de « ${clair(pastE[0])} »`, `Comment s’est passé « ${clair(pastE[0])} » ?`], T[0] && [`À propos de « ${q1(T[0])} »`, `« ${q1(T[0])} » n’a pas bougé : tu la décales, tu la lâches, ou quelque chose bloque ?`], ['Demain', 'La première chose de demain ?']];
  const wqs = WQ.filter(Boolean).slice(0, 3).map(([k, t]) => wq(k, t)).join('');
  const tabs = `<div class="rtabs" role="tablist"><button class="chip${mo === 'matin' ? ' on' : ''}" data-rm="matin">☀ Matin${ans('Énergie du matin') ? '' : ' <i class="rdot" title="Pas encore répondu"></i>'}</button><button class="chip${mo !== 'matin' ? ' on' : ''}" data-rm="soir">☾ Soir</button></div><p class="hint rmeteo" style="margin:0 0 8px"></p>`;
  let html, qs;
  if (mo !== 'matin') {
    qs = `<h3>Questions</h3>${chips('Journée', 'Ta journée ?', ['😮‍💨 Lourde', '🙂 Correcte', '🔥 Top'])}${wqs}${T.length ? `<p class="vt">Fait sans le cocher ?</p><div class="chips" data-tk>${T.slice(0, 4).map((t, i) => `<button class="chip" data-t="${i}">□ ${esc(plain(t.text).slice(0, 40))}</button>`).join('')}</div>` : ''}`;
  } else {
    qs = `<h3>Questions</h3>${chips('Énergie du matin', 'Ton énergie ce matin ?', ['😴 Au ralenti', '🙂 Ça va', '🔥 À fond'])}${T.length ? chips('Priorité du jour', 'Premier truc à faire ?', T.slice(0, 3).map(t => plain(t.text).slice(0, 40))) : ''}${wqs}`;
  }
  qs += `<h3>Hors Runa</h3>${jfait.length ? ul(jfait.map(l => li('✎', plain(l))).join('')) : ''}<div class="qa"><textarea rows="2" aria-label="Ce que tu as fait hors Runa" placeholder="Ce que tu as vécu ou fait aujourd’hui, en vrac…"></textarea><button class="btn sm line qfait">Ajouter</button></div>`;
  if (mo !== 'matin') {
    const T2 = I.tasks.filter(t => !t.done && t.due === d2 && inS2(t)), E2 = evs(d2);
    html = `<div class="br">${tabs}${avIm('soir', '', 'avs')}<p class="boost">${esc(phrase('soir', seed))}</p>${nums([done.length, 'faites', G('taches')], [T.length, 'restent', G('taches')], [T2.length + E2.length, 'demain', G('agenda')])}
      <h3>Fait aujourd’hui</h3>${ul(done.slice(0, 8).map(t => li('✓', plain(t.text), '', O(t.path))).join('')) || '<p class="empty">Rien de coché aujourd’hui. Ça arrive. Demain on se rattrape.</p>'}
      ${jl.length ? `<h3>Dans ton journal</h3>${ul(jl.slice(0, 6).map(l => li('✎', l)).join(''))}` : ''}
      ${T.length ? `<h3>Reste à faire</h3>${ul(T.slice(0, 5).map(t => li(t.due < d ? '⚠' : '□', plain(t.text), t.due < d ? 'bad' : '', O(t.path))).join('') + (T.length > 5 ? li('', `+ ${T.length - 5} autres`, '', G('taches')) : ''))}` : ''}
      <h3>Accomplissements</h3>${ul(li('★', done.length ? `${plural(done.length, 'victoire')} aujourd’hui` : 'Tu es venu jusqu’ici, c’est déjà ça') + (nin.length ? li('◆', `${plural(nin.length, 'projet')} presque ${nin.length > 1 ? 'finis' : 'fini'} : ${nin[0].title}`, '', O(nin[0].path)) : ''))}
      <h3>Demain</h3>${ul(E2.map(e => li(e.ad ? 'JOUR' : hm(e.s), ttl(e), '', G('agenda'))).join('') + T2.slice(0, 5).map(t => li('□', plain(t.text), '', O(t.path))).join('') + (late.length ? li('⚠', `${plural(late.length, 'tâche')} en retard à rattraper`, 'bad', G('taches')) : '') + rhythm(d2)) || '<p class="empty">Rien de prévu. Profites-en.</p>'}
      ${veilleH}${qs}
      <p class="wink">${esc(phrase('soirVanne', seed))}</p></div>`;
  } else {
    const nxt = E.find(e => !e.ad && e.s.slice(11, 16) >= now);
    html = `<div class="br">${tabs}${avIm('matin', '', 'avs')}<p class="boost">${esc(phrase(mo, seed))}</p>${nums([E.length, 'RDV', G('agenda')], [T.length, 'à faire', G('taches')], [late.length, 'en retard', G('taches')])}
      ${nxt ? `<p class="hint" style="margin:10px 0 0">▸ Prochain : <b>${esc(ttl(nxt))}</b> à ${hm(nxt.s)}</p>` : ''}
      <h3>La journée</h3>${ul(rhythm(d) + E.map(e => li(e.ad ? 'JOUR' : hm(e.s), ttl(e), !e.ad && (e.e || e.s).slice(11, 16) < now ? 'past' : '', G('agenda'))).join('')) || '<p class="empty">Aucun rendez-vous.</p>'}
      ${T.length ? `<h3>À faire</h3>${ul(T.slice(0, 5).map(t => li(t.due < d ? '⚠' : '□', plain(t.text), t.due < d ? 'bad' : '', O(t.path))).join('') + (T.length > 5 ? li('', `+ ${T.length - 5} autres`, '', G('taches')) : ''))}` : ''}
      ${nin.length ? `<h3>Presque finis</h3>${ul(nin.slice(0, 2).map(p => li(p.pc + '%', `${p.title} : ${resteTxt(p.reste).toLowerCase()}`, '', O(p.path))).join(''))}` : ''}
      ${veilleH}${qs}
      <p class="wink">${esc(phrase('matinVanne', seed))}</p>
      <div class="btns"><button class="btn" data-act="maintenant">Et maintenant ?</button></div></div>`;
  }
  const pan = layer(mo === 'matin' ? 'Briefing du matin' : mo === 'soir' ? 'Récap du soir' : 'Récap du jour', html, { onClose: mo !== 'matin' ? archiveRecap : undefined });
  vibrate(); cptMount(pan);
  if (mo !== 'matin') archiveRecap();
  meteoDuJour().then(t => { const el = $('.rmeteo', pan); if (el && t) el.textContent = t; if (t && mo !== 'matin') archiveRecap(); });
  $('[data-act=maintenant]', pan)?.addEventListener('click', () => maintenant());
  pan.addEventListener('click', e => {
    const rm = e.target.closest('[data-rm]'); if (rm) return recapDay(rm.dataset.rm);
    const qf = e.target.closest('.qfait'); if (qf) { const f = qf.closest('.qa'), ta = $('textarea', f), v = ta.value.trim().replace(/\s*\n\s*/g, ' '); if (!v) return; noteJournal(v, "Fait aujourd'hui"); f.insertAdjacentHTML('beforebegin', `<p class="ans">✓ ${esc(v)}</p>`); ta.value = ''; return toast('Noté dans ton journal'); }
    const qb = e.target.closest('.qsend'); if (qb) { const f = qb.closest('.qa'), v = $('textarea', f).value.trim().replace(/\s*\n\s*/g, ' '); if (!v) return; noteJournal(`${f.dataset.k} : ${v}`); f.innerHTML = `<p class="ans">✓ ${esc(v)}</p>`; const p = f.dataset.k === 'Demain' && prevoirDemain(v); if (p) render(); return toast(p ? `Prévu pour ${p}, et noté dans ton journal` : 'Noté dans ton journal'); }
    const c = e.target.closest('.chip'); if (!c || c.disabled) return;
    const q = c.parentElement.dataset.q;
    if (q) { noteJournal(`${q} : ${c.dataset.v}`); $$('.chip', c.parentElement).forEach(x => { x.disabled = true; x.classList.toggle('on', x === c); }); toast('Noté dans ton journal'); }
    else if (c.dataset.t) { const t = T[+c.dataset.t]; toggleLine(t.path, t.line, t.raw); c.disabled = true; c.classList.add('on'); c.textContent = c.textContent.replace('□', '✓'); }
  });
}
/* ==========================================================
   Runa : « Et maintenant ? », liste « presque finis », messages délicats. Voix et calculs dans runa.js.
   ========================================================== */
const ninetyItems = I => I.projs.filter(p => (p.fm.statut || 'actif') === 'actif' && inS(p)).map(p => { const ts = tasksOf(p), nx = ts.find(t => !t.done); return { path: p.path, title: p.title, dom: p.dom, done: ts.filter(t => t.done).length, total: ts.length, next: nx ? plain(nx.text) : '' }; });
const ninRow = p => `<button class="row" data-open="${esc(p.path)}"><span class="gl" style="color:${sc(p.dom)}">${ico('proj', 18)}</span><span class="m nin"><span class="t" style="font-family:var(--serif);font-size:16.5px">${esc(p.title)}</span><span class="s">${esc(resteTxt(p.reste))}${p.next ? ' Prochaine : ' + esc(p.next) : ''}</span><span class="bar" style="--c:${sc(p.dom)}"><i style="width:${p.pc}%"></i></span></span><span class="pcb">${p.pc}%</span></button>`;
function presqueSheet() {
  const L = presque(ninetyItems(buildIndex()));
  layer('Presque finis', `${avIm(L.length ? 'presque' : 'repos', '', 'avs')}<p class="say-b">${L.length ? 'Tout ce qui traîne à 90 %. Le dernier pas est le plus petit de tous : choisis-en un et finis-le pour de vrai.' : 'Rien à 90 % pour l’instant. Soit tu finis tout, soit tu ne commences rien. Je ne juge pas, je me demande juste.'}</p>${L.length ? `<div class="list">${L.map(ninRow).join('')}</div>` : ''}`);
}
// Mémoire de Runa : fiches et récaps de 3-Ressources/Runa (lus depuis le dépôt privé, comme toute note)
const runaNotes = () => buildIndex().idx.filter(x => x.path.startsWith(R() + '3-Ressources/Runa/'));
function memoireSheet() {
  const X = runaNotes(), rc = x => /\/Récaps\//.test(x.path), dig = x => /\/Digérés\//.test(x.path) || x.fm.digere === 'oui', recent = (a, b) => b.title.localeCompare(a.title, 'fr');
  const neufs = X.filter(x => rc(x) && !dig(x) && x.title !== 'README').sort(recent), vus = X.filter(x => rc(x) && dig(x)).sort(recent), fiches = X.filter(x => !rc(x)).sort(byTitle);
  const full = x => `<details class="para"><summary><b>${esc(x.title)}</b></summary><div class="doc">${md(x.body)}</div><div class="btns"><button class="btn sm line" data-open="${esc(x.path)}" style="flex:0">Ouvrir</button></div></details>`;
  layer('Mémoire de Runa', `${avIm('memoire', '', 'avs')}<p class="say-b">${neufs.length ? 'Ce que j’ai retenu et que je n’ai pas encore rangé dans mes fiches.' : 'Tout est rangé dans mes fiches. Rien en attente.'}</p>${neufs.map(full).join('')}${lbl('Mes fiches')}<div class="list">${fiches.map(x => noteRow(x)).join('') || '<p class="empty">Aucune fiche.</p>'}</div>${vus.length ? `<details class="para"><summary><b>Récaps déjà rangés</b><span class="c">${vus.length}</span></summary><div class="list">${vus.map(x => noteRow(x)).join('')}</div></details>` : ''}`);
}
// Compteurs privés : nom, icône et valeurs viennent de JSON_COMPTEURS.json (dépôt privé), rien de perso dans ce code
// { compteurs: [{ id, nom, icone: ["tracé SVG", ...], base: 0, jours: { "AAAA-MM-JJ": n } }] } ; affichés dans le récap, masqués par défaut
const CPT_F = 'JSON_COMPTEURS.json', CPT_D = /^[~#@=]?[MmLlHhVvCcSsQqTtAaZz0-9 .,-]+$/;
let cpt = read('cpt', null), cptPend = read('cptp', []), cptBusy = false, cptTimer = null;
const cptList = () => (cpt?.d?.compteurs || []).filter(c => c && typeof c.id === 'string' && typeof c.nom === 'string');
const cptDay = (c, d) => +c.jours?.[d] || 0, cptTot = c => (+c.base || 0) + Object.values(c.jours || {}).reduce((a, b) => a + (+b || 0), 0);
const cptIco = c => `<svg class="ci" viewBox="0 0 24 24" aria-hidden="true">${(Array.isArray(c.icone) ? c.icone : []).filter(d => typeof d === 'string' && CPT_D.test(d)).map(d => d[0] === '~' ? `<path class="cf" d="${d.slice(1)}"/>` : d[0] === '#' ? `<path class="cs" d="${d.slice(1)}"/>` : d[0] === '@' ? `<path class="ct" d="${d.slice(1)}"/>` : d[0] === '=' ? `<path class="ch" d="${d.slice(1)}"/>` : `<path d="${d}"/>`).join('')}</svg>`;
const b64e = t => btoa(String.fromCharCode(...new TextEncoder().encode(t)));
const cptGet = () => gh(`/contents/${CPT_F}?ref=${encodeURIComponent(cfg.branch)}`);
// Sous-compteur : champ `parent` (id du principal) ; il ne touche jamais le parent et ne monte que si le parent du jour est >= 1
const cptApply = (d, [id, day, n]) => { const c = d.compteurs?.find(x => x.id === id); if (c) { c.jours = c.jours || {}; c.jours[day] = Math.max(0, (+c.jours[day] || 0) + n); } };
const cptSubs = (L, p) => L.filter(c => c.parent === p.id);
// Chambrages : phrases dans le dépôt privé (JSON_CHAMBRAGES.json : { idCompteur: [phrases], _defaut: [...] }), jamais dans ce code
let chb = read('chb', null), chbLast = {}, chbDone = false;
// Voix de Runa : phrases (JSON_VOIX.json) et état du jour (JSON_RUNA.json : humeur, souvenir) dans le dépôt privé, jamais dans ce code. Relus au plus toutes les 3 h.
let tph = read('voix', {}) || {}, etatR = read('runa', {}) || {}, tphAt = 0;
async function tphGet() {
  if (!ghReady() || Date.now() - tphAt < 3 * 36e5) return; tphAt = Date.now();
  const lire = async (f, k) => { try { const j = JSON.parse(b64d((await gh(`/contents/${f}?ref=${encodeURIComponent(cfg.branch)}`)).content)); write(k, j); return j; } catch (e) { if (e.status !== 404) console.warn('voix de Runa', e); } };
  const [v, e, c, iv] = await Promise.all([lire('JSON_VOIX.json', 'voix'), lire('JSON_RUNA.json', 'runa'), lire('JSON_CADEAUX.json', 'cad'), lire(INV_F, 'inv')]);
  if (c) cad = c; if (iv && !invPend.length) inv = iv;
  if (v) tph = v; if (e) etatR = e; if (v || e || c) render();
}
const estDoux = () => (read('doux', '') || '') >= today();
/* Cadeaux pour Runa : catalogue et phrases dans JSON_CADEAUX.json, ce qu'elle a reçu dans JSON_CADEAUX_RECUS.json (dépôt privé), rien de perso dans ce code */
const INV_F = 'JSON_CADEAUX_RECUS.json';
let cad = read('cad', null), inv = read('inv', null) || { depense: 0, recus: [] }, invPend = read('invp', []), invBusy = false;
const points = () => cad ? solde(buildIndex().tasks, cad, inv.depense || 0) : 0;
async function invFlush() {
  if (invBusy || !invPend.length || !ghReady()) return; invBusy = true;
  try {
    for (let k = 0; k < 3; k++) {
      let f, d = { depense: 0, recus: [] }; try { f = await gh(`/contents/${INV_F}?ref=${encodeURIComponent(cfg.branch)}`); d = JSON.parse(b64d(f.content)); } catch (e) { if (e.status !== 404) throw e; }
      invPend.forEach(o => { d.depense = (d.depense || 0) + o.cout; d.recus.push({ id: o.id, le: o.le, h: o.h, niveau: o.niveau }); });
      try { await gh('/contents/' + INV_F, { method: 'PUT', body: { message: 'Cerveau : cadeau', content: b64e(JSON.stringify(d, null, 1) + '\n'), branch: cfg.branch, ...(f ? { sha: f.sha } : {}) } }); inv = d; invPend = []; write('inv', inv); write('invp', invPend); break; }
      catch (e) { if (e.status !== 409 && e.status !== 422) throw e; }
    }
  } catch (e) { console.warn('cadeaux', e); } finally { invBusy = false; }
}
function offrir(c) {
  if (!cad || !c || points() < c.cout) return null;
  const h = humeurNow(), r = accueilCadeau(h, c, { recus: inv.recus, aujourdhui: today() }), apres = humeurApres(h, c, r.niveau);
  const o = { id: c.id, le: today(), h, niveau: r.niveau, cout: c.cout };
  inv = { depense: (inv.depense || 0) + c.cout, recus: [...inv.recus, { id: o.id, le: o.le, h, niveau: o.niveau }] }; invPend.push(o); write('inv', inv); write('invp', invPend); invFlush();
  if (apres) write('humo', { h: apres, jusqu: Date.now() + 2 * 36e5 });
  const t = choisir(cad.reactions?.[r.niveau], { humeur: h, dits, vars: { cadeau: c.nom } }) || c.nom; write('dits', dits);
  return { niveau: r.niveau, texte: t };
}
const cadIco = c => c.ico && /^data:image\/png;base64,[\w+/=]+$/.test(c.ico) ? `<img class="cadi" src="${c.ico}" alt="">` : esc(c.emoji);
const CAD_PAL = [['#c0531a', '#f3d9c4'], ['#1f6b4a', '#d3e6da'], ['#7a3b69', '#ead8e5'], ['#2f5d8a', '#d6e3f0'], ['#a1382d', '#f1d6d2'], ['#8a6d1e', '#efe5c6']];
// Gestes gratuits : 3 par jour, même accueil que les cadeaux (humeur × natures), un geste répété dans la journée compte moins
const gestesRestants = () => { const g = read('gjour', null); return g?.jour === today() ? Math.max(0, 3 - g.ids.length) : 3; };
function geste(g) {
  if (!cad || !g || !gestesRestants()) return null;
  const gj = read('gjour', null), ids = gj?.jour === today() ? gj.ids : [], h = humeurNow();
  const r = accueilCadeau(h, { id: 'g' + g.id, natures: g.natures }, { recus: ids.map(id => ({ id, le: today() })), aujourdhui: today() }), apres = humeurApres(h, g, r.niveau);
  write('gjour', { jour: today(), ids: [...ids, 'g' + g.id] });
  if (apres) write('humo', { h: apres, jusqu: Date.now() + 2 * 36e5 });
  const t = choisir(cad.reactionsG?.[r.niveau], { humeur: h, dits }) || g.nom; write('dits', dits);
  return { niveau: r.niveau, texte: t };
}
const CAD_POSE = { adore: 'clin', bien: 'the', bof: 'dos', rate: 'dos' };
function cadeauxSheet(tab = 'boutique', rep = null) {
  const L = cad?.cadeaux || [], pts = points();
  let sel = read('cadjour', null); // six au hasard, une seule fois par jour : pas de relance
  if (!sel || sel.jour !== today()) { sel = { jour: today(), ids: [...L].sort(() => Math.random() - .5).slice(0, 6).map(c => c.id) }; write('cadjour', sel); }
  const mel = sel.ids.map(id => L.find(c => c.id === id)).filter(Boolean);
  const tabs = `<div class="cadtabs"><button class="${tab === 'boutique' ? 'on' : ''}" data-cadtab="boutique">Paquets</button><button class="${tab === 'gestes' ? 'on' : ''}" data-cadtab="gestes">Gestes</button><button class="${tab === 'inv' ? 'on' : ''}" data-cadtab="inv">Inventaire · ${inv.recus.length}</button></div>`;
  const body = tab === 'boutique'
    ? `<div class="cadgrid">${mel.map((c, k) => `<button class="cadg" style="--a:${CAD_PAL[k % 6][0]};--b:${CAD_PAL[k % 6][1]}" data-cad="${c.id}"${c.cout > pts ? ' disabled' : ''}><s class="rv"></s><s class="rh"></s><s class="bow"></s><i>${cadIco(c)}</i><span>${esc(c.nom)}</span><b>${c.cout ? c.cout + ' pts' : 'gratuit'}</b></button>`).join('')}</div>`
    : tab === 'gestes'
    ? `<div class="cadges">${(cad?.gestes || []).map(g => `<button data-ges="${g.id}"${gestesRestants() ? '' : ' disabled'}><span>${esc(g.nom)}</span><small>gratuit</small></button>`).join('')}</div><p class="hint">${gestesRestants() ? plural(gestesRestants(), 'geste') + ' aujourd’hui' : 'Plus de geste aujourd’hui. Demain.'}</p>`
    : `<div class="cadinv">${[...inv.recus].reverse().map(r => { const c = L.find(x => x.id === r.id); return c ? `<div><span class="cadn">${cadIco(c)} ${esc(c.nom)}</span><small>${frDate(r.le, { day: 'numeric', month: 'short' })} · ${{ adore: 'adoré', bien: 'bien reçu', bof: 'bof', rate: 'raté' }[r.niveau]}</small></div>` : ''; }).join('') || '<p class="empty">Rien encore. Elle attend.</p>'}</div>`;
  const reac = rep ? `<div class="cadrep"><img data-av="${unePose(CAD_POSE[rep.niveau])}" alt=""><p>${esc(rep.texte)}</p></div>` : '';
  const html = `<p class="cadpts"><b>${pts}</b> points <small>(1 par tâche cochée)</small></p>${reac}${tabs}${body}`;
  const ouvert = ov && !ov.hidden && $('#ovT')?.textContent === 'Cadeaux pour Runa', pan = ouvert ? $('.pan', ov) : layer('Cadeaux pour Runa', '');
  $('.pb', pan).innerHTML = html;
  $$('[data-cadtab]', pan).forEach(b => b.onclick = () => cadeauxSheet(b.dataset.cadtab));
  $$('[data-ges]', pan).forEach(b => b.onclick = () => { const r = geste((cad.gestes || []).find(x => x.id === +b.dataset.ges)); if (r) { cadeauxSheet(tab, r); $('.pb', ov).scrollTop = 0; } });
  $$('[data-cad]', pan).forEach(b => b.onclick = () => { const r = offrir(L.find(x => x.id === +b.dataset.cad)); if (r) { cadeauxSheet(tab, r); $('.pb', ov).scrollTop = 0; } });
}
let dits = read('dits', []) || [];
// Une phrase selon l'humeur, la complicité et ce qui a déjà été dit
/* Humeur du moment. L'automate écrit chaque matin le fil de la journée dans JSON_RUNA.json (lever, glissements, sautes d'humeur, faim, fatigue) :
   l'appli le lit à l'heure qu'il est, donc même humeur partout. Seuls deux cas se décident ici : elle boude après une longue absence, elle sursaute s'il revient aussitôt. */
let ouvertA = Date.now(); // dernière fois que l'appli est revenue à l'écran
function humeurNow() {
  const ho = read('humo', null); if (ho && ho.jusqu > Date.now()) return ho.h;
  const abs = absence();
  if (abs > 36 * 36e5) return 'vexee';
  if (abs && abs < 10 * 6e4 && hash(vuAvant) % 4 === 0 && Date.now() - ouvertA < 2 * 6e4) return 'etonnee';
  return episodeNow()?.h || etatR.humeur;
}
const episodeNow = () => { const d = new Date(); return episode(etatR, today(), addDays(today(), -1), d.getHours() + d.getMinutes() / 60); };
const phraseR = (l, vars = {}) => { const t = choisir(l, { humeur: humeurNow(), niveau: sedNiv(), dits, vars }); if (t) write('dits', dits); return t; };
// Phrase d'écran : gardée toute la journée pour ne pas changer à chaque affichage
function phraseJour(cle, vars = {}) {
  if (estDoux() || !tph[cle]) return '';
  let m = read('motj', null); if (m?.jour !== today()) m = { jour: today(), t: {} };
  const k = cle + (vars.n ?? '') + (humeurNow() || ''); if (!(k in m.t)) { m.t[k] = phraseR(tph[cle], vars); write('motj', m); }
  return m.t[k];
}
// Elle ne commente pas tout : environ deux tuiles sur cinq chaque jour, jamais les mêmes
// Phrase de l'accueil : une nouvelle à chaque ouverture et toutes les 30 min (pas gardée la journée), stable tant qu'on reste dessus
const ptr = new Map();
function phraseTranche(cle, vars = {}) {
  if (estDoux() || !tph[cle]) return '';
  const k = cle + (vars.n ?? '') + (humeurNow() || '') + SESSION + Math.floor(Date.now() / 18e5); if (!ptr.has(k)) ptr.set(k, phraseR(tph[cle], vars)); return ptr.get(k);
}
// Texte en haut d'un écran : phrase de l'humeur du moment si le fichier de voix en a une, sinon la phrase de secours de runa.js
const CLEF_P = (e, n, n2) => e === 'afaire' ? (n2 > 0 ? ['p_afaire_retard', n2] : n ? ['p_afaire_ok', n] : null) : e === 'boite' ? (n ? ['p_boite', n] : ['p_boite_vide', 0]) : e === 'notes' ? (n ? ['p_notes', n] : null) : e === 'agenda' ? (n ? ['p_agenda', n] : null) : null;
function parleH(e, n, seed, n2 = 0) { const c = CLEF_P(e, n, n2); return (c && phraseTranche(c[0], { n: c[1] })) || parle(e, n, seed + SESSION, n2); }
const mot = k => { const t = hash(today() + k) % 5 < 2 ? phraseJour(k) : ''; return t ? `<i class="mot">${esc(t)}</i>` : ''; };
async function chbGet() {
  if (chbDone || !ghReady()) return; chbDone = true;
  try { const f = await gh(`/contents/JSON_CHAMBRAGES.json?ref=${encodeURIComponent(cfg.branch)}`); chb = JSON.parse(b64d(f.content)); write('chb', chb); } catch (e) { if (e.status !== 404) console.warn('chambrages', e); }
}
function chambrer(id) {
  const L = chb?.[id]?.length ? chb[id] : chb?._defaut; if (!Array.isArray(L) || !L.length) return;
  let k; do k = Math.floor(Math.random() * L.length); while (L.length > 1 && L[k] === chbLast[id]);
  chbLast[id] = L[k]; toast(String(L[k])); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 6000);
}
async function cptLoad() {
  if (!ghReady()) return;
  try { const f = await cptGet(); cpt = { sha: f.sha, d: JSON.parse(b64d(f.content)) }; cptPend.forEach(o => cptApply(cpt.d, o)); write('cpt', cpt); } catch (e) { if (e.status !== 404) console.warn('compteurs', e); }
  cptFlush();
}
async function cptFlush() {
  if (cptBusy || !cptPend.length || !ghReady()) return;
  cptBusy = true;
  try {
    for (let k = 0; k < 3; k++) {
      const f = await cptGet(), d = JSON.parse(b64d(f.content)); cptPend.forEach(o => cptApply(d, o));
      try { const r = await gh('/contents/' + CPT_F, { method: 'PUT', body: { message: 'Cerveau : compteurs', content: b64e(JSON.stringify(d, null, 1) + '\n'), branch: cfg.branch, sha: f.sha } }); cpt = { sha: r.content.sha, d }; cptPend = []; write('cpt', cpt); write('cptp', cptPend); break; }
      catch (e) { if (e.status !== 409 && e.status !== 422) throw e; }
    }
  } catch (e) { console.warn('compteurs', e); } finally { cptBusy = false; }
}
function cptMount(pan, fixed, host) { // fixed = jour imposé (note du Journal), host = où l'insérer
  const br = host || $('.br', pan); if (!br) return;
  const box = document.createElement('div'); box.className = 'cpt'; br.append(box);
  let vis = false, news = false, back = 0; // back = jours en arrière (0 = aujourd'hui)
  const day = () => fixed || addDays(today(), -back), lab = () => back ? (back === 1 ? 'Hier' : new Date(day() + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' })) : "Aujourd'hui";
  const ICN = { eye: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.8"/>', news: '<path d="M5 4h11v16H7a2 2 0 0 1-2-2zM16 8h3v10a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h3"/>' };
  const btn = (a, ic, on, lab, slash) => `<button class="cb" ${a} aria-label="${lab}" aria-pressed="${on}"><svg class="ci" viewBox="0 0 24 24">${ICN[ic]}${on || !slash ? '' : '<path d="M4 4l16 16"/>'}</svg></button>`;
  const draw = () => {
    const L = cptList(), d = day(), top = L.filter(c => !c.parent), V = fixed ? null : $('.veille', br);
    if (V) V.hidden = !news;
    box.innerHTML = (vis && L.length ? `<h3>Compteurs</h3>${fixed ? '' : `<div class="cday"><button class="cb" data-cd="1" aria-label="Jour précédent">‹</button><b>${esc(lab())}</b><button class="cb" data-cd="-1" aria-label="Jour suivant"${back ? '' : ' disabled'}>›</button></div>`}${top.flatMap(c => [c, ...cptSubs(L, c)]).map(c => `<div class="cr${c.parent ? ' sub' : ''}"><span class="cic">${cptIco(c)}</span><div><b>${esc(c.nom)}</b><small>cumul : ${cptTot(c)}</small></div><em>${cptDay(c, d)}</em><button class="cb" data-cm="${esc(c.id)}" aria-label="Moins un">−</button><button class="cb" data-cp="${esc(c.id)}" aria-label="Plus un">+</button></div>`).join('')}` : '') + (V || L.length ? `<div class="ceye">${V ? btn('data-cn', 'news', news, (news ? 'Masquer' : 'Afficher') + ' les news du jour') : ''}${L.length ? btn('data-ce', 'eye', vis, (vis ? 'Masquer' : 'Afficher') + ' les compteurs', 1) : ''}</div>` : '');
  };
  box.onclick = e => {
    const t = e.target.closest('[data-ce],[data-cn],[data-cm],[data-cp],[data-cd]'); if (!t) return;
    if ('ce' in t.dataset) vis = !vis;
    else if ('cd' in t.dataset) back = Math.max(0, Math.min(30, back + +t.dataset.cd));
    else if ('cn' in t.dataset) news = !news;
    else { const n = 'cp' in t.dataset ? 1 : -1, id = t.dataset.cp || t.dataset.cm, c = cptList().find(x => x.id === id); const pr = c && c.parent && cptList().find(x => x.id === c.parent); if (!c || (n < 0 && !cptDay(c, day())) || (n > 0 && c.parent && !cptDay(pr || {}, day()))) return; const o = [id, day(), n]; cptApply(cpt.d, o); cptPend.push(o); write('cpt', cpt); write('cptp', cptPend); clearTimeout(cptTimer); cptTimer = setTimeout(cptFlush, 2000); if (n > 0) chambrer(id); }
    draw();
  };
  chbGet(); draw(); cptLoad().then(() => { if (box.isConnected) draw(); });
}
// Minuteur de « Et maintenant ? » : on garde l'heure de fin, il continue fenêtre (ou appli) fermée
let chrono = read('chrono'); // { path, raw, mn, fin, dit } ou null
const setChrono = c => { chrono = c; write('chrono', c); };
const resteChrono = () => Math.max(0, Math.round((chrono.fin - Date.now()) / 1000));
const texteChrono = s => s ? `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : 'Temps !';
const FIN_CHRONO = 'Temps écoulé. Fini ? Sinon, dix minutes de plus se négocient.';
// Tâche en cours ; oubliée si elle est cochée ou modifiée ailleurs, ou une heure après la fin
function tacheChrono(I) {
  if (!chrono) return null;
  const t = I.tasks.find(t => !t.done && t.path === chrono.path && t.raw === chrono.raw);
  if (!t || Date.now() > chrono.fin + 36e5) { setChrono(null); return null; }
  return t;
}
function ticChrono() {
  if (!chrono) return;
  const s = resteChrono(), b = $('#mB');
  $$('[data-chrono]').forEach(e => { e.textContent = texteChrono(s); e.classList.toggle('fin', !s); });
  if (b) b.style.width = (100 - s / (chrono.mn * 60) * 100) + '%';
  if (s || chrono.dit) return;
  setChrono({ ...chrono, dit: true }); vibrate();
  const say = $('#mSay'); if (say) say.textContent = FIN_CHRONO; else toast(FIN_CHRONO);
}
setInterval(ticChrono, 1000);
function maintenant(ignore = []) {
  const I = buildIndex(), near = new Set(presque(ninetyItems(I), 70).map(p => p.path));
  const cand = I.tasks.filter(t => !t.done && inS2(t)).map(t => ({ key: t.path + '#' + t.raw, text: plain(t.text), due: t.due, near: near.has(t.path), t }));
  const tc = tacheChrono(I), c = tc ? { text: plain(tc.text), due: tc.due, t: tc } : prochaine(cand, today(), ignore);
  if (!c) { layer('Et maintenant ?', `${avIm('repos', '', 'avs')}<p class="say-b">${esc(ignore.length ? 'Plus rien d’autre à te proposer. Tu as fait le tour : respire, ou capture une idée.' : phrase('rien', today()))}</p><div class="btns"><button class="btn" data-cap>＋ Capturer une idée</button></div>`); return; }
  const t = c.t, mn = minutes(c.text), seed = today() + ignore.length;
  const pan = layer('Et maintenant ?', `${avIm('defi', c.text, 'avs')}<p class="say-b" id="mSay">${esc(tc && !resteChrono() ? FIN_CHRONO : defi(c, seed))}</p>
    <div class="defi"><h3>${inline(t.text)}</h3><div class="meta"><a href="#" data-open="${esc(t.path)}">${esc(t.note.title)}</a>${t.due ? ' · ' + dueLabel(t.due) : ''}</div></div>
    <div class="timer"${tc ? ' data-chrono' : ''}>${texteChrono(tc ? resteChrono() : mn * 60)}</div><div class="bigbar"><i id="mB" style="width:0"></i></div>
    <div class="btns"><button class="btn" id="mGo">${tc ? 'C’est fait ✓' : 'Je m’y mets'}</button><button class="btn line" id="mOther">${tc ? 'Arrêter' : 'Une autre'}</button></div>
    <div class="btns"><button class="btn line" id="mOpen">Ouvrir la tâche</button></div>`);
  if (tc) ticChrono();
  $('#mOther', pan).onclick = () => { if (!tc) return maintenant([...ignore, c.key]); setChrono(null); render(); maintenant(); };
  $('#mOpen', pan).onclick = () => openThread(t.path, t.line, t.raw);
  const finish = () => {
    if (!toggleLine(t.path, t.line, t.raw)) return;
    setChrono(null);
    ping($('#mGo', pan) || pan); render();
    const n = buildIndex().tasks.filter(x => x.done && x.doneAt === today()).length;
    $('.pb', ov).innerHTML = `${avIm('victoire', c.text, 'avs')}<p class="say-b">${esc(motVictoire(c.text, seed))}</p><div class="defi"><h3>${plural(n, 'victoire')} aujourd’hui</h3><div class="meta">« ${esc(c.text)} » est rayée.</div></div><div class="btns"><button class="btn" id="mAgain">Et maintenant ?</button><button class="btn line" data-close>Je souffle</button></div>`;
    $('#mAgain', ov).onclick = () => maintenant();
  };
  $('#mGo', pan).onclick = () => {
    if (tc) return finish();
    setChrono({ path: t.path, raw: t.raw, mn, fin: Date.now() + mn * 6e4 }); render(); maintenant();
  };
}
// Message délicat : brouillon sans IA ; avec une clé API, Runa peut le réécrire
function delicat() {
  let type = MESSAGES[0][0], ton = TONS[0][0];
  const chips = (id, L) => `<div class="chips" id="${id}">${L.map(([v, l], i) => `<button type="button" class="chip ${i ? '' : 'on'}" data-v="${v}">${esc(l)}</button>`).join('')}</div>`;
  const pan = layer('Message délicat', `${avIm('delicat', '', 'avs')}<p class="say-b">Dire non, relancer, annoncer un retard : on part d’un brouillon, tu le fais tien.</p>
    <span class="sub">Type de message</span>${chips('mdT', MESSAGES)}<span class="sub">Ton</span>${chips('mdN', TONS)}
    <div class="fld"><label for="mdW">À qui ? (prénom)</label><input id="mdW" autocomplete="off"></div>
    <div class="fld"><label for="mdS">De quoi ? (devis, facture, rendez-vous…)</label><input id="mdS" autocomplete="off"></div>
    <textarea class="mout" id="mdO" aria-label="Brouillon"></textarea>
    <div class="btns"><button class="btn" id="mdC">Copier</button>${cfg.aiKey ? '<button class="btn line askbtn" id="mdAI">◆ Runa le réécrit</button>' : ''}</div><p class="hint" id="mdH"></p>`, { page: true });
  const O = $('#mdO', pan), gen = () => { O.value = message(type, { nom: $('#mdW', pan).value, sujet: $('#mdS', pan).value, ton }); };
  chipGroup(pan, 'mdT', v => { type = v; gen(); }); chipGroup(pan, 'mdN', v => { ton = v; gen(); });
  $('#mdW', pan).oninput = $('#mdS', pan).oninput = gen; gen();
  $('#mdC', pan).onclick = () => navigator.clipboard?.writeText(O.value).then(() => toast('Message copié'), () => toast('Copie impossible : sélectionne le texte'));
  const ai = $('#mdAI', pan);
  if (ai) ai.onclick = async () => {
    if (!navigator.onLine) return toast('Pas de réseau');
    ai.disabled = true; $('#mdH', pan).textContent = 'Runa réfléchit…';
    const conv = { model: aiModel(), sys: PERSONA + '\nTu réécris des messages délicats (dire non, relancer, annoncer un retard). Réponds uniquement par le message final, prêt à envoyer, en français, sans commentaire. Garde le vouvoiement du brouillon, reste poli et net, ne rajoute aucun fait inventé, garde les [crochets] à compléter.', msgs: [{ role: 'user', content: O.value }], cost: 0, log: [] };
    try { const r = await aiRun(conv); if (r) O.value = r.trim(); $('#mdH', pan).textContent = `Réécrit par Runa · ${cents(conv.cost)}`; } catch (e) { $('#mdH', pan).textContent = '✗ ' + e.message; }
    ai.disabled = false;
  };
}

function calGuide() {
  layer('Relier Google Agenda', `<p class="lead" style="margin-top:0">Tes rendez-vous arrivent dans Cerveau <em>titre et heure seulement</em> : ni lieu, ni description, ni invités.</p>
    <ol class="guide">
      <li><b>Copie l’adresse secrète de ton agenda.</b> Sur ordinateur : Google Agenda → ⚙ Paramètres → ton agenda à gauche → « Intégrer l’agenda » → <b>Adresse secrète au format iCal</b> → copier.</li>
      <li><b>Choisis une clé</b> : une phrase que toi seul connais (ex. trois mots). Elle sert à chiffrer les titres.</li>
      <li><b>Range les deux dans GitHub</b> (dépôt privé → Settings → Secrets and variables → Actions → New repository secret) : <code>CAL_ICS_URL</code> = l’adresse, <code>CAL_KEY</code> = la clé.</li>
      <li><b>Saisis la même clé ici</b>, dans les réglages de Cerveau, sur chaque appareil.</li>
    </ol>
    <p class="hint">4 fois par jour (vers 7 h 45, 12 h 15, 17 h 15 et 21 h 15), GitHub lit ton agenda, garde titre et heure, chiffre les titres et les range dans ton dépôt. Sans la clé, personne ne peut les lire, moi compris. Tu choisis ce que tu me montres avec « Analyser ».</p>
    <div class="btns"><button class="btn" data-act="calkey">Saisir la clé</button></div>`);
}

// Mini bloc d'instruments en tête de chaque écran (touche HUD)
const z3 = n => String(n);
const RUNE = { raidho: 'M7 3v18M7 3l10 6.5L7 16l10.5 5', sowilo: 'M17 3 8 11.5l8 1L7 21', berkano: 'M7 3v18M7 3l9 4.5L7 12l9 4.5L7 21', othala: 'M12 3l6 6-6 6-6-6zM12 15l-6 6M12 15l6 6' };
const runeSvg = (n = 'raidho', size) => `<svg viewBox="0 0 24 24" ${size ? `width="${size}" height="${size}" ` : ''}aria-hidden="true"><path d="${RUNE[n]}"/></svg>`;
const ring = () => `<svg class="mr" viewBox="0 0 24 24" aria-hidden="true"><path class="b" d="${RUNE.raidho}"/></svg>`;
const hudm = (left, right = '', cls = '') => `<div class="hudm ${cls}" aria-hidden="true">${ring()}<span>${left}</span>${right ? `<span class="rt">${right}</span>` : ''}</div>`;
const askRow = x => `<button class="row" data-open="${esc(x.path)}"><span class="gl ask">◆</span><span class="m"><span class="t">${esc(x.title)}</span><span class="s">${esc(plain(x.fm.consigne || '') || excerpt(x) || 'Consigne dans la note')}</span></span><span class="r">${x.fm.demande ? frDate(x.fm.demande, { day: 'numeric', month: 'short' }) : ''}</span></button>`;
const GROUPES = [['Inspiration', 'Images, références, idées qui donnent envie'], ['Technique', 'Comment faire : réglages, outils, méthodes'], ['Planning', 'Organisation, routines, calendriers'], ['Modèles', 'Gabarits à recopier'], ['Clients', 'Une fiche par client ou public visé'], ['Recettes', 'Un travail réussi à refaire à l’identique (mail, devis, récap)'], ['Astuces', 'Trucs courts, avec un tag (bouton 💡 d’une note)']];
const groupesRessources = () => { const have = [...new Set(buildIndex().idx.filter(y => y.kind === 'ressource' && y.sub).map(y => y.sub))].sort((a, b) => a.localeCompare(b, 'fr')); return [...have, ...GROUPES.map(g => g[0]).filter(g => !have.some(h => norm(h) === norm(g)))]; };
const groupChips = id => `<div class="chips" id="${id}">${['', ...groupesRessources()].map(g => `<button type="button" class="chip ${g ? '' : 'on'}" data-v="${esc(g)}">${esc(g || 'Sans groupe')}</button>`).join('')}</div>`;
const groupDir = g => dirOf('ressource') + (g ? '/' + g.split(' / ').join('/') : '');
const locOf = x => [x.dom, KIND(x.kind)?.short, x.sub].filter(Boolean).join(' › ');
const noteRow = (x, _i, sub) => `<button class="row" data-open="${esc(x.path)}" data-dn="${esc(x.path)}"><span class="gl${x.ask ? ' ask' : ''}">${x.ask ? '◆' : dot(x.dom) || '<span class="dot" style="--c:var(--line)"></span>'}</span><span class="m"><span class="t">${esc(x.title)}</span><span class="s">${esc(sub || [locOf(x), excerpt(x)].filter(Boolean).join(' · '))}</span></span><span class="r">${x.stamp ? frDate(new Date(x.stamp).toISOString().slice(0, 10), { day: 'numeric', month: 'short' }) : ''}</span></button>`;

const ditsCol = new Map(); // une phrase reste la même pendant une demi-heure, l'écran se redessine souvent
initCollections({
  cfg, layer, closeLayer, toast, read, write, ico, maj: () => render(),
  aller: s => { markScroll(); view = 'notes'; ndir = '@collections' + (s ? '/' + s : ''); nq = ''; saveUI(); track(); scrollTo({ top: 0 }); render(); },
  retrouver: () => { markScroll(); ndir = ''; track(); scrollTo({ top: 0 }); render(); }, voix: () => (tphGet(), Object.keys(tph).length + (estDoux() ? 'd' : '')),
  pose: (lieu, graine = '') => avIm(lieu, graine, 'cut'),
  dire: (cle, vars, defaut) => { if (estDoux() || !tph[cle]) return defaut; const k = cle + JSON.stringify(vars) + Math.floor(Date.now() / 18e5); if (!ditsCol.has(k)) ditsCol.set(k, phraseR(tph[cle], vars)); return ditsCol.get(k) || defaut; }
});
function shell() {
  document.body.innerHTML = `<div id="fond" aria-hidden="true"></div><div id="compagne" aria-hidden="true"></div><div class="app">
    <aside class="side">
      <div class="brand">${ring()}Cerveau</div><div class="kick">Avec Runa · PARA</div>
      <button class="btn capb" data-cap>${ico('plus', 18)} Capturer <span style="margin-left:auto;font:500 11px var(--mono);opacity:.6">N</span></button>
      ${['today', 'agenda', 'afaire', 'boite', 'notes'].map(v => `<button class="nav" data-view="${v}">${ico({ today: 'today', agenda: 'cal', boite: 'inbox', afaire: 'task', notes: 'notes' }[v], 18)}${VIEWS[v]}<span class="c" data-count="${v}"></span></button>`).join('')}
      <div class="sep">Domaines</div>
      <div id="sideDoms"></div>
      <div class="sep">Outils</div>
      <button class="nav" data-act="review">${ico('review', 18)}Revue de la semaine</button>
      <button class="nav" data-act="search">${ico('search', 18)}Aller à<span class="c">/</span></button>
      <button class="nav" data-act="maintenant">${ico('sowilo', 18)}Et maintenant ?</button>
      <button class="nav" data-act="presque">${ico('berkano', 18)}Presque finis</button>
      <button class="nav" data-act="delicat">${ico('othala', 18)}Message délicat</button>
      <button class="nav" data-act="chat">${ico('chat', 18)}Parler à Runa</button>
      <button class="nav" data-act="memoire">${ico('rune', 18)}Mémoire de Runa</button>
      <div class="bottom"><span data-sync class="sync"></span><span data-synct style="flex:1"></span><button class="ib" data-act="settings" aria-label="Réglages">${ico('set')}</button></div>
    </aside>
    <main class="main"><div class="col">
      <header class="top"><div class="tt"><div class="kick" id="kick"></div><h1 id="ttl"></h1></div>
        <div class="acts"><button class="ib" data-act="orga" id="orgaB" aria-label="Organiser l’accueil" title="Organiser l’accueil">${ico('edit')}</button><button class="ib" data-act="chat" aria-label="Parler à Runa" title="Parler à Runa">${ico('chat')}</button><button class="ib net-b" data-act="reseau" aria-label="Vue réseau" title="Vue réseau">${ico('net')}</button><button class="ib" data-act="sync" aria-label="Synchroniser"><span data-sync class="sync"></span></button><button class="ib" data-act="search" aria-label="Aller à une note">${ico('search')}</button><button class="ib" data-act="settings" aria-label="Réglages">${ico('set')}</button></div>
      </header>
      <div id="view"></div>
      <details class="appsd"><summary>Mes applis</summary><nav class="apps" aria-label="Mes applis">${APPS.map(([n, e, u, s]) => `<a href="${u}" target="_blank" rel="noopener" title="${n}" aria-label="${n}">${ico(e)}<span>${s}</span></a>`).join('')}<a href="#" data-act="work" title="Parler à Runa (session Claude)" aria-label="Parler à Runa (session Claude)">${ico('rune')}<span>Runa</span></a></nav></details>
      <p class="foot">Cerveau · v3.10.0</p>
    </div></main>
    <nav class="tabs">
      <button data-view="today">${ico('today')}Aujourd’hui</button><button data-view="afaire">${ico('task')}À faire</button>
      <button class="plus" data-cap aria-label="Capturer">${ico('plus')}<span class="bdg" id="bdg" hidden></span></button>
      <button data-view="agenda">${ico('cal')}Agenda</button><button data-view="notes">${ico('notes')}Retrouver</button>
    </nav></div>`;
  const top = $('.top');
  addEventListener('scroll', () => top.classList.toggle('stuck', scrollY > 8), { passive: true });
}

function render() {
  TK = [];
  const I = buildIndex();
  const late = I.tasks.filter(t => !t.done && t.due && t.due < today());
  const enColl = view === 'notes' && ndir.startsWith('@collections'); document.body.classList.toggle('cozy', enColl);
  $('#kick').innerHTML = enColl ? '' : view === 'today' ? `<span data-sync class="sync"></span>${esc(cap1(frDate(today(), { weekday: 'long', day: 'numeric', month: 'long' })))}` : esc(sphere || 'Tous les domaines');
  const hi = new Date().getHours() < 18 && new Date().getHours() >= 5 ? 'Bonjour' : 'Bonsoir';
  $('#ttl').innerHTML = view === 'today' ? (cfg.prenom ? `${hi}<span class="nm">, ${esc(cfg.prenom)}.</span>` : hi + '.') : esc(enColl ? collectionsTitle(ndir) : VIEWS[view]);
  poserFete();
  document.body.dataset.ecran = view; // pas data-view : réservé aux boutons de navigation
  const bdg = $('#bdg'); bdg.hidden = !I.box.length; bdg.textContent = I.box.length;
  const counts = { boite: I.box.length || '', afaire: I.tasks.filter(t => !t.done && t.due && t.due <= today() && inS2(t)).length || '', notes: notesOf(I).n };
  $$('[data-count]').forEach(el => { el.textContent = counts[el.dataset.count] ?? ''; el.parentElement.setAttribute('aria-label', VIEWS[el.dataset.count] + (el.textContent ? ', ' + el.textContent : '')); });
  $('#sideDoms').innerHTML = [['', 'Tout'], ...SPHERES.map(s => [s.id, s.id])].map(([k, l]) => `<button class="nav ${sphere === k ? 'on' : ''}" data-sph="${esc(k)}">${k ? dot(k) : '<span class="dot" style="--c:var(--ink)"></span>'}${esc(l)}</button>`).join('');
  $$('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === view));
  const html = { today: vToday, agenda: vAgenda, afaire: vAFaire, notes: vNotes, boite: vBoite }[view](I, late), vw = $('#view');
  if (html !== lastHTML) {
    const q = $('#qT'), v = q?.value, f = q && document.activeElement === q && [q.selectionStart, q.selectionEnd]; // la synchro redessine : la saisie en cours reste
    vw.innerHTML = html; lastHTML = html; bindView(); hydrate(vw);
    if (enColl) mountCollections(ndir);
    const n = v && $('#qT'); if (n) { n.value = v; n.oninput(); if (f) { n.focus({ preventScroll: true }); n.setSelectionRange(...f); } }
  }
  const clk = new Date().toLocaleTimeString('fr-FR'); $$('[data-clock]').forEach(c => c.textContent = clk);
  if (!splashing && boot && meta.last) { boot = false; bootFX($('#view')); }
  if (!splashing && view === 'today' && !typingDone && meta.last && !$('.lead')?.dataset.t) typeLead(); // relance si l'écran a été redessiné en pleine frappe
  paint(sstate, serr);
  $('#orgaB').hidden = view !== 'today'; majFond(); majCompagne(); majAvatar();
  const cp = $('[data-cpt]', ov || document), tc = cp && notes[cp.dataset.cpt] ? tasksOf(info(cp.dataset.cpt)) : []; if (tc.length) cp.textContent = `${tc.filter(t => t.done).length}/${tc.length} faites`; // cocher ne redessine que le corps de la note
  $$('[data-act=chat]').forEach(b => b.hidden = !cfg.aiKey); // sans clé API, seul 🛠️ reste
  net?.refresh(I);
  document.title = (I.box.length ? `(${I.box.length}) ` : '') + 'Cerveau';
}
// La phrase de Runa apparaît d'un coup, en fondu
let typed = false;
function typeLead() { typed = typingDone = true; $('.lead')?.classList.remove('wait'); }
// Chemin parcouru dans l'appli, Aujourd'hui en premier : [écran, dossier, recherche en cours, défilement]. Copié dans l'historique { nav }.
let trail = [['today', '', false]];
const sameStep = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
const step = () => view === 'notes' ? [view, ndir, !!nq.trim()] : [view, '', false];
// À appeler après un changement d'écran ou de dossier : revient si on y est déjà passé, sinon avance d'un cran
function track() {
  const h = step(), over = history.state?.ov ? 1 : 0, i = trail.findLastIndex(t => sameStep(t, h));
  if (i >= 0) { const n = trail.length - 1 - i + over; trail.length = i + 1; if (n) { skip.push(noop); history.go(-n); } return; }
  const tabs = !over && trail.length > 1 && !trail.at(-1)[1] && !trail.at(-1)[2] && h[0] !== trail.at(-1)[0]; // d'un onglet à l'autre : on n'empile pas
  if (tabs) trail.pop();
  trail.push(h); history[over || tabs ? 'replaceState' : 'pushState']({ nav: trail }, '');
}
function restore(nav) {
  const t = !nav ? [['today', '', false]] : nav.length <= trail.length ? trail.slice(0, nav.length) : nav, l = t.at(-1);
  if (t.length === trail.length && sameStep(l, trail.at(-1))) return;
  const y = trail[t.length - 1]?.[3] || 0;
  trail = t.map(x => [...x]); if (l[0] !== view) boot = true; view = l[0]; if (view === 'notes') { ndir = l[1]; if (!l[2]) nq = ''; }
  saveUI(); render(); scrollTo({ top: y });
}
const markScroll = () => { trail.at(-1)[3] = scrollY; };
function go(v) { if (ALIAS[v]) { todoMode = ALIAS[v][1]; v = ALIAS[v][0]; } markScroll(); if (v !== view) boot = true; else if (v === 'notes') { ndir = ''; nq = ''; } view = v; saveUI(); track(); scrollTo({ top: 0 }); render(); }
// Les lignes de l'écran arrivent en cascade, une à une
let boot = true, splashing = false, lastHTML = '', typingDone = false;
function bootFX(root) {
  if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $$('.runa, .cta, .trio, .lbl, .list > .row, .duo > button, .chips, .qadd, details.para, .btns', root).forEach((n, i) => { n.classList.remove('rin'); void n.offsetWidth; n.style.setProperty('--d', (80 + Math.min(i, 14) * 45) + 'ms'); n.classList.add('rin'); });
}

/* ---------- Aujourd'hui ---------- */
// Accueil de fête : ciel teinté, flocons/confettis et bandeau ; « × » le masque pour la journée (gardé sur l'appareil)
const feteDuJour = () => { const f = fete(today()); return f && read('fetoff', '') !== today() ? f : null; };
function poserFete() {
  const b = document.body, f = view === 'today' ? feteDuJour() : null, s = b.style;
  if (!f) { delete b.dataset.fete; ['--sky-a', '--sky-b', '--sky-c', '--fete-top'].forEach(k => s.removeProperty(k)); $('.fetefx')?.remove(); return; }
  if (b.dataset.fete === f.id) return;
  b.dataset.fete = f.id; f.c.slice(0, 3).forEach((c, i) => s.setProperty(['--sky-a', '--sky-b', '--sky-c'][i], c + '66')); s.setProperty('--fete-top', f.c[3]);
  $('.fetefx')?.remove(); const fx = document.createElement('div'); fx.className = 'fetefx'; fx.setAttribute('aria-hidden', 'true');
  fx.innerHTML = Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 7.3 + 3) % 100}%;animation-delay:${-(i * 1.7 % 11).toFixed(1)}s;animation-duration:${9 + i % 5 * 2}s;font-size:${14 + i % 4 * 5}px">${f.e[i % f.e.length]}</i>`).join('');
  b.appendChild(fx);
}
function feteHTML() { const f = feteDuJour(); return f ? `<div class="fete"><span class="fe">${f.e[0]}</span><p>${esc(phraseTranche('f_' + f.id) || f.mot)}</p><button class="fx" data-act="fetoff" aria-label="Masquer l’accueil de fête">×</button></div>` : ''; }
function vToday(I, lateAll) {
  if (!ghReady() && !Object.keys(notes).length) return `<p class="lead">Bienvenue. Pour retrouver tes notes sur le téléphone <em>et</em> l'ordinateur, connecte-toi.</p><div class="btns"><button class="btn" data-act="login">Se connecter</button><button class="btn line" data-act="settings">Réglages</button></div>`;
  if (ghReady() && !meta.last && !Object.keys(notes).length) return sstate === 'err' ? `<p class="lead">Impossible d'ouvrir le dépôt : ${esc(serr)}.</p><div class="btns"><button class="btn" data-act="settings">Vérifier les réglages</button></div>` : `<div class="spin"></div><p class="hint" style="text-align:center">Chargement de tes notes…</p>`;
  const T = I.tasks.filter(t => !t.done && inS2(t));
  const late = T.filter(t => t.due && t.due < today()).sort((a, b) => a.due.localeCompare(b.due)), tod = T.filter(t => t.due === today());
  const week = T.filter(t => t.due > today() && t.due <= addDays(today(), 7)).sort((a, b) => a.due.localeCompare(b.due));
  const projs = I.projs.filter(p => (p.fm.statut || 'actif') === 'actif' && inS(p)).sort((a, b) => (a.fm.echeance || '9').localeCompare(b.fm.echeance || '9'));
  const revDue = !UI.review || daysTo(UI.review) <= -7;
  const seed = today(), em = t => esc(t).replace(/^(\d+\s+\S+)/, '<em>$1</em>'), ditA = (c, n) => ([...late, ...tod].some(t => delicate(t.text + ' ' + t.note.title)) ? '' : phraseTranche('a_' + c, { n })) || accueil(c, n, SESSION + Math.floor(Date.now() / 18e5));
  const lead = late.length ? em(ditA('retard', late.length)) + ` Par « ${esc(plain(late[0].text))} » ?`
    : I.box.length > 5 ? em(ditA('boite', I.box.length))
    : tod.length ? em(ditA('jour', tod.length))
    : !projs.length ? `Aucun projet en cours${sphere ? ' ici' : ''}. Un projet, c'est un objectif avec une fin : <em>lance le premier</em>.`
    : revDue ? `Tout est calme. C'est <em>le bon moment pour la revue</em> de la semaine.`
    : esc(ditA('calme', 0));
  const done0 = I.tasks.filter(t => t.done && t.doneAt === today() && inF(t)).length, nin = presque(ninetyItems(I));
  const vic = `<div class="vic lk" data-act="recap" role="button" tabindex="0">${Array.from({ length: Math.max(5, Math.min(done0, 10)) }, (_, i) => `<i class="${i < done0 ? '' : 'o'}"></i>`).join('')}<span>${done0 ? plural(done0, 'victoire') : 'Aucune victoire pour l’instant'}${sedNiv() && !estDoux() ? ` · niveau ${sedNiv()}` : ''}</span></div>`;
  const pose = humeurPose();
  const runa = `<div class="runa"><div class="rune" data-act="doux" role="button" tabindex="0" aria-pressed="${estDoux()}" aria-label="Mode discret">${runeSvg('raidho')}<img data-av="${pose}" alt=""></div>${cad && !estDoux() ? '<button class="cadarr" data-act="cadeaux" aria-label="Cadeaux pour Runa">‹</button>' : ''}<div class="say"><p class="lead${typingDone ? '' : ' wait'}"><span class="pr">›</span>${lead}</p>${vic}</div></div>`;
  const mo = moment(new Date().getHours()), tc = tacheChrono(I), nT = late.length + tod.length, W = {};
  tphGet();
  const stat = (go, k, big, sub, warn, m = '') => `<button class="wst" ${go}><small>${k}</small><b>${big}</b><span${warn ? ' class="warn"' : ''}>${sub}</span>${m}</button>`;
  W.runa = { n: 'Runa', h: feteHTML() + runa };
  W.maint = { n: 'Et maintenant ?', h: `<button class="cta" data-act="maintenant">${runeSvg('sowilo')}<span>${tc ? `<b data-chrono>${texteChrono(resteChrono())}</b><small>${esc(plain(tc.text))}</small>` : '<b>Et maintenant ?</b>'}</span></button>` };
  W.ajout = { n: 'Ajouter une tâche', h: ajoutHTML(I) };
  const rac = (act, ic, nom, plus = '') => `<button class="rchip" data-act="${act}" aria-label="${nom}" title="${nom}">${ico(ic, 22)}${plus}</button>`;
  W.acces = { n: 'Raccourcis de Runa', h: `<div class="rchips">${rac('presque', 'berkano', `Presque finis : ${nin.length}`, nin.length ? `<b>${nin.length}</b>` : '')}${rac('delicat', 'othala', 'Message délicat')}${rac('recap', 'dagaz', mo === 'matin' ? 'Briefing' : mo === 'soir' ? 'Récap du soir' : 'Récap du jour')}${!localStorage.getItem(MUS) && /^https:\/\//i.test(cfg.musique || '') ? `<a class="rchip" href="${esc(cfg.musique)}" target="_blank" rel="noopener noreferrer" aria-label="Musique" title="Musique"><span aria-hidden="true">♪</span></a>` : ''}</div>` };
  W.n_faire = { n: TUILES.n_faire[0], h: stat('data-go="taches"', 'À faire', nT, late.length ? `dont ${late.length} en retard` : nT ? 'rien en retard' : 'journée libre', late.length, mot(late.length ? 'retard' : nT ? 'faire' : 'libre')) };
  const rdv = prochainRdv();
  W.n_rdv = { n: TUILES.n_rdv[0], h: stat('data-go="agenda"', 'Prochain rendez-vous', rdv ? rdv.h : '—', rdv ? esc(rdv.t) : ext['JSON_AGENDA.json'] ? 'plus rien à venir' : 'agenda non relié') };
  W.n_boite = { n: TUILES.n_boite[0], h: stat('data-view="boite"', 'Boîte', I.box.length, I.box.length ? 'à trier' : 'tout est rangé', 0, mot(I.box.length ? 'boite' : 'boite_vide')) };
  W.n_presque = { n: TUILES.n_presque[0], h: stat('data-act="presque"', 'Presque finis', nin.length, nin.length ? 'le dernier pas' : 'rien pour l’instant', 0, mot(nin.length ? 'presque' : 'presque_zero')) };
  const col = collectionsInfo();
  W.n_coll = { n: TUILES.n_coll[0], h: stat('data-act="collections"', 'Collections', col.n, col.retard.length ? `${col.retard.length} prêt${col.retard.length > 1 ? 's' : ''} en retard` : col.envies ? `${col.envies} envie${col.envies > 1 ? 's' : ''}` : 'mon étagère', col.retard.length) };
  W.n_semaine = { n: TUILES.n_semaine[0], h: stat('data-go="taches"', 'Cette semaine', week.length, week.length ? 'tâches à venir' : 'semaine calme') };
  const hier = I.tasks.filter(t => t.done && t.doneAt === addDays(today(), -1) && inF(t)).length;
  W.n_fait = { n: TUILES.n_fait[0], h: stat('data-act="recap"', 'Faites aujourd’hui', done0, `${pastille(done0, hier)} <span class="vs">vs hier</span>`, 0, mot(done0 ? 'fait' : 'fait_zero')) };
  const pc = done0 + nT ? Math.round(done0 * 100 / (done0 + nT)) : 0;
  W.prog = { n: TUILES.prog[0], h: `<button class="wst wprog" data-act="recap"><small>Aujourd’hui</small><span class="demiw">${demi(pc)}<b>${pc} %</b></span><span>${done0} faite${done0 > 1 ? 's' : ''}, ${nT} à faire</span>${mot(pc >= 100 ? 'prog_100' : pc >= 50 ? 'prog_50' : 'prog_0')}</button>` };
  const J = (n, d0 = 0) => Array.from({ length: n }, (_, i) => addDays(today(), i - n + 1 - d0)), faites = I.tasks.filter(t => t.done && t.doneAt && inF(t)).map(t => t.doneAt);
  const j14 = compter(faites, J(14)), s14 = somme(j14), p14 = somme(compter(faites, J(14, 14)));
  W.g_courbe = { n: TUILES.g_courbe[0], h: `<button class="wst" data-act="recap"><small>Faites · 14 jours</small><b>${s14}</b>${courbe(j14)}<span>${pastille(s14, p14)} <span class="vs">vs 14 jours avant</span></span>${mot(s14 >= p14 ? 'courbe_haut' : 'courbe_bas')}</button>` };
  const lundi = addDays(today(), -((new Date().getDay() + 6) % 7)), sem = Array.from({ length: 7 }, (_, i) => addDays(lundi, i)), cSem = sem.map(d => I.tasks.filter(t => t.due === d && inS2(t)).length);
  W.g_semaine = { n: TUILES.g_semaine[0], h: `<button class="wst" data-go="taches"><small>Charge de la semaine</small><span>${somme(cSem)} tâche${somme(cSem) > 1 ? 's' : ''} datée${somme(cSem) > 1 ? 's' : ''}</span>${barres(cSem, sem.indexOf(today()), ['L', 'M', 'M', 'J', 'V', 'S', 'D'])}</button>` };
  const ouv = T.filter(t => !t.done), parD = [...SPHERES.map(x => ({ n: x.id, v: ouv.filter(t => t.note.dom === x.id).length, c: `var(${x.v})` })), { n: 'Sans domaine', v: ouv.filter(t => !SPHERES.some(x => x.id === t.note.dom)).length, c: 'var(--mut)' }], totD = somme(parD.map(x => x.v));
  W.g_domaines = { n: TUILES.g_domaines[0], h: totD ? `<div class="wst"><small>Où vont tes tâches</small><div class="rw">${anneau(parD)}<ul class="leg">${parD.filter(x => x.v).map(x => `<li><i style="background:${x.c}"></i>${esc(x.n)} <b>${Math.round(x.v * 100 / totD)} %</b></li>`).join('')}</ul></div></div>` : '' };
  const pj = projs.slice(0, 3).map(x => { const ts = tasksOf(x), d = ts.filter(t => t.done).length; return `<button class="pjl" data-open="${esc(x.path)}"><span>${esc(x.title)}</span>${segments(d, ts.length)}<b>${d}/${ts.length}</b></button>`; });
  W.g_projets = { n: TUILES.g_projets[0], h: pj.length ? `<div class="wst"><small>Projets en cours</small>${pj.join('')}</div>` : '' };
  const next = T.filter(t => t.due > today()).sort((a, b) => a.due.localeCompare(b.due))[0], nb = UI.tod?.n?.taches || 6;
  W.taches = { n: TUILES.taches[0], h: lbl(`À faire aujourd’hui${nT ? ' · ' + nT : ''}`, 'Tout voir', 'taches') + (nT
    ? `<div class="list">${[...late, ...tod].slice(0, nb).map(t => taskRow(t)).join('')}</div>${nT > nb ? `<button class="morebtn" data-go="taches">+ ${nT - nb} autres</button>` : ''}`
    : `<div class="list"><p class="empty">Rien de prévu aujourd’hui.${next ? ` Prochaine : « ${esc(plain(next.text))} », ${dueLabel(next.due)}.` : ''}</p></div>`) };
  W.agenda = { n: TUILES.agenda[0], h: agendaHTML() };
  // Une seule tâche sans date à la fois, et seulement si la boîte ne déborde pas
  const nd = T.filter(t => !t.due).length, dt = I.box.length <= 3 && nd && dormante(T);
  W.sansdate = { n: TUILES.sansdate[0], h: dt ? lbl(`Sans date · ${nd}`, 'Tout voir', 'taches') + `<div class="list">${taskRow(dt)}</div>${datesHTML('Plus tard')}` : '' };
  W.perso = { n: TUILES.perso[0], h: persoHTML() };
  W.boulot = { n: TUILES.boulot[0], h: boulotHTML(stat) };
  W.pills = { n: TUILES.pills[0], h: todayPills() };
  W.duo = { n: TUILES.duo[0], h: `<div class="duo"><button data-act="review"><b>Revue de la semaine</b><small>${UI.review ? 'Dernière le ' + frDate(UI.review, { day: 'numeric', month: 'short' }) : 'Jamais faite'}${revDue ? ' · <span style="color:var(--acc);font-weight:700">à faire</span>' : ''}</small></button></div>` };
  W.asks = { n: TUILES.asks[0], h: I.asks.length ? lbl(`Pour l’assistant · ${I.asks.length}`, 'Lancer Claude', 'lancer') + `<div class="list">${I.asks.map(askRow).join('')}</div>` : '' };
  (UI.tod?.pins || []).forEach(p => {
    const x = I.idx.find(y => y.path === p); if (!x) return;
    const l = x.body.split('\n').find(s => s.trim() && !/^(#|---|\w+:\s)/.test(s.trim())) || '';
    W['p:' + p] = { n: x.title, h: `<button class="wst wpin" data-open="${esc(p)}"><small>${esc(locOf(x))}</small><b class="t">${esc(x.title)}</b><span>${esc(plain(l).slice(0, 90))}</span></button>` };
  });
  return domsHTML() + tuilesHTML(W);
}

/* ---------- Aujourd'hui en tuiles : chaque bloc se déplace, change de largeur, de couleur, ou se masque ---------- */
// Réglages sur l'appareil : UI.tod (voir tuiles.js). Organiser = glisser (appui long) ou ⋯ › ↑ ↓.
let tedit = false;
const tod_ = () => (UI.tod ||= {});
// Une seule fois : Violette et Travail remontent sous Runa, même si l'accueil a déjà été réorganisé
if (UI.persoHaut !== 2) { if (UI.tod?.ord) { const l = ordre(UI.tod).filter(i => i !== 'perso' && i !== 'boulot'); l.splice(l.indexOf('runa') + 1, 0, 'perso', 'boulot'); UI.tod.ord = l; } UI.persoHaut = 2; write('ui', UI); }
const wNom = id => epingle(id) ? titleOf(id.slice(2)) : TUILES[id]?.[0] || id;
const wLarg = id => largeur(id, UI.tod?.l), wVisible = id => visible(id, UI.tod?.v);
function prochainRdv() {
  const E = calEvents().filter(e => !e.ad), d0 = today(), hm = new Date().toTimeString().slice(0, 5);
  const e = E.filter(e => e.s.slice(0, 10) === d0 && (e.e || e.s).slice(11, 16) > hm).sort(evSort)[0] || E.filter(e => e.s.slice(0, 10) > d0).sort(evSort)[0];
  if (!e) return null;
  const t = cfg.calKey ? calPlain[e.id] : null, jour = e.s.slice(0, 10) === d0 ? '' : cap1(frDate(e.s.slice(0, 10), { weekday: 'long' })) + ' · ';
  return { h: evTime(e), t: jour + (t || 'Rendez-vous') };
}
function tuilesHTML(W) {
  const L = ordre(UI.tod), cell = id => {
    const w = W[id], vide = !w?.h; if (!w || (!tedit && (vide || !wVisible(id)))) return '';
    const c = UI.tod?.c?.[id], nue = NUES.has(id);
    return `<section class="wg w${wLarg(id)}${nue ? ' nue' : ''}${tedit ? ' org' : ''}${!wVisible(id) ? ' cache' : ''}${vide ? ' vide' : ''}" data-id="${esc(id)}"${c != null && !nue ? ` style="--c:var(${COULEURS[c]})"` : ''}>${tedit ? `<div class="wgh"><b>${esc(w.n)}</b><button class="tx" data-wmenu="${esc(id)}" aria-label="Réglages de ${esc(w.n)}">⋯</button></div>` : ''}<div class="wgb">${vide ? '<p class="empty sm">Rien à montrer pour l’instant</p>' : w.h}</div></section>`;
  };
  const bar = tedit ? `<div class="ntools"><button class="chip on" data-wedit>✓ Terminé</button><button class="chip" data-wadd>＋ Tuile</button><button class="chip" data-wraz>↺ Origine</button></div><p class="hint notes-hint">Maintiens une tuile et glisse-la où tu veux. ⋯ : largeur, couleur, monter, descendre, masquer.</p>` : '';
  return bar + `<div class="wgrid${tedit ? ' org' : ''}">${L.map(cell).join('')}</div>` + (tedit ? '' : `<div class="btns"><button class="btn line" data-wedit>✎ Organiser l’accueil</button></div>`);
}
const wSet = (k, id, v) => { const t = tod_(); (t[k] ||= {})[id] = v; saveUI(); render(); };
function wSheet(id) {
  const t = tod_(), nue = NUES.has(id), L0 = wLarg(id), C0 = t.c?.[id] ?? -1;
  const pan = layer(wNom(id), (demiOk(id) ? `<span class="sub">Largeur</span><div class="chips" id="wL">${[['f', 'Pleine'], ['h', 'Demi']].map(([v, l]) => `<button type="button" class="chip ${v === L0 ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>` : '')
    + (nue ? '' : `<span class="sub"${demiOk(id) ? ' style="margin-top:10px"' : ''}>Couleur</span>${swatches('wC', C0)}`)
    + (id === 'taches' ? `<span class="sub" style="margin-top:10px">Lignes affichées</span><div class="chips" id="wN">${[3, 6, 12].map(n => `<button type="button" class="chip ${n === (t.n?.taches || 6) ? 'on' : ''}" data-v="${n}">${n}</button>`).join('')}</div>` : '')
    + `<div class="btns"><button class="btn line" id="wUp">↑ Monter</button><button class="btn line" id="wDn">↓ Descendre</button></div><div class="btns"><button class="btn line" id="wH">${wVisible(id) ? 'Masquer' : 'Afficher'}</button>${epingle(id) ? '<button class="btn bad" id="wRm">Retirer</button>' : ''}</div>`);
  if ($('#wL', pan)) chipGroup(pan, 'wL', v => wSet('l', id, v));
  if ($('#wC', pan)) chipGroup(pan, 'wC', v => wSet('c', id, +v));
  if ($('#wN', pan)) chipGroup(pan, 'wN', v => wSet('n', 'taches', +v));
  const bouge = s => { t.ord = decaler(ordre(t), id, s); saveUI(); render(); };
  $('#wUp', pan).onclick = () => bouge(-1); $('#wDn', pan).onclick = () => bouge(1);
  $('#wH', pan).onclick = () => closeLayer(() => { const v = !wVisible(id); wSet('v', id, v); if (!v) toast('Tuile masquée : « ＋ Tuile » la ramène'); });
  const rm = $('#wRm', pan); if (rm) rm.onclick = () => closeLayer(() => { t.pins = (t.pins || []).filter(p => 'p:' + p !== id); t.ord = (t.ord || []).filter(i => i !== id); saveUI(); render(); });
}
function wAddSheet() {
  const L = ordre(tod_()).filter(id => !wVisible(id));
  const pan = layer('Ajouter une tuile', (L.length ? `<div class="list">${L.map(id => `<button class="row" data-w="${esc(id)}"><span class="m"><span class="t">${esc(wNom(id))}</span></span><span class="gl">＋</span></button>`).join('')}</div>` : '<p class="empty">Toutes les tuiles sont déjà là.</p>')
    + `<div class="btns"><button class="btn line" id="wPin">＋ Épingler une note ou un projet</button></div>`);
  $$('[data-w]', pan).forEach(b => b.onclick = () => closeLayer(() => wSet('v', b.dataset.w, true)));
  $('#wPin', pan).onclick = () => closeLayer(() => pinSheet(p => { const t = tod_(); if (!(t.pins ||= []).includes(p)) t.pins.push(p); t.ord = ['p:' + p, ...ordre(t).filter(i => i !== 'p:' + p)]; saveUI(); render(); toast('Tuile ajoutée en haut'); }));
}
function bindTuiles() {
  const on = (q, f) => $$(q).forEach(b => b.onclick = () => f(b));
  on('[data-wedit]', () => { tedit = !tedit; render(); if (tedit) scrollTo({ top: 0 }); });
  on('[data-wadd]', wAddSheet);
  on('[data-wmenu]', b => wSheet(b.dataset.wmenu));
  on('[data-wraz]', () => { const av = JSON.stringify(UI.tod || null); UI.tod = undefined; saveUI(); render(); undoToast('Disposition d’origine', () => { if (av !== 'null') UI.tod = JSON.parse(av); saveUI(); render(); }); });
}

/* ---------- Boîte ---------- */
function vBoite(I) {
  if (!I.box.length) return rsay(parleH('boite', 0, today()), 'victoire') + `<div class="btns"><button class="btn" data-cap>＋ Capturer</button></div>`;
  return hudm(`À trier : <b>${z3(I.box.length)}</b> élément${I.box.length > 1 ? 's' : ''}`, '<span class="blink">● À trier</span>') + `${rsay(parleH('boite', I.box.length, today()), 'boite')}<p class="hint" style="margin:0 0 8px">Pour chaque élément, une seule question : une tâche, une note ou un projet ?</p><div class="btns" style="margin-bottom:6px"><button class="btn" data-act="triall">Trier pas à pas (${I.box.length})</button></div>` +
    `<div class="list" style="margin-top:14px">${I.box.map(x => `<div class="row"><span class="gl">${dot(x.dom) || '<span class="dot" style="--c:var(--line)"></span>'}</span><span class="m"><span class="t clk" data-open="${esc(x.path)}" style="cursor:pointer;white-space:normal;font-family:var(--serif);font-size:16.5px">${esc(x.title)}</span>${x.body.trim() ? `<div class="doc" data-bp="${esc(x.path)}" style="font-size:13.5px;color:var(--ink2);max-height:120px;overflow:hidden;margin-top:4px">${md(x.body)}</div>` : ''}<div class="btns" style="margin-top:8px"><button class="btn sm" data-classify="${esc(x.path)}" style="flex:0">Trier</button><button class="btn sm line" data-open="${esc(x.path)}" style="flex:0">Ouvrir</button></div></span><span class="r">${x.fm.cree ? frDate(x.fm.cree, { day: 'numeric', month: 'short' }) : ''}</span></div>`).join('')}</div>`;
}

/* ---------- À faire : uniquement des actions (par date ou par projet) ---------- */
// Boutons de date sous la dernière tâche affichée par taskRow()
const datesHTML = (tard = '') => `<div class="btns dort">${[['Aujourd’hui', today()], ['Demain', addDays(today(), 1)], ['Lundi', nextMonday()], ...(tard ? [[tard, '']] : [])].map(([l, d]) => `<button class="btn line sm" data-dort="${TK.length - 1}" data-d="${d}">${l}</button>`).join('')}</div>`;
// La dernière tâche ajoutée reste sous le champ, avec l'endroit où elle est rangée
let dernier = null;
function ajoutee(I) {
  const t = dernier && I.tasks.find(t => !t.done && t.path === dernier.path && t.text === dernier.text); if (!t) return '';
  const ou = t.note.kind !== 'boite' ? `Rangée dans <button data-open="${esc(t.path)}">${esc(t.note.title)}</button>, visible` : t.due ? 'Visible' : 'Rangée dans <button data-view="boite">Boîte de réception</button>, visible';
  return `<div class="ajoutee"><p class="hint">✓ Ajoutée. ${ou} dans <button data-go="taches">À faire › ${t.due ? 'par date' : 'Sans date'}</button></p><div class="list card">${taskRow(t, false)}</div>${t.due ? '' : datesHTML()}</div>`;
}
const ajoutHTML = I => `<div class="qadd"><span class="ck"></span><input id="qT" aria-label="Nouvelle tâche" placeholder="Ex. : dentiste mardi 14h" autocomplete="off" enterkeyhint="done"><button class="btn sm" id="qOk">Ajouter</button></div><p class="hint lu" id="qH" aria-live="polite" hidden></p>` + ajoutee(I);
function vAFaire(I) {
  const all = I.tasks.filter(inS2), op = all.filter(t => !t.done), td = today();
  const lt = op.filter(t => t.due && t.due < td).length;
  let h = domsHTML() + rsay(parleH('afaire', op.length, today(), lt), lt ? 'retard' : op.length ? 'afaire' : 'repos');
  h += `<div class="seg3">${[['date', 'Par date'], ['projet', 'Par projet'], ['faites', 'Faites']].map(([k, l]) => `<button class="${todoMode === k ? 'on' : ''}" data-tm="${k}">${l}</button>`).join('')}</div>`;
  if (todoMode !== 'faites') h += ajoutHTML(I);
  if (todoMode === 'faites') {
    const D = all.filter(t => t.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || '')).slice(0, 60);
    return h + bt(`<div class="list">${D.length ? D.map(t => taskRow(t)).join('') : '<p class="empty avc">' + avIm('vide') + 'Aucune tâche faite pour l’instant.</p>'}</div>`);
  }
  if (todoMode === 'projet') {
    const act = I.projs.filter(p => (p.fm.statut || 'actif') === 'actif' && inS(p)).sort((a, b) => (a.fm.echeance || '9').localeCompare(b.fm.echeance || '9') || byTitle(a, b));
    const block = (x, kind) => {
      const ts = tasksOf(x), o = ts.filter(t => !t.done), d = ts.length - o.length, pc = ts.length ? Math.round(d * 100 / ts.length) : 0;
      const late = isISO(x.fm.echeance) && x.fm.echeance < td;
      return `<div class="pblock${UI.fold?.[x.path] ? ' fold' : ''}" style="--c:${sc(x.dom)}"><div class="pb-r"><button class="pb-f" data-fold="${esc(x.path)}" aria-label="Replier ou déplier" aria-expanded="${UI.fold?.[x.path] ? 'false' : 'true'}">▾</button><button class="pb-h" data-open="${esc(x.path)}"><span class="pb-t">${kind === 'projet' ? ico('proj', 16) : dot(x.dom)}<b>${esc(x.title)}</b></span><span class="pb-m">${isISO(x.fm.echeance) ? `<span class="${late ? 'late' : ''}">${frDate(x.fm.echeance, { day: 'numeric', month: 'short' })}</span> · ` : ''}${ts.length ? `${d}/${ts.length}` : 'aucune tâche'}</span></button></div>${kind === 'projet' ? `<span class="bar"><i style="width:${pc}%"></i></span>` : ''}
        <div class="list">${o.length ? o.sort((a, b) => (a.due || '9').localeCompare(b.due || '9')).map(t => taskRow(t, false)).join('') : `<p class="empty sm">${kind === 'projet' ? 'Plus rien à faire : projet terminé ?' : 'Rien en cours.'}</p>`}</div></div>`;
    };
    h += act.length ? pjGrid('@pj', projetsRacine(act, I), p => pjTile(p, I, { col: sc(p.dom) })) : `<p class="empty">Aucun projet en cours.</p>`;
    h += `<div class="btns"><button class="btn line" data-act="newproj">＋ Nouveau projet</button>${!sphere || sphere === 'PhantStudio' ? '<button class="btn line" data-act="clients">Clients</button>' : ''}<button class="btn line" data-act="oldproj">Projets en pause / terminés</button></div>`;
    const D = I.doms.filter(x => inS(x) && tasksOf(x).some(t => !t.done)).sort(byTitle);
    if (D.length) h += bt(lbl(sphere ? `Ponctuel ${sphere}` : 'Ponctuel par domaine') + D.map(x => block(x, 'domaine')).join(''));
    const loose = op.filter(t => !['projet', 'domaine'].includes(t.note.kind));
    if (loose.length) h += bt(lbl(`Ponctuel · ${loose.length}`) + `<div class="list">${loose.map(t => taskRow(t)).join('')}</div>`);
    return h;
  }
  const G = [['En retard', op.filter(t => t.due && t.due < td), 'bad'], ["Aujourd'hui", op.filter(t => t.due === td)], ['Demain', op.filter(t => t.due === addDays(td, 1))],
    ['Cette semaine', op.filter(t => t.due > addDays(td, 1) && t.due <= addDays(td, 7))], ['Plus tard', op.filter(t => t.due > addDays(td, 7))], ['Sans date', op.filter(t => !t.due).sort((a, b) => b.note.stamp - a.note.stamp)]];
  const sd = dernier && op.some(t => !t.due && t.path === dernier.path && t.text === dernier.text), bloc = (l, L, c, html) => ['Plus tard', 'Sans date'].includes(l) ? `<details class="para bt" data-k="${l}" ${UI.open[l] || (sd && l === 'Sans date') ? 'open' : ''}><summary><b>${l}</b><span class="c">${L.length}</span></summary>${html}</details>` : bt(lbl(`${l} · ${L.length}`, '', '', c || '') + html);
  const body = G.filter(g => g[1].length).map(([l, L, c]) => bloc(l, L, c, `<div class="list">${L.sort((a, b) => (a.due || '').localeCompare(b.due || '')).map(t => taskRow(t, true, !["Aujourd'hui", 'Demain'].includes(l))).join('')}</div>`)).join('');
  return h + (body ? `<div class="btg">${body}</div>` : `<p class="empty bt">Aucune tâche à faire${sphere ? ' ici' : ''}.</p>`);
}
// Projets en pause ou terminés (rarement utiles : rangés dans un panneau à part)
// Tuiles de projets modulables (v2.74.0) : mêmes réglages que les dossiers de Notes (glisser, taille, couleur, masquer). Clés : UI.ord[clé], UI.bento['j:chemin'], UI.cache.
let pedit = false, rafraichirCouche = null, nbEdit = false, nbKeep = false, nbPath = ''; const nbShut = new Set();
function pjTile(p, I, { own, col, big }) {
  const id = 'j:' + p.path, subs = own ? [] : subsOf(p, I), ts = [p, ...subs].flatMap(tasksOf), td = today(), e = p.fm.echeance;
  const o = ts.filter(t => !t.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9')), d = ts.length - o.length, retard = o.filter(t => t.due && t.due < td).length;
  const size = lay(id).s || (big || retard || (isISO(e) && daysTo(e) <= 14) ? 'w' : 's'), ln = o.slice(0, size === 'l' || size === 's' ? 1 : size === 'w' ? 2 : size === 't' ? 4 : 6);
  const lines = ln.map(t => `${t.due ? `<em class="${t.due < td ? 'late' : daysTo(t.due) <= 1 ? 'soon' : ''}">${esc(dueLabel(t.due))}</em> ` : ''}${esc(sansEtiq(t.text))}`).join('<br>') || (ts.length ? 'Tout est fait' : 'Aucune tâche');
  const fin = (isISO(e) ? 'fin ' + frDate(e, { day: 'numeric', month: 'short' }) + (retard ? ` · ${retard} en retard` : '') : 'sans échéance') + (subs.length ? ` · ${subs.length} sous-projet${subs.length > 1 ? 's' : ''}` : '');
  return `<div class="tile pj z${size}${UI.cache?.[id] ? ' cache' : ''}" style="--c:${COULEURS[lay(id).c] ? `var(${COULEURS[lay(id).c]})` : col}" data-id="${esc(id)}"><span class="tv">${d} / ${ts.length} faites</span><button class="tl" data-open="${esc(p.path)}"><b>${esc(p.title)}</b><span class="tn">${ts.length ? Math.round(d * 100 / ts.length) + ' %' : ''}</span><span class="tp">${lines}</span><span class="tf">${esc(fin)}</span></button>${pedit ? `<button class="tx" data-fmenu="${esc(id)}" aria-label="Réglages de ${esc(p.title)}">⋯</button>` : ''}</div>`;
}
// Barre « Organiser » + grille de tuiles ; l'ordre est gardé sous UI.ord[clé]
function pjGrid(cle, X, build) {
  const m = new Map(X.map(p => ['j:' + p.path, p])), ids = ranger([...m.keys()], UI.ord?.[cle]), nc = ids.filter(i => UI.cache?.[i]).length, L = pedit ? ids : ids.filter(i => !UI.cache?.[i]);
  return `<div class="ntools"><button class="chip ${pedit ? 'on' : ''}" data-pedit>${pedit ? '✓ Terminé' : '✎ Organiser'}</button>${pedit ? `<button class="chip" data-praz="${esc(cle)}">↺ D’origine</button>` : nc ? `<button class="chip" data-pedit>${nc} masquée${nc > 1 ? 's' : ''}</button>` : ''}</div>`
    + (pedit ? '<p class="hint notes-hint">Maintiens une tuile et glisse-la pour la placer. ⋯ : taille, couleur, masquer.</p>' : '')
    + `<div class="bento${pedit ? ' org' : ''}" data-ord="${esc(cle)}">${L.map(i => build(m.get(i))).join('')}</div>`;
}
function pjReset(cle, X) { const ids = X.map(p => 'j:' + p.path); delete UI.ord?.[cle]; ids.forEach(i => { delete UI.bento?.[i]; delete UI.cache?.[i]; }); saveUI(); }
const projetsRacine = (act, I) => { const noms = new Set(act.map(p => norm(p.title))); return act.filter(p => !p.parent || !noms.has(norm(p.parent))); };
function oldProjects() {
  const I = buildIndex(), L = I.idx.filter(x => (x.kind === 'projet' || (x.kind === 'archive' && x.fm.type === 'projet')) && (x.fm.statut === 'en pause' || x.fm.statut === 'terminé'));
  const g = st => L.filter(x => x.fm.statut === st);
  layer('Projets en pause / terminés', lbl(`En pause · ${g('en pause').length}`) + `<div class="list">${g('en pause').map(projRow).join('') || '<p class="empty">Aucun.</p>'}</div>` + lbl(`Terminés · ${g('terminé').length}`) + `<div class="list">${g('terminé').map(projRow).join('') || '<p class="empty">Aucun.</p>'}</div>`);
}

/* ---------- Notes (PARA) ---------- */
// Ce que montre l'écran Notes : notes à garder, journal et archives (les compteurs comptent exactement ça)
function notesOf(I) {
  const all = I.idx.filter(x => (inS(x) || isJ(x.path)) && (x.kind === 'ressource' || x.kind === 'autre' || (x.kind === 'domaine' && !SPHERES.some(s => s.id === x.title)))).sort((a, b) => b.stamp - a.stamp);
  const keep = all.filter(x => !isTip(x)), T = all.filter(isTip);
  const J = sphere ? [] : I.idx.filter(x => x.kind === 'journal').sort((a, b) => b.title.localeCompare(a.title));
  const A = I.idx.filter(x => x.kind === 'archive' && inS(x)).sort((a, b) => b.stamp - a.stamp);
  return { keep, T, J, A, n: all.length + J.length + A.length };
}
function vNotes(I) {
  const { T } = notesOf(I);
  if (ndir.startsWith('@collections')) return collectionsHost(ndir);
  let h = domsHTML() + `<label class="search">${ico('search')}<input id="nq" value="${esc(nq)}" placeholder="Chercher partout (notes, projets, tâches)…"></label>`;
  if (nq.trim()) {
    const vu = q => hits(q).filter(x => x.kind !== 'fil'), c = vu(nq).length ? '' : corrige(nq), X = vu(c || nq);
    if (X.length) return h + (c ? `<p class="hint">Rien pour « ${esc(nq.trim())} ». Voici « ${esc(c)} » :</p>` : '') + `<div class="list">${X.map((x, i) => noteRow(x, i, extrait(x, c || nq))).join('')}</div>`;
    return h + `<p class="empty avc">${avIm('cherche')}Rien trouvé.</p><div class="btns"><button class="btn line" id="nqNew">＋ Créer « ${esc(nq.trim())} »</button></div>`;
  }
  if (ndir[0] !== '@') return h + (ndir ? '' : rsay(parleH('notes', notesOf(I).keep.length, today()), 'notes') + teteNotes(I)) + bento(I) + (ndir ? '' : plusNotes(I));
  // Tuile « spéciale » ouverte : projets, astuces, journal, archives
  const X = blocs(I)[ndir]?.X || [], tags = [...new Set(T.flatMap(tagsOf))].sort((a, b) => a.localeCompare(b, 'fr')), none = T.filter(x => !tagsOf(x).length), liste = L => `<div class="list">${L.map(ndir === '@projets' ? projRow : x => noteRow(x)).join('')}</div>`;
  h += filAriane();
  if (ndir === '@astuces') return h + tags.map(t => lbl('#' + t) + liste(T.filter(x => tagsOf(x).includes(t)))).join('') + (none.length ? (tags.length ? lbl('Sans tag') : '') + liste(none) : '');
  return h + (X.length ? liste(X) : '<p class="empty">Rien ici.</p>') + (ndir === '@projets' ? `<div class="btns"><button class="btn line" data-act="newproj">＋ Nouveau projet</button>${!sphere || sphere === 'PhantStudio' ? '<button class="btn line" data-act="clients">Clients</button>' : ''}<button class="btn line" data-act="oldproj">Projets en pause / terminés</button></div>` : '');
}
/* ---------- Notes en tuiles (bento) : dossiers, sous-dossiers, taille et place au choix ---------- */
// Une tuile = un id : clé de dossier, « n:chemin » (note), « p:chemin » (raccourci épinglé).
// Réglages gardés sur l'appareil (UI) : bento = { id: { c: couleur } }, fmtDir = { dossier: 'l' liste | 's' vignettes }, ord = { parent: [ids dans l'ordre] }, cache = { id: 1 }, pins = [chemins], dirs = dossiers vides.
let ndir = '', nedit = false;
const lay = k => (UI.bento ||= {})[k] || {};
const dirKeys = () => [...notesOf(buildIndex()).keep.filter(x => x.sub).map(x => x.sub), ...(UI.dirs || [])];
const allDirs = () => { const S = new Set(); dirKeys().forEach(k => k.split(SEP).forEach((_, i, a) => S.add(a.slice(0, i + 1).join(SEP)))); return [...S].sort((a, b) => a.localeCompare(b, 'fr')); };
// Galerie (dossier Inspiration ou dossier surtout fait d'images) : vignettes plutôt qu'une liste de titres
const firstImg = x => { const re = /!\[\[([^\]|]+?)(?:\|[^\]]*)?\]\]/g; let m; while ((m = re.exec(x.body))) if (isImgName(m[1].trim())) return m[1].trim(); return ''; };
const isGallery = (dir, X) => X.length > 0 && (/inspiration/i.test(nom(dir || '')) || X.filter(firstImg).length * 2 > X.length);
// Un seul format par dossier, pour toutes ses notes : liste ou vignettes
const fmtDir = (dir, X) => { const f = UI.fmtDir?.[dir || '/']; return f ? (f === 'l' ? 'l' : 's') : isGallery(dir, X) ? 's' : 'l'; };
const timg = n => `<img class="att" data-att="${esc(n)}" alt="">`;
const noteTile = (x, def, pin) => {
  const id = (pin ? 'p:' : 'n:') + x.path, f = def, col = COULEURS[lay(id).c], im = f === 'l' ? '' : firstImg(x), host = (/https?:\/\/(?:www\.)?([^\s/)]+)/.exec(x.body) || [])[1], ex = excerpt(x);
  const doc = /^\W*$/.test(ex) && /!?\[\[([^\]|]+\.\w+)\]\]/.exec(x.body)?.[1];
  const sub = doc ? '📎 ' + doc : (!ex || /^https?:|^!\[/.test(ex)) && host ? '🔗 ' + host : ex;
  return `<div class="tile nt z${f}${im ? ' im' : ''}${UI.cache?.[id] ? ' cache' : ''}" style="--c:${col ? `var(${col})` : sc(x.dom)}" data-id="${esc(id)}"${pin ? '' : ` data-dn="${esc(x.path)}"`}><button class="tl" data-open="${esc(x.path)}">${im ? timg(im) : ''}<b>${x.ask ? '◆ ' : ''}${esc(nomCourt(x.title))}</b>${im ? '' : `<span class="tp">${esc(sub)}</span>`}</button>${regl(id, x.title)}</div>`;
};
const regl = (id, n) => nedit ? `<button class="tx" data-fmenu="${esc(id)}" aria-label="Réglages de ${esc(n)}">⋯</button>` : '';
// Tuiles « spéciales » de la racine
function blocs(I) {
  const { T, J, A } = notesOf(I), P = I.projs.filter(p => (p.fm.statut || 'actif') === 'actif' && inS(p)).sort(byTitle);
  return { '@boite': { n: 'Boîte', X: I.box, c: 3 }, '@projets': { n: 'Projets', X: P, c: 4 }, ...(T.length ? { '@astuces': { n: 'Astuces', X: T, c: 5 } } : {}), ...(J.length ? { '@journal': { n: 'Ancien journal', X: J, c: 5 } } : {}), ...(A.length ? { '@archives': { n: 'Archives', X: A, c: 5 } } : {}) };
}
// En-tête `haut: oui` : la note reste en tête de page tant qu'on ne l'a pas rangée
const hauts = (I = buildIndex()) => I.idx.filter(x => x.fm.haut === 'oui' && inS(x));
const pins = () => (UI.pins || []).filter(p => notes[p]);
// Haut de page fixe : ce qui attend d'être rangé, puis la Boîte et les Projets
function teteNotes(I) {
  const B = blocs(I), b = (id, attr) => `<button class="nt-b" ${attr} style="--c:var(${COULEURS[B[id].c]})"><b>${esc(B[id].n)}</b><span>${B[id].X.length}</span></button>`;
  return `<div class="ntete">${hauts(I).map(x => `<div class="nt-h"><button data-open="${esc(x.path)}"><b>${esc(x.title)}</b><span>${esc(excerpt(x))}</span></button><button class="nt-x" data-unhaut="${esc(x.path)}" aria-label="Ne plus garder « ${esc(x.title)} » en haut">✕</button></div>`).join('')}${b('@boite', 'data-view="boite"')}${b('@projets', 'data-ndir="@projets"')}<button class="nt-b nt-coll" data-ndir="@collections"><b>${ico('coll', 16)} Collections</b><span>${collectionsInfo().n || ''}</span></button></div>`;
}
// Bas de page : ce qu'on ouvre rarement, replié
function plusNotes(I) {
  const L = Object.entries(blocs(I)).filter(([id]) => !['@boite', '@projets'].includes(id));
  return L.length ? `<details class="para nplus" data-k="NotesPlus" ${UI.open.NotesPlus ? 'open' : ''}><summary><b>Plus</b><span class="c">${esc(L.map(([, b]) => b.n).join(' · '))}</span></summary><div class="list">${L.map(([id, b]) => `<button class="row" data-ndir="${id}"><span class="m"><span class="t">${esc(b.n)}</span></span><span class="c">${b.X.length}</span></button>`).join('')}</div></details>` : '';
}
// Tous les ids d'un niveau, tuiles masquées comprises : l'ordre choisi d'abord, puis l'ordre par défaut
function idsIn(dir, I = buildIndex()) {
  const L = [...(dir ? [] : pins().map(p => 'p:' + p)), ...trier(enfants(dirKeys(), dir)), ...notesOf(I).keep.filter(x => (x.sub || '') === dir && (dir || x.fm.haut !== 'oui')).map(x => 'n:' + x.path)];
  return ranger([...new Set(L)], UI.ord?.[dir || '/']);
}
function filAriane() {
  const parts = ndir[0] === '@' ? [blocs(buildIndex())[ndir]?.n] : ndir ? ndir.split(SEP) : [];
  return ndir ? `<nav class="crumb">${[['', VIEWS.notes], ...parts.map((p, i) => [parts.slice(0, i + 1).join(SEP), p])].map(([k, l], i, a) => i < a.length - 1 ? `<button data-ndir="${esc(k)}" data-tdir="${esc(k)}">${esc(l)}</button><span>›</span>` : `<b>${esc(l)}</b>`).join('')}</nav>` : '';
}
function bento(I) {
  const { keep } = notesOf(I), cles = dirKeys(), here = keep.filter(x => (x.sub || '') === ndir), def = fmtDir(ndir, here), parId = new Map(I.idx.map(x => [x.path, x]));
  const tile = id => {
    if (id[1] === ':' && 'np'.includes(id[0])) { const x = parId.get(id.slice(2)); return x ? noteTile(x, id[0] === 'p' ? 'l' : def, id[0] === 'p') : ''; }
    const U = keep.filter(x => x.sub && dans(x.sub, id)), subs = enfants(cles, id), ims = isGallery(id, U) ? U.map(firstImg).filter(Boolean).slice(0, 3) : [];
    const pv = ims.length ? `<span class="tims n${ims.length}">${ims.map(timg).join('')}</span>` : U.slice(0, 2).map(x => `<span class="tp">${esc(nomCourt(x.title))}</span>`).join('') || '<span class="tp">Vide</span>';
    return `<div class="tile dos${UI.cache?.[id] ? ' cache' : ''}" style="--c:var(${COULEURS[lay(id).c] ?? couleurDe(id)})" data-id="${esc(id)}" data-tdir="${esc(id)}"><button class="tl" data-ndir="${esc(id)}"><b>${esc(nom(id))}</b><span class="tn">${U.length}</span>${pv}${subs.length && !ims.length ? `<span class="tf">${subs.length} sous-dossier${subs.length > 1 ? 's' : ''}</span>` : ''}</button>${regl(id, nom(id))}</div>`;
  };
  const ids = idsIn(ndir, I), nc = ids.filter(i => UI.cache?.[i]).length, L = nedit ? ids : ids.filter(i => !UI.cache?.[i]);
  return `${filAriane()}<div class="ntools">${nedit ? '' : `<button class="chip" data-newin="${esc(ndir.split(SEP).join('/'))}">＋ Note</button>`}<button class="chip" data-nnew>＋ Dossier</button>${here.length && !nedit ? `<button class="chip" data-vue="${def === 'l' ? 's' : 'l'}" aria-label="Afficher les notes en ${def === 'l' ? 'vignettes' : 'liste'}">${def === 'l' ? '▦' : '☰'}</button>` : ''}${nedit ? `${ndir ? '' : '<button class="chip" data-npin>＋ Raccourci</button>'}<button class="chip" data-nraz>↺ D’origine</button>` : ''}<button class="chip ${nedit ? 'on' : ''}" data-nedit>${nedit ? '✓ Terminé' : '✎ Organiser' + (nc ? ` · ${nc} masquée${nc > 1 ? 's' : ''}` : '')}</button></div>
    ${nedit ? '<p class="hint notes-hint">Maintiens une tuile et glisse-la : sur le bord d’une autre pour prendre sa place, au centre d’un dossier pour la ranger dedans. ⋯ : nom, couleur, masquer.</p>' : ''}
    ${L.length ? `<div class="bento nb${nedit ? ' org' : ''}">${L.map(tile).join('')}</div>` : '<p class="empty avc">' + avIm('vide') + 'Dossier vide. Crée une note ou un sous-dossier.</p>'}`;
}
// « 2026-12-29 » → « 29 déc. » ; « 2026-12-28 08-39 - Titre » → « Titre »
const nomCourt = t => isISO(t) ? frDate(t, { day: 'numeric', month: 'short', ...(t.slice(0, 4) !== today().slice(0, 4) && { year: 'numeric' }) }) : t.replace(/^\d{4}-\d\d-\d\d( \d\d-\d\d)? - /, '');
const GARDE = ['bento', 'ord', 'fmtDir', 'cache', 'pins'];
function bindBento() {
  $$('[data-ndir]').forEach(b => b.onclick = () => { markScroll(); ndir = b.dataset.ndir; track(); scrollTo({ top: 0 }); render(); });
  const on = (q, f) => $$(q).forEach(b => b.onclick = () => f(b));
  on('[data-vue]', b => { (UI.fmtDir ||= {})[ndir || '/'] = b.dataset.vue; saveUI(); render(); });
  on('[data-unhaut]', b => { const p = b.dataset.unhaut; setFm(p, { haut: undefined }); render(); undoToast(`« ${titleOf(p)} » rejoint les autres notes`, () => { setFm(p, { haut: 'oui' }); render(); }); });
  on('[data-nedit]', () => { nedit = !nedit; render(); });
  on('[data-nnew]', () => newDirSheet(ndir));
  on('[data-npin]', () => pinSheet());
  on('[data-nraz]', () => { const av = JSON.stringify(GARDE.map(k => UI[k])); GARDE.forEach(k => delete UI[k]); saveUI(); render(); undoToast('Disposition d’origine', () => { JSON.parse(av).forEach((v, i) => { if (v) UI[GARDE[i]] = v; }); saveUI(); render(); }); });
  on('[data-fmenu]', b => /^[npj]:/.test(b.dataset.fmenu) ? tileSheet(b.dataset.fmenu) : folderSheet(b.dataset.fmenu));
}
function taille(id, s) { (UI.bento ||= {})[id] = { ...lay(id), s }; saveUI(); }
function masquer(id) {
  const c = (UI.cache ||= {}), av = c[id]; if (av) delete c[id]; else c[id] = 1; saveUI(); render();
  if (av) toast('Tuile affichée'); else undoToast('Tuile masquée, rien n’est supprimé', () => { delete c[id]; saveUI(); render(); });
}
const btnMasquer = id => `<button class="btn line" id="tH">${UI.cache?.[id] ? 'Réafficher' : 'Masquer'}</button>`;
function tileSheet(id) {
  const p = id.slice(2), n = titleOf(p), proj = id[0] === 'j', epingle = id[0] === 'p' && (UI.pins || []).includes(p);
  const pan = layer(n, `${proj ? `<span class="sub">Taille de la tuile</span>${tailles('tS', lay(id).s || 's')}` : ''}<span class="sub" style="margin-top:10px">Couleur</span>${swatches('tC', lay(id).c ?? -1)}
    <div class="btns">${btnMasquer(id)}${proj && info(p).parent ? '<button class="btn line" id="tUp">Délier du projet parent</button>' : ''}${id[0] === 'n' ? '<button class="btn line" id="tMv">Déplacer vers…</button>' : ''}${epingle ? '<button class="btn line" id="tP">Retirer le raccourci</button>' : ''}</div>`);
  if (proj) chipGroup(pan, 'tS', v => { taille(id, v); render(); }); chipGroup(pan, 'tC', v => { (UI.bento ||= {})[id] = { ...lay(id), c: +v }; saveUI(); render(); });
  $('#tH', pan).onclick = () => closeLayer(() => masquer(id));
  const up = $('#tUp', pan); if (up) up.onclick = () => closeLayer(() => delier(p));
  const mv = $('#tMv', pan); if (mv) mv.onclick = () => dirPick(`Déplacer « ${n} » vers…`, '', d => moveNoteToDir(p, d));
  const re = $('#tP', pan); if (re) re.onclick = () => { UI.pins = UI.pins.filter(x => x !== p); saveUI(); closeLayer(render); };
}
// Épingler n'importe quelle note ou projet : la tuile est un raccourci, la note ne bouge pas
function pinSheet(pick) {
  const X = buildIndex().idx.filter(x => ['projet', 'ressource', 'autre'].includes(x.kind) && !pins().includes(x.path)).sort(byTitle); let L = [];
  const pan = layer('Ajouter un raccourci', `<label class="search">${ico('search')}<input id="pQ" placeholder="Un projet, un domaine, une note…" autocomplete="off"></label><div class="list" id="pR"></div>`);
  const draw = () => { const q = norm($('#pQ', pan).value).split(/\s+/).filter(Boolean); L = X.filter(x => q.every(w => cherchable(x.title + ' ' + locOf(x)).includes(w))).slice(0, 30); $('#pR', pan).innerHTML = L.map((x, i) => `<button class="row" data-pi="${i}"><span class="gl">${dot(x.dom)}</span><span class="m"><span class="t">${esc(x.title)}</span><span class="s">${esc(locOf(x))}</span></span></button>`).join('') || '<p class="empty">Rien trouvé.</p>'; };
  $('#pQ', pan).oninput = draw; draw();
  $('#pR', pan).onclick = e => { const b = e.target.closest('[data-pi]'); if (!b) return; const p = L[+b.dataset.pi].path; if (pick) return closeLayer(() => pick(p)); (UI.pins ||= []).push(p); if (UI.ord?.['/']) UI.ord['/'] = ['p:' + p, ...UI.ord['/'].filter(i => i !== 'p:' + p)]; saveUI(); closeLayer(() => { toast('Raccourci ajouté'); render(); }); };
}
// Déplacer (ou renommer) un dossier et tout ce qu'il contient ; renvoie la nouvelle clé, ou null si impossible
function moveDir(k, dest, name) {
  const to = cle(dest, name);
  if (to === k) return k;
  if (dans(to, k)) { toast('Un dossier ne peut pas entrer dans lui-même'); return null; }
  if (dirKeys().some(s => dans(s, to))) { toast(`« ${name} » existe déjà à cet endroit`); return null; }
  const A = groupDir(k) + '/', B = groupDir(to) + '/';
  Object.keys(notes).filter(p => p.startsWith(A)).forEach(p => moveNote(p, B + p.slice(A.length)));
  UI.bento = remapObj(UI.bento, k, to); UI.cache = remapObj(UI.cache, k, to); UI.fmtDir = remapObj(UI.fmtDir, k, to);
  UI.ord = Object.fromEntries(Object.entries(UI.ord || {}).map(([p, l]) => [p, l.map(v => remap(v, k, to))]));
  UI.dirs = (UI.dirs || []).map(d => remap(d, k, to)); ndir = remap(ndir, k, to); trail.forEach(t => { t[1] = remap(t[1], k, to); }); // le chemin de retour suit le dossier
  saveUI(); return to;
}
function moveNoteToDir(path, k) {
  const x = info(path), dir = groupDir(k);
  if (!x || folderOf(path) === dir) return path;
  const np = moveNote(path, uniquePath(dir, x.title));
  undoToast(`« ${x.title} » rangée dans ${k ? nom(k) : 'Ressources'}`, () => { moveNote(np, path); render(); });
  render(); return np;
}
const swatches = (id, on) => `<div class="chips" id="${id}">${ORDRE.map(i => `<button type="button" class="chip sw ${i === on ? 'on' : ''}" data-v="${i}" style="--c:var(${COULEURS[i]})" aria-label="Couleur ${COULEURS[i].slice(2)}"></button>`).join('')}</div>`;
const tailles = (id, on) => `<div class="chips" id="${id}">${Object.entries(TAILLES).map(([v, t]) => `<button type="button" class="chip ${v === on ? 'on' : ''}" data-v="${v}">${t[2]}</button>`).join('')}</div>`;
function dirPick(title, skip, onPick, newBtn = true) {
  const D = allDirs().filter(d => !skip || !dans(d, skip));
  const pan = layer(title, `<div class="list"><button class="row" data-p="-1"><span class="m"><span class="t">Tout en haut</span></span></button>${D.map((d, i) => `<button class="row" data-p="${i}" style="padding-left:${d.split(SEP).length * 16 - 14}px"><span class="m"><span class="t">${esc(nom(d))}</span></span></button>`).join('')}</div>${newBtn ? '<div class="btns"><button class="btn line" id="pNew">＋ Nouveau dossier…</button></div>' : ''}`);
  pan.addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (b) return closeLayer(() => onPick(+b.dataset.p < 0 ? '' : D[+b.dataset.p]));
    if (e.target.closest('#pNew')) newDirSheet(ndir, onPick);
  });
}
function newDirSheet(def = '', then) {
  const D = allDirs();
  const pan = layer('Nouveau dossier', `<div class="fld"><label for="dN">Nom</label><input id="dN" placeholder="Ex. Journal, Maison, Janvier 2027…" autocomplete="off"></div>
    <div class="chips" id="dG">${GROUPES.map(g => g[0]).filter(g => !D.some(d => norm(d) === norm(g))).map(g => `<button type="button" class="chip" data-v="${esc(g)}">${esc(g)}</button>`).join('')}</div>
    <div class="fld" style="margin-top:12px"><label for="dP">Où ?</label><select id="dP"><option value="">Tout en haut</option>${D.map(d => `<option value="${esc(d)}" ${d === def ? 'selected' : ''}>${'— '.repeat(d.split(SEP).length - 1)}${esc(nom(d))}</option>`).join('')}</select></div>
    <span class="sub" style="margin-top:10px">Couleur</span>${swatches('dC', 0)}
    <button class="btn block" id="dOk">Créer le dossier</button>`);
  chipGroup(pan, 'dG', v => { $('#dN', pan).value = v; });
  const gc = chipGroup(pan, 'dC');
  $('#dOk', pan).onclick = () => {
    const n = nettoyer($('#dN', pan).value); if (!n) return toast('Donne un nom au dossier');
    const k = cle($('#dP', pan).value, n);
    if (dirKeys().some(s => dans(s, k))) return toast(`« ${n} » existe déjà`);
    (UI.dirs ||= []).push(k); (UI.bento ||= {})[k] = { c: +gc() }; saveUI();
    closeLayer(() => { toast(`Dossier « ${n} » créé`); if (then) return then(k); ndir = parent(k); if (view === 'notes') { trail.at(-1)[1] = ndir; history.replaceState({ nav: trail }, ''); } render(); });
  };
  setTimeout(() => $('#dN', pan)?.focus(), 60);
}
function folderSheet(k) {
  const L = lay(k), vide = !notesOf(buildIndex()).keep.some(x => x.sub && dans(x.sub, k)) && !enfants(dirKeys(), k).length;
  const pan = layer('Dossier', `<div class="fld"><label for="fN">Nom</label><input id="fN" value="${esc(nom(k))}" autocomplete="off"></div>
    <span class="sub" style="margin-top:10px">Couleur</span>${swatches('fC', L.c ?? COULEURS.indexOf(couleurDe(k)))}
    <button class="btn block" id="fOk">Enregistrer</button>
    <div class="btns"><button class="btn line" id="fMv">Déplacer vers…</button>${btnMasquer(k)}${vide ? '<button class="btn bad" id="fDel">Supprimer</button>' : ''}</div>`);
  const gc = chipGroup(pan, 'fC');
  $('#fOk', pan).onclick = () => {
    const n = nettoyer($('#fN', pan).value) || nom(k), kk = n === nom(k) ? k : moveDir(k, parent(k), n); if (kk === null) return;
    (UI.bento ||= {})[kk] = { c: +gc() }; saveUI(); closeLayer(render);
  };
  $('#tH', pan).onclick = () => closeLayer(() => masquer(k));
  $('#fMv', pan).onclick = () => dirPick(`Déplacer « ${nom(k)} » vers…`, k, d => { if (d !== parent(k) && moveDir(k, d, nom(k)) !== null) toast('Dossier déplacé'); render(); });
  const del = $('#fDel', pan); if (del) del.onclick = () => { UI.dirs = (UI.dirs || []).filter(d => d !== k); delete UI.bento?.[k]; saveUI(); closeLayer(render); };
}
/* Glisser-déposer : appui long (ou glisser à la souris) sur une tuile. Au centre d'un dossier : rangée dedans. Ailleurs : elle prend la place de la tuile visée. */
let dragEnd = 0;
(() => {
  let st = null;
  const hit = (x, y) => document.elementFromPoint(x, y)?.closest('[data-id],[data-tdir]');
  const range = src => src.dataset.dn != null || (src.dataset.tdir != null && src.dataset.id != null); // notes et dossiers seulement
  const dedans = (src, t, x, y) => {
    if (t.dataset.tdir == null || !range(src)) return false; if (t.dataset.id == null) return true; // fil d'Ariane
    const r = t.getBoundingClientRect(); return Math.abs(x - r.left - r.width / 2) < r.width * .28 && Math.abs(y - r.top - r.height / 2) < r.height * .3;
  };
  const stop = () => { if (!st) return; clearTimeout(st.t); clearInterval(st.sc); st.g?.remove(); st.src.classList.remove('lift'); $$('.over,.place').forEach(e => e.classList.remove('over', 'place')); st = null; };
  const put = () => { if (st.g) { st.g.style.left = st.x - Math.min(st.w / 2, 70) + 'px'; st.g.style.top = st.y - 26 + 'px'; } };
  const go = () => {
    st.on = true; vibrate();
    const r = st.src.getBoundingClientRect(), g = st.src.cloneNode(true); st.w = Math.min(r.width, 260);
    g.classList.add('dghost'); g.style.width = st.w + 'px'; g.style.height = Math.min(r.height, 96) + 'px'; document.body.appendChild(g); st.g = g;
    st.src.classList.add('lift'); put();
    st.sc = setInterval(() => { if (st.y < 90) scrollBy(0, -12); else if (st.y > innerHeight - 90) scrollBy(0, 12); }, 16);
  };
  const placeA = (src, t) => { const k = src.dataset.id; if (k == null || (t && t.dataset.id == null)) return; const box = src.closest('.bento[data-ord]'); if (box) { (UI.ord ||= {})[box.dataset.ord] = bouger([...box.querySelectorAll(':scope > .tile')].map(z => z.dataset.id), k, t?.dataset.id ?? null); saveUI(); render(); return; } if (view === 'today') tod_().ord = bouger(ordre(tod_()), k, t?.dataset.id ?? null); else (UI.ord ||= {})[ndir || '/'] = bouger(idsIn(ndir), k, t?.dataset.id ?? null); saveUI(); render(); };
  const drop = (src, t, x, y) => {
    if (!dedans(src, t, x, y)) return placeA(src, t);
    const to = t.dataset.tdir; if (src.dataset.dn) { moveNoteToDir(src.dataset.dn, to); return; }
    const k = src.dataset.tdir, de = parent(k), kk = moveDir(k, to, nom(k)); if (kk === null || kk === k) return;
    render(); undoToast(`« ${nom(k)} » rangé dans ${to ? nom(to) : VIEWS.notes}`, () => { moveDir(kk, de, nom(k)); render(); });
  };
  document.addEventListener('pointerdown', e => {
    if (!(view === 'notes' ? !nq.trim() : view === 'today' || (view === 'afaire' && todoMode === 'projet' && pedit)) || e.button > 0) return;
    const src = e.target.closest('#view .tile, #view [data-dn], #view .wg, .ov .tile.pj'); if (src?.matches('.ov .tile.pj') && !pedit) return; if (!src || e.target.closest('[data-fmenu],[data-wmenu]')) return;
    stop(); st = { src, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, on: false, mouse: e.pointerType === 'mouse' };
    if (!st.mouse) st.t = setTimeout(go, nedit ? 220 : 380);
  });
  document.addEventListener('pointermove', e => {
    if (!st) return; st.x = e.clientX; st.y = e.clientY;
    if (!st.on) { if (Math.hypot(st.x - st.x0, st.y - st.y0) > (st.mouse ? 6 : 8)) { if (st.mouse) go(); else stop(); } return; }
    put(); $$('.over,.place').forEach(el => el.classList.remove('over', 'place'));
    const t = hit(e.clientX, e.clientY); if (t && t !== st.src) t.classList.add(dedans(st.src, t, e.clientX, e.clientY) ? 'over' : 'place');
  });
  document.addEventListener('pointerup', e => {
    if (!st) return;
    if (st.on) {
      dragEnd = Date.now(); const src = st.src, t = hit(e.clientX, e.clientY);
      if (t && t !== src) drop(src, t, e.clientX, e.clientY);
      else if (!t && document.elementFromPoint(e.clientX, e.clientY)?.closest('.bento,.wgrid')) placeA(src, null);
    }
    stop();
  });
  document.addEventListener('pointercancel', stop);
  document.addEventListener('touchmove', e => { if (st?.on) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', e => { if (st && e.target.closest('[data-dn],.tile,.wg')) e.preventDefault(); });
  document.addEventListener('click', e => { if (Date.now() - dragEnd < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
})();

// Passage de la note où se trouve la recherche, pour comprendre pourquoi elle sort ('' si le mot est dans le titre)
function extrait(x, q) {
  const W = norm(q).split(/\s+/).filter(Boolean); if (W.every(w => cherchable(x.title).includes(w))) return '';
  const l = x.body.split('\n').find(l => W.some(w => cherchable(plain(l)).includes(w))); if (!l) return '';
  const p = plain(l.replace(TASK, '$3').replace(/^\s*(?:[-*+>]|#+)\s+/, '')), t = W.some(w => norm(p).includes(w)) ? p : lisible(p), i = Math.min(...W.map(w => norm(t).indexOf(w)).filter(n => n >= 0));
  return (i > 20 ? '…' + t.slice(i - 14) : t).slice(0, 120) + ' · ' + locOf(x);
}
// Rien trouvé : remplace les mots absents de toutes les notes par le mot connu le plus proche ('' si rien d'approchant)
function corrige(q) {
  const X = buildIndex().idx.filter(x => x.kind !== 'fil'), tout = X.map(x => cherchable([x.title, locOf(x), tagsOf(x).join(' '), notes[x.path].text].join(' '))).join(' ');
  const W = norm(q).split(/\s+/).filter(Boolean), V = W.map(w => tout.includes(w) ? w : motProche(w, tout));
  return V.every(Boolean) && V.join(' ') !== W.join(' ') ? V.join(' ') : '';
}
function hits(q) {
  const W = norm(q).split(/\s+/).filter(Boolean); if (!W.length) return [];
  return buildIndex().idx.map(x => {
    const ti = cherchable(x.title), wh = norm(locOf(x) + ' ' + tagsOf(x).join(' ')), tx = cherchable(notes[x.path].text);
    if (!W.every(w => ti.includes(w) || wh.includes(w) || tx.includes(w))) return { x, t: 0 };
    return { x, t: W.every(w => ti.includes(w)) ? 3 : W.every(w => ti.includes(w) || wh.includes(w)) ? 2 : 1 };
  }).filter(r => r.t).sort((a, b) => b.t - a.t || b.x.stamp - a.x.stamp).map(r => r.x).slice(0, 40);
}

// Tâches longues : deux lignes, puis « Lire la suite » (seulement si ça dépasse vraiment)
function plier() {
  $$('#view .row.wrap .t').filter(t => t.scrollHeight > t.clientHeight + 2 && !t.nextElementSibling?.matches('.suite')).forEach(t => {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'suite', textContent: 'Lire la suite' });
    b.setAttribute('aria-expanded', 'false');
    b.onclick = e => { e.stopPropagation(); const on = t.classList.toggle('ouvert'); b.textContent = on ? 'Replier' : 'Lire la suite'; b.setAttribute('aria-expanded', on); };
    t.after(b);
  });
}
function bindView() {
  bindBento(); bindTuiles(); plier();
  $$('[data-pedit]').forEach(b => b.onclick = () => { pedit = !pedit; render(); });
  $$('[data-praz]').forEach(b => b.onclick = () => { const I = buildIndex(); pjReset(b.dataset.praz, projetsRacine(I.projs.filter(p => (p.fm.statut || 'actif') === 'actif' && inS(p)), I)); render(); });
  $$('[data-tm]').forEach(b => b.onclick = () => { todoMode = b.dataset.tm; saveUI(); boot = true; render(); });
  $$('[data-fold]').forEach(b => b.onclick = () => { const f = (UI.fold ||= {}), k = b.dataset.fold; f[k] = f[k] ? 0 : 1; b.closest('.pblock').classList.toggle('fold', !!f[k]); b.setAttribute('aria-expanded', f[k] ? 'false' : 'true'); saveUI(); plier(); });
  $$('details.para').forEach(d => d.ontoggle = () => { UI.open[d.dataset.k] = d.open; saveUI(); plier(); });
  $('#nqNew')?.addEventListener('click', () => editNote(null, { title: nq.trim() }));
  const qi = $('#nq'); if (qi) qi.oninput = () => { nq = qi.value; clearTimeout(qi._t); qi._t = setTimeout(() => { const p = qi.selectionStart; track(); render(); const n = $('#nq'); n.focus(); n.setSelectionRange(p, p); }, 250); };
  const qT = $('#qT'); if (qT) {
    const add = () => {
      const t = qT.value.trim(); if (!t) return;
      const fait = /^(?:fait|✓|✔|j['’]ai fait)\s*[:\-]?\s+(\S.*)$/iu.exec(t); // « fait : appeler le garage » : une victoire notée en un geste, sans rien planifier
      if (fait) {
        const x = fait[1].trim(), p = uniquePath(dirOf('boite'), firstLine(x));
        createNote(p, build({ cree: today() }, `- [x] ${x} ✅ ${today()}\n`)); qT.value = ''; qT.oninput(); vibrate(); toast('Victoire notée'); render(); reagir(x, ''); return;
      }
      if (/^(doucement|(je (ne )?suis )?pas seule?)[ .!]*$/i.test(t)) { qT.value = ''; qT.oninput(); return modeDoux(true); }
      if (noterConges(t)) { qT.value = ''; qT.oninput(); vibrate(); render(); $('#qT')?.focus(); return; }
      const li = versListe(t), c = lu(t), tgt = sphere && buildIndex().doms.find(d => d.title === sphere);
      if (li) ajouterListe(li.x.path, li.articles);
      else {
        const p = tgt ? tgt.path : uniquePath(dirOf('boite'), firstLine(c.texte)); dernier = { path: p, text: c.texte.replace(/\s+/g, ' ') };
        if (tgt) appendTo(p, { text: ligneTache(t), task: true }); else createNote(p, build({ cree: today(), domaine: sphere || undefined }, ligneTache(t) + '\n'));
        toast(`Noté${c.due ? ' pour ' + quand(c) : ''} : ${c.texte}`); reagirMots(t);
      }
      qT.value = ''; qT.oninput(); vibrate(); render(); $('#qT')?.focus();
    };
    qT.oninput = () => { const t = qT.value.trim(), li = versListe(t), c = lu(t), cg = conges(t, today()), h = $('#qH'); h.textContent = cg ? `→ Congés ${dureeConges(cg)}` : li ? `→ ${li.x.title} : ${li.articles.join(', ')}` : c.due ? `→ ${c.texte}, ${quand(c)}` : ''; h.hidden = !h.textContent; };
    qT.onpaste = e => { const t = e.clipboardData?.getData('text') || ''; if (courrier(t)) { e.preventDefault(); capture({ text: t.trim(), task: true }); } }; // un champ d'une ligne écraserait le mail
    $('#qOk').onclick = add; qT.onkeydown = e => { if (e.key === 'Enter') add(); };
  }
}

/* ==========================================================
   Vue réseau : chaque note est un neurone, les [[liens]] (et donc les fils) sont les synapses.
   Chaque dossier est un îlot, la note la plus reliée au centre. De loin les îlots, au milieu les notes, de près les tâches.
   Une note sans lien est un rond creux. Les notes nouvelles naissent en direct.
   ========================================================== */
let net = null;
function openNet(focus) {
  if (net) return;
  const el = document.createElement('div'); el.className = 'net';
  el.innerHTML = `<canvas aria-label="Réseau des notes"></canvas>
    <div class="net-top"><div class="net-st"><span><b data-nn>0</b>neurones</span><span><b data-nl>0</b>synapses</span><span><b data-nt>0</b>tâches</span><button data-ni aria-pressed="false"><b data-nis>0</b>isolées</button></div>
      <button class="ib" data-netx aria-label="Fermer la vue réseau">${ico('x')}</button></div>
    <div class="net-bot"><span class="net-lv">Vue : <b data-nv>îlots</b> · touche un îlot pour l’ouvrir</span>
      <div class="net-btns"><button class="btn sm" data-cap>${ico('plus', 16)} Capturer</button><button class="btn sm line" data-netr>Rejouer</button><button class="btn sm line" data-netf>Recentrer</button></div></div>
    <div class="net-card" hidden></div>`;
  document.body.appendChild(el); document.body.style.overflow = 'hidden';
  history[history.state?.ov ? 'replaceState' : 'pushState']({ net: 1 }, '');
  const cv = $('canvas', el), ctx = cv.getContext('2d'), card = $('.net-card', el), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DAY = 864e5;
  let N = [], L = [], I = [], C = {}, W = 0, H = 0, DPR = 1, cam = { x: 0, y: 0, k: 1 }, vers = null, sel = null, hover = null, isoOn = false, alive = true, fc = 0, first = true;
  const pulses = [], pings = [];
  const colors = () => {
    const s = getComputedStyle(document.documentElement), g = v => s.getPropertyValue(v).trim();
    C = { paper: g('--paper'), ink: g('--ink'), ink2: g('--ink2'), mut: g('--mut'), hud: g('--hud'), glow: g('--hud-glow'), Perso: g('--perso'), Salarié: g('--salarie'), PhantStudio: g('--phant'), '': g('--mut') };
    C.fixe = { Boîte: g('--c-jaune'), Archives: C.mut, Domaines: C.ink, 'Projets Perso': C.Perso, 'Projets Salarié': C.Salarié, 'Projets PhantStudio': C.PhantStudio };
    C.tour = ['--c-violet', '--hud', '--c-rose', '--salarie', '--c-brun', '--ember'].map(g); C.ember = g('--ember'); C.serif = g('--serif'); C.sans = g('--sans');
  };
  const rgba = (c, a) => { const m = /^#([0-9a-f]{6})$/i.exec(c); if (!m) return c; const v = parseInt(m[1], 16); return `rgba(${v >> 16},${v >> 8 & 255},${v & 255},${a})`; };
  const open = n => n.tasks.filter(t => !t.done).length;
  const rad = n => Math.max(n.hub ? 13 : 5 + Math.min(n.deg, 12) * .55, 3 / cam.k);
  const level = () => cam.k < 1.25 ? 'îlots' : cam.k < 2.4 ? 'notes' : 'tâches';

  // Reconstruit le réseau depuis les notes ; garde la place des neurones connus, fait naître les nouveaux
  function refresh(J = buildIndex(), born = performance.now()) {
    const old = new Map(N.map(n => [n.path, n])), oldL = new Set(L.map(l => l.key));
    N = J.idx.map(x => {
      let n = old.get(x.path);
      if (!n) { n = { path: x.path, born: first ? born - 9999 : born }; if (!first) pings.push({ n, t: born }); }
      return Object.assign(n, { title: x.title, kind: x.kind, dom: x.dom, ilot: ilotDe(x), deg: 0, hub: x.kind === 'domaine', tasks: tasksOf(x), stamp: x.stamp, cree: Date.parse(x.fm.cree || '') || x.stamp });
    });
    const by = new Map(N.map(n => [n.path, n])), seen = new Set(); L = [];
    const add = (a, b, weak) => { if (!a || !b || a === b) return; const key = [a.path, b.path].sort().join('|'); if (seen.has(key)) return; seen.add(key); L.push({ a, b, weak, key, born: oldL.has(key) || first ? born - 9999 : born }); };
    for (const n of N) for (const m of notes[n.path].text.matchAll(/(?<!!)\[\[([^\]|#]+)/g)) add(n, by.get(findByTitle(m[1].trim())), false);
    const hubs = Object.fromEntries(N.filter(n => n.hub).map(n => [n.title, n]));
    for (const n of N) if (n.dom && !n.hub) add(n, hubs[n.dom], true);
    for (const l of L) if (!l.weak) { l.a.deg++; l.b.deg++; }
    ranger(); first = false;
    if (sel) { sel = N.find(n => n.path === sel.path) || null; if (!sel) card.hidden = true; }
  }
  // Donne sa place à chaque îlot et à chaque note ; un dossier de une ou deux notes rejoint « Ressources »
  function ranger() {
    const g = new Map(), nb = {}; for (const n of N) nb[n.ilot] = (nb[n.ilot] || 0) + 1;
    for (const n of N) { if (n.kind === 'ressource' && nb[n.ilot] < 3) n.ilot = 'Ressources'; g.set(n.ilot, [...(g.get(n.ilot) || []), n]); }
    I = poserIlots([...g].map(([nom, ns]) => ({ nom, notes: ns.sort((a, b) => b.deg - a.deg || a.title.localeCompare(b.title, 'fr')) })), W / H);
    let t = 0; for (const i of I) i.tour = C.fixe[i.nom] ? -1 : t++;
    for (const n of N) if (n.x === undefined) { n.x = n.hx; n.y = n.hy; }
  }
  const teinte = i => C.fixe[i.nom] || C.tour[i.tour % C.tour.length];
  const isolees = () => N.filter(n => !n.deg);
  const voisins = n => new Set([n, ...L.filter(l => (n.hub || !l.weak) && (l.a === n || l.b === n)).map(l => l.a === n ? l.b : l.a)]);
  function step() {
    for (const n of N) if (n !== drag?.node) { n.x += (n.hx - n.x) * .14; n.y += (n.hy - n.y) * .14; }
    if (vers) { const f = reduce ? 1 : .16; for (const c of ['x', 'y', 'k']) cam[c] += (vers[c] - cam[c]) * f; if (Math.abs(vers.k - cam.k) < .002 && Math.hypot(vers.x - cam.x, vers.y - cam.y) * cam.k < .5) vers = null; }
  }
  const ease = t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t) * Math.cos(t * 7);
  // Lien légèrement courbé, dessiné jusqu'à la fraction g
  const courbeDe = l => { const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y; return [(l.a.x + l.b.x) / 2 - dy * .12, (l.a.y + l.b.y) / 2 + dx * .12]; };
  const surLien = (l, u) => { const [cx, cy] = courbeDe(l), v = 1 - u; return [v * v * l.a.x + 2 * v * u * cx + u * u * l.b.x, v * v * l.a.y + 2 * v * u * cy + u * u * l.b.y]; };
  function draw(now) {
    const k = cam.k, vise = hover || sel, vif = vise ? voisins(vise) : isoOn ? new Set(isolees()) : null;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(DPR * k, 0, 0, DPR * k, DPR * (W / 2 - cam.x * k), DPR * (H / 2 - cam.y * k));
    for (const i of I) {
      const c = teinte(i); ctx.fillStyle = rgba(c, .07); ctx.strokeStyle = rgba(c, .3); ctx.lineWidth = 1 / k;
      ctx.beginPath(); ctx.arc(i.x, i.y, i.r, 0, 7); ctx.fill(); ctx.stroke();
    }
    for (const l of L) {
      const hot = vise && (l.a === vise || l.b === vise), g = Math.min(1, (now - l.born) / 700); if (g <= 0 || (l.weak && !(hot && vise.hub))) continue; // le lien au domaine ne se voit qu'en visant le domaine
      const [cx, cy] = courbeDe(l), [ex, ey] = surLien(l, g);
      ctx.strokeStyle = hot ? rgba(C.hud, l.weak ? .35 : .9) : rgba(C.ink2, vif ? .05 : l.a.ilot === l.b.ilot ? .3 : .13); ctx.lineWidth = (hot && !l.weak ? 1.8 : 1) / k;
      ctx.beginPath(); ctx.moveTo(l.a.x, l.a.y); ctx.quadraticCurveTo(l.a.x + (cx - l.a.x) * g, l.a.y + (cy - l.a.y) * g, ex, ey); ctx.stroke();
    }
    if (!reduce && !vif && Math.random() < .08) { const s = L.filter(l => !l.weak); if (s.length) pulses.push({ l: s[Math.random() * s.length | 0], t: now, rev: Math.random() < .5 }); }
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i], u = (now - p.t) / 1100; if (u > 1 || !N.includes(p.l.a)) { pulses.splice(i, 1); continue; }
      const [x, y] = surLien(p.l, p.rev ? 1 - u : u);
      ctx.fillStyle = C.hud; ctx.beginPath(); ctx.arc(x, y, 2.2 / Math.max(k, .7), 0, 7); ctx.fill();
    }
    const tA = Math.max(0, Math.min(1, (k - 2.2) / .3)), sat = []; // tâches ouvertes en satellites, de près
    for (const i of I) for (const n of i.notes) {
      const age = (now - n.born) / 900; if (age < 0) continue;
      const r = Math.max(0, rad(n) * ease(age)), col = teinte(i), flou = vif && !vif.has(n);
      ctx.globalAlpha = flou ? .15 : 1;
      if (n === sel) { ctx.shadowColor = C.hud; ctx.shadowBlur = 18; }
      ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 7);
      if (n.deg) { ctx.fillStyle = col; ctx.fill(); } else { ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = isoOn ? C.ember : col; ctx.lineWidth = (isoOn ? 2.2 : 1.5) / Math.max(k, .7); ctx.stroke(); }
      ctx.shadowBlur = 0;
      if (n === vise) { ctx.strokeStyle = C.hud; ctx.lineWidth = 1.4 / k; ctx.setLineDash([4 / k, 3 / k]); ctx.beginPath(); ctx.arc(n.x, n.y, r + 5 / k, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      if (tA && !flou) n.tasks.filter(t => !t.done).slice(0, 8).forEach((t, j) => {
        const a = -Math.PI / 2 + j * .785, tx = n.x + Math.cos(a) * (r + 5), ty = n.y + Math.sin(a) * (r + 5);
        ctx.globalAlpha = tA; ctx.fillStyle = C.ember; ctx.beginPath(); ctx.arc(tx, ty, 1.4, 0, 7); ctx.fill(); sat.push([t, tx, ty, Math.cos(a) < -.2]);
      });
      ctx.globalAlpha = 1;
    }
    etiqueter(now, vise, vif, k > 3 ? sat : []);
    ctx.setTransform(DPR * k, 0, 0, DPR * k, DPR * (W / 2 - cam.x * k), DPR * (H / 2 - cam.y * k));
    for (let i = pings.length - 1; i >= 0; i--) {
      const p = pings[i], u = (now - p.t) / 1400; if (u > 1) { pings.splice(i, 1); continue; }
      ctx.strokeStyle = rgba(C.hud, 1 - u); ctx.lineWidth = 2 / k;
      for (const o of [0, .3]) if (u > o) { ctx.beginPath(); ctx.arc(p.n.x, p.n.y, 8 + (u - o) * 90, 0, 7); ctx.stroke(); }
    }
  }
  // Étiquettes, en pixels d'écran : îlots, note visée, puis les plus reliées ; aucune ne se pose sur un point ni sur une autre
  function etiqueter(now, vise, vif, sat) {
    const k = cam.k, X = x => (x - cam.x) * k + W / 2, Y = y => (y - cam.y) * k + H / 2, poser = placeur(), vu = N.filter(n => now >= n.born);
    const ecrire = (s, x, y, c) => { ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.strokeStyle = C.paper; ctx.strokeText(s, x, y); ctx.fillStyle = c; ctx.fillText(s, x, y); };
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.textAlign = 'center';
    const noter = (n, force) => {
      const L2 = etiquette(n.title, n.ilot), x = X(n.x), r = rad(n) * k + 4, h = L2.length * 15 + 2; let y = Y(n.y) + r; ctx.font = `${n === vise ? 600 : 400} 13px ${C.sans}`;
      const w = Math.max(...L2.map(s => ctx.measureText(s).width)) + 6;
      if (x + w < 0 || x - w > W || y < -40 || y > H + 40 ) return;
      if (!poser(x - w / 2, y, w, h, force)) { y = Y(n.y) - r - h; if (!poser(x - w / 2, y, w, h)) return; } // sous le point, sinon au-dessus
      L2.forEach((s, i) => ecrire(s, x, y + 12 + i * 15, n === vise ? C.hud : C.ink));
    };
    if (vise) noter(vise, true);
    for (const i of I) {
      const s = i.nom, x = X(i.x), haut = Y(i.y - i.r) - 7, bas = Y(i.y + i.r) + 17; ctx.font = `700 ${k < .6 ? 12 : 14}px ${C.sans}`; const w = ctx.measureText(s).width + 8;
      const y = poser(x - w / 2, haut - 14, w, 18) ? haut : poser(x - w / 2, bas - 14, w, 18) ? bas : 0; if (y) { ctx.globalAlpha = vif && !i.notes.some(n => vif.has(n)) ? .35 : 1; ecrire(s, x, y, teinte(i)); ctx.globalAlpha = 1; }
    }
    for (const n of vu) { const r = rad(n) * k + 1; poser(X(n.x) - r, Y(n.y) - r, 2 * r, 2 * r, true); }
    const cand = vif ? vu.filter(n => vif.has(n) && n !== vise) : level() !== 'îlots' ? vu : [];
    for (const n of cand.sort((a, b) => b.deg - a.deg)) noter(n);
    ctx.font = `11px ${C.sans}`;
    for (const [t, tx, ty, g] of sat) {
      const p = plain(t.text), s = p.length > 32 ? p.slice(0, 31) + '…' : p, w = ctx.measureText(s).width, x = X(tx) + (g ? -8 - w : 8), y = Y(ty);
      if (poser(x, y - 7, w, 14)) { ctx.textAlign = 'left'; ecrire(s, x, y + 4, C.ink2); }
    }
  }
  const nn = $('[data-nn]', el), nl = $('[data-nl]', el), nt = $('[data-nt]', el), nv = $('[data-nv]', el), nis = $('[data-nis]', el), ni = $('[data-ni]', el);
  function frame(now) {
    if (!alive) return;
    if (!(fc++ % 30)) colors();
    step(); draw(now);
    const on = N.filter(n => n.born <= now);
    nn.textContent = on.length; nl.textContent = L.filter(l => !l.weak && l.born <= now).length; nt.textContent = on.reduce((a, n) => a + open(n), 0); nv.textContent = level(); nis.textContent = isolees().length;
    requestAnimationFrame(frame);
  }
  const size = () => { DPR = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; if (N.length) { ranger(); vers = tout(); } };
  const toW = (sx, sy) => [(sx - W / 2) / cam.k + cam.x, (sy - H / 2) / cam.k + cam.y];
  const zoomAt = (sx, sy, f) => { vers = null; const [wx, wy] = toW(sx, sy); cam.k = Math.max(.25, Math.min(4.5, cam.k * f)); cam.x = wx - (sx - W / 2) / cam.k; cam.y = wy - (sy - H / 2) / cam.k; };
  const pick = (sx, sy) => { const [x, y] = toW(sx, sy); let b = null, bd = 1e9; for (const n of N) { const q = Math.hypot(n.x - x, n.y - y); if (q < rad(n) + (level() === 'îlots' ? 3 : 10) / cam.k && q < bd) { bd = q; b = n; } } return b; };
  const cadre = (x0, y0, x1, y1, max) => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, k: Math.max(.25, Math.min(max, (isoOn && W > 640 ? W - 370 : W) / (x1 - x0), (H - 150) / (y1 - y0))) }); // 150 : barres du haut et du bas
  const tout = () => { const c = vueEntiere(); if (isoOn && W > 640) c.x += 185 / c.k; return c; }; // la liste des isolées occupe la droite sur ordinateur
  const vueEntiere = () => cadre(Math.min(...I.map(i => i.x - i.r)) - 20, Math.min(...I.map(i => i.y - i.r)) - 40, Math.max(...I.map(i => i.x + i.r)) + 20, Math.max(...I.map(i => i.y + i.r)) + 20, 1.2);
  const surIlot = i => { const c = cadre(i.x - i.r - 12, i.y - i.r - 24, i.x + i.r + 12, i.y + i.r + 24, 3); return { ...c, k: Math.max(c.k, 1.7) }; }; // au moins 1,7 : en dessous, trop peu de titres tiennent
  const surNote = n => ({ x: n.hx, y: n.hy + (W < 641 ? 60 : 0), k: Math.max(cam.k, 1.6) }); // sur téléphone, la fiche couvre le bas
  // Déplacer, pincer, molette, toucher un neurone
  const pts = new Map(); let drag = null, pinch = null;
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: cam.k }; drag = null; return; }
    vers = null; drag = { node: pick(e.clientX, e.clientY), sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false };
  });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) { hover = pick(e.clientX, e.clientY); cv.style.cursor = hover ? 'pointer' : 'grab'; return; }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, pinch.k * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d / cam.k); return; }
    if (!drag) return; const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy; if (Math.hypot(dx, dy) > 4) drag.moved = true;
    if (drag.node) [drag.node.x, drag.node.y] = toW(e.clientX, e.clientY); else { cam.x = drag.cx - dx / cam.k; cam.y = drag.cy - dy / cam.k; }
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
    if (e.type === 'pointerup' && drag && !drag.moved) {
      const [x, y] = toW(e.clientX, e.clientY), i = I.find(i => Math.hypot(i.x - x, i.y - y) < i.r || (Math.abs(i.x - x) < 60 / cam.k && Math.abs(i.y - i.r - 12 / cam.k - y) < 12 / cam.k)), avant = sel || isoOn; if (i && !avant && e.pointerType !== 'mouse' && level() === 'îlots') drag.node = null; // au doigt, de loin : on ouvre l'îlot, les points sont trop serrés
      if (!drag.node && !sel) iso(false);
      sel = drag.node; showCard(); if (!sel && !avant && i) vers = surIlot(i);
    }
    drag = null; if (e.pointerType !== 'mouse') hover = null;
  };
  cv.addEventListener('pointerleave', () => { hover = null; });
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0015)); }, { passive: false });
  // Fiche de la note touchée : cocher une tâche, ouvrir la note, sauter vers un voisin
  function showCard() {
    const n = sel; card.hidden = !n && !isoOn; if (!n) { if (isoOn) listeIso(); return; }
    const nb = L.filter(l => !l.weak && (l.a === n || l.b === n)).map(l => l.a === n ? l.b : l.a), o = open(n);
    card.innerHTML = `<div class="kick">${esc(KIND(n.kind)?.short || 'Note')}${n.dom ? ' · ' + esc(n.dom) : ''}</div><h3>${esc(n.title)}</h3>
      <div class="net-meta">${o} tâche${o > 1 ? 's' : ''} ouverte${o > 1 ? 's' : ''} · modifiée ${frDate(new Date(n.stamp).toISOString().slice(0, 10), { day: 'numeric', month: 'short' })}</div>
      ${n.tasks.map((t, i) => `<div class="task ${t.done ? 'done' : ''}"><button class="ck" data-nk="${i}" aria-label="${t.done ? 'Rouvrir' : 'Cocher'}"></button><span class="tx">${inline(t.text)}</span></div>`).join('')}
      ${nb.length ? `<div class="net-nb">${nb.map(m => `<button data-nj="${esc(m.path)}">↳ ${esc(m.title)}</button>`).join('')}</div>` : ''}
      <div class="net-ca"><button class="btn sm" data-no>Ouvrir la note</button><button class="btn sm line" data-nc>Fermer</button></div>`;
  }
  // Notes sans aucun lien, rangées par îlot : toucher un nom y emmène
  function listeIso() {
    const n = isolees().length;
    card.innerHTML = `<div class="kick">Sans aucun lien</div><h3>${n} note${n > 1 ? 's' : ''} isolée${n > 1 ? 's' : ''}</h3>
      ${n ? '' : '<div class="net-meta">Tout est relié.</div>'}${I.map(i => { const ns = i.notes.filter(m => !m.deg); return ns.length ? `<div class="net-meta">${esc(i.nom)} · ${ns.length}</div><div class="net-nb">${ns.map(m => `<button data-nj="${esc(m.path)}">${esc(m.title)}</button>`).join('')}</div>` : ''; }).join('')}
      <div class="net-ca"><button class="btn sm line" data-nc>Fermer</button></div>`;
  }
  function iso(v) { isoOn = v; ni.setAttribute('aria-pressed', v); }
  ni.onclick = () => { iso(!isoOn || !!sel); sel = null; if (isoOn) vers = tout(); showCard(); card.scrollTop = 0; };
  card.addEventListener('click', e => {
    e.stopPropagation(); const n = sel;
    const ck = e.target.closest('[data-nk]'); if (ck && n) { const t = n.tasks[+ck.dataset.nk]; if (toggleLine(t.path, t.line, t.raw)) pings.push({ n, t: performance.now() }); render(); return showCard(); }
    const j = e.target.closest('[data-nj]'); if (j) { sel = N.find(m => m.path === j.dataset.nj) || null; if (sel) vers = surNote(sel); card.scrollTop = 0; return showCard(); }
    if (e.target.closest('[data-no]')) return openNote(n.path);
    if (e.target.closest('[data-nc]')) { if (!sel) iso(false); sel = null; showCard(); }
  });
  $('[data-netx]', el).onclick = () => history.state?.net ? history.back() : close();
  $('[data-netf]', el).onclick = () => { vers = tout(); };
  $('[data-netr]', el).onclick = () => {
    const t0 = performance.now(), order = [...N].sort((a, b) => a.cree - b.cree), step = Math.min(260, 9000 / (order.length || 1));
    order.forEach((n, i) => { n.born = t0 + 300 + i * step; if (i % 3 === 0) setTimeout(() => alive && pings.push({ n, t: performance.now() }), 300 + i * step); });
    for (const l of L) l.born = Math.max(l.a.born, l.b.born);
    iso(false); sel = null; showCard(); vers = tout();
  };
  function close() { alive = false; removeEventListener('resize', size); el.remove(); document.body.style.overflow = ''; net = null; }
  addEventListener('resize', size); size(); colors();
  refresh(); cam = tout();
  { const f = focus && N.find(m => m.path === focus); if (f) { sel = f; cam = surNote(f); showCard(); } } // depuis une note : on arrive sur elle, la fiche liste ses voisins directs
  requestAnimationFrame(frame);
  net = { refresh, close };
}
addEventListener('keydown', e => { if (e.key === 'Escape' && net && (!ov || ov.hidden)) history.state?.net ? history.back() : net.close(); });

/* ---------- Clics communs ---------- */
// Lance Claude sur les demandes « à traiter » : un petit fichier daté est écrit dans le dépôt privé, un workflow de ce dépôt appelle alors la tâche Claude.
async function lancerClaude() {
  try {
    clearTimeout(timer); await sync(); // les demandes encore locales partent d'abord
    let sha; try { sha = (await gh('/contents/JSON_LANCER.json?ref=' + encodeURIComponent(cfg.branch))).sha; } catch (e) { if (e.status !== 404) throw e; }
    await gh('/contents/JSON_LANCER.json', { method: 'PUT', body: { message: 'Cerveau : demande de traitement envoyée', content: btoa(JSON.stringify({ at: new Date().toISOString() })), branch: cfg.branch, ...(sha ? { sha } : {}) } });
    toast('✓ Demande envoyée : Claude traite tes demandes');
  } catch (e) { toast('✗ ' + (e.message || 'lancement impossible')); }
}
const WORK_MSG = 'Tu es Runa, l’assistante de mon Cerveau. Avant de répondre, lis d’abord ta fiche « Runa - essentiel » dans Cerveau/3-Ressources/Runa/ (dépôt donnees-privees), et n’ouvre « Runa - dossier complet » que si le sujet l’exige. Ensuite, traite mes demandes du Cerveau : les notes et les fils « à traiter », puis passe-les à « fait ». S’il n’y en a pas, demande-moi sur quoi on travaille.';
const ACTS = { fetoff: () => { write('fetoff', today()); render(); }, clients: () => clientsSheet(), doux: () => modeDoux(!estDoux()), cadeaux: () => cadeauxSheet(), orga: () => { if (view !== 'today') go('today'); tedit = !tedit; render(); }, maintenant: () => maintenant(), presque: () => presqueSheet(), memoire: () => memoireSheet(), collections: () => { const f = () => { view = 'notes'; ndir = '@collections'; nq = ''; saveUI(); track(); scrollTo({ top: 0 }); render(); }; ov && !ov.hidden ? leaveLayers(f) : f(); }, delicat: () => delicat(), chat: () => chat(), reseau: () => openNet(), settings: () => settings(), search: () => search(), review: () => review(), newproj: () => newProject(), oldproj: () => oldProjects(), calguide: () => calGuide(), recap: () => recapDay(), loginlink: () => loginLinkSheet(), loginsetup: () => loginSetupSheet(), logoutall: () => loginSetupSheet(true), login: () => startLogin(), calhide: () => { UI.noCal = true; saveUI(); render(); }, calkey: () => settings('cal'), accueil: () => accueilBouton(), musique: () => { toast('Colle d’abord le lien de ta musique'); settings('musique'); }, work: () => { if (!cfg.work) return settings('work'); navigator.clipboard?.writeText(WORK_MSG).then(() => toast('Message copié : colle-le et envoie'), () => {}); open(cfg.work, '_blank', 'noopener'); }, newnote: () => editNote(null), sync: () => ghReady() ? sync() : settings(), triall: () => { const b = buildIndex().box[0]; if (b) classify(b.path, true); } };
document.addEventListener('click', e => {
  const xi = e.target.closest('[data-ximg]'); if (xi) { e.preventDefault(); const im = Object.assign(document.createElement('img'), { className: 'att', src: xi.dataset.ximg, alt: xi.dataset.alt, referrerPolicy: 'no-referrer' }); im.onclick = () => window.open(im.src, '_blank', 'noopener'); return xi.replaceWith(im); }
  const sp0 = e.target.closest('.spoil'); if (sp0) { e.preventDefault(); const on = sp0.dataset.on !== '1'; sp0.dataset.on = on ? '1' : ''; sp0.textContent = on ? unesc(sp0.dataset.s) : '••••'; sp0.classList.toggle('open', on); return; }
  const wl = e.target.closest('[data-wl]'); if (wl) { e.preventDefault(); return openWiki(wl.dataset.wl); }
  if (e.target.closest('a[target]')) return;
  const dz = e.target.closest('[data-dort]'); if (dz) { const t = TK[+dz.dataset.dort]; if (t) { if (dz.dataset.d) dater(t, dz.dataset.d); else { (UI.dort ||= {})[cleDort(t)] = addDays(today(), 14); saveUI(); toast('Je te la ressors dans deux semaines'); } render(); } return; }
  const l2 = e.target.closest('[data-l2t]'); if (l2) { e.preventDefault(); return lienEnTache(l2.dataset.l2t, l2.dataset.u); }
  const pp = e.target.closest('[data-pp]'); if (pp) { const t = TK[+pp.dataset.pp]; if (t) { dater(t, addDays(today(), 1)); render(); } return; }
  const tm = e.target.closest('[data-tmenu]'); if (tm) { const t = TK[+tm.dataset.tmenu]; if (t) taskSheet(t); return; }
  const th = e.target.closest('[data-th]'); if (th) { const t = TK[+th.dataset.th]; if (t) openThread(t.path, t.line, t.raw); return; }
  const tk = e.target.closest('[data-tk]'); if (tk) { const t = TK[+tk.dataset.tk]; if (t) { const av = notes[t.path]?.text, fait = toggleLine(t.path, t.line, t.raw), ap = notes[t.path]?.text; if (fait) { ping(tk); undoToast(repos('rea', 3e3) ? motVictoire(t.text) : 'Cochée', () => { if (notes[t.path]?.text !== ap) return toast('La note a changé depuis : décoche-la dans « Faites »'); saveNote(t.path, av); render(); }); } render(); } return; }
  const sp = e.target.closest('[data-sph]'); if (sp) { sphere = sp.dataset.sph; saveUI(); return render(); }
  const inOv = !!e.target.closest('.ov'), nav = f => inOv ? leaveLayers(f) : f();
  const vw = e.target.closest('[data-view]'); if (vw) return nav(() => go(vw.dataset.view));
  if (e.target.closest('[data-cap]')) return capture();
  const ac = e.target.closest('[data-act]'); if (ac) { const f = ACTS[ac.dataset.act]; if (f) { e.preventDefault(); return f(); } }
  const cv = e.target.closest('[data-cal]'); if (cv) return analyseEvent(cv.dataset.cal);
  const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); return g.dataset.go === 'lancer' ? lancerClaude() : g.dataset.go === 'newdom' ? editNote(null, { kind: 'domaine', fm: { type: 'domaine' } }) : g.dataset.go === 'calkey' ? settings('cal') : nav(() => go(g.dataset.go)); }
  const ni = e.target.closest('[data-newin]'); if (ni) return editNote(null, { kind: 'ressource', sub: ni.dataset.newin, fm: { domaine: sphere || undefined } });
  const bk = e.target.closest('.doc[data-bp] [data-tl]'); // Boîte : cocher une tâche sans ouvrir la note
  if (bk) { const p = bk.closest('[data-bp]').dataset.bp, raw = info(p)?.body.split('\n')[+bk.dataset.tl]; if (raw && toggleLine(p, -1, raw)) ping(bk); return render(); }
  const pc = e.target.closest('[data-cli]'); if (pc) { e.preventDefault(); return openClient(pc.dataset.cli); }
  const ph = e.target.closest('[data-chr],[data-heures],[data-jnl]'); if (ph) { const D = ph.dataset; return D.chr ? lancerPhc(D.chr) : D.heures ? heuresSheet(D.heures) : journalSheet(D.jnl, D.j); }
  const pd = e.target.closest('[data-dossier]'); if (pd) return dossierSheet(pd.dataset.dossier);
  const cl = e.target.closest('[data-classify]'); if (cl) return classify(cl.dataset.classify, false);
  const op = e.target.closest('[data-open]'); if (op) { e.preventDefault(); return openNote(op.dataset.open); }
});
// Zones cliquables qui ne sont pas des boutons : Entrée ou espace = clic
addEventListener('keydown', e => { const k = e.target.closest?.('.lk[tabindex]'); if (k && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); k.click(); } });
// Raccourcis clavier (ordinateur) : N = capturer, / = aller à
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || (ov && !ov.hidden)) return;
  if (e.key === 'n' || e.key === 'N') { e.preventDefault(); capture(); }
  else if (e.key === '/') { e.preventDefault(); search(); }
});
function openWiki(t) {
  const p = findByTitle(t); if (p) return openNote(p);
  if (confirm(`La note « ${t} » n'existe pas encore. La créer dans les ressources ?`)) { const np = createNote(uniquePath(dirOf('ressource'), t), build({ cree: today() }, '')); render(); editNote(np); }
}

/* ==========================================================
   Formulaires
   ========================================================== */
const domChips = (id, cur) => `<div class="chips" id="${id}">${[['', 'Aucun'], ...SPHERES.map(s => [s.id, s.id])].map(([k, l]) => `<button type="button" class="chip ${(cur || '') === k ? 'on' : ''}" data-v="${esc(k)}">${dot(k)}${esc(l)}</button>`).join('')}</div>`;
function chipGroup(root, id, onChange) {
  const g = $('#' + id, root);
  g.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; $$('[data-v]', g).forEach(x => x.classList.toggle('on', x === b)); onChange?.(b.dataset.v); });
  return () => $('[data-v].on', g)?.dataset.v ?? '';
}
function targetOptions(sel = '') {
  const I = buildIndex(), o = x => `<option value="${esc(x.path)}" ${x.path === sel ? 'selected' : ''}>${esc(x.title)}${x.dom && x.kind === 'projet' ? ' · ' + esc(x.dom) : ''}</option>`;
  const Pr = I.projs.filter(p => (p.fm.statut || 'actif') !== 'terminé').sort(byTitle), D = I.doms.sort(byTitle);
  return (Pr.length ? `<optgroup label="Projets">${Pr.map(o).join('')}</optgroup>` : '') + (D.length ? `<optgroup label="Domaines">${D.map(o).join('')}</optgroup>` : '');
}
// Tous les endroits où ranger une capture : projets, domaines, notes à garder, groupes de Ressources (+ la Boîte).
function captureTargets() {
  const I = buildIndex(), T = [{ k: 'boite', label: 'Boîte de réception', sub: 'Je trierai plus tard' }];
  I.doms.sort(byTitle).forEach(x => T.push({ k: 'note', path: x.path, label: x.title, sub: 'Domaine', x }));
  I.projs.filter(p => (p.fm.statut || 'actif') !== 'terminé').sort(byTitle).forEach(x => T.push({ k: 'note', path: x.path, label: x.title, sub: 'Projet' + (x.dom ? ' · ' + x.dom : ''), x }));
  T.splice(1, 0, ...collectionsTargets());
  groupesRessources().forEach(g => T.push({ k: 'group', group: g, label: g, sub: 'Groupe de Ressources' }));
  I.idx.filter(x => x.kind === 'ressource' && !isTip(x)).sort(byTitle).forEach(x => T.push({ k: 'note', path: x.path, label: x.title, sub: 'Note · ' + locOf(x), x }));
  return T;
}
function dueChips(id, cur = '') {
  const C = [['', 'Sans date'], [today(), "Aujourd'hui"], [addDays(today(), 1), 'Demain'], [nextMonday(), 'Lundi']];
  return `<div class="chips" id="${id}">${C.map(([v, l]) => `<button type="button" class="chip ${cur === v ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}<span class="chip"><input type="date" value="${C.some(c => c[0] === cur) ? '' : esc(cur)}" aria-label="Autre date"></span></div>`;
}
function dueGroup(root, id) {
  const g = $('#' + id, root), inp = $('input', g); let v = $('[data-v].on', g)?.dataset.v || inp.value || '';
  g.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; $$('[data-v]', g).forEach(x => x.classList.toggle('on', x === b)); inp.value = ''; v = b.dataset.v; });
  inp.onchange = () => { $$('[data-v]', g).forEach(x => x.classList.remove('on')); v = inp.value; };
  return () => v;
}

/* ---------- Capturer ---------- */
let capImgs = []; // photos d'une capture interrompue (le texte, lui, survit à la fermeture de l'appli)
function capture(pre = {}) {
  let task = !!pre.task, sent = false, libre = !pre.task, liste = ''; // libre : le type suit le texte tant qu'il n'est pas choisi à la main
  const LI = listes(buildIndex()).slice(0, 3);
  const fresh = !pre.text && !pre.files?.length, draft = read('capture', '') || ''; // un partage n'est pas mélangé au brouillon en attente
  const pan = layer('Capturer', `
    <div class="fld"><input id="capTi" placeholder="Titre (facultatif)" autocomplete="off" aria-label="Titre"></div>
    <div class="capw"><textarea class="big" id="capT" placeholder="Une idée, une tâche, un lien…">${esc(fresh ? draft : pre.text || '')}</textarea><span class="tag"><i class="wv"><b></b><b></b><b></b><b></b><b></b><b></b><b></b></i>Écoute</span></div>
    <div class="thumbs" id="capI"></div>
    <div class="chiprow"><div class="chips" id="capK"><button type="button" class="chip ${task ? '' : 'on'}" data-v="note">Note</button><button type="button" class="chip ${task ? 'on' : ''}" data-v="tache">Tâche</button>${LI.map(x => `<button type="button" class="chip" data-v="${esc(x.path)}">${esc(x.title)}</button>`).join('')}</div><div class="chips"><button type="button" class="chip" id="capP">${ico('camera', 16)} Photo / fichier</button></div></div>
    <p class="hint lu" id="capH" aria-live="polite" hidden></p>
    <div class="fld" id="capN" hidden><label for="capNt">Nom de la tâche (le texte passe dessous)</label><input id="capNt" autocomplete="off"></div>
    <label class="askchk"><input type="checkbox" id="capA" ${pre.ask ? 'checked' : ''}> ◆ Pour l’assistant <small>la note est la consigne</small></label>
    <div id="capD" ${task ? '' : 'hidden'}><span class="sub" style="margin-top:8px">Échéance</span>${dueChips('capDue', pre.due || '')}</div>
    <button class="btn block" id="capOk" style="margin-top:12px">Capturer</button>
    <details class="para" id="capW"><summary><b>Ranger tout de suite</b><span class="c">facultatif</span></summary>
    <span class="sub" style="margin-top:10px">Domaine</span>${domChips('capS', pre.dom ?? sphere)}
    <div class="fld" style="margin-top:12px"><label for="capQ">Ranger dans</label><div class="chips" style="margin-bottom:6px"><span class="chip on" id="capSel"></span></div><label class="search">${ico('search')}<input id="capQ" placeholder="Chercher un projet, un domaine, un groupe, une note…" autocomplete="off" enterkeyhint="search"></label><div class="list" id="capR"></div></div></details>
    <p class="hint" style="text-align:center;margin-top:12px">Depuis une autre appli du téléphone : <b>Partager → Cerveau</b>.</p>`, { onClose: () => {
      const t = cT.value.trim(), other = !fresh && draft ? draft + '\n' : '';
      if (sent) { if (fresh) { write('capture', ''); capImgs = []; } return; }
      write('capture', t ? other + t : other.trim()); capImgs = fresh ? imgs : [...capImgs, ...imgs];
      if (t || imgs.length) toast('Brouillon gardé dans Capturer');
    } });
  const cT = $('#capT', pan), getS = chipGroup(pan, 'capS'), getDue = dueGroup(pan, 'capDue');
  const TG = captureTargets(); let dest = (pre.to && TG.find(t => t.path === pre.to)) || TG[0], shown = [];
  const drawDest = () => {
    $('#capSel', pan).textContent = dest.k === 'boite' ? 'Boîte de réception' : dest.label;
    const q = norm($('#capQ', pan).value).split(/\s+/).filter(Boolean);
    shown = (q.length ? TG.filter(t => q.every(w => cherchable(t.label + ' ' + t.sub).includes(w))) : TG.slice(0, 10)).slice(0, 10);
    const nv = $('#capQ', pan).value.replace(/[[\]\\:*?"<>|]/g, '').replace(/\s*\/\s*/g, ' / ').trim(); // nouveau groupe : « A/B » = sous-dossier
    if (nv && !TG.some(t => t.k === 'group' && norm(t.label) === norm(nv))) shown.unshift({ k: 'group', group: nv, label: nv, sub: 'Créer ce groupe dans Ressources' });
    $('#capR', pan).innerHTML = shown.map((t, i) => `<button type="button" class="row" data-pk="${i}"><span class="gl">${t.k === 'boite' ? ico('plus', 16) : t.k === 'group' ? ico('tag', 16) : (dot(t.x?.dom) || ico('task', 16))}</span><span class="m"><span class="t">${esc(t.label)}</span><span class="s">${esc(t.sub)}</span></span>${t === dest ? '<span class="r">✓</span>' : ''}</button>`).join('') || '<p class="empty">Aucun endroit ne correspond.</p>';
  };
  $('#capQ', pan).oninput = drawDest;
  $('#capR', pan).onclick = e => { const b = e.target.closest('[data-pk]'); if (!b) return; dest = shown[+b.dataset.pk]; $('#capQ', pan).value = ''; drawDest(); };
  $('#capSel', pan).onclick = () => { dest = TG[0]; drawDest(); };
  drawDest();
  const imgs = fresh ? [...capImgs] : [];
  const drawImgs = () => { $('#capI', pan).innerHTML = imgs.map(thumb).join(''); };
  const addFiles = async files => { for (const f of files) { const r = await prep(f); if (r) imgs.push(r); } drawImgs(); };
  dropZone(pan, addFiles);
  $('#capI', pan).onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { imgs.splice(+b.dataset.rm, 1); drawImgs(); } };
  $('#capP', pan).onclick = () => pickFiles(addFiles);
  if (pre.files?.length) addFiles(pre.files); else drawImgs();
  // Une ligne : elle est lue telle quelle. Plusieurs : tâches seulement si chacune en est une.
  const auto = () => { const L = cT.value.split('\n').filter(l => l.trim()); return fresh && libre && L.length > 0 && L.length <= 12 && L.every(l => lu(l).tache); };
  const lire = () => {
    const li = fresh && libre && versListe(cT.value.trim()); if (libre) { liste = li ? li.x.path : ''; task = !li && auto(); }
    const c = task && !cT.value.trim().includes('\n') ? lu(cT.value) : {};
    $$('#capK [data-v]', pan).forEach(b => b.classList.toggle('on', b.dataset.v === (liste || (task ? 'tache' : 'note'))));
    const nom = task && !$('#capA', pan).checked ? courrier(cT.value) : '', nt = $('#capNt', pan); $('#capN', pan).hidden = !nom; if (nt.value === (nt.dataset.auto || '')) nt.value = nt.dataset.auto = nom; // le nom corrigé à la main reste
    $('#capD', pan).hidden = !task || !!c.due; $('#capW', pan).hidden = !!liste;
    const h = $('#capH', pan); h.textContent = li ? `→ ${li.articles.join(', ')}` : c.due ? `→ ${c.texte}, ${quand(c)}. Touche Note pour garder tel quel.` : ''; h.hidden = !h.textContent;
  };
  cT.addEventListener('input', lire); $('#capA', pan).onchange = lire;
  chipGroup(pan, 'capK', v => { libre = false; liste = LI.some(x => x.path === v) ? v : ''; task = v === 'tache'; lire(); });
  lire();
  setTimeout(() => $('#capT', pan)?.focus(), 120);
  $('#capT', pan).onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('#capOk', pan).click(); };
  $('#capOk', pan).onclick = async () => {
    const plainTitre = () => $('#capTi', pan).value.trim() || $('#capT', pan).value.trim();
    let text = $('#capT', pan).value.trim(); if (!text && !imgs.length) return toast('Écris quelque chose');
    const btn = $('#capOk', pan); btn.disabled = true;
    if (dest.k === 'coll') { // une photo = un objet « à identifier » ; un titre tapé = un objet nommé
      const n = await capturerCollection(dest.cid, imgs.filter(i => /^image\//.test(i.blob.type)).map(i => i.blob), '', plainTitre());
      if (!n) { btn.disabled = false; return toast('Ajoute une photo ou un titre'); }
      toast(`${n} objet${n > 1 ? 's' : ''} rangé${n > 1 ? 's' : ''} dans ${dest.label}`); sent = true; vibrate(); closeLayer(() => render()); return render();
    }
    if (fresh && libre && !imgs.length && !$('#capA', pan).checked && noterConges(text)) { sent = true; vibrate(); closeLayer(() => render()); return render(); }
    if (liste && !imgs.length && !$('#capA', pan).checked) { ajouterListe(liste, (libre && versListe(text)?.articles) || articles(text)); sent = true; vibrate(); closeLayer(() => render()); return render(); }
    const embeds = []; for (let i = 0; i < imgs.length; i++) embeds.push(`![[${await addMedia(imgs[i].blob, imgs[i].ext, i + 1, imgs[i].label)}]]`);
    const plainText = text;
    if (!text) text = `Photo du ${frDate(today(), { day: 'numeric', month: 'short' })} à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', 'h')}`;
    const to = dest.k === 'note' ? dest.path : '', grp = dest.k === 'group' ? dest.group : '', due = task && !$('#capD', pan).hidden ? getDue() : '', dom = getS(), ask = $('#capA', pan).checked;
    const titre = $('#capTi', pan).value.replace(/[[\]]/g, '').trim() || (task && !ask ? $('#capNt', pan).value.replace(/[[\]]/g, '').trim() || courrier(plainText) : ''); // mail collé : son objet = la tâche, le texte en sous-lignes
    const lignes = task ? (titre && !ask ? [ligneTache(titre, due), ...(norm(plainText) === norm(titre) ? [] : plainText.split('\n').filter(l => l.trim()).map(l => '  ' + l.trim()))].join('\n') : text.split('\n').filter(l => l.trim()).map(l => ligneTache(l.trim(), due)).join('\n')) : text; // un titre sur une tâche = le texte de la tâche, le détail en sous-lignes : jamais de note
    if (to && notes[to] && !ask) { if (plainText || !embeds.length) appendTo(to, { text: lignes, task }); if (embeds.length) appendTo(to, { text: embeds.join('\n') + '\n', task: false }); toast(`Ajouté à « ${titleOf(to)} »`); }
    else {
      let b = task && !(ask && courrier(text)) ? lignes : text;
      if (embeds.length) b = (plainText ? b + '\n\n' : '') + embeds.join('\n');
      createNote(uniquePath(grp ? groupDir(grp) : dirOf('boite'), titre || firstLine(task ? ligneTache(firstLine(text)).replace(TASK, '$3').replace(/ [📅⏰].*$/u, '') : text) || 'Capture'), build({ cree: today(), domaine: dom || undefined, ...(ask ? { assistant: 'à traiter', demande: today(), ...(to && notes[to] ? { consigne: `Concerne [[${titleOf(to)}]]` } : {}) } : {}) }, b + '\n'));
      toast(ask ? 'Confiée à l’assistant ◆' : grp ? `Rangé dans Ressources › ${grp}` : phrase('rangee', String(Date.now())));
    }
    sent = true; vibrate(); closeLayer(() => render()); render();
  };
}

/* ---------- Trier un élément de la boîte ---------- */
function classify(path, chain = false) {
  if (!notes[path]) return;
  const x = info(path), single = x.body.trim().split('\n').filter(l => l.trim()).length <= 1 || x.body.split('\n').every(l => !l.trim() || TASK.test(l));
  const firstDue = (/📅\s*(\d{4}-\d{2}-\d{2})/u.exec(x.body) || [])[1] || '';
  const left = buildIndex().box.length;
  const pan = layer(chain ? `Trier · ${left} restant${left > 1 ? 's' : ''}` : 'Trier', `
    <div class="fld"><label for="cT">Titre</label><input id="cT" value="${esc(x.title)}" style="font:600 17px var(--serif)"></div>
    ${x.body.trim() ? `<div class="doc" style="font-size:14px;max-height:26dvh;overflow:auto;border-left:2px solid var(--line);padding-left:12px;margin-bottom:12px">${md(x.body)}</div>` : ''}
    <span class="sub">Domaine</span>${domChips('cS', x.dom)}
    <span class="sub" style="margin-top:14px">C’est…</span>
    <div class="dest d3">
      <button type="button" data-d="tache"><b>Une tâche</b><small>À faire</small></button>
      <button type="button" data-d="ressource"><b>Une note</b><small>À garder</small></button>
      <button type="button" data-d="projet"><b>Un projet</b><small>Plusieurs étapes</small></button>
    </div>
    <div id="cMore"></div>
    <div class="btns"><button class="btn bad" id="cDel">Supprimer</button>${chain ? '<button class="btn line" id="cSkip">Passer</button>' : ''}</div>`);
  const getS = chipGroup(pan, 'cS', d => { const sel = $('#tfTo', pan), p = domNote(d); if (sel && p) sel.value = p; });
  const title = () => cleanTitle($('#cT', pan).value) || x.title;
  const withDom = () => { const d = getS(); return build({ ...x.fm, domaine: d || undefined }, x.body, x.order); };
  const done = (msg, openPath) => {
    toast(msg); vibrate(); render();
    if (openPath) return openNote(openPath);
    const nb = buildIndex().box.find(b => b.path !== path && notes[b.path]);
    if (chain && nb) return classify(nb.path, true);
    closeLayer(() => render()); if (chain) toast('Boîte vide');
  };
  $$('[data-d]', pan).forEach(b => b.onclick = () => {
    $$('[data-d]', pan).forEach(y => y.classList.toggle('on', y === b));
    const d = b.dataset.d, more = $('#cMore', pan);
    if (d === 'tache') {
      if (title() !== x.title) { saveNote(path, withDom()); path = moveNote(path, uniquePath(dirOf('boite'), title())); }
      more.innerHTML = `<div style="margin-top:14px;padding:14px;border:1px solid var(--line);border-radius:12px;background:var(--sheet)">${taskFormHTML(info(path), getS())}</div>`;
      bindTaskForm(pan, path, msg => done(msg));
      setTimeout(() => more.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
      return;
    }
    if (d === 'add') {
      const opts = targetOptions();
      if (!opts) { more.innerHTML = `<p class="hint" style="margin-top:10px">Aucun projet ni domaine pour l’instant : choisis « Nouveau projet ».</p>`; return; }
      more.innerHTML = `<div style="margin-top:14px;padding:14px;border:1px solid var(--line);border-radius:12px;background:var(--sheet)"><div class="fld"><label for="cTo">Note</label><select id="cTo">${opts}</select></div>
        <label style="display:flex;align-items:center;justify-content:space-between;font-weight:600;font-size:14px;margin-bottom:8px">En faire une tâche <input type="checkbox" id="cTask" ${single ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--ink)"></label>
        <div id="cDueW" ${single ? '' : 'hidden'}><span class="sub">Échéance</span>${dueChips('cDue', firstDue)}</div>
        <button class="btn block" id="cGo" style="margin-top:6px">Ranger</button></div>`;
      const getDue = dueGroup(pan, 'cDue');
      $('#cTask', pan).onchange = e => { $('#cDueW', pan).hidden = !e.target.checked; };
      $('#cGo', pan).onclick = () => {
        const to = $('#cTo', pan).value, task = $('#cTask', pan).checked;
        const text = task && single ? (title() !== x.title || !x.body.trim() ? title() : x.body.trim()) : (x.body.trim() ? (title() !== firstLine(x.body) ? `**${title()}**\n` : '') + x.body.trim() : title());
        appendTo(to, { text, task, due: task ? getDue() : '' }); deleteNote(path);
        done(`Rangé dans « ${titleOf(to)} »`);
      };
      setTimeout(() => more.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
      return;
    }
    more.innerHTML = '';
    if (d === 'projet') {
      const tasks = x.body.split('\n').filter(l => TASK.test(l)).join('\n'), rest = x.body.split('\n').filter(l => !TASK.test(l)).join('\n').trim();
      const np = uniquePath(dirOf('projet'), title());
      createNote(np, build({ type: 'projet', domaine: getS() || undefined, statut: 'actif', cree: x.fm.cree || today() }, `## Objectif\n${rest}\n\n## Tâches\n${tasks || '- [ ] '}\n\n## Notes\n`));
      deleteNote(path); relink(x.title, titleOf(np));
      return done('Nouveau projet créé', np);
    }
    if (d === 'ressource') { // la note va dans un groupe (sous-dossier de Ressources), ou à la racine
      more.innerHTML = `<div style="margin-top:14px"><span class="sub">Groupe</span>${groupChips('cG')}<button class="btn block" id="cRg" style="margin-top:12px">Ranger la note</button></div>`;
      const getG = chipGroup(pan, 'cG');
      $('#cRg', pan).onclick = () => { const g = getG(); saveNote(path, withDom()); moveNote(path, uniquePath(groupDir(g), title())); done(g ? `Rangé dans Ressources › ${g}` : 'Rangé dans les ressources'); };
      setTimeout(() => more.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
      return;
    }
    saveNote(path, withDom()); moveNote(path, uniquePath(dirOf(d), title()));
    done('Archivé');
  });
  $('#cDel', pan).onclick = () => { if (!confirm(`Supprimer « ${lisible(x.title)} » ?`)) return; deleteNote(path); done('Supprimé'); };
  if (chain) $('#cSkip', pan).onclick = () => { const L = buildIndex().box, i = L.findIndex(b => b.path === path), nb = L[(i + 1) % L.length]; if (nb && nb.path !== path) classify(nb.path, true); else closeLayer(); };
}

/* ---------- Transformer une note en tâche ---------- */
const domNote = d => { const D = buildIndex().doms; return (D.find(n => n.title === d) || D.find(n => n.fm.domaine === d && d))?.path || ''; };
function taskFormHTML(x, dom) {
  const lines = x.body.split('\n').map(l => l.trim()).filter(Boolean), single = lines.length <= 1 && !/!\[\[|https?:|\[\[/.test(x.body);
  const guess = lines.length === 1 && !TASK.test(lines[0]) && lines[0].length < 80 ? lines[0] : x.title;
  const due = (/📅\s*(\d{4}-\d{2}-\d{2})/u.exec(x.body) || [])[1] || '';
  return `<div class="tform"><div class="fld"><label for="tfT">La tâche</label><input id="tfT" value="${esc(guess.replace(/^[-*+] \[ \] ?/, ''))}"></div>
    <div class="fld"><label for="tfTo">Rangée dans</label><select id="tfTo">${targetOptions(domNote(dom || x.dom))}</select></div>
    <span class="sub">Échéance</span>${dueChips('tfDue', due)}
    <button class="btn block" id="tfGo" style="margin-top:8px">En faire une tâche</button></div>`;
}
function bindTaskForm(pan, path, after) {
  const getDue = dueGroup(pan, 'tfDue');
  $('#tfGo', pan).onclick = () => {
    const x = info(path), to = $('#tfTo', pan).value;
    let t = $('#tfT', pan).value.replace(/\s+/g, ' ').trim() || x.title;
    if (!to) return toast('Choisis où ranger la tâche');
    const L = x.body.split('\n').filter(l => l.trim()), detail = L.length === 1 && !/!\[\[|https?:|\[\[/.test(x.body) ? [] : L.map(l => '  ' + l.trim()); // le détail passe sous la tâche, la note disparaît
    appendTo(to, { text: [`- [ ] ${t}`, ...detail].join('\n'), task: true, due: getDue() });
    deleteNote(path);
    vibrate(); after(`Tâche ajoutée dans « ${titleOf(to)} »`);
  };
}
function toTaskSheet(path) {
  const x = info(path), pan = layer('En faire une tâche', taskFormHTML(x));
  bindTaskForm(pan, path, msg => { toast(msg); closeLayer(() => render()); render(); });
}

/* ---------- Lire une note ---------- */
// Texte d'une note. Projet : si l'introduction est longue, la section des tâches passe devant (affichage seulement, la note ne change pas)
// Liste (courses…) : un champ d'ajout au bout de chaque rayon, la case va directement dans le bon
function rayonsHTML(h, x) {
  const L = noCpt(x.body).split('\n'); // data-ln du bloc = ligne dans le corps, sans l'en-tête
  return h.split(/(?=<h\d data-ln=)/).map(s => {
    const m = /^<h\d data-ln="(\d+)-\d+" data-lv="([2-6])"/.exec(s), t = m && /^#{1,6}\s+(.*?)\s*$/.exec(L[+m[1]])?.[1];
    return t ? s + `<form class="rayf" data-ray="${esc(t)}"><input aria-label="Ajouter dans ${esc(t)}" placeholder="+ Ajouter dans ${esc(t)}" autocomplete="off" enterkeyhint="done"></form>` : s;
  }).join('');
}
// Sous-projets (v2.70.0) : projet dont l'en-tête dit `parent: [[Titre]]`. Tuiles sous le titre du projet parent, lien « ‹ parent » dans le sous-projet.
const subsOf = (x, I = buildIndex()) => I.idx.filter(y => y.kind === 'projet' && y.parent && y.path !== x.path && norm(y.parent) === norm(x.title));
function subsHTML(x) {
  const up = x.parent && findByTitle(x.parent);
  return up && notes[up] ? `<p class="hint"><a href="#" data-open="${esc(up)}">‹ Sous-projet de « ${esc(titleOf(up))} »</a> · <a href="#" data-delier="${esc(x.path)}">Délier</a></p>` : '';
}
// Délier un sous-projet : on retire seulement `parent:` (le fichier ne bouge pas, son chemin sert de clé) ; Annuler le remet tel quel
function delier(p, reopen) {
  const av = parse(notes[p].text).fm.parent; if (!av) return;
  const rafraichir = () => { render(); if (reopen) openNote(p); };
  setFm(p, { parent: undefined }); rafraichir();
  undoToast(`« ${titleOf(p)} » n’est plus un sous-projet`, () => { setFm(p, { parent: av }); rafraichir(); });
}
// Page projet (v2.72.0) : compte à rebours, « À faire d'ici lundi » (tâches du projet et de ses sous-projets, ordre rangé à la main sur l'appareil), tuiles de sous-projets, bouton + Sous-projet
const SPC = ['#2f7fa3', '#c4552d', '#7a5bb5', '#a88a1f', '#1f6b4f', '#b0407e'];
const sansEtiq = t => plain(t).replace(/[🔺⏫🔼🔽⏬]/gu, '').replace(/(\s·\s[\wÀ-ÿ-]+( [\wÀ-ÿ-]+)?){1,3}\s*$/u, '').trim(); // retire la priorité et les étiquettes « · Site · dépôt » en fin de tâche
const lundiProchain = () => { const d = new Date(today() + 'T12:00:00'); d.setDate(d.getDate() + ((1 - d.getDay() + 7) % 7 || 7)); return todayISO(d); };
const semaineCle = t => t.path + '|' + t.text;
function semaineTasks(x, subs) { // tâches ouvertes du projet et de ses sous-projets jusqu'à lundi, dans l'ordre rangé à la main
  const lim = lundiProchain(), ord = (read('ordp', {}) || {})[x.path] || [], rg = t => { const i = ord.indexOf(semaineCle(t)); return i < 0 ? 1e4 : i; };
  return [x, ...subs].flatMap(y => tasksOf(y).map(t => ({ ...t, sp: y === x ? null : y }))).filter(t => !t.done && t.due && t.due <= lim && !(t.start > today()))
    .sort((a, b) => rg(a) - rg(b) || a.due.localeCompare(b.due) || a.line - b.line);
}
function projetTop(x) {
  if (x.kind !== 'projet') return '';
  const subs = subsOf(x), sorted = [...subs].sort(byTitle), col = y => SPC[sorted.indexOf(y) % SPC.length], e = x.fm.echeance;
  let cd = '';
  if (isISO(e) && !x.parent && x.fm.statut !== 'terminé') {
    const n = daysTo(e), tot = isISO(x.fm.cree) ? Math.max(1, daysTo(e) - daysTo(x.fm.cree)) : 0, pct = tot ? Math.min(100, Math.max(0, Math.round((tot - n) * 100 / tot))) : 0;
    cd = `<div class="jal"><b>${Math.abs(n)}</b><div><small>${n < 0 ? `jour${n < -1 ? 's' : ''} de retard` : n === 0 ? 'c’est aujourd’hui' : `jour${n > 1 ? 's' : ''} avant le ${esc(frDate(e, { day: 'numeric', month: 'long' }))}`}</small><span class="bar"><i style="width:${pct}%"></i></span></div></div>`;
  }
  const cle = t => t.path + '|' + t.text, T = semaineTasks(x, subs);
  const wk = T.length ? `<div class="wkb"><h3 class="wkh">À faire d’ici lundi<span>${T.length} tâche${T.length > 1 ? 's' : ''} · glisse pour ordonner</span></h3>${T.map(t => `<div class="wk" data-k="${esc(cle(t))}"><button class="ck" data-wk data-p="${esc(t.path)}" data-l="${t.line}" aria-label="Cocher"></button><div class="wt"><p>${t.sp ? `<a href="#" class="spc" data-open="${esc(t.sp.path)}" style="background:${col(t.sp)}">${esc(t.sp.title)}</a>` : ''}${esc(sansEtiq(t.text))}</p><div class="d${t.due < today() ? ' late' : daysTo(t.due) <= 1 ? ' soon' : ''}"><b>${esc(dueLabel(t.due))}</b> · ${esc(frDate(t.due, { day: 'numeric', month: 'short' }))}</div></div><span class="pg" aria-label="Déplacer">⠿</span></div>`).join('')}</div>` : '';
  const sub = !x.parent && x.fm.statut !== 'terminé' ? '<button class="spadd" id="nSub">+ Sous-projet</button>' : '';
  const ph = phantBloc(x);
  return cd + ph.haut + wk + ph.bas + (subs.length ? `<h3 class="wkh">Sous-projets<span>${subs.length}</span></h3>` + pjGrid('@sp:' + x.path, subs, p => pjTile(p, buildIndex(), { own: true, col: col(p) })) : '') + sub;
}
function sousProjetSheet(path) {
  const x = info(path), pan = layer('Nouveau sous-projet', `<div class="fld"><label for="spN">Nom</label><input id="spN" placeholder="Ex. Site, Logo, Papeterie…" autocomplete="off"></div><button class="btn block" id="spOk">Créer dans « ${esc(x.title)} »</button>`);
  $('#spOk', pan).onclick = () => {
    const n = nettoyer($('#spN', pan).value); if (!n) return toast('Donne un nom au sous-projet');
    const np = uniquePath(folderOf(path), n);
    createNote(np, build({ type: 'projet', domaine: x.dom, statut: 'actif', echeance: x.fm.echeance, cree: today(), parent: `[[${x.title}]]` }, '## Tâches\n'));
    vibrate(); toast('Sous-projet créé'); closeLayer(() => render()); render(); openNote(np);
  };
}
// Une tâche qui grossit devient un sous-projet du projet où elle se trouve ; ses sous-tâches deviennent ses tâches.
function tacheEnSousProjet(t, L, i) {
  const subs = sousTaches(L, i), old = notes[t.path].text, x = t.note, np = uniquePath(folderOf(t.path), nettoyer(plain(t.text)) || 'Sous-projet');
  L.splice(i, 1 + subs.length); saveNote(t.path, L.join('\n'));
  createNote(np, build({ type: 'projet', domaine: x.dom, statut: 'actif', echeance: t.due || x.fm.echeance, cree: today(), parent: `[[${x.title}]]` }, '## Tâches\n' + (subs.length ? dedenter(subs).join('\n') + '\n' : '')));
  closeLayer(() => render()); render(); openNote(np);
  undoToast(`« ${titleOf(np)} » est un sous-projet`, () => { deleteNote(np); saveNote(t.path, old); render(); });
}
function notesHTML(x, s, off) { // section « Notes » d'un projet : une tuile par note, rangées en dossiers (sous-titres « ### »)
  const C = s.items.map(z => z.cible), pre = C.length > 1 && C.every(c => c.includes(' - ')) && C.every(c => c.split(' - ')[0] === C[0].split(' - ')[0]) ? C[0].split(' - ')[0] + ' - ' : '';
  const tuile = z => { const fp = findByTitle(z.cible), y = fp && notes[fp] ? info(fp) : null, t = esc(pre ? z.cible.slice(pre.length) : z.cible);
    return `<div class="nt" data-nl="${z.i + off}" data-wl="${esc(z.cible)}"><span class="nth">${dot(y?.dom)}<b class="${fp ? '' : 'miss'}">${t}</b></span>${z.texte ? `<small>${esc(plain(z.texte).replace(/\s*\(\d{4}-\d{2}-\d{2}\)\s*$/, ''))}</small>` : ''}${nbEdit ? `<span class="nact"><span class="nthand" aria-label="Glisser vers un dossier">⠿</span><button class="nmv" data-nbmv="${z.i + off}" aria-label="Déplacer">⋯</button></span>` : ''}</div>`; };
  const grille = d => { const l = s.items.filter(z => z.dossier === d); return `<div class="nbg" data-dir="${esc(d)}">${l.map(tuile).join('') || (nbEdit ? '<p class="nbvide">Glisse une note ici</p>' : '')}</div>`; };
  const fermé = d => nbShut.has(x.path + '|' + d);
  return `<div class="nbx${nbEdit ? ' nbed' : ''}"><div class="nbt"><button class="spc2" data-nbedit>${nbEdit ? '✓ Terminé' : '✎ Organiser'}</button>${nbEdit ? '<button class="spc2" data-nbnew>+ Dossier</button>' : ''}</div>${s.items.some(z => !z.dossier) || nbEdit ? grille('') : ''}${s.dossiers.map(d => `<section class="nbf" data-dir="${esc(d)}"><div class="nbh"><button data-nbf="${esc(d)}">${fermé(d) ? '▸' : '▾'} ${esc(d)}<span>${s.items.filter(z => z.dossier === d).length}</span></button>${nbEdit ? `<button class="nmv" data-nbfm="${esc(d)}" aria-label="Dossier">⋯</button>` : ''}</div>${fermé(d) ? '' : grille(d)}</section>`).join('')}</div>`;
}
function docHTML(x) {
  const off = notes[x.path].text.split('\n').length - x.body.split('\n').length, ns = x.kind === 'projet' ? lireNotes(x.body) : null; let body = x.body;
  if (ns) { const L = body.split('\n'); for (let i = ns.debut + 1; i < ns.fin; i++) L[i] = i === ns.debut + 1 ? '§§NB§§' : ''; body = L.join('\n'); }
  let h = md(noCpt(body), off); if (ns) h = h.replace(/<p[^>]*>§§NB§§<\/p>/, notesHTML(x, ns, off)); if (x.fm.type === 'liste') h = rayonsHTML(h, x); if (x.kind !== 'projet') return h;
  const vues = new Set(semaineTasks(x, subsOf(x)).filter(t => t.path === x.path).map(t => t.line)); // déjà dans « À faire d'ici lundi » : pas redites dans la liste
  h = h.replace(/<div class="task [^>]*><button class="ck" data-tl="(\d+)".*?<\/span><\/div>/g, (m, i) => vues.has(+i) ? '' : m);
  // Projet : seuls l'objectif et les tâches restent ouverts, le reste (décisions, notes…) est replié ; une section qui contient des tâches reste ouverte
  const S = h.split(/(?=<h[34] data-ln="[\d-]+" data-lv="[12]">)/), H = /^<h[34] [^>]*>(.*?)<\/h[34]>/;
  const out = S.map(p => { const m = H.exec(p); if (!m || p.includes('<div class="task ') || (nbKeep && p.includes('class="nbx')) || /^(objectif|tâches?)$/i.test(m[1].replace(/<[^>]+>/g, '').trim())) return p; return `<details class="pfold"><summary>${m[1]}</summary>${p.slice(m[0].length)}</details>`; });
  const k = S.findIndex(p => /^<h[34] [^>]*>(?:<[^>]+>)*objectif/i.test(p));
  out.splice(k >= 0 ? k + 1 : 0, 0, projetTop(x)); return out.join('');
}
const noCpt = b => b.replace(/^- Compteurs : .*$/gm, ''); // anciennes lignes de compteurs du journal : plus affichées (les chiffres sont dans JSON_COMPTEURS.json)
function qaHTML(x) {
  if (['fil', 'archive'].includes(x.kind)) return '';
  return `<form class="nadd" id="nQa"><select id="qaK" aria-label="Type de ligne"><option value="">Type : auto</option><option value="case">☐ Case à cocher</option><option value="puce">• Puce</option><option value="texte">Texte</option><option value="citation">❝ Citation</option></select><textarea id="qaT" rows="1" placeholder="Ajouter : texte, lien, photo…" autocomplete="off"></textarea><button type="button" class="btn line" id="qaF" aria-label="Joindre une photo ou un fichier">📎</button><button class="btn" aria-label="Ajouter">+</button></form>`;
}
function openNote(path) {
  if (!notes[path]) return toast('Note introuvable');
  pedit = false; if (nbPath !== path) { nbEdit = false; nbKeep = false; nbPath = path; } // les feuilles (déplacer, nommer) rouvrent la note : on garde le mode Organiser
  if (kindOf(path) === 'fil') { const f = threadParent(path); if (f) return openThread(f.path, f.line, f.raw); }
  let x = info(path);
  if (x.fm.type === 'liste' && /^\s*[-*+] (?!\[[ xX]\])\S/m.test(x.body)) { saveNote(path, notes[path].text.replace(/^(\s*)[-*+] (?!\[[ xX]\])(?=\S)/gm, '$1- [ ] ')); x = info(path); } // liste : les puces déjà là deviennent des cases
  const ts = tasksOf(x), back = backlinks(x).filter(y => !(y.parent && norm(y.parent) === norm(x.title))), isProj = x.kind === 'projet'; // les sous-projets ont leurs tuiles, pas besoin de les redire ici
  const metaBits = [`<span>${esc(KIND(x.kind)?.label || 'Note')}${x.sub ? ' / ' + esc(x.sub) : ''}</span>`,
    x.dom ? `<span>${dot(x.dom)}${esc(x.dom)}</span>` : '',
    x.fm.type === 'projet' ? `<span>${esc(x.fm.statut || 'actif')}</span>` : '',
    isProj && !x.parent ? (n => n ? `<span>${n} sous-projet${n > 1 ? 's' : ''}</span>` : '')(subsOf(x).length) : '',
    isISO(x.fm.echeance) ? `<span class="${x.fm.echeance < today() && x.fm.statut !== 'terminé' ? 'late' : ''}">échéance ${frDate(x.fm.echeance)}</span>` : '',
    ts.length ? `<span data-cpt="${esc(path)}">${ts.filter(t => t.done).length}/${ts.length} faites</span>` : '',
    x.ask ? '<span class="askb">◆ Assistant · à traiter</span>' : x.asked ? `<span class="askb done">◆ Traité${isISO(x.fm.traite) ? ' le ' + frDate(x.fm.traite, { day: 'numeric', month: 'short' }) : ''}</span>` : '',
    ...[].concat(x.fm.tags || []).map(t => `<span>#${esc(t)}</span>`)].filter(Boolean).join('');
  const pan = layer('', `
    ${hudm(`Fichier ▸ ${esc(KIND(x.kind)?.short || 'Note')}`, `${z3(notes[path].text.split('\n').length)} lignes · ${(new Blob([notes[path].text]).size / 1024).toFixed(1).replace('.', ',')} Ko`)}
    <div class="nhaut"><div><div class="ntitle">${esc(x.title)}</div><div class="nmeta">${metaBits}</div></div>${avIm(lieuNote(x, ts), path)}</div>
    ${subsHTML(x)}
    ${x.ask && x.fm.consigne ? `<div class="askbox"><span>◆ Consigne pour l’assistant</span>${esc(x.fm.consigne)}</div>` : ''}
    <div class="doc scan${x.fm.type === 'liste' ? ' liste' : ''}${isProj ? ' pdoc' : ''}" id="nMd">${docHTML(x) || '<p class="empty avc">' + avIm('vide') + 'Note vide. Touche le crayon pour écrire.</p>'}</div>
    ${qaHTML(x)}
    ${isProj ? `<div class="bl">${back.length ? `<details><summary>${back.length} note${back.length > 1 ? 's la citent' : ' la cite'}</summary><div class="list">${back.map(y => noteRow(y)).join('')}</div></details>` : '<span class="hint">Aucune note ne la cite</span>'}<button class="btn line sm" data-neuron>◎ Voir le neurone</button></div>` : back.length ? lbl('Mentionnée dans') + `<div class="list">${back.map(y => noteRow(y)).join('')}</div>` : ''}
    ${isProj ? `<div class="btns pact"><button class="btn line askbtn" id="nAsk" title="Confier à l’assistant">◆ ${x.ask ? 'Consigne' : 'À l’assistant'}</button>${x.dom === 'PhantStudio' && !x.fm.suivi ? '<button class="btn line" id="nCli">Relier à un client</button>' : ''}${x.fm.statut !== 'terminé' ? '<button class="btn line" id="nEnd">Projet terminé</button>' : ''}<button class="btn line" id="nMore" aria-label="Plus d’actions" aria-expanded="false">⋯</button></div><div class="pmenu" id="nMenu" hidden><button class="btn line" id="nDir">Dossier…</button><button class="btn line" id="nMv">Déplacer</button>${cfg.aiKey ? `<button class="btn line" id="nChat">${ico('chat', 16)} Discuter avec l’IA</button><button class="btn line" id="nGrill">${ico('help', 16)} Me questionner</button>` : ''}<button class="btn bad" id="nDel">Supprimer…</button></div><p class="path">${esc(path)}</p>` : `<div class="btns" style="margin-top:26px">${x.fm.type === 'liste' && ts.some(t => t.done) ? '<button class="btn" id="nRaz">Tout décocher</button><button class="btn line" id="nOte">Retirer les cochés</button>' : ''}${x.kind === 'boite' ? '<button class="btn" id="nCl">Trier</button>' : ''}${['ressource', 'autre', 'boite', 'journal', 'archive'].includes(x.kind) ? `<button class="btn line" id="nTk" title="En faire une tâche">${ico('task', 16)} Tâche</button>` : ''}${x.sub === 'Modèles' ? '<button class="btn" id="nTpl">Utiliser ce modèle</button>' : ''}<button class="btn line" id="nDir">Dossier…</button><button class="btn line" id="nMv">Déplacer</button>${isTip(x) ? `<button class="btn line" id="nTip">${ico('tag', 16)} Tags</button>` : !isProj && !['domaine', 'fil'].includes(x.kind) ? `<button class="btn line" id="nTip" title="Trucs et astuces">${ico('bulb', 16)} Astuce</button>` : ''}${cfg.aiKey ? `<button class="btn line askbtn" id="nChat">${ico('chat', 16)} Discuter avec l’IA</button><button class="btn line askbtn" id="nGrill">${ico('help', 16)} Me questionner</button>` : ''}<button class="btn line askbtn" id="nAsk" title="Confier à l’assistant">◆ ${x.ask ? 'Consigne' : 'À l’assistant'}</button>
      ${x.kind === 'archive' ? '<button class="btn line" id="nUn">Sortir des archives</button>' : x.kind !== 'boite' && !isProj ? '<button class="btn line" id="nArc">Archiver</button>' : ''}</div>
    <div class="btns" style="margin-top:30px"><button class="btn bad" id="nDel">Supprimer</button></div>
    <p class="path">${esc(path)}</p>`}`, { page: true, re: { path }, actions: `<button class="ib" id="nEd" aria-label="Modifier">${ico('edit')}</button>` });
  // Mode lecture : double-clic sur un mot de la note = lien vers une carte, sans passer en édition
  $('#nMd', pan).addEventListener('dblclick', () => {
    const sel = getSelection(), mot = sel.rangeCount && motChoisi(sel.toString(), 0, sel.toString().length), md = $('#nMd', pan); if (!mot || !md.contains(sel.anchorNode) || x.fm.type === 'carte') return;
    const avant = document.createRange(); avant.selectNodeContents(md); avant.setEnd(sel.getRangeAt(0).startContainer, sel.getRangeAt(0).startOffset);
    const n = (avant.toString().match(new RegExp(`(?<![\\p{L}\\p{N}_])${mot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}_])`, 'giu')) || []).length;
    carteMenu(pan, mot, carte => { NEUVES.add(carte); const r = notes[path] && lierNieme(notes[path].text, mot, n, carte); if (!r) return toast('Ce mot est dans une partie que je ne sais pas relier : passe en édition'); saveNote(path, r.texte); redraw(); toast('Lien créé'); });
  });
  // Double-clic sur un mot du titre : même menu, le lien s'écrit en bas de la note
  $('.ntitle', pan).addEventListener('dblclick', e => {
    const t = $('.ntitle', pan).textContent, sel = String(getSelection()), c = document.caretRangeFromPoint?.(e.clientX, e.clientY)?.startOffset ?? 0; // au doigt, le double appui ne sélectionne pas toujours le mot
    const mot = sel.trim() ? motChoisi(sel, 0, sel.length) : motChoisi(t, t.slice(0, c).search(/\S*$/), c + t.slice(c).search(/\s|$/)); if (!mot || x.fm.type === 'carte') return;
    carteMenu(pan, mot, carte => { NEUVES.add(carte); const r = notes[path] && lierTitre(notes[path].text, carte); if (!r) return toast('Déjà reliée à cette carte'); saveNote(path, r); redraw(); toast('Lien ajouté en bas de la note'); });
  });
  const jd = (x.kind === 'journal' || isJ(path)) && /(\d{4}-\d{2}-\d{2})\.md$/.exec(path)?.[1]; // compteurs du jour de cette note
  if (jd) { const h = document.createElement('div'); $('#nMd', pan).after(h); cptMount(pan, jd, h); }
  const redraw0 = () => { const o = $$('#nMd details', pan).map(d => d.open), y = info(path); $('#nMd', pan).innerHTML = docHTML(y); hydrate($('#nMd', pan)); $$('#nMd details', pan).forEach((d, i) => { if (o[i]) d.open = true; }); };
  const redraw = () => { const y = info(path); $('#nMd', pan).innerHTML = docHTML(y); hydrate($('#nMd', pan)); render(); };
  bindQz($('#nMd', pan), path, redraw);
  $('#nMd', pan).addEventListener('click', e => {
    const tx = e.target.closest('[data-thr]'), li = info(path).fm.type === 'liste'; if (tx && !li && !e.target.closest('a')) { const i = +tx.dataset.thr; return openThread(path, i, notes[path].text.split('\n')[i]); }
    const b = li && !e.target.closest('a') ? e.target.closest('.task')?.querySelector('[data-tl]') : e.target.closest('[data-tl]'); if (!b) return; // liste : toucher le nom coche
    const i = +b.dataset.tl;
    if (toggleLine(path, i, notes[path].text.split('\n')[i])) ping(b);
    const y = info(path); $('#nMd', pan).innerHTML = docHTML(y); hydrate($('#nMd', pan)); render();
    if (y.fm.type === 'liste' && !!$('#nRaz', pan) !== tasksOf(y).some(t => t.done)) { const t = $('.pb', ov).scrollTop; openNote(path); $('.pb', ov).scrollTop = t; }
  });
  $('#nMd', pan).addEventListener('submit', ev => {
    const f = ev.target.closest('.rayf'); if (!f) return; ev.preventDefault();
    const v = f.firstElementChild.value.trim(), r = f.dataset.ray; if (!v) return;
    quickAdd(path, r, v, 'case'); vibrate(); redraw();
    [...pan.querySelectorAll('.rayf')].find(g => g.dataset.ray === r)?.firstElementChild.focus();
  });
  rafraichirCouche = () => { if ($('#nMd', pan)) redraw(); else rafraichirCouche = null; };
  $('#nMd', pan).addEventListener('click', e => { // tuiles de sous-projets : organiser, réglages, retour à l'ordre d'origine
    const o = e.target.closest('[data-pedit]'), f = e.target.closest('[data-fmenu]'), r = e.target.closest('[data-praz]');
    if (o) { pedit = !pedit; return redraw(); } if (f) return tileSheet(f.dataset.fmenu);
    if (r) { pjReset(r.dataset.praz, subsOf(info(path))); redraw(); }
  });
  const ecrire = (t, msg) => { const old = notes[path].text; saveNote(path, t); redraw(); if (msg) undoToast(msg, () => { saveNote(path, old); redraw(); }); };
  const nomSheet = (titre, v, ok) => { const p = layer(titre, `<div class="fld"><label for="nbN">Nom</label><input id="nbN" value="${esc(v)}" autocomplete="off"></div><button class="btn block" id="nbOk">Valider</button>`); $('#nbOk', p).onclick = () => { const n = nettoyer($('#nbN', p).value); if (n) closeLayer(() => ok(n)); }; };
  const versSheet = ln => { const s = lireNotes(notes[path].text); if (!s) return; const it = s.items.find(z => z.i === ln); if (!it) return;
    const p = layer('Déplacer vers', `<div class="list">${['', ...s.dossiers].filter(d => d !== it.dossier).map(d => `<button class="btn line block" data-to="${esc(d)}">${d ? '▸ ' + esc(d) : 'Racine du projet'}</button>`).join('')}<button class="btn line block" data-to="+">+ Nouveau dossier…</button></div>`);
    p.onclick = e => { const b = e.target.closest('[data-to]'); if (!b) return; const d = b.dataset.to;
      if (d === '+') return closeLayer(() => nomSheet('Nouveau dossier', '', n => ecrire(deplacer(nouveauDossier(notes[path].text, n), ln, n), 'Note rangée')));
      closeLayer(() => ecrire(deplacer(notes[path].text, ln, d), 'Note rangée')); }; };
  $('#nMd', pan).addEventListener('click', e => { // dossiers de la section Notes
    const g = k => e.target.closest(k); if (g('[data-nbedit],[data-nbnew],[data-nbf],[data-nbmv],[data-nbfm]')) nbKeep = true;
    if (g('[data-nbedit]')) { nbEdit = !nbEdit; return redraw(); }
    if (g('[data-nbnew]')) return nomSheet('Nouveau dossier', '', n => ecrire(nouveauDossier(notes[path].text, n)));
    const f = g('[data-nbf]'); if (f) { const k = path + '|' + f.dataset.nbf; nbShut.has(k) ? nbShut.delete(k) : nbShut.add(k); return redraw(); }
    const m = g('[data-nbmv]'); if (m) { e.stopPropagation(); return versSheet(+m.dataset.nbmv); }
    const fm = g('[data-nbfm]'); if (fm) { const d = fm.dataset.nbfm, p = layer(d, `<button class="btn line block" data-a="ren">Renommer</button><button class="btn bad block" data-a="del">Supprimer le dossier (les notes restent)</button>`);
      p.onclick = ev => { const a = ev.target.closest('[data-a]')?.dataset.a; if (a === 'ren') closeLayer(() => nomSheet('Renommer le dossier', d, n => ecrire(renommerDossier(notes[path].text, d, n)))); if (a === 'del') closeLayer(() => ecrire(supprimerDossier(notes[path].text, d), 'Dossier supprimé')); }; }
  }, true);
  $('#nMd', pan).addEventListener('pointerdown', e => { // glisser une note par sa poignée vers un dossier
    const g = e.target.closest('.nthand'); if (!g) return; e.preventDefault();
    const t = g.closest('.nt'), ln = +t.dataset.nl, gh = t.cloneNode(true); let cible = null; gh.classList.add('ghost'); gh.style.width = t.offsetWidth + 'px'; document.body.append(gh); t.classList.add('lift');
    const off = () => pan.querySelectorAll('.nb-over').forEach(n => n.classList.remove('nb-over'));
    const mv = ev => { gh.style.left = ev.clientX - 40 + 'px'; gh.style.top = ev.clientY - 24 + 'px'; const z = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-dir]'); off(); cible = z && pan.contains(z) ? z : null; cible?.classList.add('nb-over'); };
    const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); gh.remove(); t.classList.remove('lift'); off(); if (cible && cible.dataset.dir !== (lireNotes(notes[path].text)?.items.find(z => z.i === ln)?.dossier ?? '')) ecrire(deplacer(notes[path].text, ln, cible.dataset.dir), 'Note rangée'); };
    mv(e); document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  });
  $('#nMd', pan).addEventListener('click', e => { // case d'une tâche de « À faire d'ici lundi » : elle peut venir d'un sous-projet
    const b = e.target.closest('[data-wk]'); if (!b) return; const p = b.dataset.p, raw = notes[p]?.text.split('\n')[+b.dataset.l]; if (raw == null) return;
    if (toggleLine(p, +b.dataset.l, raw)) ping(b); redraw();
  });
  $('#nMd', pan).addEventListener('pointerdown', e => { // glisser une ligne par sa poignée ; l'ordre est gardé sur l'appareil
    const g = e.target.closest('.wk .pg'); if (!g) return; e.preventDefault();
    const r = g.closest('.wk'), l = r.parentNode; r.classList.add('lift');
    const mv = ev => { const s = [...l.querySelectorAll('.wk')].filter(z => z !== r); for (const z of s) { const q = z.getBoundingClientRect(); if (ev.clientY < q.top + q.height / 2) return z.before(r); } s.at(-1)?.after(r); };
    const up = () => { r.classList.remove('lift'); document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); const o = read('ordp', {}) || {}; o[path] = [...l.querySelectorAll('.wk')].map(z => z.dataset.k); write('ordp', o); };
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  });
  const qa = $('#nQa', pan);
  if (qa) {
    const t = $('#qaT', pan), grow = () => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 160) + 'px'; };
    const attach = async files => { const out = []; for (const f of files) { const r = await prep(f); if (r) out.push(`![[${await addMedia(r.blob, r.ext, out.length + 1, r.label)}]]`); } if (!out.length) return; t.value = (t.value.trim() ? t.value.trimEnd() + '\n' : '') + out.join('\n'); grow(); t.focus(); toast(`${out.length} fichier${out.length > 1 ? 's' : ''} prêt${out.length > 1 ? 's' : ''}, touche +`); };
    t.oninput = grow; $('#qaF', pan).onclick = () => pickFiles(attach); dropZone(qa, attach);
    qa.onsubmit = ev => { ev.preventDefault(); if (!t.value.trim()) return; quickAdd(path, '', t.value, $('#qaK', pan).value); t.value = ''; grow(); t.focus(); vibrate(); redraw(); };
  }
  const on = (s, f) => { const el = $(s, pan); if (el) el.onclick = f; };
  const refaire = (t, msg) => { const old = notes[path].text; saveNote(path, t); render(); openNote(path); undoToast(msg, () => { saveNote(path, old); render(); if (same(cur, { path })) openNote(path); }); };
  on('#nRaz', () => refaire(notes[path].text.replace(/^([ \t]*[-*+] )\[[xX]\](.*?)(?:[ \t]*✅[ \t]*\d{4}-\d{2}-\d{2})?[ \t]*$/gmu, '$1[ ]$2'), 'Liste remise à neuf'));
  on('#nOte', () => refaire(notes[path].text.split('\n').filter(l => !/^\s*[-*+] \[[xX]\]/.test(l)).join('\n'), 'Articles cochés retirés'));
  on('#nEd', () => editNote(path));
  on('#nCl', () => classify(path, false));
  on('#nMv', () => moveSheet(path));
  on('#nDir', () => dirPick(`Ranger « ${x.title} » dans…`, null, k => { const np = moveNoteToDir(path, k); render(); openNote(np); }));
  on('#nTk', () => toTaskSheet(path));
  on('#nAsk', () => askSheet(path));
  on('#nChat', () => chat('', path));
  on('#nGrill', () => chat(`Questionne-moi sur « ${x.title} » pour éprouver ce qu’il y a dedans : une seule question à la fois, avec ta réponse conseillée, et ne passe à la suivante qu’après ma réponse. Quand plus aucun point n’est flou, propose de ranger le résumé de mes réponses dans ma Boîte.`, path));
  on('#nSub', () => sousProjetSheet(path));
  on('[data-delier]', () => delier(path, true));
  on('#nCli', () => relierSheet(path));
  if (isProj && x.fm.suivi) phantFrais(() => { if (same(cur, { path }) && $('#nMd', pan)) redraw0(); });
  on('#nMore', e => { const m = $('#nMenu', pan); m.hidden = !m.hidden; e.currentTarget.setAttribute('aria-expanded', String(!m.hidden)); });
  on('[data-neuron]', () => leaveLayers(() => openNet(path)));
  on('#nEnd', () => { setFm(path, { statut: 'terminé', fini: today() }); const np = moveNote(path, uniquePath(dirOf('archive'), x.title)); vibrate(); toast('Bravo ! Projet rangé dans les archives'); render(); openNote(np); });
  on('#nTip', () => tipSheet(path));
  on('#nArc', () => { const np = moveNote(path, uniquePath(dirOf('archive'), x.title)); toast('Archivé'); render(); openNote(np); });
  $('#nMd', pan).addEventListener('contextmenu', ev => { // appui long (téléphone) ou clic droit (ordinateur)
    const el = ev.target.closest('[data-ln]'); if (!el || ev.target.closest('.task, .qz')) return;
    ev.preventDefault(); blockSheet(path, el);
  });
  on('#nTpl', () => editNote(null, { kind: 'boite', title: '', body: x.body, fm: x.dom ? { domaine: x.dom } : {} })); // copie du modèle dans la Boîte, à compléter
  on('#nUn', () => { const k = x.fm.type === 'projet' ? 'projet' : x.fm.type === 'domaine' ? 'domaine' : 'ressource'; if (k === 'projet') setFm(path, { statut: 'actif', fini: undefined }); const np = moveNote(path, uniquePath(dirOf(k), x.title)); toast('Sorti des archives'); render(); openNote(np); });
  on('#nDel', () => { if (!confirm(`Supprimer « ${lisible(x.title)} » ? (l'historique GitHub en garde une copie)`)) return; deleteNote(path); closeLayer(() => render()); render(); toast('Supprimée'); });
}

/* ==========================================================
   Fils de discussion : chaque étape (tâche) peut ouvrir un fil.
   La tâche reçoit un identifiant « 🆔 abc123 » (format Tasks d'Obsidian) ;
   le fil est une note du dossier Fils/ : en-tête fil, parent, tache ;
   messages « ### AAAA-MM-JJ HH:MM · moi » ou « · assistant ».
   ========================================================== */
const MSG = /^###\s+(\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2})?)\s*·\s*(moi|assistant)\s*$/i;
const threadPath = id => Object.keys(notes).find(p => kindOf(p) === 'fil' && parse(notes[p].text).fm.fil === id);
const threadCount = id => { const p = threadPath(id); return p ? notes[p].text.split('\n').filter(l => MSG.test(l)).length : 0; };
function threadParent(tp) {
  const { fm } = parse(notes[tp].text), pt = /\[\[([^\]|#]+)/.exec(fm.parent || '');
  const pp = pt && findByTitle(pt[1]); if (!pp || !notes[pp]) return null;
  const L = notes[pp].text.split('\n'), i = L.findIndex(l => TASK.test(l) && new RegExp('🆔\\s*' + escRe(fm.fil) + '\\b', 'u').test(l));
  return i < 0 ? null : { path: pp, line: i, raw: L[i] };
}
const stampNow = () => `${today()} ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
const stampLabel = st => { const [d, h] = st.split(' '); return `${d === today() ? "Aujourd'hui" : frDate(d, { day: 'numeric', month: 'short' })}${h ? ' · ' + h : ''}`; };
function openThread(path, line, raw) {
  if (!notes[path]) return;
  const L0 = notes[path].text.split('\n'); let i = L0[line] === raw ? line : L0.indexOf(raw); if (i < 0) i = line;
  const m = TASK.exec(L0[i] || ''); if (!m) return toast('Étape introuvable');
  const id = (/🆔\s*([\w-]+)/u.exec(m[3]) || [])[1], tp = id && threadPath(id);
  const text = m[3].replace(/[📅✅⏳🛫]\s*\d{4}-\d{2}-\d{2}/gu, '').replace(/🆔\s*[\w-]+/gu, '').replace(/\s+/g, ' ').trim(), done = m[2] !== ' ';
  const due = (/📅\s*(\d{4}-\d{2}-\d{2})/u.exec(m[3]) || [])[1];
  const parent = info(path);
  let msgs = [], intro = '', tx = null;
  if (tp) {
    tx = info(tp); const BL = tx.body.split('\n'), off = notes[tp].text.split('\n').length - BL.length; let cur = null;
    BL.forEach((l, k) => { const mm = MSG.exec(l); if (mm) { cur = { st: mm[1], who: mm[2].toLowerCase(), lines: [], at: off + k + 1 }; msgs.push(cur); } else if (cur) cur.lines.push(l); else intro += l + '\n'; });
  }
  const msgHTML = mm => `<div class="msg ${mm.who === 'assistant' ? 'ai' : 'me'}"><div class="mh">${mm.who === 'assistant' ? '◆ Assistant' : 'Moi'} · ${esc(stampLabel(mm.st))}</div><div class="doc">${md(mm.lines.join('\n').trim() ? mm.lines.join('\n').replace(/\n+$/, '') : '', mm.at) || '<p class="empty">…</p>'}</div></div>`;
  const pan = layer('', `
    ${hudm(`Fil ▸ ${esc(parent.title)}`, tp ? `<b>${z3(msgs.length)}</b> message${msgs.length > 1 ? 's' : ''}` : 'Nouveau fil')}
    <div class="thtask ${done ? 'done' : ''}"><button class="ck" id="thCk" aria-label="${done ? 'Rouvrir' : 'Cocher'}"></button><div><div class="ntitle" style="font-size:25px;margin:0">${inline(text)}</div>${due ? `<span class="due ${!done && due < today() ? 'late' : ''}">→ ${dueLabel(due)}</span>` : ''}</div></div>
    <button class="thparent" data-open="${esc(path)}">↩ ${esc(parent.title)}</button>
    ${tx?.ask ? `<div class="askbox"><span>◆ En attente de l’assistant</span>${esc(tx.fm.consigne || 'Réponse au dernier message')}</div>` : ''}
    <div class="msgs" id="thM">${intro.trim() ? `<div class="doc">${md(intro.trim())}</div>` : ''}${msgs.map(msgHTML).join('') || '<p class="empty avc">' + avIm('chat') + esc(phraseTranche('p_fil')) + ' Lance le fil : une idée, une question, une piste…</p>'}</div>
    <div class="composer"><div class="capw"><textarea class="big" id="thT" rows="3" placeholder="Écris dans le fil…" style="min-height:90px;font-size:17px"></textarea><span class="tag"><i class="wv"><b></b><b></b><b></b><b></b><b></b><b></b><b></b></i>Écoute</span></div>
      <div class="thumbs" id="thI"></div><div class="chips" style="margin-top:6px"><button type="button" class="chip" id="thP">${ico('camera', 16)} Photo / fichier</button></div>
      <label class="askchk"><input type="checkbox" id="thA"> ◆ Demander à l’assistant <small>réponse ou questionnaire dans le fil</small></label>
      <div class="btns">${cfg.aiKey ? '<button class="btn line askbtn" id="thAI">◆ Réponse de Runa</button>' : ''}<button class="btn" id="thOk">Envoyer</button></div></div>`, { page: true, re: { path, line: i, raw: L0[i], txt: text } });
  hydrate($('#thM', pan));
  if (tp) bindQz($('#thM', pan), tp, () => openThread(path, i, notes[path].text.split('\n')[i]));
  $('#thCk', pan).onclick = e => { const L = notes[path].text.split('\n'); if (toggleLine(path, i, L[i])) ping(e.currentTarget); render(); openThread(path, i, notes[path].text.split('\n')[i]); };
  $('#thT', pan).onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('#thOk', pan).click(); };
  const imgs = [];
  const drawImgs = () => { $('#thI', pan).innerHTML = imgs.map(thumb).join(''); };
  const addFiles = async files => { for (const f of files) { const r = await prep(f); if (r) imgs.push(r); } drawImgs(); };
  dropZone(pan, addFiles);
  $('#thI', pan).onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { imgs.splice(+b.dataset.rm, 1); drawImgs(); } };
  $('#thP', pan).onclick = () => pickFiles(addFiles);
  const send = async ai => {
    let msg = $('#thT', pan).value.trim(); const ask = !ai && $('#thA', pan).checked;
    if (!msg && !ask && !ai && !imgs.length) return toast('Écris quelque chose');
    if (ai && !navigator.onLine) return toast('Pas de réseau');
    $$('#thOk, #thAI', pan).forEach(b => b.disabled = true);
    if (ai) $('#thAI', pan).textContent = '◆ réfléchit…';
    for (let k = 0; k < imgs.length; k++) msg += `${msg ? '\n' : ''}![[${await addMedia(imgs[k].blob, imgs[k].ext, k + 1, imgs[k].label)}]]`;
    let fp = tp, L = notes[path].text.split('\n');
    if (!fp) {
      const nid = Math.random().toString(36).slice(2, 8);
      L[i] = L[i].replace(/\s*$/, '') + ' 🆔 ' + nid; saveNote(path, L.join('\n'));
      fp = createNote(uniquePath(R() + 'Fils', text.slice(0, 70)), build({ fil: nid, parent: `[[${parent.title}]]`, tache: text, domaine: parent.dom || undefined, cree: today() }, ''));
    }
    const cur = notes[fp].text.replace(/\s*$/, '\n');
    saveNote(fp, msg ? `${cur}\n### ${stampNow()} · moi\n${msg}\n` : cur);
    if (ask) setFm(fp, { assistant: 'à traiter', consigne: msg ? undefined : 'Réponds dans le fil', demande: today(), traite: undefined });
    if (ai) {
      const cut = t => t.length > 15000 ? t.slice(0, 15000) + '\n[… coupé]' : t;
      const conv = { model: aiModel(), sys: aiSystem(), msgs: [{ role: 'user', content: `Fil de discussion sur la tâche « ${text} » de la note « ${parent.title} ».\n\nNote « ${parent.title} » :\n${cut(notes[path].text)}\n\nFil :\n${cut(parse(notes[fp].text).body)}\n\nRéponds au dernier message du fil, en restant sur cette tâche.` }], cost: 0 };
      try { const r = await aiRun(conv); saveNote(fp, `${notes[fp].text.replace(/\s*$/, '\n')}\n### ${stampNow()} · assistant\n${r || '(pas de réponse)'}\n`); toast(`◆ Réponse de l’IA · ${cents(conv.cost)}`); }
      catch (e) { toast('✗ ' + e.message); }
    } else { vibrate(); toast(ask ? 'Envoyé à l’assistant ◆' : 'Ajouté au fil'); }
    render();
    $('#thT', pan).value = ''; // envoyé : plus un brouillon
    const L2 = notes[path].text.split('\n'), j = L2.findIndex(l => l.includes(text) && TASK.test(l));
    openThread(path, j < 0 ? i : j, L2[j < 0 ? i : j]);
    requestAnimationFrame(() => { const pb = $('.ov .pb'); if (pb) pb.scrollTop = pb.scrollHeight; });
  };
  $('#thOk', pan).onclick = () => send(false);
  if ($('#thAI', pan)) $('#thAI', pan).onclick = () => send(true);
}

/* ---------- Questionnaires : l'assistant les écrit dans un fil ou une note, tu réponds depuis l'appli ----------
   ?? Question [un: A ; B ; C]   (un choix)      ?? Question [plusieurs: A ; B]   (plusieurs choix)
   ?? Question [oui/non]   ?? Question [nombre]   ?? Question [date]   ?? Question   (texte libre)
   => réponse   (ligne juste en dessous ; vide tant que pas de réponse) */
const QQ = /^\?\?\s+(.+?)\s*(?:\[(un|plusieurs|oui\/non|nombre|date)(?::\s*([^\]]*))?\])?\s*$/i;
const ANS = /^=>\s?(.*)$/;
function qzHTML(m, ans, line) {
  const type = (m[2] || 'texte').toLowerCase(), opts = (m[3] || '').split(';').map(x => x.trim()).filter(Boolean), a = (ans || '').trim();
  let f;
  if (type === 'un' || type === 'oui/non') f = `<div class="chips">${(type === 'oui/non' ? ['Oui', 'Non'] : opts).map(v => `<button type="button" class="chip ${a === v ? 'on' : ''}" data-qv="${esc(v)}">${esc(v)}</button>`).join('')}</div>`;
  else if (type === 'plusieurs') { const sel = a.split(/\s*,\s*/); f = `<div class="chips">${opts.map(v => `<button type="button" class="chip ${sel.includes(v) ? 'on' : ''}" data-qm="${esc(v)}">${esc(v)}</button>`).join('')}</div>`; }
  else if (type === 'nombre') f = `<input class="qin" type="number" inputmode="decimal" value="${esc(a)}">`;
  else if (type === 'date') f = `<input class="qin" type="date" value="${esc(a)}">`;
  else f = `<textarea class="qin" rows="2" placeholder="Ta réponse…">${esc(a.replace(/ ⏎ /g, '\n'))}</textarea>`;
  return `<div class="qz ${a ? 'ok' : ''}" data-ql="${line}"><div class="qq"><span class="qn">${a ? '✓' : '?'}</span>${inline(m[1])}</div>${f}</div>`;
}
const qzEnd = () => `<div class="qzend"><button type="button" class="btn sm line askbtn" data-qsend>◆ Réponses prêtes : confier à l’assistant</button></div>`;
function bindQz(root, path, redraw) {
  if (!root) return;
  const setAns = (line, v) => {
    const L = notes[path].text.split('\n'); if (!QQ.test(L[line] || '')) return;
    v = String(v).replace(/\r?\n/g, ' ⏎ ').trim();
    if (ANS.test(L[line + 1] || '')) { if (L[line + 1] === `=> ${v}`) return; L[line + 1] = `=> ${v}`; saveNote(path, L.join('\n')); }
    else { L.splice(line + 1, 0, `=> ${v}`); saveNote(path, L.join('\n')); redraw(); }
  };
  root.addEventListener('click', e => {
    const q = e.target.closest('[data-ql]'), line = q && +q.dataset.ql;
    const one = e.target.closest('[data-qv]'); if (one) { const on = !one.classList.contains('on'); setAns(line, on ? one.dataset.qv : ''); $$('[data-qv]', q).forEach(b => b.classList.toggle('on', b === one && on)); q.classList.toggle('ok', on); vibrate(); return; }
    const mul = e.target.closest('[data-qm]'); if (mul) { mul.classList.toggle('on'); const v = $$('[data-qm].on', q).map(b => b.dataset.qm).join(', '); setAns(line, v); q.classList.toggle('ok', !!v); return; }
    if (e.target.closest('[data-qsend]')) { setFm(path, { assistant: 'à traiter', consigne: 'Questionnaire rempli : analyse mes réponses et continue', demande: today(), traite: undefined }); toast('Réponses confiées à l’assistant ◆'); vibrate(); render(); redraw(); }
  });
  root.addEventListener('change', e => { const inp = e.target.closest('.qin'); if (!inp) return; const q = inp.closest('[data-ql]'); setAns(+q.dataset.ql, inp.value); q.classList.toggle('ok', !!inp.value.trim()); });
}

/* ---------- Confier une note à l'assistant ----------
   En-tête : assistant: à traiter | fait ; consigne ; demande (date) ; traite (date).
   L'assistant répond dans la note, sous « ## Réponse de l'assistant », puis passe la note à « fait ». */
function askSheet(path) {
  const x = info(path);
  const pan = layer('Confier à l’assistant', `<p class="hint" style="margin-top:0">« ${esc(x.title)} »</p>
    <div class="capw"><textarea class="big" id="aC" placeholder="Que dois-je en faire ? Ex. « Développe cette idée », « Fais-en un plan », « Cherche des exemples »…">${esc(x.fm.consigne || '')}</textarea><span class="tag">◆ Consigne</span></div>
    <p class="hint">La note et sa consigne seront traitées à ta prochaine demande. La réponse s'ajoutera en bas de la note.</p>
    <div class="btns">${x.ask ? '<button class="btn line" id="aOff">Retirer</button>' : ''}<button class="btn" id="aOk">${x.ask ? 'Mettre à jour' : 'Confier'}</button></div>`);
  setTimeout(() => $('#aC', pan).focus(), 120);
  $('#aOk', pan).onclick = () => { setFm(path, { assistant: 'à traiter', consigne: $('#aC', pan).value.trim().replace(/\s+/g, ' ') || undefined, demande: today(), traite: undefined }); toast('Confiée à l’assistant ◆'); vibrate(); render(); openNote(path); };
  if ($('#aOff', pan)) $('#aOff', pan).onclick = () => { setFm(path, { assistant: undefined, consigne: undefined, demande: undefined }); toast('Retirée'); render(); openNote(path); };
}

/* ---------- Trucs et astuces : ranger la note avec un ou plusieurs tags (#Typographie…) ---------- */
function tipSheet(path) {
  const x = info(path), mine = tagsOf(x), I = buildIndex();
  const known = [...new Set([...I.idx.filter(isTip).flatMap(tagsOf), ...mine])].sort((a, b) => a.localeCompare(b, 'fr'));
  const pan = layer(isTip(x) ? 'Tags' : 'Trucs et astuces', `<p class="hint" style="margin-top:0">« ${esc(x.title)} »</p>
    ${known.length ? `<span class="sub">Tags</span><div class="chips" id="tK">${known.map(t => `<button type="button" class="chip ${mine.includes(t) ? 'on' : ''}" data-v="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : ''}
    <div class="fld" style="margin-top:12px"><label for="tNew">Nouveau tag (facultatif)</label><input id="tNew" placeholder="Ex. Typographie, Couleurs…"></div>
    <button class="btn block" id="tOk">${isTip(x) ? 'Enregistrer' : 'Ranger'}</button>`);
  $('#tK', pan)?.addEventListener('click', e => e.target.closest('[data-v]')?.classList.toggle('on'));
  $('#tOk', pan).onclick = () => {
    const add = $('#tNew', pan).value.split(/[,#]/).map(t => cleanTitle(t).replace(/\s+/g, '-')).filter(Boolean);
    const tags = [...new Set([...$$('#tK [data-v].on', pan).map(b => b.dataset.v), ...add])];
    setFm(path, { tags });
    const np = isTip(x) ? path : moveNote(path, uniquePath(R() + TIPS, x.title));
    toast(isTip(x) ? 'Tags enregistrés' : 'Rangée dans Trucs et astuces'); render(); openNote(np);
  };
}

/* ---------- Déplacer ---------- */
function moveSheet(path) {
  const x = info(path);
  const pan = layer('Déplacer', `<p class="hint" style="margin-top:0">« ${esc(x.title)} »</p>
    <span class="sub">Ranger dans</span><div class="chips" id="mK">${KINDS.filter(k => k.id !== 'journal').map(k => `<button type="button" class="chip ${k.id === x.kind ? 'on' : ''}" data-v="${k.id}">${k.label}</button>`).join('')}</div>
    <span class="sub" style="margin-top:10px">Domaine</span>${domChips('mS', x.dom)}
    <div class="fld" style="margin-top:12px"><label for="mSub">Sous-dossier (facultatif)</label><input id="mSub" list="mSubL" value="${esc(x.sub.replace(/ \/ /g, '/'))}" placeholder="Ex. Recettes, Clients/2026…"><datalist id="mSubL">${groupesRessources().map(g => `<option value="${esc(g.replace(/ \/ /g, '/'))}">`).join('')}</datalist></div>
    <button class="btn block" id="mOk">Déplacer</button>`);
  const getK = chipGroup(pan, 'mK'), getS = chipGroup(pan, 'mS');
  $('#mOk', pan).onclick = () => {
    const k = getK() || x.kind, sub = $('#mSub', pan).value.split('/').map(cleanTitle).filter(Boolean).join('/');
    const patch = { domaine: getS() || undefined };
    if (k === 'projet' && x.fm.type !== 'projet') Object.assign(patch, { type: 'projet', statut: 'actif' });
    if (k === 'domaine' && !x.fm.type) patch.type = 'domaine';
    setFm(path, patch);
    const dir = dirOf(k) + (sub ? '/' + sub : ''), np = folderOf(path) === dir ? path : moveNote(path, uniquePath(dir, x.title));
    toast('Déplacée'); render(); openNote(np);
  };
}

/* ---------- Appui long sur un titre ou un bloc : tâche, note liée ou déplacement, sans copier-coller ---------- */
function restoreNotes(snap, path) { // annulation : null = note créée par l'action, texte = état d'avant
  for (const [p, t] of Object.entries(snap)) { if (t === null) { if (notes[p]) deleteNote(p); } else if (notes[p]) saveNote(p, t); else createNote(p, t); }
  render(); toast('Annulé'); if ($('#nMd') && notes[path]) openNote(path);
}
function targetPicker(pan, box, TG, onPick) {
  box.innerHTML = `<label class="search" style="margin-top:12px">${ico('search')}<input id="tpQ" placeholder="Chercher un projet, un domaine, un groupe, une note…" autocomplete="off"></label><div class="list" id="tpR"></div>`;
  let shown = [];
  const draw = () => {
    const q = norm($('#tpQ', pan).value).split(/\s+/).filter(Boolean);
    shown = (q.length ? TG.filter(t => q.every(w => cherchable(t.label + ' ' + t.sub).includes(w))) : TG).slice(0, 10);
    $('#tpR', pan).innerHTML = shown.map((t, i) => `<button type="button" class="row" data-pk="${i}"><span class="gl">${t.k === 'group' ? ico('tag', 16) : (dot(t.x?.dom) || ico('task', 16))}</span><span class="m"><span class="t">${esc(t.label)}</span><span class="s">${esc(t.sub)}</span></span></button>`).join('') || '<p class="empty">Aucun endroit ne correspond.</p>';
  };
  $('#tpQ', pan).oninput = draw; draw();
  $('#tpR', pan).onclick = e => { const b = e.target.closest('[data-pk]'); if (b) onPick(shown[+b.dataset.pk]); };
}
function blockSheet(path, el) {
  const x = info(path), L = x.body.split('\n'), H = /^(#{1,6})\s+(.*)$/; let [s, e] = el.dataset.ln.split('-').map(Number);
  const hm = el.dataset.lv ? H.exec(L[s]) : null;
  if (hm) { let j = s + 1; while (j < L.length && !((H.exec(L[j]) || [])[1]?.length <= hm[1].length)) j++; e = j - 1; } // une section va jusqu'au titre suivant de même niveau ou plus haut
  while (e > s && !L[e].trim()) e--;
  const chunk = L.slice(s, e + 1), content = hm ? L.slice(s + 1, e + 1) : chunk, bodyTxt = content.join('\n').trim();
  const multi = content.filter(l => l.trim()).length > 1, base = cleanTitle(plain(hm ? hm[2] : firstLine(bodyTxt)).replace(/📷/g, '')).slice(0, 50) || (/!\[/.test(bodyTxt) ? 'Image' : 'Bloc');
  const snap = { [path]: notes[path].text };
  const stripped = (repl = []) => { const out = [...L.slice(0, s), ...repl, ...L.slice(e + 1)]; if (!repl.length && !out[s - 1]?.trim() && !out[s]?.trim()) out.splice(s, 1); return out; };
  const write = (lines, extra, under = 'Tâches') => { const t = build(x.fm, lines.join('\n').replace(/\s+$/, '') + '\n', x.order); saveNote(path, extra ? insertUnder(t, under, extra) : t); };
  const done = (msg, created = []) => { created.forEach(p => { snap[p] = null; }); render(); openNote(path); undoToast(msg, () => restoreNotes(snap, path)); };
  const newNote = (title, g) => createNote(uniquePath(groupDir(g), cleanTitle(title) || base), build({ cree: today(), domaine: x.dom || undefined }, bodyTxt + '\n'));
  const pan = layer(hm ? `Section « ${base} »` : 'Ce bloc', `${hudm(hm ? 'Section prise' : 'Bloc pris', `<b>${z3(chunk.filter(l => l.trim()).length)}</b> ligne${chunk.filter(l => l.trim()).length > 1 ? 's' : ''}`)}<div class="doc" style="font-size:14px;max-height:30dvh;overflow:auto;border-left:2px solid var(--line);padding-left:12px;margin:6px 0 14px">${md(chunk.join('\n'))}</div>
    <div class="dest d3"><button type="button" data-b="task"><b>Une tâche</b><small>Dans « Tâches »</small></button><button type="button" data-b="note"><b>Une note liée</b><small>Liée dans « Notes »</small></button><button type="button" data-b="move"><b>Déplacer vers…</b><small>Rien ne reste</small></button></div><div id="bMore"></div>`);
  const more = $('#bMore', pan), mark = b => $$('[data-b]', pan).forEach(y => y.classList.toggle('on', y === b));
  const nameStep = taskMode => {
    more.innerHTML = `<div style="margin-top:14px"><div class="fld"><label for="bN">Nom de la note</label><input id="bN" value="${esc(base + ' — ' + x.title)}"></div><span class="sub">Groupe</span>${groupChips('bG')}<button class="btn block" id="bOk" style="margin-top:12px">Créer la note</button></div>`;
    const getG = chipGroup(pan, 'bG');
    $('#bOk', pan).onclick = () => {
      const np = newNote($('#bN', pan).value, getG()), link = `[[${titleOf(np)}]]`;
      if (taskMode) write(stripped(), `- [ ] ${base} — ${link}`); else write(stripped(), `- ${link}`, 'Notes'); // le lien va dans la section « Notes » du projet, comme une tâche va dans « Tâches »
      done(taskMode ? 'Tâche et note créées' : 'Note créée, liée dans « Notes »', [np]);
    };
  };
  $('[data-b=task]', pan).onclick = ev => {
    mark(ev.currentTarget); if (multi) return nameStep(true);
    more.innerHTML = ''; write(stripped(), `- [ ] ${hm ? hm[2] + (bodyTxt ? ' — ' + bodyTxt : '') : bodyTxt.replace(/^[-*+]\s+/, '')}`); done('Tâche ajoutée dans « Tâches »');
  };
  $('[data-b=note]', pan).onclick = ev => { mark(ev.currentTarget); nameStep(false); };
  $('[data-b=move]', pan).onclick = ev => {
    mark(ev.currentTarget);
    targetPicker(pan, more, captureTargets().filter(t => t.k !== 'boite' && t.path !== path), t => {
      if (t.k === 'note') { snap[t.path] = notes[t.path].text; appendTo(t.path, { text: chunk.join('\n'), task: false }); write(stripped()); return done(`Déplacé vers « ${t.label} »`); }
      const np = newNote(base, t.group); write(stripped()); done(`Déplacé dans Ressources › ${t.group}`, [np]);
    });
  };
}

/* ---------- Écrire / modifier ---------- */
function newProject(client) { editNote(null, { kind: 'projet', client, fm: { type: 'projet', statut: 'actif', domaine: client ? 'PhantStudio' : sphere || undefined }, body: PROJ_BODY }); }
function editNote(path, preset = {}) {
  const isNew = !path || !notes[path];
  const x = isNew ? { path: null, title: preset.title || '', kind: preset.kind || 'ressource', fm: { cree: today(), ...(preset.fm || {}) }, order: [], body: preset.body || '' } : info(path);
  let kind = x.kind, saved = false; const avant = isNew ? (path ? build(x.fm, x.body, x.order) : '') : notes[path].text;
  const projFields = () => `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div class="fld"><label for="eSt">Statut</label><select id="eSt">${STATUTS.map(([k]) => `<option ${(x.fm.statut || 'actif') === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div><div class="fld"><label for="eEch">Échéance</label><input type="date" id="eEch" value="${esc(isISO(x.fm.echeance) ? x.fm.echeance : '')}"></div></div>`;
  const pan = layer(isNew ? (kind === 'projet' ? 'Nouveau projet' : kind === 'domaine' ? 'Nouveau domaine' : path ? 'Journal du jour' : 'Nouvelle note') : 'Modifier', `
    <textarea id="eT" class="ntitle" rows="1" placeholder="${kind === 'projet' ? 'Nom du projet' : 'Titre'}" style="width:100%;border:0;background:none;outline:none;padding:0;resize:none;overflow:hidden;color:inherit">${esc(x.title)}</textarea>
    ${isNew && !preset.kind ? `<div class="chips" id="eK">${['ressource', 'projet', 'domaine', 'boite'].map(k => `<button type="button" class="chip ${k === kind ? 'on' : ''}" data-v="${k}">${KIND(k).short}</button>`).join('')}</div>` : ''}
    ${domChips('eS', x.fm.domaine || '')}
    <div id="eP" style="margin-top:8px">${kind === 'projet' ? projFields() : ''}</div>
    ${isNew ? '<div id="eC"></div>' : ''}
    <div class="tool"><button type="button" data-t="task">[ ] tâche</button><button type="button" data-t="due">date</button><button type="button" data-t="h">## titre</button><button type="button" data-t="li">- liste</button><button type="button" data-t="link">[[lien]]</button><button type="button" data-t="carte">carte</button><button type="button" data-t="b">**gras**</button><button type="button" data-t="mk">==surligner==</button><button type="button" data-t="file">📎 fichier</button></div>
    <textarea class="ed" id="eB" placeholder="Écris ici. « - [ ] » crée une tâche, « [[Titre]] » un lien vers une autre note.">${esc(x.body)}</textarea>
    <div class="btns"><button class="btn" id="eOk">Enregistrer</button></div>`, { page: true, onClose: () => { if (!saved && changed()) { const v = cli?.(), p = commit(); toast('Enregistrée'); render(); if (v && !v.err) relier(p, v); } } });
  const ta = $('#eB', pan), tIn = $('#eT', pan), pBox = $('#eP', pan), getS = chipGroup(pan, 'eS'); // références gardées : le calque est vidé avant onClose
  const st = () => $('#eSt', pBox)?.value, ech = () => $('#eEch', pBox)?.value;
  const fit = () => { tIn.style.height = 'auto'; tIn.style.height = tIn.scrollHeight + 'px'; }; // titre sur plusieurs lignes si besoin
  tIn.oninput = () => { if (/\n/.test(tIn.value)) tIn.value = tIn.value.replace(/\n/g, ' '); fit(); }; tIn.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ta.focus(); } }; requestAnimationFrame(fit);
  const snap = () => JSON.stringify([tIn.value.trim(), getS(), ta.value, st() ?? '', ech() ?? '']), initial = snap();
  const changed = () => { const t = tIn.value.trim(), b = ta.value; if (isNew && !t && !b.trim()) return false; if (isNew && kind === 'projet' && !t && (b === PROJ_BODY || b === modele)) return false; return snap() !== initial; };
  if ($('#eK', pan)) chipGroup(pan, 'eK', v => { kind = v; pBox.innerHTML = v === 'projet' ? projFields() : ''; if (v === 'projet' && !ta.value.trim()) ta.value = PROJ_BODY; if (v !== 'projet' && ta.value === PROJ_BODY) ta.value = ''; });
  const commit = () => {
    const p = commit0(), src = titleOf(p); majCartes(liens, src);
    if (info(p).fm.type === 'carte') return p;
    const a = lierAuto(notes[p].text, cartesDe().map(titleOf), src); // les autres mots qui portent le nom d'une carte se relient d'office, annulable
    if (!a.liens.length || a.texte === notes[p].text) return p;
    const t0 = notes[p].text, ch = a.liens.map(l => cartesDe().find(k => norm(titleOf(k)) === norm(l.carte))).filter(Boolean), c0 = ch.map(k => notes[k].text);
    saveNote(p, a.texte); majCartes(a.liens, src);
    setTimeout(() => undoToast(`${plural(a.liens.length, 'carte')} reliée${a.liens.length > 1 ? 's' : ''} automatiquement : ${a.liens.map(l => l.carte).join(', ')}`, () => { if (notes[p]) saveNote(p, t0); ch.forEach((k, i) => notes[k] && saveNote(k, c0[i])); render(); toast('Liens retirés'); }), 300);
    return p;
  };
  function commit0() {
    const title = cleanTitle(tIn.value) || firstLine(ta.value) || 'Sans titre';
    const fm = { ...x.fm, domaine: getS() || undefined };
    if (kind === 'projet') Object.assign(fm, { type: 'projet', statut: st() || 'actif', echeance: ech() || undefined });
    if (kind === 'domaine') fm.type = 'domaine';
    if (!isNew) fm.modifie = today();
    const corps = ta.value.replace(/\s+$/, '') + '\n', text = build(fm, x.fm.type === 'liste' ? corps.replace(/^(\s*)[-*+] (?!\[[ xX]\])(?=\S)/gm, '$1- [ ] ') : corps, x.order); // liste (courses…) : toute puce devient une case
    saved = true;
    if (isNew && !path) return createNote(uniquePath(dirOf(kind) + (preset.sub ? '/' + preset.sub : ''), title), text);
    if (isNew && !notes[path]) createNote(path, avant); // journal du jour ; sinon arrivé d'un autre appareil entre-temps : on fusionne
    let p = path, fin = text; const la = notes[path]?.text;
    if (la !== undefined && la !== avant) { // note changée ailleurs pendant l'édition : on fusionne, sinon on garde les deux
      fin = merge3(avant, text, la) ?? text;
      if (fin === text && la !== text) { garderCopie(path, la); setTimeout(() => toast('Note modifiée ailleurs entre-temps : les deux versions sont gardées.')); }
    }
    if (title !== x.title && notes[path]) p = moveNote(path, uniquePath(folderOf(path), title, path));
    return saveNote(p, fin);
  }
  // Nouveau projet PhantStudio : interne, ou pour un client (champs du suivi). Le dossier du suivi est créé après la note : sans réseau, rien n'est perdu.
  const cBox = $('#eC', pan); let cli = null, modele = '';
  const majCli = () => {
    if (!cBox) return; const ok = kind === 'projet' && $('#eS .on', pan)?.dataset.v === 'PhantStudio';
    if (ok === !!cBox.innerHTML) return;
    if (!ok) { cBox.innerHTML = ''; cli = null; return voir(); }
    cBox.innerHTML = `<div class="chips" id="eM" style="margin:4px 0 12px"><button type="button" class="chip" data-v="1">Pour un client</button><button type="button" class="chip on" data-v="">Projet interne</button></div><div id="eD"></div>`;
    const choix = v => { const D = $('#eD', cBox); if (!v) { D.innerHTML = ''; cli = null; if (ta.value === modele) ta.value = PROJ_BODY; } else { D.innerHTML = champsDossier(preset.client, true); cli = lireDossier(D); etapes(); $('#dT', D).onchange = etapes; } voir(); };
    const etapes = () => { if (!ta.value.trim() || ta.value === PROJ_BODY || ta.value === modele) ta.value = modele = corpsProjet($('#dT', cBox).value); };
    chipGroup(cBox, 'eM', choix); if (preset.client) $('#eM [data-v="1"]', cBox).click();
  };
  const voir = () => { const h = !!cli && ta.value === modele; $('.tool', pan).hidden = h; ta.hidden = h; $('#eOk', pan).textContent = cli ? 'Créer le projet' : 'Enregistrer'; };
  $('#eS', pan).addEventListener('click', majCli); $('#eK', pan)?.addEventListener('click', majCli);
  const linePre = pre => { const s = ta.selectionStart, v = ta.value, ls = v.lastIndexOf('\n', s - 1) + 1; ta.value = v.slice(0, ls) + pre + v.slice(ls); ta.selectionStart = ta.selectionEnd = s + pre.length; ta.focus(); };
  const wrap = (a, b) => { const s = ta.selectionStart, e = ta.selectionEnd, v = ta.value; ta.value = v.slice(0, s) + a + v.slice(s, e) + b + v.slice(e); ta.selectionStart = s + a.length; ta.selectionEnd = e + a.length; ta.focus(); };
  $$('[data-t]', pan).forEach(b => b.onclick = () => ({ task: () => linePre('- [ ] '), li: () => linePre(x.fm.type === 'liste' ? '- [ ] ' : '- '), h: () => linePre('## '), link: () => wrap('[[', ']]'), carte: () => carteDe(), b: () => wrap('**', '**'), mk: () => wrap('==', '=='), due: () => wrap(` 📅 ${addDays(today(), 1)}`, ''), file: () => pickFiles(attach) })[b.dataset.t]());
  async function attach(files) { const out = []; for (const f of files) { const r = await prep(f); if (r) out.push(`![[${await addMedia(r.blob, r.ext, out.length + 1, r.label)}]]`); } if (!out.length) return; const s = ta.selectionStart, v = ta.value; ta.value = v.slice(0, s) + (s && v[s - 1] !== '\n' ? '\n' : '') + out.join('\n') + '\n' + v.slice(s); ta.focus(); toast(`${out.length} fichier${out.length > 1 ? 's' : ''} ajouté${out.length > 1 ? 's' : ''}`); }
  dropZone(pan, attach);
  // Double-clic sur un mot (ou bouton « carte » sur la sélection) : lien vers une carte thématique, mise à jour à l'enregistrement
  const liens = [], carteDe = () => { const d = ta.selectionStart, f = ta.selectionEnd, mot = motChoisi(ta.value, d, f); if (!mot) return toast('Sélectionne un mot (double-clic) pour en faire une carte'); carteMenu(pan, mot, carte => { const r = lierMot(ta.value, d, f, mot, carte); liens.push({ carte, extrait: contexte(ta.value, d) }); ta.value = r.texte; ta.selectionStart = ta.selectionEnd = r.curseur; ta.focus(); }); };
  ta.addEventListener('dblclick', carteDe);
  tIn.addEventListener('dblclick', () => { const mot = motChoisi(tIn.value, tIn.selectionStart, tIn.selectionEnd); if (mot && x.fm.type !== 'carte') carteMenu(pan, mot, carte => { const r = lierTitre(ta.value, carte); if (!r) return toast('Déjà reliée à cette carte'); liens.push({ carte, extrait: tIn.value.trim() }); ta.value = r.replace(/^\n+/, ''); toast('Lien ajouté en bas de la note'); }); });
  // Entrée dans une liste : la ligne suivante reprend la puce ou la case
  ta.addEventListener('beforeinput', e => {
    if (!['insertLineBreak', 'insertParagraph'].includes(e.inputType) || ta.selectionStart !== ta.selectionEnd) return;
    const s = ta.selectionStart, v = ta.value, ls = v.lastIndexOf('\n', s - 1) + 1, line = v.slice(ls, s);
    const m = /^(\s*)([-*+] \[[ xX]\] |[-*+] |(\d+)\. )(.*)$/.exec(line); if (!m) return;
    e.preventDefault();
    if (!m[4].trim()) { ta.value = v.slice(0, ls) + v.slice(s); ta.selectionStart = ta.selectionEnd = ls; return; }
    const next = m[1] + (m[3] ? `${+m[3] + 1}. ` : x.fm.type === 'liste' ? '- [ ] ' : m[2].replace(/\[[xX]\]/, '[ ]'));
    ta.value = v.slice(0, s) + '\n' + next + v.slice(s); ta.selectionStart = ta.selectionEnd = s + 1 + next.length;
  });
  ta.onkeydown = e => { if (e.key === 's' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $('#eOk', pan).click(); } };
  $('#eOk', pan).onclick = () => {
    if (!cli) { const p = commit(); render(); return openNote(p); }
    const v = cli(); if (v.err) return toast(v.err); if (!cleanTitle(tIn.value)) { tIn.focus(); return toast('Donne un nom au projet'); }
    const p = commit(); render(); openNote(p); relier(p, v);
  };
  majCli();
  if (isNew && !path) setTimeout(() => tIn.focus(), 120);
}

/* ---------- Cartes thématiques ----------
   Une carte = une note de 3-Ressources/Cartes qui regroupe les mentions d'un thème (personne, sujet…), avec la dernière fois. */
const cartesDe = () => Object.keys(notes).filter(p => isNotePath(p) && p.startsWith(R() + CARTES + '/'));
function carteMenu(pan, mot, choisir) {
  const ps = cartesDe(), titres = ps.map(titleOf).sort((a, b) => a.localeCompare(b, 'fr')), pr = proches(mot, titres), autres = titres.filter(t => !pr.includes(t));
  const nb = t => { const p = ps.find(q => titleOf(q) === t); return p ? plural(+info(p).fm.mentions || 0, 'mention') : ''; };
  $('.cmenu', pan)?.remove();
  const m = document.createElement('div'); m.className = 'cmenu'; m.setAttribute('role', 'menu');
  const b = (t, sub, v) => `<button type="button" role="menuitem" data-c="${esc(v)}">${t}<small>${esc(sub)}</small></button>`, neuf = mot.charAt(0).toUpperCase() + mot.slice(1);
  m.innerHTML = `<p>« ${esc(mot)} » devient un lien</p>` + pr.slice(0, 3).map(t => b('Lier à la carte ' + esc(t), nb(t), t)).join('') + (pr.some(t => norm(t) === norm(neuf)) ? '' : b(`Créer la carte « ${esc(neuf)} »`, 'nouveau thème', neuf))
    + (autres.length ? `<select aria-label="Autre carte"><option value="">Lier à une autre carte…</option>${autres.map(t => `<option>${esc(t)}</option>`).join('')}</select>` : '') + '<button type="button" data-x>Annuler</button>';
  m.onclick = e => { const x = e.target.closest('button'); if (!x) return; m.remove(); if (x.dataset.c) choisir(x.dataset.c); };
  $('select', m)?.addEventListener('change', e => { m.remove(); if (e.target.value) choisir(e.target.value); });
  pan.appendChild(m);
  $('button', m)?.focus();
}
// Double-clic sur un mot dans n'importe quel champ de texte (récap, capture, tâche, fil…) : même menu, sans passer en édition. L'éditeur de note a le sien.
// Tous les champs de texte, sauf recherches, mots de passe et les champs qui servent de nom de fichier ou d'identifiant (un [[ ]] y casserait le nom).
const NEUVES = new Set(), SANS_CARTE = new Set(['eB', 'eT', 'capTi', 'cT', 'dN', 'fN', 'spN', 'nbN', 'bN', 'tNew', 'mSub', 'lgI', 'laI', 'llI', 'dF', 'mdW']);
document.addEventListener('dblclick', e => {
  const ta = e.target; if (!(ta.tagName === 'TEXTAREA' || (ta.tagName === 'INPUT' && ['text', ''].includes(ta.getAttribute('type') || ''))) || ta.readOnly || SANS_CARTE.has(ta.id) || ta.closest('.search') || ta.classList.contains('mout')) return;
  const d = ta.selectionStart, f = ta.selectionEnd, mot = motChoisi(ta.value, d, f); if (!mot) return;
  carteMenu(ta.closest('.ov') || document.body, mot, carte => { NEUVES.add(carte); const r = lierMot(ta.value, d, f, mot, carte); ta.value = r.texte; ta.selectionStart = ta.selectionEnd = r.curseur; ta.focus(); });
});
// Sélection de plusieurs mots (lecture, titre, champs de texte) : pastille « Relier » qui rejoue le double-clic, donc le même menu de cartes
{
  const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'relpast'; bt.hidden = true; bt.textContent = '🔗 Relier';
  let cible = null, tm;
  const cache = () => { bt.hidden = true; cible = null; };
  const montre = () => {
    const a = document.activeElement, champ = a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT') && a.selectionStart !== a.selectionEnd ? a : null, sel = getSelection();
    let txt, r;
    if (champ) { if (champ.type === 'password' || champ.readOnly || SANS_CARTE.has(champ.id) || champ.closest('.search')) return cache(); txt = champ.value.slice(champ.selectionStart, champ.selectionEnd); cible = champ; r = champ.getBoundingClientRect(); }
    else if (sel.rangeCount && !sel.isCollapsed) { const n = sel.anchorNode?.parentElement?.closest('#nMd, .ntitle'); if (!n || n !== sel.focusNode?.parentElement?.closest('#nMd, .ntitle')) return cache(); txt = sel.toString(); cible = n; r = sel.getRangeAt(0).getBoundingClientRect(); }
    else return cache();
    if (!/\S\s+\S/.test(txt.trim())) return cache();
    if (!bt.isConnected) document.body.appendChild(bt); // render() refait tout le body
    bt.hidden = false; bt.style.left = Math.max(8, Math.min(innerWidth - 100, r.left)) + 'px'; bt.style.top = Math.max(8, r.top - 44) + 'px';
  };
  document.addEventListener('selectionchange', () => { clearTimeout(tm); tm = setTimeout(montre, 300); });
  bt.addEventListener('pointerdown', e => e.preventDefault()); // garde la sélection
  bt.addEventListener('click', () => { const c = cible; cache(); c?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); });
}
// Toute note enregistrée avec un nouveau lien vers une carte (posé en double-clic ailleurs que dans l'éditeur) : la carte reçoit la mention, dedupliquée par jour et par note
function suivreLiens(p, avant, apres) {
  if (!apres.includes('[[') || p.startsWith(R() + CARTES + '/')) return;
  const noms = new Map([...cartesDe().map(titleOf), ...NEUVES].map(t => [norm(t), t])), vus = new Set(), liens = [];
  for (const m of apres.matchAll(/\[\[([^\]|#]+)(?:\|[^\]]*)?\]\]/g)) { const k = norm(m[1]); if (!noms.has(k) || vus.has(k) || (avant || '').toLowerCase().includes('[[' + m[1].toLowerCase())) continue; vus.add(k); liens.push({ carte: noms.get(k), extrait: contexte(apres, m.index) }); }
  if (liens.length) setTimeout(() => majCartes(liens, titleOf(p)));
}
// À l'enregistrement : chaque carte liée reçoit la mention (créée si besoin), sans toucher au reste
function majCartes(liens, source) {
  const d = today();
  for (const { carte, extrait } of liens) {
    if (norm(carte) === norm(source)) continue;
    const p = cartesDe().find(k => norm(titleOf(k)) === norm(carte)) || createNote(uniquePath(R() + CARTES, carte), corpsCarte(cleanTitle(carte) || carte, d));
    saveNote(p, ajouterMention(notes[p].text, d, source, extrait));
  }
}

/* ---------- Revue de la semaine ---------- */
function review() {
  const I = buildIndex(), T = I.tasks.filter(t => !t.done);
  const late = T.filter(t => t.due && t.due < today());
  const act = I.projs.filter(p => (p.fm.statut || 'actif') === 'actif');
  const stuck = act.filter(p => !tasksOf(p).some(t => !t.done));
  const fin = I.projs.filter(p => p.fm.statut === 'terminé' || (tasksOf(p).length && tasksOf(p).every(t => t.done)));
  const row = (i, n, t, sub, btn, id) => `<div class="row"><span class="gl" style="font:600 12px var(--mono)">${i}</span><span class="m"><span class="t" style="white-space:normal">${t}${n ? ` <span class="meta">· ${n}</span>` : ' <span class="meta" style="color:var(--ok)">✓</span>'}</span><span class="s" style="white-space:normal">${sub}</span></span>${n && btn ? `<button class="btn sm line" id="${id}">${btn}</button>` : ''}</div>`;
  const pan = layer('Revue de la semaine', `
    <p class="lead" style="margin-top:0">Dix minutes, dans l'ordre. <em>Et tout reste sous contrôle.</em></p>
    <div class="list">
      ${row(1, I.box.length, 'Vider la boîte de réception', 'Chaque élément trouve sa place, ou part à la corbeille.', 'Trier', 'r1')}
      ${row(2, late.length, 'Tâches en retard', 'Les faire, les replanifier ou les supprimer.', 'Voir', 'r2')}
      ${row(3, stuck.length, 'Projets sans prochaine tâche', stuck.length ? stuck.map(p => esc(p.title)).join(', ') : 'Chaque projet sait quoi faire ensuite.', 'Ouvrir', 'r3')}
      ${row(4, fin.length, 'Projets finis à archiver', fin.length ? fin.map(p => esc(p.title)).join(', ') : 'Rien à archiver.', 'Archiver', 'r4')}
      ${row(5, 0, 'Vider sa tête', 'Ce qui traîne encore dans un coin ? Capture-le.', '', '')}
    </div>
    <div class="btns"><button class="btn line" id="r5">＋ Capturer</button><button class="btn" id="rOk">Revue faite</button></div>`);
  const on = (s, f) => { const el = $(s, pan); if (el) el.onclick = f; };
  on('#r1', () => { const b = buildIndex().box[0]; if (b) classify(b.path, true); });
  on('#r2', () => leaveLayers(() => go('taches')));
  on('#r3', () => openNote(stuck[0].path));
  on('#r4', () => { if (!confirm(`Archiver ${plural(fin.length, 'projet')} ?`)) return; fin.forEach(p => { setFm(p.path, { statut: 'terminé', fini: p.fm.fini || today() }); moveNote(p.path, uniquePath(dirOf('archive'), p.title)); }); toast('Archivés'); render(); review(); });
  on('#r5', () => capture());
  on('#rOk', () => { UI.review = today(); saveUI(); vibrate(); toast('Revue faite. À la semaine prochaine !'); closeLayer(() => render()); });
}

/* ---------- Aller à (ouverture rapide) ----------
   Quelques lettres d'un titre : Entrée ouvre la première note ; si aucun titre ne correspond, Entrée la crée. */
const GOTO = [
  ['Capturer', 'inbox', () => capture()],
  ['Vue réseau', 'net', () => leaveLayers(() => openNet())],
  ['Nouveau projet', 'proj', () => newProject()],
  ['Clients PhantStudio', 'palette', () => clientsSheet()],
  ['Revue de la semaine', 'review', () => review()],
];
function search() {
  const pan = layer('Aller à', `<label class="search">${ico('search')}<input id="sQ" placeholder="Une note, une tâche, une commande…" autocomplete="off" enterkeyhint="go"></label><div id="sR"></div>`);
  const q = $('#sQ', pan), out = $('#sR', pan);
  let acts = [];
  const row = (i, icon, t, s) => `<button class="row" data-qa="${i}"><span class="gl">${ico(icon, 16)}</span><span class="m"><span class="t">${esc(t)}</span><span class="s">${s}</span></span></button>`;
  const draw = () => {
    const v = q.value.trim().replace(/\s+/g, ' '), k = norm(v), L0 = k ? hits(v) : [], cor = k && !L0.length ? corrige(v) : '', L = cor ? hits(cor) : L0;
    const ligne = x => noteRow(x, 0, extrait(x, cor || v));
    const named = cor ? [] : L.filter(x => cherchable(x.title).includes(k)), inText = L.filter(x => !named.includes(x));
    const cmds = GOTO.filter(c => norm(c[0]).includes(k));
    acts = cmds.map(c => c[2]);
    const W = norm(cor || v).split(/\s+/).filter(Boolean), TT = k ? buildIndex().tasks.filter(t => !t.done && W.every(w => cherchable(t.text + ' ' + t.note.title).includes(w))).slice(0, 6) : []; // les tâches ouvertes se retrouvent directement, pas seulement leur note
    const tl = TT.map(t => { acts.push(() => taskSheet(t)); return row(acts.length - 1, 'task', plain(t.text), esc(t.note.title) + (t.due ? ' · ' + dueLabel(t.due) : ' · sans date')); }).join('');
    const ol = (k ? collectionsSearch(cor || v) : []).map(o => { acts.push(() => openObject(o.id)); return row(acts.length - 1, 'coll', o.title, esc(o.sub)); }).join('');
    let h = named.map(ligne).join('') + ol + tl + cmds.map((c, i) => row(i, c[1], c[0], 'Commande')).join('');
    if (k && !named.some(x => norm(x.title) === k)) { acts.push(() => editNote(null, { title: v })); h += row(acts.length - 1, 'plus', `Créer « ${v} »`, 'Nouvelle note'); }
    // Entrée : 1re note au titre proche, sinon commande, sinon création
    out.innerHTML = `<div class="list">${h}</div>` + (inText.length ? hudm(cor ? `Proche : ${esc(cor)}` : 'Aussi trouvé', `<b>${z3(inText.length)}</b>`) + `<div class="list">${inText.map(ligne).join('')}</div>` : '');
  };
  out.onclick = e => { const b = e.target.closest('[data-qa]'); if (b) { e.preventDefault(); e.stopPropagation(); acts[+b.dataset.qa]?.(); } };
  q.oninput = draw; draw(); setTimeout(() => q.focus(), 120);
  q.onkeydown = e => { if (e.key === 'Enter' && q.value.trim()) { e.preventDefault(); $('.list button', out)?.click(); } };
}

/* ---------- Projets clients PhantStudio : page projet, fiche client, créations ----------
   Une note projet avec « suivi: p_xxx » est reliée à un projet du suivi (data.json). Nom, statut et heures viennent de `ext` (gardé sur l'appareil) ;
   forfait, demande, journal et coordonnées sont lus à l'ouverture et restent en mémoire vive (`suiviMem`), jamais stockés. */
let suiviMem = null;
function suiviVu(d, sha) { suiviMem = d; if (sha) { ext['data.json'] = { sha, v: EXT_V, d: slimExt('data.json', d) }; write('ext', ext); } }
const phantFrais = fait => { if (ghReady()) suiviGet().then(({ sha, d }) => { suiviVu(d, sha); fait(); }).catch(e => console.warn('suivi', e)); };
const noteDuProjet = id => buildIndex().idx.find(x => x.fm.suivi === id)?.path;
const projetsPh = () => { const T = new Map(buildIndex().idx.filter(x => x.fm.suivi).map(x => [x.fm.suivi, x.title])); return (ext['data.json']?.d.projects || []).map(p => ({ ...p, name: T.get(p.id) || p.name })); }; // le titre de la note prime sur le nom du suivi
const extClient = id => { const c = ext['data.json']?.d.clients.find(c => c.id === id); return c && { id, firstname: c.n, lastname: '', company: c.co }; };
const leClient = id => suiviMem?.clients.find(c => c.id === id) || extClient(id);
const lesClients = () => (suiviMem?.clients.filter(c => !c.fictif) || (ext['data.json']?.d.clients || []).map(c => extClient(c.id))).sort((a, b) => nomClient(a).localeCompare(nomClient(b), 'fr'));
const lignes = t => esc(t).replace(/\n{2,}/g, '\n').replace(/\n/g, '<br>');
const tuilesPh = L => `<div class="phg">${L.map(([l, v]) => `<span class="phk"><small>${l}</small><b>${v}</b></span>`).join('')}</div>`;
const echecSuivi = e => toast(navigator.onLine ? 'Pas enregistré : ' + e.message : 'Pas de réseau : rien n’a été enregistré');
function phantBloc(x) {
  const id = x.fm.suivi, p = id && ext['data.json']?.d.projects.find(p => p.id === id); if (!p) return { haut: '', bas: '' };
  const q = suiviMem?.projects.find(p => p.id === id), c = leClient(p.clientId), J = [...(q?.journal || [])].sort((a, b) => (b.at || '').localeCompare(a.at || '')), X = parts(q?.price), P = esc(x.path);
  const tuile = (a, l, v) => `<button class="phk" ${a}="${P}"><small>${l}</small><b>${v}</b></button>`, attente = phq.reduce((a, s) => a + (s.projectId === id ? s.durationSeconds : 0), 0);
  return {
    haut: `<div class="phc"><span class="phm">Client</span><a href="#" data-cli="${esc(p.clientId)}"><b>${esc(nomClient(c))}</b> ›</a>${societe(c) ? `<span>${esc(societe(c))}</span>` : ''}</div>
      <div class="phg">${tuile('data-dossier', 'Statut', esc(p.status))}${tuile('data-heures', 'Temps passé', duree(p.tot + attente))}${tuile('data-dossier', 'Forfait', !q ? '…' : q.price ? euros(q.price) : 'à fixer')}</div>
      ${relances([p], today()).map(r => `<p class="hint">${esc(r.t.split(' : ')[0])} : ${esc(r.s)}.</p>`).join('')}<button class="btn line block" data-chr="${esc(id)}">${phc?.id === id ? 'Voir le chrono' : 'Démarrer le chrono'}</button>`,
    bas: !q ? '' : (q.description ? `<details class="pfold"><summary>Demande du client</summary><p>${lignes(q.description)}</p></details>` : '')
      + `<details class="pfold"><summary>Facturation</summary>${q.price ? `<p class="phj"><small>Acompte ${ACOMPTE} %</small>${euros(X.acompte)} · ${q.depositPaidAt ? 'reçu le ' + frDate(q.depositPaidAt) : 'pas encore reçu'}</p><p class="phj"><small>Solde</small>${euros(X.solde)} · ${q.balancePaidAt ? 'reçu le ' + frDate(q.balancePaidAt) : 'pas encore reçu'}</p>` : '<p class="hint">Fixe un forfait pour calculer l’acompte et le solde.</p>'}${/^https?:\/\//i.test(q.invoiceUrl || '') ? `<p><a href="${esc(q.invoiceUrl)}" target="_blank" rel="noopener noreferrer">Ouvrir le devis ou la facture</a></p>` : ''}<button class="btn line sm" data-dossier="${P}">Modifier</button></details>`
      + `<details class="pfold"><summary>Journal (${J.length})</summary>${J.map(j => `<button class="phj" data-jnl="${P}" data-j="${esc(j.id)}"><small>${frDate((j.at || '').slice(0, 10))}</small>${lignes(j.text)}</button>`).join('')}<button class="btn line sm" data-jnl="${P}">+ Note au journal</button></details>`,
  };
}
/* Chrono client : un seul à la fois, gardé sur l'appareil. Les heures arrêtées passent par une file (`phq`) : sans réseau, rien n'est perdu. */
let phc = read('phc'), phq = read('phq', []) || [], phqBusy = false;
const setPhc = c => { phc = c; write('phc', c); ticPhc(); };
const hms = s => [s / 3600, s / 60 % 60, s % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':');
let phPill;
function ticPhc() {
  if (!phPill) { if (!phc) return; phPill = document.createElement('button'); phPill.className = 'phpill'; phPill.onclick = () => phcSheet(); document.body.appendChild(phPill); }
  phPill.hidden = !phc; if (!phc) return;
  const s = ecoule(phc, Date.now()); phPill.classList.toggle('pz', !phc.t0);
  phPill.textContent = `${phc.t0 ? '' : 'Pause · '}${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')} · ${phc.nom}`;
  $$('[data-phc]').forEach(e => { e.textContent = hms(s); });
}
setInterval(ticPhc, 1000); setTimeout(ticPhc, 0);
function lancerPhc(id) {
  if (phc) { if (phc.id !== id) toast(`Le chrono tourne déjà sur « ${phc.nom} »`); return phcSheet(); }
  const p = projetsPh().find(p => p.id === id); if (!p) return;
  setPhc({ id, nom: p.name, t0: Date.now(), acc: 0, jour: today() }); vibrate(); phcSheet();
}
function phcSheet() {
  if (!phc) return;
  const s = ecoule(phc, Date.now()), pan = layer('Chrono', `<h2 class="pht">${esc(phc.nom)}</h2><div class="timer" data-phc>${hms(s)}</div>
    ${phc.t0 && s > 4 * 3600 ? '<p class="hint">Plus de 4 h : oublié ? Tu peux corriger la durée en terminant.</p>' : ''}
    <div class="btns"><button class="btn" id="pF">Terminer</button><button class="btn line" id="pP">${phc.t0 ? 'Pause' : 'Reprendre'}</button></div>`);
  $('#pP', pan).onclick = () => { setPhc(phc.t0 ? pause(phc, Date.now()) : { ...phc, t0: Date.now() }); phcSheet(); };
  $('#pF', pan).onclick = () => {
    setPhc(pause(phc, Date.now()));
    const pan = layer('Enregistrer le temps', `<h2 class="pht">${esc(phc.nom)}</h2><div class="fld"><label for="pM">Durée (minutes)</label><input id="pM" type="number" inputmode="numeric" min="1" value="${Math.max(1, Math.round(phc.acc / 60))}"></div><div class="fld"><label for="pN">Ce que tu as fait</label><textarea id="pN" rows="3" placeholder="Facultatif"></textarea></div>
      <div class="btns"><button class="btn" id="pO">Enregistrer</button><button class="btn line" id="pR">Reprendre</button></div><div class="btns"><button class="btn bad" id="pX">Jeter ce chrono</button></div>`);
    $('#pR', pan).onclick = () => { setPhc({ ...phc, t0: Date.now() }); phcSheet(); };
    $('#pX', pan).onclick = () => { const c = phc; setPhc(null); fermerPh(c.id); undoToast('Chrono jeté', () => setPhc(c)); };
    $('#pO', pan).onclick = () => {
      const m = +$('#pM', pan).value; if (!(m > 0 && m <= 1440)) return toast('Durée en minutes, entre 1 et 1440');
      const durationSeconds = m === Math.max(1, Math.round(phc.acc / 60)) ? Math.max(60, phc.acc) : Math.round(m * 60), c = phc;
      phq.push({ id: 's_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), projectId: c.id, date: c.jour, durationSeconds, notes: $('#pN', pan).value.trim() }); write('phq', phq);
      setPhc(null); vibrate(); viderPhq(true); fermerPh(c.id);
    };
  };
}
const fermerPh = id => { const n = noteDuProjet(id); n ? openNote(n) : closeLayer(() => render()); };
async function viderPhq(dire) {
  if (!phq.length || phqBusy || !ghReady()) return; phqBusy = true; const lot = [...phq];
  try {
    let perdu = 0; await suiviMaj(d => { const ok = lot.filter(s => noterTemps(d, { ...s })); perdu = lot.length - ok.length; return ok.length ? { t: 'heures ajoutées' } : { fini: true }; });
    phq = phq.filter(s => !lot.some(l => l.id === s.id)); write('phq', phq);
    if (perdu) toast('Le projet de ce chrono n’existe plus : temps non enregistré'); else if (dire) toast('Temps enregistré'); redessiner();
  } catch (e) { console.warn('heures', e); if (dire) toast('Pas de réseau : le temps est gardé ici et partira tout seul'); }
  finally { phqBusy = false; }
}
const redessiner = () => { if (cur?.path && $('#nMd', ov)) rafraichirCouche?.(); else cur?.ouvre?.(); };
const projetMem = path => suiviMem?.projects.find(p => p.id === info(path).fm.suivi) || (toast('Pas de réseau : le dossier n’est pas encore chargé'), null);
// Enregistre dans le suivi depuis une feuille ; en cas d'échec la saisie reste à l'écran
async function garderPh(b, fn, apres) { b.disabled = true; try { await suiviMaj(d => { if (!fn(d)) throw new Error('introuvable dans le suivi'); return { t: 'dossier modifié' }; }); toast('Enregistré'); apres(); } catch (e) { b.disabled = false; echecSuivi(e); } }
function heuresSheet(path) {
  const p = projetMem(path); if (!p) return;
  const S = suiviMem.sessions.filter(s => s.projectId === p.id).sort((a, b) => b.date.localeCompare(a.date));
  const pan = layer('Temps passé', `<p class="lead">${duree(S.reduce((a, s) => a + s.durationSeconds, 0))} sur ${esc(info(path).title)}</p><div class="list">${S.map(s => `<button class="row" data-s="${esc(s.id)}"><span class="m"><span class="t">${duree(s.durationSeconds)}</span><span class="s">${frDate(s.date)}${s.notes ? ' · ' + esc(s.notes) : ''}</span></span></button>`).join('') || '<p class="empty">Rien pour l’instant.</p>'}</div><div class="btns"><button class="btn line" id="hN">+ Ajouter du temps</button></div>`);
  $('#hN', pan).onclick = () => tempsSheet(path); $$('[data-s]', pan).forEach(b => b.onclick = () => tempsSheet(path, S.find(s => s.id === b.dataset.s)));
}
function tempsSheet(path, s) {
  const id = info(path).fm.suivi, retour = () => heuresSheet(path), pan = layer(s ? 'Modifier ce temps' : 'Ajouter du temps', `<div class="ph2"><div class="fld"><label for="tM">Durée (minutes)</label><input id="tM" type="number" inputmode="numeric" min="1" value="${s ? Math.round(s.durationSeconds / 60) : ''}"></div><div class="fld"><label for="tD">Jour</label><input id="tD" type="date" value="${s ? esc(s.date) : today()}"></div></div>
    <div class="fld"><label for="tN">Ce que tu as fait</label><textarea id="tN" rows="3">${esc(s?.notes || '')}</textarea></div><button class="btn block" id="tO">Enregistrer</button>${s ? '<div class="btns"><button class="btn bad" id="tX">Supprimer</button></div>' : ''}`);
  const v = { id: s?.id || 's_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), projectId: id };
  $('#tO', pan).onclick = e => { const m = +$('#tM', pan).value, j = $('#tD', pan).value; if (!(m > 0 && m <= 1440) || !isISO(j)) return toast('Il faut une durée en minutes et un jour');
    garderPh(e.currentTarget, d => noterTemps(d, { ...v, date: j, durationSeconds: s && m === Math.round(s.durationSeconds / 60) ? s.durationSeconds : Math.round(m * 60), notes: $('#tN', pan).value.trim() }), retour); };
  if (s) $('#tX', pan).onclick = e => { if (confirm('Supprimer ce temps ?')) garderPh(e.currentTarget, d => { d.sessions = d.sessions.filter(x => x.id !== s.id); return true; }, retour); };
}
function journalSheet(path, jid) {
  const p = projetMem(path); if (!p) return; const j = p.journal?.find(j => j.id === jid);
  const pan = layer(j ? 'Note du journal' : 'Nouvelle note', `<div class="fld"><label for="jT">${j ? frDate((j.at || '').slice(0, 10)) : 'Appel, retour client, décision'}</label><textarea id="jT" rows="8">${esc(j?.text || '')}</textarea></div><button class="btn block" id="jO">Enregistrer</button>${j ? '<div class="btns"><button class="btn bad" id="jX">Supprimer</button></div>' : ''}`);
  const garde = (b, t) => garderPh(b, d => noterJournal(d, p.id, jid, t, new Date().toISOString()), () => openNote(path));
  $('#jO', pan).onclick = e => { const t = $('#jT', pan).value.trim(); t ? garde(e.currentTarget, t) : toast('La note est vide'); };
  if (j) $('#jX', pan).onclick = e => { if (confirm('Supprimer cette note du journal ?')) garde(e.currentTarget, ''); };
}
// Champs d'un dossier client, partagés par « Nouveau projet » et « Relier à un client »
function champsDossier(sel, neuf) {
  const C = lesClients();
  return `<div class="fld"><label for="dC">Client</label><select id="dC">${C.map(c => `<option value="${esc(c.id)}" ${c.id === sel ? 'selected' : ''}>${esc(nomClient(c))}${societe(c) ? ' · ' + esc(societe(c)) : ''}</option>`).join('')}<option value="+" ${C.length ? '' : 'selected'}>+ Nouveau client</option></select></div>
    <div id="dN" hidden><div class="ph2"><div class="fld"><label for="dF">Prénom</label><input id="dF" autocomplete="off"></div><div class="fld"><label for="dL">Nom</label><input id="dL" autocomplete="off"></div></div><div class="fld"><label for="dE">Entreprise</label><input id="dE" placeholder="Facultatif" autocomplete="off"></div></div>
    <div class="fld"><label for="dP">Forfait (€)</label><input id="dP" inputmode="decimal" placeholder="Facultatif" autocomplete="off"></div>
    <div class="fld"><label for="dD">Demande du client</label><textarea id="dD" rows="3" placeholder="Colle son message, tel quel"></textarea></div>
    ${neuf ? `<div class="fld"><label for="dT">Étapes de départ</label><select id="dT">${Object.entries(TYPES_PH).map(([k, [l]]) => `<option value="${k}">${l}</option>`).join('')}</select></div>` : ''}`;
}
function lireDossier(D) {
  const v = k => $('#d' + k, D)?.value.trim() || '', maj = () => { $('#dN', D).hidden = v('C') !== '+'; };
  $('#dC', D).onchange = maj; maj();
  return () => { const nv = v('C') === '+', o = { clientId: nv ? '' : v('C'), client: nv && { firstname: v('F'), lastname: v('L'), company: v('E') }, prix: v('P'), demande: v('D'), type: v('T') }; return nv && !v('F') && !v('L') && !v('E') ? { err: 'Un prénom ou une entreprise suffit, mais il en faut un' } : o; };
}
// Crée le projet (et au besoin le client) dans le suivi, puis relie la note
async function relier(path, v) {
  const x = info(path);
  try {
    let id; await suiviMaj(d => {
      const c = v.client ? majClient(d, v.client) : d.clients.find(c => c.id === v.clientId), p = c && creerProjet(d, { ...v, cerveau: path, clientId: c.id, nom: x.title, echeance: x.fm.echeance }, new Date().toISOString());
      if (!p) throw new Error('client introuvable'); id = p.id; return { t: `projet « ${p.name} » ajouté` };
    });
    setFm(path, { suivi: id }); toast('Projet relié au suivi');
  } catch (e) { echecSuivi(e); setTimeout(() => toast('Le projet est gardé : ⋯ puis « Relier à un client »'), 3000); }
  render(); if (same(cur, { path })) openNote(path);
}
function relierSheet(path) {
  const pan = layer('Relier à un client', `${champsDossier()}<button class="btn block" id="rOk">Relier</button>`), lire = lireDossier(pan);
  $('#rOk', pan).onclick = () => { const v = lire(); if (v.err) return toast(v.err); openNote(path); relier(path, v); };
}
function dossierSheet(path) { // statut, argent, demande : le suivi reste la référence
  const q = projetMem(path); if (!q) return; const id = q.id, av = { statut: q.status, prix: q.price ? String(q.price).replace('.', ',') : '', demande: (q.description || '').trim(), facture: q.invoiceUrl || '', acompte: !!q.depositPaidAt, solde: !!q.balancePaidAt };
  const pan = layer('Dossier client', `<div class="ph2"><div class="fld"><label for="o_statut">Statut</label><select id="o_statut">${STATUTS_PH.map(s => `<option ${s === q.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div><div class="fld"><label for="o_prix">Forfait (€)</label><input id="o_prix" inputmode="decimal" value="${av.prix}"></div></div>
    <label class="phx2"><input type="checkbox" id="o_acompte" ${av.acompte ? 'checked' : ''}> Acompte reçu${q.price ? ` (${euros(parts(q.price).acompte)})` : ''}</label><label class="phx2"><input type="checkbox" id="o_solde" ${av.solde ? 'checked' : ''}> Solde reçu${q.price ? ` (${euros(parts(q.price).solde)})` : ''}</label>
    <div class="fld"><label for="o_facture">Lien du devis ou de la facture</label><input id="o_facture" type="url" placeholder="https://…" value="${esc(av.facture)}"></div>
    <div class="fld"><label for="o_demande">Demande du client</label><textarea id="o_demande" rows="8">${esc(q.description)}</textarea></div>
    <div class="fld"><label for="oQ">Ajouter à la demande</label><select id="oQ"><option value="">Questionnaire ou fiche technique…</option>${Object.entries(QUESTIONNAIRES).map(([k, f]) => `<option value="q:${k}">Questionnaire ${f.label.toLowerCase()}</option>`).join('')}${Object.entries(FICHES).map(([k, f]) => `<option value="f:${k}">Fiche ${f.label.toLowerCase()}</option>`).join('')}</select></div>
    <button class="btn block" id="oOk">Enregistrer</button>`, { page: true });
  $('#oQ', pan).onchange = e => { const [t, k] = e.target.value.split(':'), T = $('#o_demande', pan); if (!k) return; T.value = [T.value.trim(), t === 'q' ? QUESTIONNAIRES[k].text : ficheText(k, !T.value.includes('FICHE TECHNIQUE'))].filter(Boolean).join('\n\n'); e.target.value = ''; T.rows = 16; toast('Ajouté à la fin de la demande'); };
  $('#oOk', pan).onclick = e => {
    const v = {}; for (const k in av) { const i = $('#o_' + k, pan), n = i.type === 'checkbox' ? i.checked : i.value.trim(); if (n !== av[k]) v[k] = n; } // seulement ce qui a changé
    if (v.facture && !/^https?:\/\//i.test(v.facture)) return toast('Le lien doit commencer par https://');
    if (!Object.keys(v).length) return openNote(path);
    garderPh(e.currentTarget, d => majProjet(d, id, v, new Date().toISOString()), () => openNote(path));
  };
}
function clientsSheet() {
  const dessin = () => {
    const P = projetsPh(), n = id => P.filter(p => p.clientId === id && !['Terminé', 'Sans suite'].includes(p.status)).length;
    const S = ext['data.json']?.d.sessions || [], K = suiviMem && caisse(suiviMem, today().slice(0, 4));
    layer('Clients', `${tuilesPh([['Ce mois-ci', duree(S.filter(s => s.d.startsWith(today().slice(0, 7))).reduce((a, s) => a + s.s, 0))], ['Encaissé ' + today().slice(0, 4), K ? euros(K.recu) : '…'], ['À encaisser', K ? euros(K.reste) : '…']])}${relances(P, today()).map(r => { const n = noteDuProjet(r.id); return `<button class="row" ${n ? `data-open="${esc(n)}"` : ''}><span class="m"><span class="t">${esc(r.t)}</span><span class="s">${esc(r.s)}</span></span></button>`; }).join('')}<div class="list">${lesClients().map(c => `<button class="row" data-cli="${esc(c.id)}"><span class="m"><span class="t">${esc(nomClient(c))}</span><span class="s">${[societe(c), n(c.id) ? plural(n(c.id), 'projet') + ' en cours' : 'aucun projet en cours'].filter(Boolean).map(esc).join(' · ')}</span></span></button>`).join('') || '<p class="empty">Aucun client.</p>'}</div><div class="btns"><button class="btn" id="cN">+ Nouveau client</button><a class="btn line" href="${PHANT_URL}#gabarits" target="_blank" rel="noopener">Gabarits de grille</a></div>`, { page: true, re });
    $('#cN', ov).onclick = () => clientSheet();
  }, re = { path: '@clients', ouvre: dessin };
  dessin(); phantFrais(() => { if (cur === re) dessin(); });
}
function openClient(id) {
  const dessin = () => {
    const c = leClient(id); if (!c) return toast('Client introuvable');
    const P = (suiviMem || ext['data.json']?.d)?.projects.filter(p => p.clientId === id) || [], tot = new Map((ext['data.json']?.d.projects || []).map(p => [p.id, p.tot])), I = buildIndex(), N = I.idx.filter(x => P.some(p => p.id === x.fm.suivi)), seuls = P.filter(p => !N.some(x => x.fm.suivi === p.id));
    const act = P.filter(p => !['Terminé', 'Sans suite'].includes(p.status)), tel = String(c.phone || '').replace(/[^\d+]/g, ''), f = P.reduce((a, p) => a + (p.price || 0), 0), co = [['Téléphone', c.phone], ['E-mail', c.email], ['Adresse', c.address], ['Livraison', c.deliveryAddress]].filter(l => l[1]);
    const pan = layer('', `${hudm('Fichier ▸ Client', 'PhantStudio')}<div class="ntitle">${esc(nomClient(c))}</div><div class="nmeta">${societe(c) ? `<span>${esc(societe(c))}</span>` : ''}<span>${act.length ? plural(act.length, 'projet') + ' en cours' : 'aucun projet en cours'}</span></div>
      ${suiviMem ? `<div class="btns phx">${tel ? `<a class="btn" href="tel:${tel}">Appeler</a><a class="btn line" href="sms:${tel}">Message</a>` : '<button class="btn line" data-edc="phone">+ Téléphone</button>'}${c.email ? `<a class="btn line" href="mailto:${esc(encodeURIComponent(c.email).replace(/%40/g, '@'))}">E-mail</a>` : '<button class="btn line" data-edc="email">+ E-mail</button>'}</div>` : '<p class="hint">Coordonnées en cours de lecture (il faut du réseau).</p>'}
      ${tuilesPh([['En cours', plural(act.length, 'projet')], ['Temps passé', duree(P.reduce((a, p) => a + (tot.get(p.id) || 0), 0))], ['Forfaits', !suiviMem ? '…' : f ? euros(f) : 'à fixer']])}
      <h3 class="wkh">Projets<span>${P.length}</span></h3>${N.length ? `<div class="bento">${N.map(x => pjTile(x, I, { own: true, col: sc('PhantStudio') })).join('')}</div>` : ''}${seuls.length ? `<div class="list">${seuls.map(p => `<div class="row"><span class="m"><span class="t">${esc(p.name)}</span><span class="s">${esc(p.status)} · dans le suivi seulement</span></span></div>`).join('')}</div>` : ''}
      <button class="spadd" id="cP">+ Projet pour ${esc(c.firstname || nomClient(c))}</button>
      ${suiviMem ? `<details class="pfold"><summary>Coordonnées</summary>${co.map(([l, v]) => `<p class="phj"><small>${l}</small>${lignes(v)}</p>`).join('') || '<p class="empty">Rien pour l’instant.</p>'}</details><details class="pfold"><summary>Ce que je sais</summary><p>${c.memo ? lignes(c.memo) : 'Comment vous vous êtes connus, ses goûts, ses doutes, ses mots.'}</p></details><div class="btns"><button class="btn line" data-edc="firstname">Modifier la fiche</button></div>` : ''}`, { page: true, re });
    $('#cP', pan).onclick = () => newProject(id);
    $$('[data-edc]', pan).forEach(b => b.onclick = () => clientSheet(id, b.dataset.edc));
  }, re = { path: '@client:' + id, ouvre: dessin };
  dessin(); phantFrais(() => { if (cur === re && !$$('details[open]', ov).length) dessin(); });
}
function clientSheet(id, foc) {
  const c = id ? leClient(id) : {}, f = (k, l, a = '') => `<div class="fld"><label for="c_${k}">${l}</label><input id="c_${k}" value="${esc(c[k] || '')}" autocomplete="off" ${a}></div>`, zone = (k, l) => `<div class="fld"><label for="c_${k}">${l}</label><textarea id="c_${k}" rows="3">${esc(c[k] || '')}</textarea></div>`;
  const pan = layer(id ? 'Modifier la fiche' : 'Nouveau client', `<div class="ph2">${f('firstname', 'Prénom')}${f('lastname', 'Nom')}</div>${f('company', 'Entreprise', 'placeholder="Facultatif"')}${f('phone', 'Téléphone', 'type="tel" placeholder="Facultatif"')}${f('email', 'E-mail', 'type="email" placeholder="Facultatif"')}
    <details class="pfold" ${c.address || c.deliveryAddress || c.memo ? 'open' : ''}><summary>Adresses et mémo</summary>${zone('address', 'Adresse de facturation')}${zone('deliveryAddress', 'Adresse de livraison (si différente)')}${zone('memo', 'Ce que je sais')}</details>
    <div class="btns"><button class="btn" data-ok="">${id ? 'Enregistrer' : 'Créer le client'}</button>${id ? '' : '<button class="btn line" data-ok="1">Créer et ouvrir un projet</button>'}</div>${id ? '' : '<p class="hint">Un prénom ou une entreprise suffit.</p>'}`, { page: true });
  setTimeout(() => $('#c_' + (foc || 'firstname'), pan)?.focus(), 150);
  $$('[data-ok]', pan).forEach(b => b.onclick = async () => {
    const v = {}; for (const k of ['firstname', 'lastname', 'company', 'phone', 'email', 'address', 'deliveryAddress', 'memo']) { const n = $('#c_' + k, pan).value.trim(); if (n !== (c[k] || '')) v[k] = n; }
    if (!['firstname', 'lastname', 'company'].some(k => $('#c_' + k, pan).value.trim())) return toast('Un prénom ou une entreprise suffit, mais il en faut un');
    if (!Object.keys(v).length) return openClient(id);
    $$('[data-ok]', pan).forEach(x => { x.disabled = true; });
    try {
      let nid; await suiviMaj(d => { const n = majClient(d, v, id); if (!n) throw new Error('client introuvable'); nid = n.id; return { t: `client « ${nomClient(n)} » ${id ? 'modifié' : 'ajouté'}` }; });
      toast(id ? 'Fiche enregistrée' : 'Client créé'); b.dataset.ok ? newProject(nid) : openClient(nid);
    } catch (e) { $$('[data-ok]', pan).forEach(x => { x.disabled = false; }); echecSuivi(e); }
  });
}

/* ---------- Parler à Runa (API Claude, appelée depuis cet appareil avec ta clé) ----------
   L'IA voit les titres des notes et les tâches ouvertes ; elle ouvre une note quand elle en a besoin
   et peut seulement créer : une note dans la Boîte, un projet, ou des tâches ajoutées à une note. La conversation reste sur cet appareil. */
// Prix en $ par million de jetons : entrée, sortie, lecture du cache (écriture du cache = 1,25 × entrée)
const AI_MODELS = {
  'claude-haiku-5-5': { n: 'Haiku 5.5 · très économe', i: 0.1, o: 0.5, r: 0.01 },
  'claude-sonnet-5-5': { n: 'Sonnet 5.5 · équilibré', i: 2, o: 10, r: 0.1 },
  'claude-opus-5-5': { n: 'Opus 5.5 · le plus capable', i: 4, o: 20, r: 0.2 },
};
const aiModel = () => AI_MODELS[cfg.aiModel] ? cfg.aiModel : 'claude-haiku-5-5';
const aiCost = (u, m) => { const p = AI_MODELS[m]; return ((u.input_tokens || 0) * p.i + (u.cache_creation_input_tokens || 0) * p.i * 1.25 + (u.cache_read_input_tokens || 0) * p.r + (u.output_tokens || 0) * p.o) / 1e6; };
const cents = d => (d * 100).toLocaleString('fr-FR', { maximumFractionDigits: d * 100 < 0.1 ? 3 : 2 }) + ' ¢';
const AI_TOOLS = [
  { name: 'lire_note', description: 'Lit le texte complet d’une note du Cerveau, à partir de son titre exact (tel qu’il apparaît dans la liste).', input_schema: { type: 'object', properties: { titre: { type: 'string' } }, required: ['titre'], additionalProperties: false } },
  { name: 'chercher', description: 'Cherche un mot ou une expression dans les titres et le texte de toutes les notes. Renvoie les titres trouvés avec un extrait.', input_schema: { type: 'object', properties: { texte: { type: 'string' } }, required: ['texte'], additionalProperties: false } },
  { name: 'creer_projet', description: 'Crée un projet dans 1-Projets, avec son objectif et ses tâches. Seulement quand Adrien le demande ou l’accepte. Une tâche par ligne de la liste, date facultative au format AAAA-MM-JJ.', input_schema: { type: 'object', properties: { titre: { type: 'string' }, domaine: { type: 'string', enum: SPHERES.map(x => x.id) }, objectif: { type: 'string' }, taches: { type: 'array', items: { type: 'object', properties: { texte: { type: 'string' }, date: { type: 'string' } }, required: ['texte'], additionalProperties: false } } }, required: ['titre', 'domaine', 'objectif', 'taches'], additionalProperties: false } },
  { name: 'ajouter_taches', description: 'Ajoute des tâches à la section Tâches d’une note ou d’un projet existant, à partir de son titre exact. Elle ne modifie rien d’autre. Seulement quand Adrien le demande ou l’accepte.', input_schema: { type: 'object', properties: { titre: { type: 'string' }, taches: { type: 'array', items: { type: 'object', properties: { texte: { type: 'string' }, date: { type: 'string' } }, required: ['texte'], additionalProperties: false } } }, required: ['titre', 'taches'], additionalProperties: false } },
  { name: 'ranger_dans_la_boite', description: 'Crée une nouvelle note dans la Boîte de réception d’Adrien (il la triera ensuite). Seulement quand il le demande ou l’accepte. Pour des tâches, écrire une ligne par tâche au format « - [ ] texte 📅 AAAA-MM-JJ » (date facultative).', input_schema: { type: 'object', properties: { titre: { type: 'string' }, texte: { type: 'string', description: 'Contenu Markdown de la note' } }, required: ['titre', 'texte'], additionalProperties: false } },
  { name: 'suivi_lire', description: 'Lit le suivi des projets PhantStudio (clients, projets en cours, étapes, heures). Sans projet : résumé des dossiers en cours. Avec un projet (nom ou début du nom) : détail complet.', input_schema: { type: 'object', properties: { projet: { type: 'string' } }, additionalProperties: false } },
  { name: 'suivi_ecrire', description: 'Écrit dans le suivi PhantStudio, une seule chose à la fois : action « etape » (ajoute une étape, libellé + date facultative AAAA-MM-JJ) ou action « heure » (note des minutes de travail). Seulement quand Adrien le demande ou l’accepte.', input_schema: { type: 'object', properties: { action: { type: 'string', enum: ['etape', 'heure'] }, projet: { type: 'string' }, libelle: { type: 'string' }, minutes: { type: 'number' }, date: { type: 'string' } }, required: ['action', 'projet'], additionalProperties: false } },
];
function aiSystem() {
  const I = buildIndex(), K = k => KIND(k)?.short || k;
  const list = I.idx.filter(x => x.kind !== 'fil').sort((a, b) => a.kind.localeCompare(b.kind) || byTitle(a, b)).map(x => `- ${x.title} (${K(x.kind)}${x.sub ? ' / ' + x.sub : ''}${x.dom ? ', ' + x.dom : ''})`).join('\n');
  const open = I.tasks.filter(t => !t.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9')).slice(0, 80).map(t => `- ${plain(t.text)}${t.due ? ' 📅 ' + t.due : ''} [${t.note.title}]`).join('\n');
  return `${PERSONA}${etatR.humeur ? `\nTon humeur en ce moment : ${humeurNow()} ; au lever : ${etatR.base || etatR.humeur} (${etatR.raison || etatR.pourquoi}). Elle change au fil de la journée, parfois sans raison. Elle se sent dans ta façon de répondre, tu ne l’annonces pas.` : ''}
Tu travailles sur le second cerveau d’Adrien (méthode PARA : Boîte, Projets, Domaines, Ressources, Archives, Journal). Réponds en français, simplement et brièvement, comme dans une discussion. Tutoie Adrien.
Tes fiches de personnalité sont les notes « Runa - essentiel » et « Adrien - qui je suis » : ouvre-les avec lire_note quand le ton ou ses goûts comptent.
Tu as aussi le suivi des dossiers PhantStudio : suivi_lire pour l’état d’un dossier, suivi_ecrire pour ajouter une étape ou noter des heures (rien d’autre, jamais sans son accord ; dis-lui en une ligne ce que tu as écrit). Le suivi reste maître pour les heures et le statut. Tu peux lire ses notes (lire_note, chercher) avant de répondre quand c’est utile. Tu ne peux ni modifier ni supprimer ses notes. Tu peux seulement en créer : une idée dans sa Boîte (ranger_dans_la_boite), un projet avec ses tâches (creer_projet), ou ajouter des tâches à une note existante (ajouter_taches). Fais-le quand il le demande, ou propose-le d’abord s’il n’a rien demandé. Après création, dis ce que tu as fait en une ligne.
Nous sommes le ${frDate(today(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.

Ses notes (titre, dossier, domaine) :
${list || '(aucune)'}

Ses tâches ouvertes (avec la note où elles sont) :
${open || '(aucune)'}`;
}
// Suivi PhantStudio (data.json, même dépôt) : lu et complété avec le jeton de Cerveau, un seul enregistrement ajouté à la fois, jamais le fichier réécrit autrement.
const SUIVI_F = 'data.json';
// fn(d) modifie les données et renvoie { t, see } (ou { err }) ; 2e essai si l'appli Phant a écrit entre-temps (sha périmé)
async function suiviMaj(fn) {
  for (let essai = 0; ; essai++) {
    const { sha, d } = await suiviGet(), r = fn(d); if (!r || r.err || r.fini) return r; // fini : rien à écrire dans le suivi
    d.updatedAt = new Date().toISOString();
    try { const w = await gh('/contents/' + SUIVI_F, { method: 'PUT', body: { message: 'Suivi : ' + r.t, content: btoa(unescape(encodeURIComponent(JSON.stringify(d, null, 2)))), branch: cfg.branch, sha } }); suiviVu(d, w?.content?.sha); return r; }
    catch (e) { if (e.status !== 409 && e.status !== 422 || essai) throw e; }
  }
}
async function suiviGet() { const f = await gh(`/contents/${SUIVI_F}?ref=${encodeURIComponent(cfg.branch)}`); return { sha: f.sha, d: JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\s/g, '')), c => c.charCodeAt(0)))) }; }
function suiviProjet(d, nom) {
  const n = norm(nom || ''), L = (d.projects || []).filter(p => norm(p.name) === n), M = L.length ? L : (d.projects || []).filter(p => norm(p.name).includes(n));
  return M.length === 1 ? { p: M[0] } : { err: M.length ? 'Plusieurs projets : ' + M.map(p => p.name).join(' ; ') : `Aucun projet « ${nom} ».` };
}
async function suiviLire(a) {
  const { d } = await suiviGet(), cl = id => { const c = (d.clients || []).find(x => x.id === id) || {}; return [c.firstname, c.lastname].filter(Boolean).join(' ') || c.company || '?'; };
  const h = id => Math.round((d.sessions || []).filter(s => s.projectId === id).reduce((t, s) => t + (s.durationSeconds || 0), 0) / 36) / 100;
  if (a.projet) {
    const { p, err } = suiviProjet(d, a.projet); if (err) return { t: err, err: true };
    return { t: JSON.stringify({ nom: p.name, client: cl(p.clientId), statut: p.status, echeance: p.deadline, forfait: p.price, brief: p.description, etapes: (p.steps || []).map(x => `${x.done ? '[x]' : '[ ]'} ${x.label}${x.date ? ' ' + x.date : ''}`), heures: h(p.id), journal: (p.journal || []).slice(-5).map(j => `${(j.at || '').slice(0, 10)} ${j.text}`) }).slice(0, 12000), see: `a lu « ${p.name} » dans le suivi` };
  }
  const L = (d.projects || []).filter(p => !['Terminé', 'Sans suite'].includes(p.status)).map(p => { const n = (p.steps || []).find(x => !x.done); return `- ${p.name} (${cl(p.clientId)}) : ${p.status}${p.deadline ? ', échéance ' + p.deadline : ''}${n ? ', prochaine étape « ' + n.label + ' »' : ''}, ${h(p.id)} h${p.fictif ? ' [entraînement]' : ''}`; });
  return { t: L.join('\n') || 'Aucun dossier en cours.', see: 'a lu le suivi Phant' };
}
async function suiviEcrire(a) {
  const iso = /^\d{4}-\d{2}-\d{2}$/, date = String(a.date || '').trim();
  if (date && !iso.test(date)) return { t: 'Date attendue : AAAA-MM-JJ.', err: true };
  const id = pre => pre + Math.random().toString(36).slice(2, 10);
  return suiviMaj(d => {
    const { p, err } = suiviProjet(d, a.projet); if (err) return { t: err, err: true };
    if (a.action === 'etape') {
      const label = String(a.libelle || '').replace(/\s+/g, ' ').trim().slice(0, 90); if (!label) return { t: 'Libellé manquant.', err: true };
      const n = noteDuProjet(p.id); // projet relié : la tâche va dans la note, l'automate en fait une étape
      if (n) { appendTo(n, { text: `- [ ] ${label}`, task: true, due: date }); render(); return { t: `Tâche ajoutée à la note de « ${p.name} » : ${label}`, see: `a ajouté « ${label} » à « ${p.name} »`, path: n, fini: true }; }
      (p.steps = p.steps || []).push({ id: id('st_'), label, date, done: false }); return { t: `Étape ajoutée à « ${p.name} » : ${label}`, see: `a ajouté l’étape « ${label} » à « ${p.name} » (suivi)` };
    }
    if (a.action === 'heure') {
      const min = Number(a.minutes); if (!(min > 0 && min <= 1440)) return { t: 'Minutes invalides (1 à 1440).', err: true };
      (d.sessions = d.sessions || []).push({ id: id('s_'), projectId: p.id, stepId: '', date: date || today(), durationSeconds: Math.round(min * 60), category: 'Production', notes: '' }); return { t: `${min} min ajoutées à « ${p.name} »`, see: `a noté ${min} min sur « ${p.name} » (suivi)` };
    }
    return { t: 'Action inconnue.', err: true };
  });
}
async function aiTool(name, a) {
  if (name === 'suivi_lire') return suiviLire(a).catch(e => ({ t: 'Suivi illisible : ' + e.message, err: true }));
  if (name === 'suivi_ecrire') return suiviEcrire(a).catch(e => ({ t: 'Écriture refusée : ' + e.message, err: true }));
  if (name === 'lire_note') {
    const p = findByTitle(String(a.titre || '').replace(/^\[\[|\]\]$/g, ''));
    if (!p) return { t: `Aucune note ne s’appelle « ${a.titre} ».`, err: true };
    const tx = notes[p].text, MAX = 15000; // shortcut: une note plus longue est coupée pour limiter le coût
    return { t: tx.length > MAX ? tx.slice(0, MAX) + `\n[… note coupée : ${tx.length - MAX} caractères de plus]` : tx, see: `a lu « ${titleOf(p)} »` };
  }
  if (name === 'chercher') {
    const L = hits(String(a.texte || '')).slice(0, 15);
    return { t: L.length ? L.map(x => `- ${x.title} : ${excerpt(x)}`).join('\n') : 'Rien trouvé.', see: `a cherché « ${a.texte} »` };
  }
  if (name === 'creer_projet') {
    const L = (a.taches || []).map(t => String(t.texte || '').trim() && `- [ ] ${String(t.texte).trim()}${/^\d{4}-\d{2}-\d{2}$/.test(t.date || '') ? ' 📅 ' + t.date : ''}`).filter(Boolean);
    const dom = SPHERES.some(x => x.id === a.domaine) ? a.domaine : undefined;
    const p = createNote(uniquePath(dirOf('projet'), a.titre || 'Nouveau projet'), build({ type: 'projet', domaine: dom, statut: 'actif', cree: today() }, `## Objectif\n${String(a.objectif || '').trim()}\n\n## Tâches\n${L.join('\n')}\n\n## Notes\n`));
    render(); return { t: `Projet « ${titleOf(p)} » créé avec ${L.length} tâche${L.length > 1 ? 's' : ''}.`, see: `a créé le projet « ${titleOf(p)} »`, path: p };
  }
  if (name === 'ajouter_taches') {
    const p = findByTitle(String(a.titre || '').replace(/^\[\[|\]\]$/g, ''));
    if (!p) return { t: `Aucune note ne s’appelle « ${a.titre} ».`, err: true };
    const L = (a.taches || []).map(t => String(t.texte || '').trim() && `- [ ] ${String(t.texte).trim()}${/^\d{4}-\d{2}-\d{2}$/.test(t.date || '') ? ' 📅 ' + t.date : ''}`).filter(Boolean);
    if (!L.length) return { t: 'Aucune tâche à ajouter.', err: true };
    appendTo(p, { text: L.join('\n'), task: true });
    render(); return { t: `${L.length} tâche${L.length > 1 ? 's' : ''} ajoutée${L.length > 1 ? 's' : ''} à « ${titleOf(p)} ».`, see: `a ajouté ${L.length} tâche${L.length > 1 ? 's' : ''} à « ${titleOf(p)} »`, path: p };
  }
  if (name === 'ranger_dans_la_boite') {
    const p = createNote(uniquePath(dirOf('boite'), a.titre || firstLine(a.texte) || 'Note de Runa'), build({ cree: today(), source: 'IA' }, String(a.texte || '').trim() + '\n'));
    render(); return { t: `Note « ${titleOf(p)} » rangée dans la Boîte.`, see: `a rangé « ${titleOf(p)} » dans la Boîte`, path: p };
  }
  return { t: 'Outil inconnu.', err: true };
}
async function aiCall(conv) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': cfg.aiKey, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify({ model: conv.model, max_tokens: 8000, output_config: { effort: 'low' }, cache_control: { type: 'ephemeral' }, system: conv.sys, tools: AI_TOOLS, messages: conv.msgs }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(r.status === 401 ? 'clé API refusée : vérifie-la dans les réglages' : r.status === 429 || r.status === 529 ? 'Claude est surchargé, réessaie dans un instant' : r.status === 400 && /credit/i.test(j.error?.message || '') ? 'crédit épuisé sur ton compte Anthropic' : (j.error?.message || 'erreur ' + r.status));
  return j;
}
// Boucle avec les outils ; renvoie le texte final. log(e) reçoit chaque étape à afficher.
async function aiRun(conv, log = () => { }) {
  const out = [];
  for (let round = 0; round < 8; round++) {
    const j = await aiCall(conv);
    conv.cost += aiCost(j.usage || {}, conv.model);
    conv.msgs.push({ role: 'assistant', content: j.content }); // renvoyé tel quel (réflexion comprise) au tour suivant
    const txt = j.content.filter(b => b.type === 'text').map(b => b.text).join('\n\n').trim();
    if (j.stop_reason === 'refusal') { const t = txt || 'Je ne peux pas répondre à cette demande.'; out.push(t); log({ who: 'ai', t }); return out.join('\n\n'); }
    const uses = j.content.filter(b => b.type === 'tool_use');
    if (txt) { const t = txt + (j.stop_reason === 'max_tokens' ? '\n\n*(réponse coupée)*' : ''); out.push(t); log({ who: 'ai', t }); }
    if (!uses.length) return out.join('\n\n');
    const res = []; for (const u of uses) { const r = await aiTool(u.name, u.input || {}); if (r.see) log({ who: 'tool', t: r.see, path: r.path }); res.push({ type: 'tool_result', tool_use_id: u.id, content: r.t, ...(r.err ? { is_error: true } : {}) }); } // un outil à la fois : deux écritures du suivi en parallèle se marcheraient dessus
    conv.msgs.push({ role: 'user', content: res });
  }
  conv.msgs.push({ role: 'assistant', content: [{ type: 'text', text: '(arrêt : trop d’étapes)' }] }); // garde l'historique valide
  return out.join('\n\n');
}
let chatBusy = false;
function chat(pre = '', about = '') {
  if (!cfg.aiKey) { toast('Saisis d’abord ta clé API Claude'); return settings('ai'); }
  let conv = read('chat', null);
  const fresh = () => ({ model: aiModel(), sys: aiSystem(), msgs: [], cost: 0, log: [], at: now() });
  if (!conv || conv.model !== aiModel() || now() - (conv.at || 0) > 6 * 36e5 || (about && conv.about !== about)) conv = fresh();
  if (about && !conv.msgs.length) { conv.about = about; conv.log = [{ who: 'tool', t: `discussion sur « ${titleOf(about)} »`, path: about }]; } // un autre modèle = nouvelle discussion (la réflexion d’un modèle n’est pas relue par un autre)
  const save = () => write('chat', conv);
  const bubble = (who, html) => `<div class="msg ${who === 'ai' ? 'ai' : 'me'}"><div class="mh">${who === 'ai' ? '◆ Runa' : 'Moi'}</div><div class="doc">${html}</div></div>`;
  const draw = () => {
    const M = $('#chM', pan); if (!M) return;
    M.innerHTML = (conv.log.map(e => e.who === 'tool' ? `<p class="hint chtool">◆ ${esc(e.t)}${e.path ? ` · <a href="#" data-open="${esc(e.path)}">ouvrir</a>` : ''}</p>` : bubble(e.who, e.who === 'ai' ? md(e.t) : esc(e.t).replace(/\n/g, '<br>'))).join('') || '<p class="empty">Pose une question sur tes notes, tes projets, ta semaine…</p>')
      + (chatBusy ? '<p class="hint chtool">◆ Runa réfléchit…</p>' : '') + (conv.log.length ? '' : rsay('Je t’écoute. Une question, une idée, un truc à débloquer ? Dis-moi tout, je ne mords pas. Enfin, pas trop.', 'chat'));
    hydrate(M);
    $('#chC', pan).textContent = conv.log.length ? `${AI_MODELS[conv.model].n.split(' ·')[0]} · cette discussion : ${cents(conv.cost)}` : AI_MODELS[conv.model].n;
    const pb = $('.ov .pb'); if (pb) pb.scrollTop = pb.scrollHeight;
  };
  const pan = layer('Parler à Runa', `
    <div class="msgs" id="chM"></div>
    <div class="composer"><textarea class="big" id="chT" rows="3" placeholder="Dis-moi tout…" style="min-height:80px;font-size:17px">${esc(pre)}</textarea>
      <div class="btns"><button class="btn line" id="chN">Nouvelle discussion</button><button class="btn" id="chOk">Envoyer</button></div>
      <p class="hint" id="chC" style="text-align:center;margin-top:8px"></p></div>`, { page: true });
  draw();
  const ta = $('#chT', pan); setTimeout(() => ta.focus(), 150);
  ta.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('#chOk', pan).click(); };
  $('#chN', pan).onclick = () => { if (chatBusy) return; conv = fresh(); save(); draw(); ta.focus(); };
  $('#chOk', pan).onclick = async () => {
    const q = ta.value.trim(); if (!q || chatBusy) return;
    if (!navigator.onLine) return toast('Pas de réseau');
    ta.value = ''; chatBusy = true; $('#chOk', pan).disabled = true;
    const keep = conv.msgs.length, keepLog = conv.log.length; conv.at = now();
    const ctx = conv.about && !conv.msgs.length && notes[conv.about] ? `À propos de ma note « ${titleOf(conv.about)} » :\n\n${notes[conv.about].text.slice(0, 15000)}\n\n---\n` : '';
    conv.msgs.push({ role: 'user', content: ctx + q }); conv.log.push({ who: 'me', t: q }); draw();
    try {
      await aiRun(conv, e => { conv.log.push(e); save(); draw(); });
    } catch (e) {
      conv.msgs.length = keep; conv.log.length = keepLog; conv.log.push({ who: 'tool', t: '✗ ' + e.message }); ta.value = q;
    }
    chatBusy = false; save(); draw(); const b = $('#chOk', pan); if (b) b.disabled = false;
  };
}
// « ◆ Analyser » sur un rendez-vous de l'agenda : ouvre la discussion avec le rendez-vous (titre déchiffré sur cet appareil)
function analyseEvent(id) {
  const e = calEvents().find(x => x.id === id), t = calPlain[id]; if (!e || !t) return;
  chat(`Aide-moi à préparer ce rendez-vous : « ${t} », ${frDate(e.s.slice(0, 10), { weekday: 'long', day: 'numeric', month: 'long' })}${e.ad ? '' : ' à ' + e.s.slice(11, 16).replace(':', 'h')}.`);
}

/* ---------- Réglages ---------- */
/* ---------- Notifications : abonnement de cet appareil (Web Push), envoyées par l'automate GitHub ---------- */
async function enablePush(msg) {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('non prises en charge par ce navigateur');
    if (await Notification.requestPermission() !== 'granted') throw new Error('autorisation refusée');
    const reg = await navigator.serviceWorker.ready;
    let cur = { subs: [], sent: {} }, sha;
    try { const r = await gh('/contents/JSON_PUSH.json?ref=' + encodeURIComponent(cfg.branch)); sha = r.sha; cur = JSON.parse(b64d(r.content)); } catch (e) { if (e.status !== 404) throw e; }
    if (!cur.vapidPublic) throw new Error('crée d’abord la clé (étape 1)');
    const key = Uint8Array.from(atob(cur.vapidPublic.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    let sub = await reg.pushManager.getSubscription();
    if (sub && btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey || []))) !== btoa(String.fromCharCode(...key))) { await sub.unsubscribe(); sub = null; }
    sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    const j = sub.toJSON(), dev = /Android/i.test(navigator.userAgent) ? 'Téléphone' : /Windows/i.test(navigator.userAgent) ? 'PC' : 'Appareil';
    cur.subs = (cur.subs || []).filter(x => x.endpoint !== j.endpoint).concat([{ endpoint: j.endpoint, keys: j.keys, device: dev, at: new Date().toISOString() }]);
    await gh('/contents/JSON_PUSH.json', { method: 'PUT', body: { message: 'Cerveau : notifications activées (' + dev + ')', content: btoa(unescape(encodeURIComponent(JSON.stringify(cur, null, 1)))), branch: cfg.branch, ...(sha ? { sha } : {}) } });
    UI.push = true; saveUI(); msg('✓ Notifications activées sur cet appareil'); schedule(300);
  } catch (e) { msg('✗ ' + e.message); }
}

// Étape 1 (une seule fois) : la paire de clés des notifications est créée ICI, sur ton appareil.
// La clé publique va dans JSON_PUSH.json ; la clé privée ne s'affiche qu'à toi, à coller dans le secret GitHub VAPID_PRIVATE.
async function makePushKeys(box) {
  const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey)), jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
  const pub = btoa(String.fromCharCode(...raw)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  let cur = { subs: [], sent: {} }, sha;
  try { const r = await gh('/contents/JSON_PUSH.json?ref=' + encodeURIComponent(cfg.branch)); sha = r.sha; cur = JSON.parse(b64d(r.content)); } catch (e) { if (e.status !== 404) throw e; }
  if (cur.vapidPublic && !confirm('Une clé existe déjà. En créer une nouvelle oblige à réactiver chaque appareil. Continuer ?')) return;
  cur.vapidPublic = pub; cur.subs = [];
  await gh('/contents/JSON_PUSH.json', { method: 'PUT', body: { message: 'Cerveau : clé des notifications', content: btoa(unescape(encodeURIComponent(JSON.stringify(cur, null, 1)))), branch: cfg.branch, ...(sha ? { sha } : {}) } });
  box.innerHTML = `<div class="keybox"><span class="sub">Clé privée · à coller dans GitHub, nom <code>VAPID_PRIVATE</code></span><code id="vk">${esc(jwk.d)}</code><div class="btns"><button type="button" class="btn sm" id="vkc">Copier</button><a class="btn sm line" href="https://github.com/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/settings/secrets/actions/new" target="_blank" rel="noopener">Ouvrir les secrets GitHub</a></div><p class="hint">Elle n'est enregistrée nulle part ailleurs : si tu fermes sans la coller, recrée-la.</p></div>`;
  $('#vkc', box).onclick = () => navigator.clipboard?.writeText(jwk.d).then(() => toast('Clé copiée'));
}

/* ==========================================================
   Connexion simplifiée : identifiant + mot de passe
   GitHub n'accepte plus le mot de passe GitHub pour les applis : on chiffre donc le jeton
   (et la clé de l'agenda) avec TON identifiant + mot de passe, dans un lien de connexion.
   Le lien ne contient que du chiffré (après #, jamais envoyé à un serveur). Nouvel appareil :
   ouvrir le lien → identifiant + mot de passe → connecté à Cerveau seulement.
   ========================================================== */
const ITER = 600000;
const u64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const d64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function loginKey(id, pw, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(id.trim().toLowerCase() + '|' + pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const APP_REPO = 'AdrienFeuilloy/cerveau-app', ACCES = 'acces.json';
async function makeLoginBlob(id, pw, withCal) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = { o: cfg.owner, r: cfg.repo, b: cfg.branch, d: cfg.root, k: cfg.token, ...(withCal && cfg.calKey ? { c: cfg.calKey } : {}) };
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await loginKey(id, pw, salt), new TextEncoder().encode(JSON.stringify(data))));
  const all = new Uint8Array(28 + ct.length); all.set(salt); all.set(iv, 16); all.set(ct, 28);
  return u64(all);
}
async function fetchAcces() {
  try { const r = await fetch(`./${ACCES}?t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) return null; const j = await r.json(); return /^[\w-]{40,}$/.test(j.data || '') ? j.data : null; } catch { return null; }
}
/* Publie le chiffré dans le dépôt de l'appli (public) : le jeton doit avoir accès en écriture à ce dépôt. */
async function publishAcces(blob) {
  const url = `https://api.github.com/repos/${APP_REPO}/contents/${ACCES}`, H = { Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  let sha; const g = await fetch(url, { headers: H, cache: 'no-store' }); if (g.ok) sha = (await g.json()).sha;
  const body = { message: 'Accès chiffré', content: btoa(JSON.stringify({ v: 1, data: blob }) + '\n'), ...(sha ? { sha } : {}) };
  const r = await fetch(url, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; throw e; }
}
async function makeLoginLink(id, pw, withCal) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = { o: cfg.owner, r: cfg.repo, b: cfg.branch, d: cfg.root, k: cfg.token, ...(withCal && cfg.calKey ? { c: cfg.calKey } : {}) };
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await loginKey(id, pw, salt), new TextEncoder().encode(JSON.stringify(data))));
  const all = new Uint8Array(28 + ct.length); all.set(salt); all.set(iv, 16); all.set(ct, 28);
  return `${location.origin}${location.pathname}#connexion=${u64(all)}`;
}
async function openLogin(blob) {
  const pan = layer('Connexion', `${hudm('Accès ▸ dépôt privé', '<span class="blink">● Verrouillé</span>')}
    <p class="lead" style="margin-top:8px">Ton identifiant et ton mot de passe <em>Cerveau</em> pour ouvrir tes notes sur cet appareil.</p>
    <div class="fld"><label for="lgI">Identifiant</label><input id="lgI" autocomplete="username" autocapitalize="off"></div>
    <div class="fld"><label for="lgP">Mot de passe</label><input id="lgP" type="password" autocomplete="current-password"></div>
    <div class="btns"><button class="btn" id="lgOk">Se connecter</button></div><p class="hint" id="lgM"></p>`);
  setTimeout(() => $('#lgI', pan).focus(), 150);
  $('#lgP', pan).onkeydown = e => { if (e.key === 'Enter') $('#lgOk', pan).click(); };
  $('#lgOk', pan).onclick = async () => {
    const m = $('#lgM', pan), btn = $('#lgOk', pan); btn.disabled = true; m.textContent = 'Déchiffrement…';
    try {
      const all = d64(blob), key = await loginKey($('#lgI', pan).value, $('#lgP', pan).value, all.slice(0, 16));
      const d = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(16, 28) }, key, all.slice(28))));
      const changed = d.o !== cfg.owner || d.r !== cfg.repo || (d.d || '') !== cfg.root;
      Object.assign(cfg, { owner: d.o, repo: d.r, branch: d.b || 'main', root: d.d || '', token: d.k, ...(d.c ? { calKey: d.c } : {}), acces: blob }); saveCfg(); freshLogin = true;
      if (changed) { notes = {}; Object.assign(meta, { head: null, tree: null, treeSha: null, last: 0, deleted: {}, seeded: false }); persist(); }
      const g = read('gardees'); if (g) { Object.assign(notes, g); localStorage.removeItem(P + 'gardees'); persist(); }
      if (location.hash) history.replaceState(history.state, '', location.pathname); vibrate(); toast('Connecté ✓');
      closeLayer(() => { render(); sync(); });
    } catch { m.textContent = '✗ Identifiant ou mot de passe incorrect'; btn.disabled = false; }
  };
}
function loginSetupSheet(all) {
  if (!cfg.token) return toast('Relie d’abord ton dépôt dans les réglages');
  const pan = layer(all ? 'Déconnecter les autres appareils' : 'Activer le login', `${all ? '<p class="lead" style="margin-top:0">Tous les autres appareils seront déconnectés et effacés. Cet appareil reste connecté. Retape ton identifiant et ton mot de passe (ou choisis-en de nouveaux).</p>' : ''}<p class="hint" style="margin-top:0">Choisis un identifiant et un mot de passe <b>propres à Cerveau</b> (pas ceux de GitHub). Sur un nouvel appareil, il suffira d’ouvrir Cerveau et de les saisir.</p>
    <div class="fld"><label for="laI">Identifiant</label><input id="laI" autocomplete="username" autocapitalize="off" placeholder="ex. adrien"></div>
    <div class="fld"><label for="laP">Mot de passe (12 caractères ou plus)</label><input id="laP" type="password" autocomplete="new-password"></div>
    <div class="fld"><label for="laP2">Confirmer le mot de passe</label><input id="laP2" type="password" autocomplete="new-password"></div>
    <label class="askchk" style="color:var(--ink2)"><input type="checkbox" id="laC" ${cfg.calKey ? 'checked' : 'disabled'}> Inclure la clé de l’agenda</label>
    <p class="hint">Seule une version chiffrée de ton accès est publiée avec l’appli. Un mot de passe long (une petite phrase, par exemple) la rend impossible à casser.</p>
    <div class="btns"><button class="btn" id="laOk">Activer</button></div><p class="hint" id="laM"></p>`);
  $('#laOk', pan).onclick = async () => {
    const id = $('#laI', pan).value.trim(), pw = $('#laP', pan).value, m = $('#laM', pan), btn = $('#laOk', pan);
    if (!id) return toast('Choisis un identifiant');
    if (pw.length < 12) return toast('Mot de passe trop court (12 caractères minimum)');
    if (pw !== $('#laP2', pan).value) return toast('Les deux mots de passe ne correspondent pas');
    btn.disabled = true; m.textContent = 'Chiffrement…';
    try {
      const blob = await makeLoginBlob(id, pw, $('#laC', pan).checked);
      await publishAcces(blob); cfg.acces = blob; saveCfg();
      vibrate(); toast('Login activé ✓');
      m.innerHTML = '✓ Activé. Les autres appareils seront déconnectés à leur prochaine ouverture (d’ici une minute). Pour les reconnecter, ouvre <b>adrienfeuilloy.github.io/cerveau</b> et saisis ces identifiant et mot de passe.';
    } catch (e) {
      btn.disabled = false;
      m.innerHTML = e.status === 403 || e.status === 404
        ? `✗ Ton jeton n’a pas accès au dépôt <b>cerveau</b>. Ajoute-le à ton jeton (<a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener">jetons GitHub</a> → ton jeton → Repository access : ajouter <b>cerveau</b>, Contents : lecture et écriture), puis réessaie.`
        : '✗ Échec de la publication (' + esc(e.message) + '). Réessaie.';
    }
  };
}
async function startLogin() {
  const blob = await fetchAcces();
  if (blob) openLogin(blob); else settings();
}
function loginLinkSheet() {
  if (!cfg.token) return toast('Relie d’abord ton dépôt dans les réglages');
  const pan = layer('Lien de connexion', `<p class="hint" style="margin-top:0">Choisis un identifiant et un mot de passe <b>propres à Cerveau</b> (pas ceux de GitHub). Ils chiffrent ton accès dans un lien : sur un nouvel appareil, ouvre le lien puis saisis-les.</p>
    <div class="fld"><label for="llI">Identifiant</label><input id="llI" autocomplete="username" autocapitalize="off" placeholder="ex. adrien"></div>
    <div class="fld"><label for="llP">Mot de passe (12 caractères ou plus)</label><input id="llP" type="password" autocomplete="new-password"></div>
    <div class="fld"><label for="llP2">Confirmer le mot de passe</label><input id="llP2" type="password" autocomplete="new-password"></div>
    <label class="askchk" style="color:var(--ink2)"><input type="checkbox" id="llC" ${cfg.calKey ? 'checked' : 'disabled'}> Inclure la clé de l’agenda</label>
    <div class="btns"><button class="btn" id="llOk">Créer le lien</button></div><div id="llOut"></div>`);
  $('#llOk', pan).onclick = async () => {
    const id = $('#llI', pan).value.trim(), pw = $('#llP', pan).value, out = $('#llOut', pan);
    if (!id) return toast('Choisis un identifiant');
    if (pw.length < 12) return toast('Mot de passe trop court (12 caractères minimum)');
    if (pw !== $('#llP2', pan).value) return toast('Les deux mots de passe ne correspondent pas');
    $('#llOk', pan).disabled = true; out.innerHTML = '<div class="spin"></div>';
    const link = await makeLoginLink(id, pw, $('#llC', pan).checked);
    out.innerHTML = `<div class="keybox" style="margin-top:12px"><span class="sub">Ton lien de connexion</span><code>${esc(link.slice(0, 70))}…</code>
      <div class="btns"><button type="button" class="btn sm" id="llCp">Copier</button>${navigator.share ? '<button type="button" class="btn sm line" id="llSh">Partager</button>' : ''}</div>
      <p class="hint">Garde-le dans un endroit sûr (gestionnaire de mots de passe, ou envoie-le toi-même par message). Sans ton identifiant et ton mot de passe, il est illisible.</p></div>`;
    $('#llCp', pan).onclick = () => navigator.clipboard?.writeText(link).then(() => toast('Lien copié'));
    if ($('#llSh', pan)) $('#llSh', pan).onclick = () => navigator.share({ title: 'Connexion Cerveau', url: link }).catch(() => { });
    $('#llOk', pan).disabled = false;
  };
}

function settings(focus) {
  const f = (id, l, v, at = '') => `<div class="fld"><label for="${id}">${l}</label><input id="${id}" value="${esc(v)}" ${at}></div>`;
  const pan = layer('Réglages', `
    <span class="sub">Apparence</span>
    ${f('sP', 'Ton prénom (accueil, reste sur cet appareil)', cfg.prenom || '', 'autocomplete="given-name"')}
    <div class="chips" id="sTh">${[['auto', 'Comme le téléphone'], ['light', 'Clair'], ['dark', 'Sombre']].map(([k, l]) => `<button type="button" class="chip ${cfg.theme === k ? 'on' : ''}" data-v="${k}">${l}</button>`).join('')}</div>
    <details class="sdet" open><summary>Connexion</summary>
    <span class="sub" style="margin-top:6px">Dépôt GitHub privé des notes</span>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${f('sO', 'Propriétaire', cfg.owner, 'autocapitalize="off"')}${f('sR', 'Dépôt', cfg.repo, 'autocapitalize="off"')}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${f('sB', 'Branche', cfg.branch, 'autocapitalize="off"')}${f('sD', 'Dossier (facultatif)', cfg.root, 'autocapitalize="off" placeholder="racine"')}</div>
    ${f('sK', 'Jeton (Contents : lecture et écriture)', cfg.token, 'type="password" autocomplete="off"')}
    <span class="sub" style="margin-top:6px">Connexion sur un autre appareil</span>
    <p class="hint" style="margin-top:0">Plus besoin de recopier le jeton : un identifiant et un mot de passe suffisent.</p>
    <div class="btns" style="margin:-2px 0 14px"><button type="button" class="btn line" data-act="loginsetup">Activer le login</button><button type="button" class="btn sm line" data-act="loginlink">ou un lien</button></div>
    </details><details class="sdet"><summary>Agenda Google</summary>
    ${f('sC', 'Clé de l’agenda (reste sur cet appareil)', cfg.calKey || '', 'type="password" autocomplete="off" placeholder="la même que CAL_KEY dans GitHub"')}
    <button type="button" class="btn sm line" data-act="calguide" style="margin:-6px 0 12px">Comment relier mon agenda ?</button>
    </details><details class="sdet"><summary>Runa : clé API (facultative)</summary>
    ${f('sA', 'Clé API Claude (reste sur cet appareil)', cfg.aiKey || '', 'type="password" autocomplete="off" placeholder="sk-ant-…"')}
    <div class="fld"><label for="sAM">Modèle</label><select id="sAM">${Object.entries(AI_MODELS).map(([k, m]) => `<option value="${k}" ${aiModel() === k ? 'selected' : ''}>${m.n}</option>`).join('')}</select></div>
    <p class="hint" style="margin:-6px 0 14px">Clé à créer sur console.anthropic.com → API Keys. Fixe-y un plafond de dépense mensuel.</p>
    </details><details class="sdet"><summary>Fond de l’accueil</summary>
    <p class="hint" style="margin-top:0">Une image derrière les tuiles d’Aujourd’hui. La forêt est dessinée par l’appli ; ta photo reste sur cet appareil, jamais envoyée nulle part.</p>
    <div class="chips" id="sFd">${[['', 'Aucun'], ['givre', 'Forêt givrée'], ['photo', 'Ma photo']].map(([v, l]) => `<button type="button" class="chip ${(UI.fond ?? 'givre') === v ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="fld" style="margin-top:10px"><label for="sFp">Ma photo (un fichier de ce téléphone)</label><input type="file" id="sFp" accept="image/*"></div>
    <p class="hint" id="sFpm" style="margin:-6px 0 14px">${fondPhoto ? '✓ Photo gardée sur cet appareil.' : 'Aucune photo choisie.'}</p>
    </details><details class="sdet"><summary>Musique et voix de Runa</summary>
    ${f('sM', 'Lien ouvert par ♪ Musique (reste sur cet appareil)', cfg.musique || '', 'type="url" autocapitalize="off" placeholder="https://…"')}
    <p class="hint" style="margin:-6px 0 8px">Une playlist ou une recherche de ton appli de musique (Spotify, Deezer, YouTube Music…) : copie son lien de partage.</p>
    <label class="hint" style="display:flex;gap:8px;align-items:center;margin:0 0 14px"><input type="checkbox" id="sV" ${cfg.voix !== false ? 'checked' : ''}> Runa m’accueille à voix haute (musique en fond le matin et le soir)</label>
    <label class="hint" style="display:flex;gap:8px;align-items:center;margin:0 0 14px"><input type="checkbox" id="sCq" ${cfg.casque ? 'checked' : ''}> Je suis au casque ou en Bluetooth (elle ose plus)</label>
    <div class="fld"><label for="sF">Ma musique d’accueil (un fichier de ce téléphone)</label><input type="file" id="sF" accept="audio/*,.m4a,.mp3,.ogg,.wav"></div>
    <p class="hint" id="sFm" style="margin:-6px 0 8px">${localStorage.getItem(MUS) ? '✓ ' + esc(localStorage.getItem(MUS)) + ' · gardée sur cet appareil' : 'Aucun fichier. Il reste sur cet appareil, jamais envoyé nulle part.'}</p>
    <button type="button" class="btn sm line" id="sFx" style="margin:0 0 14px">Retirer la musique</button> <button type="button" class="btn sm line" data-act="accueil">♪ Écouter mon accueil</button>
    </details><details class="sdet"><summary>Session de travail</summary>
    ${f('sW', 'Lien ouvert par 🛠️ en bas de page (reste sur cet appareil)', cfg.work || '', 'type="url" autocapitalize="off" placeholder="https://…"')}
    </details><details class="sdet"><summary>Notifications</summary>
    <p class="hint" style="margin-top:0">Résumé du matin vers 7 h 45, même appli fermée. L’automate passe 4 fois par jour : un rappel ⏰ arrive au passage qui précède son heure, ou au suivant si tu l’as noté trop tard.</p>
    <div class="btns" style="margin:-2px 0 6px"><button type="button" class="btn line" id="sKeys">1 · Créer la clé (une fois)</button><button type="button" class="btn line" id="sPush">${UI.push ? '✓ 2 · Activées · réactiver' : '2 · Activer sur cet appareil'}</button></div><div id="sKeyBox" style="margin-bottom:14px"></div>
    </details>
    <p class="hint" id="sMsg">Le jeton reste sur cet appareil. Tes notes sont de simples fichiers Markdown : tu peux aussi les ouvrir sur GitHub ou dans Obsidian.</p>
    <div class="btns"><button class="btn line" id="sTest">Tester</button><button class="btn" id="sOk">Enregistrer</button></div>
    <details class="sdet"><summary>Avancé</summary>
    <div class="btns" style="margin-top:4px"><button class="btn line" id="sReload">Tout recharger depuis GitHub</button><button class="btn bad" id="sOut">Se déconnecter de cet appareil</button><button type="button" class="btn bad line" data-act="logoutall">Déconnecter tous les autres appareils</button></div></details>`);
  const getTh = chipGroup(pan, 'sTh');
  chipGroup(pan, 'sFd', v => { if (v === 'photo' && !fondPhoto) toast('Choisis d’abord une photo'); UI.fond = v; saveUI(); majFond(); });
  $('#sFp', pan).onchange = async ev => { const f = ev.target.files[0]; if (!f) return; try { await choisirFond(f); $$('#sFd [data-v]', pan).forEach(b => b.classList.toggle('on', b.dataset.v === 'photo')); $('#sFpm', pan).textContent = '✓ Photo gardée sur cet appareil.'; toast('Photo en fond : ferme les réglages pour la voir'); } catch (e) { $('#sFpm', pan).textContent = '✗ Impossible de garder cette photo : ' + e.message; } };
  $('#sF', pan).onchange = async ev => { const f = ev.target.files[0]; if (!f) return; try { await choisirPiste(f); $('#sFm', pan).textContent = '✓ ' + f.name + ' · gardée sur cet appareil'; } catch (e) { $('#sFm', pan).textContent = '✗ Impossible de garder ce fichier : ' + e.message; } };
  $('#sFx', pan).onclick = async () => { try { await retirerPiste(); $('#sFm', pan).textContent = 'Musique retirée.'; } catch (e) { toast('✗ ' + e.message); } };
  $('#sPush', pan).onclick = () => enablePush(t => { $('#sMsg', pan).textContent = t; toast(t); });
  $('#sKeys', pan).onclick = () => makePushKeys($('#sKeyBox', pan)).catch(e => toast('✗ ' + e.message));
  if (focus === 'work') setTimeout(() => { $('#sW', pan).closest('details').open = true; $('#sW', pan).scrollIntoView({ block: 'center' }); $('#sW', pan).focus(); }, 200);
  if (focus === 'musique') setTimeout(() => { $('#sM', pan).closest('details').open = true; $('#sM', pan).scrollIntoView({ block: 'center' }); $('#sM', pan).focus(); }, 200);
  if (focus === 'ai') setTimeout(() => { $('#sA', pan).closest('details').open = true; $('#sA', pan).scrollIntoView({ block: 'center' }); $('#sA', pan).focus(); }, 200);
  if (focus === 'cal') setTimeout(() => { $('#sC', pan).closest('details').open = true; $('#sC', pan).scrollIntoView({ block: 'center' }); $('#sC', pan).focus(); }, 200);
  const val = id => $('#' + id, pan).value.trim();
  const collect = () => {
    const changedRepo = val('sO') !== cfg.owner || val('sR') !== cfg.repo || (val('sB') || 'main') !== cfg.branch || val('sD') !== cfg.root;
    if (val('sC') !== (cfg.calKey || '')) calPlain = {};
    Object.assign(cfg, { owner: val('sO'), repo: val('sR'), branch: val('sB') || 'main', root: val('sD').replace(/^\/+|\/+$/g, ''), token: val('sK'), calKey: val('sC'), aiKey: val('sA'), aiModel: $('#sAM', pan).value, work: val('sW'), musique: val('sM'), casque: $('#sCq', pan).checked, voix: $('#sV', pan).checked, prenom: val('sP'), theme: getTh() || 'auto' });
    saveCfg(); applyTheme();
    if (changedRepo) { notes = {}; Object.assign(meta, { head: null, tree: null, treeSha: null, last: 0, deleted: {}, seeded: false }); persist(); }
  };
  $('#sTest', pan).onclick = async () => {
    const m = $('#sMsg', pan), keep = { ...cfg };
    Object.assign(cfg, { owner: val('sO'), repo: val('sR'), token: val('sK') });
    m.textContent = 'Test…';
    try { const j = await gh(''); m.textContent = `✓ ${j.full_name}${j.private ? ' (privé)' : ' — attention : dépôt PUBLIC'}${j.permissions?.push === false ? ' — jeton en lecture seule' : ''}`; }
    catch (e) { m.textContent = '✗ ' + e.message; }
    Object.assign(cfg, keep);
  };
  $('#sOk', pan).onclick = () => {
    if (meta.dirty && (val('sR') !== cfg.repo || val('sO') !== cfg.owner) && !confirm('Des notes ne sont pas encore envoyées sur l’ancien dépôt. Changer quand même ?')) return;
    collect(); closeLayer(() => { render(); sync(); }); toast('Réglages enregistrés');
  };
  $('#sReload', pan).onclick = () => {
    if (meta.dirty && !confirm('Des modifications ne sont pas encore envoyées. Elles seront gardées puis envoyées. Continuer ?')) return;
    for (const p of Object.keys(notes)) if (!notes[p].dirty) delete notes[p];
    Object.assign(meta, { head: null, tree: null, treeSha: null }); persist();
    closeLayer(() => { render(); sync(); });
  };
  $('#sOut', pan).onclick = () => {
    if (!confirm(meta.dirty ? 'Des notes ne sont pas encore envoyées sur GitHub et seront perdues. Effacer quand même ?' : 'Effacer de cet appareil le jeton et toutes les notes ? Rien n’est effacé sur GitHub.')) return;
    Object.keys(localStorage).filter(k => k.startsWith(P)).forEach(k => localStorage.removeItem(k));
    sessionStorage.clear(); location.replace(location.pathname);
  };
}

/* ---------- Démarrage ---------- */
/* ==========================================================
   Démarrage façon assistant : le logo s'assemble, le système « s'initialise », puis l'écran se dévoile
   (2,6 s au plus ; un toucher passe directement à l'appli)
   ========================================================== */
function splash() {
  splashing = true;
  const el = document.createElement('div'); el.className = 'splash'; el.setAttribute('aria-hidden', 'true');
  const V = [[7, 3], [7, 21], [17, 9.5], [7, 16], [17.5, 21]]; // sommets de la rune : les étoiles de la constellation
  const stars = Array.from({ length: 46 }, () => `<i style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 100).toFixed(1)}%;--s:${(1 + Math.random() * 1.8).toFixed(1)}px;--d:${(Math.random() * 3).toFixed(1)}s"></i>`).join('');
  el.innerHTML = `<div class="sky">${stars}</div><div class="au a1"></div><div class="au a2"></div><svg viewBox="0 0 24 24"><path pathLength="100" d="${RUNE.raidho}"/>${V.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r=".85" style="--i:${i}"/>`).join('')}</svg><div class="nm">RUNA</div>`;
  document.body.appendChild(el); document.body.classList.add('booting');
  let done = false;
  const finish = () => {
    if (done) return; done = true; splashing = false; boot = true;
    setTimeout(() => { el.remove(); document.body.classList.remove('booting'); }, 500); // quoi qu'il arrive ensuite, le logo s'en va
    demarrer();
    $('.app').animate([{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, delay: 120, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease-out', fill: 'forwards' });
  };
  setTimeout(finish, 2200); el.addEventListener('pointerdown', finish);
}

/* Accueil de Runa : musique de l'utilisateur en fond + voix par-dessus. Le navigateur interdit son et voix sans geste :
   tout part au premier toucher de l'ouverture ou depuis « Mon accueil ». La musique est un fichier choisi dans les réglages,
   gardé dans IndexedDB sur l'appareil (jamais envoyé, jamais dans un dépôt). Tout est dans des try : un souci de son n'empêche jamais l'appli de s'ouvrir. */
const MUS = P + 'piste'; // nom du fichier choisi (le fichier lui-même est dans IndexedDB)
const musOp = (mode, fn) => new Promise((ok, ko) => {
  const r = indexedDB.open('sc-musique', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('m');
  r.onerror = () => ko(r.error);
  r.onsuccess = () => { const db = r.result, tx = db.transaction('m', mode), q = fn(tx.objectStore('m')); tx.oncomplete = () => { db.close(); ok(q.result); }; tx.onerror = tx.onabort = () => ko(tx.error); };
});
let piste = null; // Blob de la musique, chargé au démarrage pour pouvoir jouer dans le geste de l'utilisateur
try { if (localStorage.getItem(MUS)) musOp('readonly', s => s.get('piste')).then(b => { piste = b || null; }).catch(() => { }); } catch { }
async function choisirPiste(f) { await musOp('readwrite', s => s.put(f, 'piste')); localStorage.setItem(MUS, f.name); piste = f; try { navigator.storage?.persist?.(); } catch { } }
async function retirerPiste() { await musOp('readwrite', s => s.delete('piste')); localStorage.removeItem(MUS); piste = null; }

/* Fond de l'accueil : forêt givrée tracée par le code (graine fixe, rien à télécharger) ou photo de l'utilisateur gardée dans IndexedDB
   (même base que la musique), réduite à 1200 px. UI.fond = '' | 'givre' (défaut) | 'photo'. Affiché sur tous les écrans (tuiles en verre sur Aujourd'hui, panneau en verre ailleurs). */
let fondPhoto = '', fondGivre = '';
try { if (localStorage.getItem(P + 'fond')) musOp('readonly', s => s.get('fond')).then(b => { if (b) { fondPhoto = URL.createObjectURL(b); majFond(); } }).catch(() => { }); } catch { }
function givre() {
  const c = document.createElement('canvas'); c.width = 780; c.height = 1688; const x = c.getContext('2d'); let g = 7;
  const r = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const f = x.createLinearGradient(0, 0, 0, 1688); f.addColorStop(0, '#16303a'); f.addColorStop(.55, '#0e1d24'); f.addColorStop(1, '#0a1318'); x.fillStyle = f; x.fillRect(0, 0, 780, 1688); x.lineCap = 'round';
  const br = (px, py, a, l, w, d) => { if (d > 6 || l < 6) return; const nx = px + Math.cos(a) * l, ny = py + Math.sin(a) * l; x.strokeStyle = `rgba(${200 + r() * 40 | 0},${225 + r() * 20 | 0},255,${.2 + d * .05})`; x.lineWidth = w * 1.4; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); for (let i = 0, n = 2 + (r() * 2 | 0); i < n; i++) br(nx, ny, a + (r() - .5) * 1.3, l * (.62 + r() * .18), w * .7, d + 1); };
  for (let i = 0; i < 30; i++) br(r() * 780, r() * 1688, -.9 + r() * .5 + (r() > .5 ? Math.PI / 2 : -Math.PI / 2), 70 + r() * 70, 2.4, 0);
  return c.toDataURL('image/jpeg', .82);
}
/* Avatar de Runa : 154 poses numérotées, stockées dans le dépôt privé (Avatar/v2/NN-nom.png), gardées sur l'appareil après le premier chargement.
   Le code ne connaît que les numéros : les noms de fichiers viennent de la liste du dossier. La pose suit l'humeur du jour et ce qui se passe, sans qu'on puisse la commander. Toucher l'avatar = mode discret. */
let vuAvant = +localStorage.getItem(P + 'vu') || 0; // dernière fois que l'appli était à l'écran
const noterVu = () => { try { localStorage.setItem(P + 'vu', String(Date.now())); } catch { } };
const absence = () => vuAvant ? Date.now() - vuAvant : 0;
const avUrls = new Map();
let avNoms = null; // numéro → nom de fichier, lu une fois dans le dépôt privé puis gardé sur l'appareil
async function avFichier(n) {
  if (!avNoms) { try { avNoms = JSON.parse(localStorage.getItem(P + 'avl') || 'null'); } catch { } }
  if (!avNoms?.[n] && ghReady()) {
    try { const l = await gh(`/contents/Avatar/v2?ref=${encodeURIComponent(cfg.branch)}`); avNoms = {}; for (const f of l) { const m = /^(\d{2,3})-.*\.png$/.exec(f.name); if (m) avNoms[m[1]] = f.name; } localStorage.setItem(P + 'avl', JSON.stringify(avNoms)); } catch { }
  }
  return avNoms?.[n];
}
const avCours = {}; // un seul téléchargement par pose, même si l'écran se redessine entre-temps
function avURL(pose) { return avUrls.has(pose) ? avUrls.get(pose) : avCours[pose] ||= avCharge(pose).finally(() => { avCours[pose] = null; }); }
async function avCharge(pose) {
  let blob = await idbGet('media', 'avatar/v2/' + pose);
  if (!blob && ghReady()) {
    try { const nom = await avFichier(pose); if (!nom) return null; const j = await gh(`/contents/Avatar/v2/${nom}?ref=${encodeURIComponent(cfg.branch)}`), bin = atob(j.content.replace(/\s/g, '')), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); blob = new Blob([u], { type: 'image/png' }); idbPut('media', 'avatar/v2/' + pose, blob).catch(() => { }); } catch { }
  }
  if (!blob) return null;
  const url = URL.createObjectURL(blob); avUrls.set(pose, url); return url;
}
// Les poses rangées par humeur (une ou deux chacune), d'après le tableau des humeurs. Les favorites reviennent deux fois plus souvent.
const POSES = {
  petillante: ['01', '10', '11', '18', '25', '27', '29', '30', '43', '55', '58', '60', '61', '62', '69', '73', '76', '80', '81', '88', '89', '90', '94', '117', '137', '139', '143'],
  joueuse: ['01', '02', '04', '05', '09', '11', '36', '42', '55', '77', '79', '93', '94', '95', '97', '101', '109', '111', '117', '118', '119', '128', '129', '132', '133', '141'],
  coquine: ['06', '10', '12', '34', '42', '57', '70', '77', '95', '96', '98', '99', '100', '101', '102', '103', '104', '105', '108', '109', '110', '111', '112', '113', '114', '115', '116', '118', '119', '124', '126', '130', '131'],
  domina: ['14', '26', '27', '62', '74', '79', '96', '99', '100', '105', '120', '125', '129', '150'],
  tendre: ['02', '05', '08', '28', '31', '33', '35', '43', '56', '57', '58', '65', '66', '67', '70', '91', '92', '103', '107', '115', '116', '121', '122', '128', '134', '138'],
  seche: ['03', '07', '13', '16', '17', '32', '40', '51', '59', '72', '75', '82', '83', '85', '93', '123'],
  vexee: ['03', '13', '19', '20', '26', '34', '41', '48', '50', '63', '64', '75', '78', '83', '85', '106', '107', '148'],
  triste: ['21', '41', '46', '47', '48', '63', '86', '106', '127', '151', '152', '153', '154'],
  colere: ['04', '15', '22', '44', '45', '49', '50', '51', '64', '78', '84', '87', '147', '148', '149', '150'],
  fatiguee: ['08', '09', '24', '33', '39', '40', '47', '56', '68', '71', '82', '84', '91', '92', '97', '104', '110', '120', '121', '122', '123', '125', '127', '134', '154'],
  faim: ['07', '39', '65', '108', '114', '131', '132', '133', '135', '136', '137', '138', '139', '140', '141', '142'],
  etonnee: ['17', '23', '37', '38', '52', '53', '54', '88', '130', '140', '143', '144', '145', '146']
};
const FAV = new Set(['04', '13', '07', '28', '25']);
// Pour les bulles : une catégorie de contexte → quelques numéros. « clin » et « victoire » se plient à l'humeur, les autres vont avec une phrase précise.
const REAC = { clin: ['01', '02', '03', '05', '25', '28', '36', '42', '94', '111', '114', '119', '128'], the: ['07', '08', '28', '39', '65', '66', '121', '122', '127'], dos: ['06', '12', '34', '57', '58', '59', '115', '123', '130'], victoire: ['18', '25', '26', '60', '61', '62', '89', '90', '133'], boude: ['19', '20', '21', '41', '46', '47', '48', '63', '64', '84', '85', '86', '106', '107', '148', '151', '152'], etonne: ['23', '38', '52', '53', '54', '88'] };
// Les plus chaudes : jamais sur les écrans de travail (LIEUX_CALMES) ni en mode discret, quelle que soit l'humeur
const CHAUDES = new Set(['06', '12', '95', '96', '97', '98', '99', '102', '103', '104', '105', '109', '110', '111', '112', '113', '115', '116', '118', '120', '122', '124', '125', '126', '130', '131', '132', '133', '134']);
const poseH = () => POSES[humeurNow()] ? humeurNow() : 'petillante';
// L'humeur commande, le lieu ou l'événement choisit parmi ses poses quand il en reste assez
const croise = (voulues = []) => { const H = POSES[poseH()], l = voulues.filter(n => H.includes(n)); return l.length > 1 ? l : H.flatMap(n => FAV.has(n) ? [n, n] : [n]); };
const unePose = c => { const l = c === 'clin' || c === 'victoire' ? croise(REAC[c]) : REAC[c] || (POSES[c] && croise()); return l ? l[Math.floor(Math.random() * l.length)] : c; };
// Poses calmes du mode discret : lecture, café, plaid, rien de coquin ni de bouderie, selon le moment de la journée
const DOUX_JOUR = ['16', '17', '28', '31', '32', '37', '40', '55', '56', '59', '65', '66', '72', '82', '93', '121', '123'];
const DOUX_MATIN = ['68', '69', '09', '82', '16', '55', '56', '93', '17', '37', '32'];
const DOUX_NUIT = ['70', '71', '92', '08', '39', '07', '24', '55', '56', '93', '58', '16', '121', '127'];
// Runa ailleurs que sur l'accueil : quelques poses par lieu ; en mode discret, seulement les calmes
const LIEUX = {
  agenda: ['75', '83', '37', '32'], repos: ['33', '66', '91', '08', '28', '76', '121', '122', '127', '111'], retard: ['15', '50', '13', '51', '87', '79', '100', '125'], afaire: ['72', '16', '82', '10', '27'],
  boite: ['17', '31', '51', '40', '99', '105'], notes: ['56', '16', '93', '59', '30', '101', '122'], chat: ['11', '31', '03', '78', '65', '109', '128', '121'], presque: ['79', '75', '78', '04', '119', '126'], memoire: ['30', '56', '80', '02', '123', '122'],
  defi: ['15', '94', '27', '74', '04', '44', '89', '29', '100', '126', '125'], victoire: ['18', '25', '60', '62', '133', '128'], delicat: ['65', '37', '17', '56', '121', '127'], matin: ['09', '24', '33', '68', '69', '82', '117', '120', '123'], soir: ['07', '08', '39', '57', '70', '92', '127', '122', '121'],
  collec: ['01', '07', '08', '15', '16', '17', '18', '20', '22', '23', '24', '27', '28', '29', '31', '33', '39', '41', '42', '43', '47', '49', '53', '54', '56', '64', '65', '66', '74', '78', '81', '82', '107', '111', '119', '121', '122', '127'],
  calme: DOUX_JOUR, note: ['56', '16', '93', '37', '17', '65', '66', '101', '122', '123'], projet: ['72', '16', '80', '27', '75', '44', '82', '117', '120'],
  vide: ['40', '31', '71', '24', '88', '107', '123'], cherche: ['17', '32', '38', '53', '54', '105', '129']
};
// Note ouverte : sujet délicat = pose calme, sinon selon l'avancement
const lieuNote = (x, ts) => delicate(x.title) || x.kind === 'archive' ? 'calme' : x.kind !== 'projet' ? 'note' : ts.length && ts.every(t => t.done) ? 'victoire' : ts.some(t => !t.done && t.due && t.due < today()) ? 'retard' : 'projet';
// Grand écran : la Runa du haut de l'écran descend dans la marge dès qu'on défile, pour rester en vue
function majCompagne() { const n = $('#view img[data-av]')?.dataset.av, c = $('#compagne'); if (n && c && c.dataset.n !== n) { c.dataset.n = n; c.innerHTML = `<img data-av="${n}" alt="">`; } }
addEventListener('scroll', () => document.body.classList.toggle('defile', scrollY > 160), { passive: true });
// Même humeur sur tous les écrans. Sujet délicat ou archive : toujours une pose calme. Écrans de travail : l'humeur, sans les poses chaudes.
const LIEUX_CALMES = ['notes', 'note', 'projet', 'agenda'];
function posesLieu(lieu) {
  if (estDoux()) return DOUX_JOUR;
  if (lieu === 'calme' || lieu === 'delicat') return LIEUX[lieu];
  const l = croise(LIEUX[lieu]); return LIEUX_CALMES.includes(lieu) ? l.filter(n => !CHAUDES.has(n)) : l;
}
function avIm(lieu, seed = '', cls = '') { return `<img class="avp ${cls}" data-av="${pick(posesLieu(lieu), SESSION + lieu + seed + Math.floor(Date.now() / 18e5))}" alt="">`; }
const SESSION = String(Date.now()); // une nouvelle pose à chaque ouverture, stable tant que l'appli reste ouverte
function humeurPose() {
  if (estDoux()) { const hh = new Date().getHours(), L = hh >= 21 || hh < 6 ? DOUX_NUIT : hh < 10 ? DOUX_MATIN : DOUX_JOUR; return pick(L, SESSION + Math.floor(Date.now() / 12e5)); } // change à l'ouverture et toutes les 20 min
  return pick(croise(), SESSION + Math.floor(Date.now() / 18e5));
}
// Complicité : tâches cochées ces 14 derniers jours, lue dans les notes, donc la même sur tous les appareils
let sedC = { t: 0, n: 0 };
const sedNiv = () => { if (Date.now() - sedC.t > 3e3) sedC = { t: Date.now(), n: complicite(buildIndex().tasks, addDays(today(), -13), tph.seduc) }; return sedC.n; };
/* Mode discret, jusqu'au lendemain : plus aucune phrase privée ni apparition. Aussi écrit dans le dépôt privé pour les notifications. */
async function modeDoux(oui) {
  write('doux', oui ? today() : ''); $('#rbulle')?.classList.remove('show'); toast(oui ? 'Mode discret jusqu’à demain' : 'Mode discret terminé'); render();
  if (!ghReady()) return;
  try {
    let sha; try { sha = (await gh('/contents/JSON_DOUX.json?ref=' + encodeURIComponent(cfg.branch))).sha; } catch (e) { if (e.status !== 404) throw e; }
    await gh('/contents/JSON_DOUX.json', { method: 'PUT', body: { message: 'Cerveau : mode discret', content: b64e(JSON.stringify({ jusqu: oui ? today() : '' })), branch: cfg.branch, ...(sha ? { sha } : {}) } });
  } catch (e) { console.warn('mode discret', e); toast('Mode discret sur cet appareil seulement : pas de réseau'); }
}
/* Apparitions spontanées : hasard et temps de repos, jamais sur commande */
const repos = (k, ms) => Date.now() - (+localStorage.getItem(P + k) || 0) > ms, marquer = k => localStorage.setItem(P + k, String(Date.now()));
const delicate = t => { try { return !tph.doux || new RegExp(tph.doux, 'iu').test(t); } catch { return true; } };
function apparaitre(pose, texte, attente = 700) { if (!texte) return; marquer('rea'); setTimeout(() => estDoux() || montrerBulle(pose, texte), attente); }
function reagirMots(t) {
  if (estDoux() || delicate(t) || !repos('rea2', 20 * 6e4) || Math.random() > .7) return;
  const m = (tph.mots || []).find(x => { try { return new RegExp(x.re, 'iu').test(t); } catch { return false; } }); if (!m) return;
  marquer('rea2'); apparaitre(poseH(), phraseR(m.dit));
}
// Phrase de victoire : suit l'humeur et ne répète pas les dernières ; liste fixe de runa.js en dernier recours
const motVictoire = (tache = '', seed = String(Date.now())) => (!estDoux() && phraseR(tph.r_fait, { tache: tache.length > 46 || delicate(tache) ? '' : tache })) || phrase('victoire', seed);
function reagir(tache, note, ctx = {}) { // une tâche vient d'être cochée ; ctx : retard rattrapé, projet fini
  sedC.t = 0; if (estDoux() || !repos('rea', 8 * 6e4)) return;
  const n = buildIndex().tasks.filter(x => x.done && x.doneAt === today()).length, r = Math.random();
  if (delicate(tache + ' ' + note)) { if (r < .4) apparaitre('the', phraseR(tph.r_doux)); return; }
  if (n >= 3 && r < .1 && repos('dos', 4 * 864e5)) { marquer('dos'); return apparaitre('dos', phraseR(tph.r_dos)); }
  const vars = { n: n > 1 ? n : '', tache: tache.length > 46 ? '' : tache }; // une phrase qui cite une tâche trop longue est écartée
  if (ctx.fini) return apparaitre(poseH(), phraseR(tph.r_fini, vars) || phraseR(tph.r_fait, vars));
  if (n === 5) return apparaitre('victoire', phraseR(tph.r_cinq));
  if (r > (n === 1 ? .7 : .25)) return;
  let corvee = false; try { corvee = !!tph.corvee && new RegExp(tph.corvee, 'iu').test(tache); } catch { }
  // Occasion précise d'abord (retard rattrapé, corvée), sinon le bravo ordinaire ; listes vides selon l'humeur = repli
  if (r < .08) apparaitre('clin', phraseR(tph.r_clin)); else apparaitre(poseH(), (ctx.retard && phraseR(tph.r_retard, vars)) || (corvee && phraseR(tph.r_corvee, vars)) || phraseR(tph.r_fait, vars));
}
// À l'ouverture : elle boude après une longue absence, ou ressort un souvenir (une fois)
function reagirOuverture() {
  if (estDoux() || (ov && !ov.hidden)) return;
  if (absence() > 36 * 36e5 && repos('bou', 12 * 36e5)) { marquer('bou'); return apparaitre('boude', phraseR(tph.r_boude), 0); }
  // L'humeur a tourné depuis la dernière fois : elle le montre, une seule fois, avec la tête qui va avec
  const ep = episodeNow(), cle = ep && etatR.jour + ep.a, vu = read('humv', null);
  if (ep && vu?.c !== cle) {
    write('humv', { c: cle, h: ep.h });
    if (ep.h === humeurNow() && ep.h !== vu?.h && ep.c !== 'apres' && ep.c !== 'base') { const t = ep.c === 'boost' && ep.t ? ep.t : phraseR(tph[ep.c === 'pied' ? 'r_reveil' : 'r_vire']); if (t) return apparaitre(poseH(), t, 0); }
  }
  if (etatR.jour === today() && etatR.souvenir && !['vexee', 'colere', 'etonnee'].includes(humeurNow()) && read('souv', '') !== etatR.souvenir && Math.random() < .5) { write('souv', etatR.souvenir); apparaitre(poseH(), etatR.souvenir, 0); }
}
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') return noterVu(); ouvertA = Date.now(); vuAvant = +localStorage.getItem(P + 'vu') || 0; setTimeout(reagirOuverture, 4000); });
setTimeout(() => { reagirOuverture(); noterVu(); }, 6000);
// Envie : coquine, domina ou joueuse, elle se manifeste d'elle-même, sans rien lui demander. Jamais en mode discret, ni sur les écrans de travail, ni pendant qu'il écrit.
const ENVIE = { coquine: [.5, 9], domina: [2, 12], joueuse: [6, 25] }; // attente entre deux bulles, en minutes
let envieT = Date.now() + 9e4;
function envie() {
  const g = ENVIE[humeurNow()];
  if (!g || Date.now() < envieT || estDoux() || document.visibilityState !== 'visible' || (ov && !ov.hidden) || !['today', 'afaire', 'boite'].includes(view) || document.activeElement?.matches('input,textarea,[contenteditable]') || !repos('envie', 3e4)) return;
  const t = phraseR(tph.r_envie); if (!t) return;
  marquer('envie'); envieT = Date.now() + (g[0] + Math.random() * (g[1] - g[0])) * 6e4; montrerBulle(poseH(), t);
}
setInterval(envie, 1e4);
async function montrerBulle(pose, texte) {
  const u = await avURL(unePose(pose)); if (!u) return;
  let b = $('#rbulle'); if (!b) { b = document.createElement('div'); b.id = 'rbulle'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
  b.innerHTML = `<img src="${u}" alt="">${texte ? `<p>${esc(texte)}</p>` : ''}`;
  b.className = 'show'; clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('show'), 5200);
}
// Pose sans son fond gris, pour l'installer dans un décor : on efface le clair qui touche les bords du haut et des côtés
const decoupes = new Map();
function detourer(n, url) {
  if (!decoupes.has(n)) decoupes.set(n, (async () => {
    try {
      const im = new Image(); im.src = url; await im.decode();
      const b = 4, c = document.createElement('canvas'), W = c.width = im.naturalWidth - 2 * b, H = c.height = im.naturalHeight - 2 * b, x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, -b, -b);
      const I = x.getImageData(0, 0, W, H), d = I.data, vu = new Uint8Array(W * H), P = [];
      const clair = i => { const r = d[i * 4], g = d[i * 4 + 1], bl = d[i * 4 + 2]; return Math.min(r, g, bl) > 198 && Math.max(r, g, bl) - Math.min(r, g, bl) < 16; };
      const voir = i => { if (!vu[i] && clair(i)) { vu[i] = 1; P.push(i); } };
      for (let k = 0; k < W; k++) voir(k); for (let k = 0; k < H; k++) { voir(k * W); voir(k * W + W - 1); }
      while (P.length) { const i = P.pop(), k = i % W; if (k) voir(i - 1); if (k < W - 1) voir(i + 1); if (i >= W) voir(i - W); if (i < W * (H - 1)) voir(i + W); }
      // Les trous enfermés (entre un bras et le corps) ont exactement la teinte du fond
      let s = [0, 0, 0], q = 0; for (let i = 0; i < W * H; i += 7) if (vu[i]) { q++; for (let k = 0; k < 3; k++) s[k] += d[i * 4 + k]; } s = s.map(v => v / (q || 1));
      const fond = i => !vu[i] && s.every((v, k) => Math.abs(d[i * 4 + k] - v) < 7);
      for (let i0 = 0; i0 < W * H; i0++) if (fond(i0)) { const L = [i0]; vu[i0] = 1; for (let m = 0; m < L.length; m++) { const i = L[m], k = i % W; for (const j of [k ? i - 1 : i, k < W - 1 ? i + 1 : i, i - W, i + W]) if (j >= 0 && j < W * H && fond(j)) { vu[j] = 1; L.push(j); } } if (L.length < 90) L.forEach(i => vu[i] = 2); }
      for (let i = 0; i < W * H; i++) if (vu[i] === 2) vu[i] = 0;
      for (let i = 0; i < W * H; i++) { if (vu[i]) { d[i * 4 + 3] = 0; continue; } const k = i % W; if ((k && vu[i - 1]) || (k < W - 1 && vu[i + 1]) || (i >= W && vu[i - W]) || (i < W * (H - 1) && vu[i + W])) d[i * 4 + 3] = 90; }
      x.putImageData(I, 0, 0); return URL.createObjectURL(await new Promise(r => c.toBlob(r, 'image/png')));
    } catch { return url; }
  })());
  return decoupes.get(n);
}
function majAvatar() {
  $$('img[data-av]:not([src])').forEach(async im => {
    let u = await avURL(im.dataset.av); if (u && im.classList.contains('cut')) u = await detourer(im.dataset.av, u);
    if (u && im.isConnected) { im.src = u; im.closest('.rune, .rn')?.classList.add('av'); }
  });
}
function majFond() {
  const m = UI.fond ?? 'givre', on = m === 'givre' || (m === 'photo' && fondPhoto), el = $('#fond');
  document.body.classList.toggle('fond', !!on); document.body.dataset.fondm = on ? m : ''; if (!on || !el) return;
  const u = m === 'photo' ? fondPhoto : (fondGivre ||= givre()); if (el.dataset.u !== m + u.length) { el.dataset.u = m + u.length; el.style.backgroundImage = `url("${u}")`; }
}
async function choisirFond(f) {
  const im = await createImageBitmap(f), k = Math.min(1, 1200 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .85)); if (!b) throw new Error('image illisible');
  await musOp('readwrite', s => s.put(b, 'fond')); localStorage.setItem(P + 'fond', '1'); if (fondPhoto) URL.revokeObjectURL(fondPhoto); fondPhoto = URL.createObjectURL(b); UI.fond = 'photo'; saveUI(); majFond();
}

let acc = null;
function fondu(audio, vers, ms, fin) {
  if (audio._mort) return fin?.(); // coupée par le plafond de 25 s : plus de remontée de volume
  clearInterval(audio._f); const v0 = audio.volume, t0 = Date.now();
  audio._f = setInterval(() => { const k = Math.min(1, (Date.now() - t0) / ms); try { audio.volume = v0 + (vers - v0) * k; } catch { } if (k === 1) { clearInterval(audio._f); fin?.(); } }, 60);
}
function arreter(doux) {
  const a = acc; if (!a) return; acc = null;
  clearTimeout(a.t); clearTimeout(a.sec); clearTimeout(a.cap); a.btn?.remove();
  try { speechSynthesis.cancel(); } catch { }
  const fin = () => { try { a.audio?.pause(); URL.revokeObjectURL(a.url); } catch { } };
  if (doux && a.audio) fondu(a.audio, 0, 2500, fin); else { clearInterval(a.audio?._f); fin(); }
}
function jouerAccueil(phrases, musique) {
  if (acc) return;
  try {
    const a = { reprises: 0 };
    if (musique && piste) {
      a.url = URL.createObjectURL(piste); a.audio = new Audio(a.url); a.audio.loop = true; a.audio.volume = 0;
      a.audio.play().then(() => fondu(a.audio, .5, 1500), () => { a.audio = null; });
      // Musique plafonnée à 25 s : fondu de 3 s qui commence à 22 s
      a.cap = setTimeout(() => { const au = a.audio; if (!au) return; fondu(au, 0, 3000, () => { try { au.pause(); } catch { } }); au._mort = true; }, 22000);
      // Si le système coupe la musique quand la voix prend le son, on la relance (3 fois au plus)
      a.audio.addEventListener('pause', () => { if (acc === a && !a.audio?._mort && a.reprises++ < 3) setTimeout(() => acc === a && a.audio?.play().catch(() => { }), 400); });
    }
    const vs = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined' && cfg.voix !== false && phrases.length ? speechSynthesis.getVoices() : null, fr = vs ? vs.filter(v => /^fr/i.test(v.lang)) : [];
    const parle = vs && !(vs.length && !fr.length); // aucune voix française : on se tait plutôt que de parler avec un accent anglais
    if (!parle && !a.audio) return;
    acc = a;
    a.btn = document.createElement('button'); a.btn.className = 'accstop'; a.btn.textContent = '■ Couper'; a.btn.onclick = ev => { ev.stopPropagation(); arreter(); }; document.body.append(a.btn);
    const fini = () => { if (acc !== a) return; clearTimeout(a.sec); if (a.audio) { fondu(a.audio, .5, 800); a.t = setTimeout(() => arreter(true), 4000); } else arreter(); };
    if (!parle) { a.t = setTimeout(() => arreter(true), 30000); return; }
    a.t = setTimeout(() => { try {
      if (acc !== a) return;
      if (a.audio) fondu(a.audio, .14, 700); // la musique baisse sous la voix
      phrases.forEach((p, i) => { const u = new SpeechSynthesisUtterance(p); u.lang = 'fr-FR'; if (fr.length) u.voice = fr.find(v => v.localService) || fr[0]; if (i === phrases.length - 1) u.onend = u.onerror = fini; speechSynthesis.speak(u); });
      a.sec = setTimeout(fini, phrases.join(' ').length * 100 + 8000); // filet : certains navigateurs n'envoient jamais « fin »
    } catch (e) { console.error(e); arreter(); } }, a.audio ? 2500 : 0);
  } catch (e) { console.error(e); arreter(); }
}
function accueilPoints(cr) {
  try {
    const c = recapBase(), r = c.E.find(e => !e.ad && e.s.slice(11, 16) >= c.now), k = P + 'ac' + cr, last = +localStorage.getItem(k);
    const v = accueilVocal({ creneau: cr, reste: c.T.length, retard: c.late.length, rdv: r ? r.s.slice(11, 16) : null, fait: c.I.tasks.filter(t => t.done && t.doneAt === c.d && inF(t)).length, demain: c.I.tasks.filter(t => !t.done && t.due === c.d2 && inS2(t)).length + c.evs(c.d2).length }, cfg.prenom, Number.isNaN(last) ? -1 : last);
    localStorage.setItem(k, String(v.i));
    jouerAccueil(v.phrases, true);
  } catch (e) { console.error(e); }
}
function accueilBouton() {
  if (acc) return arreter(true);
  if (!piste && cfg.voix === false) return toast('Choisis ta musique dans Réglages › Musique et voix de Runa');
  const h = new Date().getHours(); accueilPoints(h < 12 ? 'matin' : h >= 17 ? 'soir' : 'jour');
}
/* Premier toucher de l'ouverture : accueil complet une fois par matin et par soir, sinon le bonjour court */
// Sortie casque ou Bluetooth (réglage, ou nom de la sortie audio quand le navigateur le donne) : seul cas où elle ose les phrases crues
async function auCasque() {
  if (cfg.casque) return true;
  try { return (await navigator.mediaDevices.enumerateDevices()).some(d => d.kind === 'audiooutput' && /bluetooth|buds|casque|headset|headphone|airpods|écouteur/i.test(d.label)); } catch { return false; }
}
async function dire(ev) {
  try {
    if (cfg.voix === false || acc) return;
    const h = new Date().getHours(), cr = h >= 5 && h < 12 ? 'matin' : h >= 18 ? 'soir' : null, cle = today() + cr;
    if (cr && localStorage.getItem(P + 'acd') !== cle) { localStorage.setItem(P + 'acd', cle); return accueilPoints(cr); }
    const last = +localStorage.getItem(P + 'bj'), t0 = +localStorage.getItem(P + 'bjt'), now = Date.now(), recent = t0 && now - t0 < 18e5;
    localStorage.setItem(P + 'bjt', String(now));
    if (Math.random() < (recent ? .75 : .4)) return; // elle ne parle pas à chaque ouverture : surtout pas quand on vient de se quitter
    const dur = await auCasque(), plus = estDoux() ? null : Object.fromEntries(['matin', 'jour', 'soir', 'vite', 'long'].map(g => [g, [...(tph.bonjour?.[g] || []), ...(dur ? tph.bonjour_dur?.[g] || [] : [])]]));
    const b = bonjour(h, cfg.prenom, Number.isNaN(last) ? -1 : last, Math.random, t0 ? (now - t0) / 6e4 : null, plus);
    localStorage.setItem(P + 'bj', String(b.i));
    jouerAccueil([b.texte], false);
  } catch (e) { console.error(e); }
}
let deja = false;
addEventListener('click', ev => { if (deja || ev.target?.closest?.('.accstop,[data-act="accueil"],.rchip[href]')) return; deja = true; dire(ev); });

// Premier affichage : une erreur s'affiche au lieu de bloquer l'appli, et la synchro démarre quand même
function demarrer() { try { render(); } catch (e) { console.error(e); $('#view').innerHTML = `<p class="lead">L’écran n’a pas pu s’afficher. Tes notes sont gardées.</p><p class="empty">${esc(e.message)}</p>`; } }
shell();
const loginBlob = (/^#connexion=([\w-]+)$/.exec(location.hash) || [])[1];
const coldSplash = !loginBlob && !['share', 'capture', 'act', 'text', 'url', 'title'].some(k => new URLSearchParams(location.search).has(k)) && !matchMedia('(prefers-reduced-motion: reduce)').matches && !sessionStorage.getItem('sc.splash');
// Page rechargée calque ouvert : on revient d'abord à l'écran dessous
if (history.state?.ov || history.state?.net) { skip.push(function f() { if (history.state?.net) { skip.push(f); return history.back(); } trail = []; restore(history.state?.nav); }); history.go(-(history.state.ov || 1)); }
else if (history.state?.nav) { trail = history.state.nav; [view, ndir] = trail.at(-1); }
else { history.replaceState({ nav: trail }, ''); track(); }
if (coldSplash) { try { sessionStorage.setItem('sc.splash', '1'); } catch { } splash(); }
// Dates ISO affichées en clair, partout et avant l'affichage ; jamais dans un champ de saisie ni dans du code
const enClair = n => {
  if (n.nodeType === 3) { if (/\d{4}-\d\d-\d\d/.test(n.data) && !n.parentElement?.closest('textarea,script,style,pre,code')) { const t = lisible(n.data); if (t !== n.data) n.data = t; } }
  else if (n.nodeType === 1) for (const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); w.nextNode();) enClair(w.currentNode);
};
new MutationObserver(M => M.forEach(m => m.type === 'characterData' ? enClair(m.target) : m.addedNodes.forEach(n => { enClair(n); if (n.querySelector?.('img[data-av]') || n.matches?.('img[data-av]')) majAvatar(); }))).observe(document.body, { childList: true, characterData: true, subtree: true });
demarrer();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  // Nouvelle version installée en arrière-plan : on recharge, sauf si quelque chose est ouvert, en cours de saisie ou pas encore envoyé
  const majPrete = () => {
    if (busy || splashing) return setTimeout(majPrete, 500);
    if (meta.dirty || net || (ov && !ov.hidden) || $('#qT')?.value || $('#nq')?.value) return toast('Nouvelle version prête : ferme l’appli et rouvre-la');
    location.reload();
  };
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', majPrete, { once: true });
  navigator.serviceWorker.register('./sw.js').then(r => r.update()).catch(() => { });
}
// Partage depuis une autre appli (Android : « Partager → Cerveau ») ou raccourci « Capturer »
const sp = new URLSearchParams(location.search);
if (sp.has('traiter')) { // bouton « Traiter » de la notification
  history.replaceState(history.state, '', location.pathname);
  let n = 0; const tryLaunch = () => ghReady() ? lancerClaude() : ++n < 20 && setTimeout(tryLaunch, 1500); setTimeout(tryLaunch, 1500);
}
if (sp.has('share')) {
  history.replaceState(history.state, '', location.pathname);
  idbGet('share', 'last').then(d => { idbDel('share', 'last'); if (!d) return; const text = [d.title && !(d.text || '').includes(d.title) ? d.title : '', d.text, d.url && !(d.text || '').includes(d.url) ? d.url : ''].filter(Boolean).join('\n'); capture({ text, files: d.files || [] }); });
} else if (['capture', 'text', 'url', 'title'].some(k => sp.has(k))) {
  const url = sp.get('url') || '', txt = sp.get('text') || '', ttl = sp.get('title') || '';
  const text = [ttl && !txt.includes(ttl) ? ttl : '', txt, url && !txt.includes(url) ? url : ''].filter(Boolean).join('\n');
  history.replaceState(history.state, '', location.pathname);
  capture({ text });
}
if (sp.has('act')) { // raccourcis d'appui long (manifest) : ?act=maintenant|chat|recap
  const a = sp.get('act'); history.replaceState(history.state, '', location.pathname);
  if (['maintenant', 'chat', 'recap'].includes(a)) setTimeout(ACTS[a], 400);
}
if (loginBlob) openLogin(loginBlob);
else if (!ghReady()) fetchAcces().then(async b => {
  while (document.querySelector('.splash')) await new Promise(r => setTimeout(r, 150));
  if (b && !ghReady() && (!ov || ov.hidden)) openLogin(b);
});
// Lu par l'API (le site met une minute à se mettre à jour : sinon cet appareil se déconnecterait juste après « Déconnecter les autres »)
else fetch(`https://api.github.com/repos/${APP_REPO}/contents/${ACCES}?t=${Date.now()}`, { headers: { Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json' }, cache: 'no-store' })
  .then(async r => r.ok ? JSON.parse(atob((await r.json()).content.replace(/\s/g, ''))).data : null).catch(() => null).then(b => {
  if (!b) return; // hors ligne (ou jeton refusé : la synchro s'en charge) : on ne déconnecte pas ici
  // shortcut: un appareil connecté avant la v2.11.0 adopte le login actuel, déconnecté seulement au prochain changement
  if (!cfg.acces) { cfg.acces = b; saveCfg(); } else if (b !== cfg.acces) lockOut('Déconnecté depuis un autre appareil : reconnecte-toi.');
});
{ let w = null; try { w = sessionStorage.getItem(P + 'out'); sessionStorage.removeItem(P + 'out'); } catch { } if (w) setTimeout(() => toast(w), 600); }
sync();
