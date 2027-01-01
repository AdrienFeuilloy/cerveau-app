// Collections dans Cerveau : écran complet (objets, photos, prêts, séries, statistiques, import/export).
// Les données sont dans JSON_COLLECTIONS.json et les photos dans collections-media/, dans le dépôt privé de Cerveau.
// Le calcul pur est dans collections.js (testé) ; ici : stockage, synchro GitHub, écrans et recherche de couvertures en ligne.
import {
  norm, money, fmtDate, todayISO, TYPES, STATUS, PROGRESS, CONDITION, cleanCode, isbn10to13, isbn13to10, isBookCode, wordsOf, numsOf, seqOf, sameVolume, volScore,
  uid, emptyData, collType, blankItem as blankPure, mergeData, canon, filterItems as filterPure, seriesGaps as seriesGapsPure, missingAsWishes, findDuplicate as findDuplicatePure,
  splitVolume, stats as statsPure, toCSV, parseCSV, csvItem, typeOf,
} from './collections.js';

let C = null; // { cfg, layer, closeLayer, toast, read, write } : fournis par app.js
export const initCollections = ctx => { C = ctx; };

const FILE = 'JSON_COLLECTIONS.json', MEDIA = 'collections-media';
let inRender = false; // pendant le dessin de la vue Retrouver, les recherches restent dans la vue (un calque peut etre ouvert par-dessus)
const scope = () => (inRender && V()?.parentElement) || document.querySelector('.ov:not([hidden]) .pb') || document;
const $ = (s, r) => (r || scope()).querySelector(s);
const $$ = (s, r) => [...(r || scope()).querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const now = () => Date.now();
const toast = m => C.toast(m);
const V = () => document.getElementById('coView');
const setTitle = t => { const h = document.getElementById('coHead'); if (h) h.innerHTML = R.v === 'c' ? `<button data-r="home" class="co-back">‹ Collections</button> ${esc(t)}` : R.v === 'home' ? '' : esc(t); };

/* ---------- Réglages de l'écran (gardés sur l'appareil) ---------- */
const LS = { data: 'col.data', sync: 'col.sync', ui: 'col.ui' };
let ui = { view: 'grid', sort: 'recent', filter: 'all', q: '', lastCollection: '', lastStatus: 'possede' };
let data = emptyData();
let syncMeta = { sha: null, dirty: false, lastSync: 0, pendingMedia: [] };
let R = { v: 'home', id: '' }; // écran affiché : home | all | c (id) | suivi | stats
const saveUI = () => C.write(LS.ui, ui);
const saveSync = () => C.write(LS.sync, syncMeta);
function load() { ui = { ...ui, ...(C.read(LS.ui, {}) || {}) }; data = C.read(LS.data, null) || emptyData(); syncMeta = { ...syncMeta, ...(C.read(LS.sync, {}) || {}) }; }

/* ---------- Données ---------- */
function touch() { data.updatedAt = now(); C.write(LS.data, data); syncMeta.dirty = true; saveSync(); scheduleSync(); }
function upsertItems(list) { const t = now(); for (const it of list) { it.updatedAt = t; const i = data.items.findIndex(x => x.id === it.id); if (i >= 0) data.items[i] = it; else data.items.push(it); } touch(); }
const upsertItem = it => upsertItems([it]);
function deleteItem(id) { const it = getItem(id); data.items = data.items.filter(x => x.id !== id); data.tombstones[id] = now(); if (it?.cover?.type === 'repo') removeMedia(it.cover.path); touch(); }
function upsertCollection(c) { c.updatedAt = now(); const i = data.collections.findIndex(x => x.id === c.id); if (i >= 0) data.collections[i] = c; else data.collections.push(c); touch(); return c; }
function deleteCollection(id) {
  const t = now();
  for (const it of data.items.filter(x => x.collectionId === id)) { data.tombstones[it.id] = t; if (it.cover?.type === 'repo') removeMedia(it.cover.path); }
  data.items = data.items.filter(x => x.collectionId !== id);
  data.collections = data.collections.filter(x => x.id !== id); data.tombstones[id] = t; touch();
}
const getItem = id => data.items.find(x => x.id === id);
const getColl = id => data.collections.find(x => x.id === id);
function newCollection(type, name) {
  const t = TYPES[type] || TYPES.autre;
  return upsertCollection({ id: uid(), name: name || t.label, type: TYPES[type] ? type : 'autre', icon: t.icon, color: t.color, createdAt: now() });
}
const blankItem = cid => blankPure(cid, ui.lastStatus || 'possede');

/* ---------- Encodage ---------- */
function utf8ToB64(str) { const bytes = new TextEncoder().encode(str); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(bin); }
function b64ToUtf8(b64) { const bin = atob(b64.replace(/\s/g, '')); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return new TextDecoder().decode(bytes); }
const blobToB64 = b => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.onerror = rej; fr.readAsDataURL(b); });

/* ---------- IndexedDB (cache des photos, propre à cet écran) ---------- */
const idb = (() => {
  let dbp;
  const open = () => dbp ||= new Promise((res, rej) => { const r = indexedDB.open('cerveau-collections', 1); r.onupgradeneeded = () => r.result.createObjectStore('blobs'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('blobs', mode); const st = t.objectStore('blobs'); const rq = fn(st); t.oncomplete = () => res(rq?.result); t.onerror = () => rej(t.error); }); };
  return { get: k => tx('readonly', s => s.get(k)).catch(() => null), set: (k, v) => tx('readwrite', s => s.put(v, k)), del: k => tx('readwrite', s => s.delete(k)).catch(() => {}) };
})();

/* ---------- GitHub (connexion de Cerveau : même jeton, même dépôt privé) ---------- */
async function errMsg(r) { try { const j = await r.json(); return `${r.status} ${j.message || ''}`; } catch { return `HTTP ${r.status}`; } }
const gh = {
  ok: () => !!(C.cfg.owner && C.cfg.repo && C.cfg.token),
  url: p => `https://api.github.com/repos/${encodeURIComponent(C.cfg.owner)}/${encodeURIComponent(C.cfg.repo)}/contents/${p.split('/').map(encodeURIComponent).join('/')}`,
  h: (accept = 'application/vnd.github+json') => ({ Authorization: `Bearer ${C.cfg.token}`, Accept: accept, 'X-GitHub-Api-Version': '2022-11-28' }),
  ref: () => `?ref=${encodeURIComponent(C.cfg.branch || 'main')}`,
  async getText(p) {
    const r = await fetch(gh.url(p) + gh.ref(), { headers: gh.h(), cache: 'no-store' });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(await errMsg(r));
    const j = await r.json();
    let text;
    if (j.content && j.encoding === 'base64') text = b64ToUtf8(j.content);
    else { const r2 = await fetch(gh.url(p) + gh.ref(), { headers: gh.h('application/vnd.github.raw+json'), cache: 'no-store' }); if (!r2.ok) throw new Error(await errMsg(r2)); text = await r2.text(); }
    return { sha: j.sha, text };
  },
  async sha(p) { const r = await fetch(gh.url(p) + gh.ref(), { headers: gh.h(), cache: 'no-store' }); if (!r.ok) return null; return (await r.json()).sha; },
  async put(p, b64, sha, message) {
    const body = { message, content: b64, branch: C.cfg.branch || 'main' }; if (sha) body.sha = sha;
    const r = await fetch(gh.url(p), { method: 'PUT', headers: { ...gh.h(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) { const e = new Error(await errMsg(r)); e.status = r.status; throw e; }
    return (await r.json()).content.sha;
  },
  async getBlob(p) { const r = await fetch(gh.url(p) + gh.ref(), { headers: gh.h('application/vnd.github.raw+json'), cache: 'no-store' }); return r.ok ? r.blob() : null; },
  async del(p, message) { const sha = await gh.sha(p); if (!sha) return; await fetch(gh.url(p), { method: 'DELETE', headers: { ...gh.h(), 'Content-Type': 'application/json' }, body: JSON.stringify({ message, sha, branch: C.cfg.branch || 'main' }) }); },
};

/* ---------- Synchronisation ---------- */
let syncing = false, syncAgain = false, syncTimer = null;
function setSync(state, msg = '') {
  const b = document.getElementById('coSync'); if (!b) return;
  b.className = 'co-sync ' + state;
  b.textContent = { local: 'Local', pending: 'En attente', busy: 'Synchro…', ok: 'À jour', err: 'Erreur' }[state] || state;
  b.title = msg || (syncMeta.lastSync ? 'Dernière synchro : ' + new Date(syncMeta.lastSync).toLocaleString('fr-FR') : 'Synchroniser');
}
function scheduleSync(delay = 1500) { clearTimeout(syncTimer); if (!gh.ok()) { setSync('local', 'Connecte-toi à GitHub dans les réglages de Cerveau'); return; } setSync('pending'); syncTimer = setTimeout(sync, delay); }
async function uploadPendingMedia() {
  for (const p of [...syncMeta.pendingMedia]) {
    const blob = await idb.get(p);
    if (blob) {
      const b64 = await blobToB64(blob);
      try { await gh.put(p, b64, null, `Collections : image ${p.split('/').pop()}`); }
      catch (e) { if (e.status === 422 || e.status === 409) await gh.put(p, b64, await gh.sha(p), `Collections : image ${p.split('/').pop()}`); else throw e; }
    }
    syncMeta.pendingMedia = syncMeta.pendingMedia.filter(x => x !== p); saveSync();
  }
}
async function removeMedia(p) {
  syncMeta.pendingMedia = syncMeta.pendingMedia.filter(x => x !== p); saveSync();
  idb.del(p);
  if (gh.ok()) gh.del(p, `Collections : suppression image`).catch(() => {});
}
async function sync() {
  if (!gh.ok()) { setSync('local', 'Connecte-toi à GitHub dans les réglages de Cerveau'); return; }
  if (syncing) { syncAgain = true; return; }
  syncing = true; setSync('busy');
  try {
    await uploadPendingMedia();
    for (let attempt = 0; attempt < 4; attempt++) {
      const remote = await gh.getText(FILE);
      const remoteData = remote && remote.text.trim() ? JSON.parse(remote.text) : null;
      const merged = remoteData ? mergeData(data, remoteData) : data;
      const localChanged = canon(merged) !== canon(data);
      const needPush = !remoteData || canon(merged) !== canon(remoteData);
      data = merged; C.write(LS.data, data);
      if (localChanged) render();
      if (!needPush) { syncMeta.sha = remote.sha; break; }
      try {
        syncMeta.sha = await gh.put(FILE, utf8ToB64(JSON.stringify(data, null, 1)), remote?.sha, `Collections : ${data.items.length} objets (${new Date().toLocaleString('fr-FR')})`);
        break;
      } catch (e) { if ((e.status === 409 || e.status === 422) && attempt < 3) continue; throw e; }
    }
    syncMeta.dirty = false; syncMeta.lastSync = now(); saveSync(); setSync('ok');
  } catch (e) { console.error(e); setSync('err', e.message); toast('Synchro des collections : ' + e.message); }
  finally { syncing = false; if (syncAgain) { syncAgain = false; scheduleSync(300); } }
}

/* ---------- Images ---------- */
const urlCache = new Map();
async function coverURL(cover) {
  if (!cover) return null;
  if (cover.type === 'url') return cover.src;
  if (cover.type !== 'repo') return null;
  if (urlCache.has(cover.path)) return urlCache.get(cover.path);
  let blob = await idb.get(cover.path);
  if (!blob && gh.ok()) { try { blob = await gh.getBlob(cover.path); if (blob) idb.set(cover.path, blob); } catch {} }
  if (!blob) return null;
  const u = URL.createObjectURL(blob); urlCache.set(cover.path, u); return u;
}
async function storeCoverBlob(itemId, blob) {
  const p = `${MEDIA}/${itemId}-${Date.now().toString(36)}.jpg`;
  await idb.set(p, blob); urlCache.set(p, URL.createObjectURL(blob));
  syncMeta.pendingMedia.push(p); saveSync();
  return { type: 'repo', path: p };
}
async function fileToImage(file) { const u = URL.createObjectURL(file); const img = new Image(); img.src = u; await img.decode(); setTimeout(() => URL.revokeObjectURL(u), 2000); return img; }
function drawScaled(img, max, crop) {
  const W = img.naturalWidth, H = img.naturalHeight;
  let sx = 0, sy = 0, sw = W, sh = H;
  if (crop && crop.length === 4) {
    const pad = 0.02; const [x0, y0, x1, y1] = crop.map(Number);
    sx = Math.max(0, (Math.min(x0, x1) - pad) * W); sy = Math.max(0, (Math.min(y0, y1) - pad) * H);
    sw = Math.min(W - sx, (Math.abs(x1 - x0) + 2 * pad) * W); sh = Math.min(H - sy, (Math.abs(y1 - y0) + 2 * pad) * H);
    if (sw < 20 || sh < 20) { sx = 0; sy = 0; sw = W; sh = H; }
  }
  const sc = Math.min(1, max / Math.max(sw, sh));
  const c = document.createElement('canvas'); c.width = Math.round(sw * sc); c.height = Math.round(sh * sc);
  c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return c;
}
const canvasToBlob = (c, q = 0.8) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
function pickImages({ camera = false, multiple = false } = {}) {
  return new Promise(res => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    if (camera) inp.capture = 'environment'; if (multiple) inp.multiple = true;
    inp.onchange = () => res([...inp.files]); inp.addEventListener('cancel', () => res([]));
    inp.click();
  });
}


/* ---------- Recherche ISBN (Google Books + Open Library) ---------- */
async function lookupISBN(raw) {
  let code = cleanCode(raw); if (code.length === 10) code = isbn10to13(code);
  let res = null;
  try {
    const r = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${code}`);
    const v = (await r.json()).items?.[0]?.volumeInfo;
    if (v) res = { title: v.title || '', subtitle: v.subtitle || '', creators: (v.authors || []).join(', '), publisher: v.publisher || '', year: (v.publishedDate || '').slice(0, 4), description: (v.description || '').slice(0, 600), genre: (v.categories || [])[0] || '', language: v.language || '', cover: v.imageLinks ? (v.imageLinks.thumbnail || v.imageLinks.smallThumbnail || '').replace('http:', 'https:').replace('&edge=curl', '') : '' };
  } catch {}
  if (!res || !res.cover) {
    try {
      const r = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${code}&format=json&jscmd=data`);
      const b = (await r.json())[`ISBN:${code}`];
      if (b) {
        const ol = { title: b.title || '', subtitle: b.subtitle || '', creators: (b.authors || []).map(a => a.name).join(', '), publisher: (b.publishers || [])[0]?.name || '', year: (b.publish_date || '').match(/\d{4}/)?.[0] || '', cover: b.cover?.large || b.cover?.medium || '' };
        res = res ? { ...ol, ...Object.fromEntries(Object.entries(res).filter(([, v]) => v)) } : ol;
      }
    } catch {}
  }
  if (res) { res.isbn = code; res.type = 'livre'; }
  return res;
}

/* ---------- Belles images en ligne (sans clé) ---------- */
// Livres, BD, mangas : Open Library (grande taille) puis Google Books en haute définition.
// Films, jeux vidéo, jeux de société, musique, figurines… : image principale de l'article Wikipédia (fr puis en),
// et pochette iTunes pour la musique. Une image n'est retenue que si elle se charge et fait au moins 200 px.
const imgOK = (src, min = 200) => new Promise(res => { if (!src) return res(false); const i = new Image(); i.referrerPolicy = 'no-referrer'; const t = setTimeout(() => res(false), 7000); i.onload = () => { clearTimeout(t); res(Math.max(i.naturalWidth, i.naturalHeight) >= min); }; i.onerror = () => { clearTimeout(t); res(false); }; i.src = src; });
const gbBig = u => String(u || '').replace('http:', 'https:').replace('&edge=curl', '').replace(/&zoom=\d/, '') + '&fife=w800';
// Indice de type ajouté à la recherche, dans la langue du wiki (un mot français fait échouer la recherche sur le wiki anglais)
const WIKI_HINT = {
  fr: { film: 'film', jeu_video: 'jeu vidéo', jeu_societe: 'jeu de société', musique: 'album', lego: 'LEGO', bd: 'bande dessinée', manga: 'manga', livre: 'roman' },
  en: { film: 'film', jeu_video: 'video game', jeu_societe: 'board game', musique: 'album', lego: 'LEGO', bd: 'comics', manga: 'manga', livre: 'novel' },
};
async function wikiQuery(lang, params) {
  const u = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages|description&piprop=thumbnail|original&pithumbsize=800&pilicense=any&${params}`;
  return Object.values((await (await fetch(u)).json()).query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
}
// L'article doit être du bon genre : « Injustice » (la notion) n'est pas la BD, « Avatar » (le film) n'est pas le jeu
const TYPE_DESC = { jeu_video: /video game|jeu vid[ée]o/i, film: /\bfilm|movie/i, musique: /album|single|\bep\b|soundtrack|bande originale/i, jeu_societe: /board game|card game|jeu de soci[ée]t[ée]|jeu de cartes/i, bd: /comic|bande dessin|graphic novel|manga|album/i, manga: /manga|comic|bande dessin/i, livre: /novel|book|roman|livre|essai|comic|bande dessin/i, lego: /lego/i, figurine: /figur|toy|action figure|statuette/i };
const rightKind = (p, type, strict) => { const re = TYPE_DESC[type]; if (!re) return true; if (!p.description) return !strict; return re.test(p.description); };
const pageImg = p => { const o = p.original?.source || '', small = p.original && Math.max(p.original.width || 0, p.original.height || 0) <= 1600; const u = (small ? o : p.thumbnail?.source) || o || ''; return /logo|\.svg|icon|wordmark|horizontal|banner|screenshot/i.test(u) ? '' : u; }; // image d'origine si elle est raisonnable (les vignettes recalculées sont parfois refusées)
// Les nombres d'un titre (« Année 2, 2e partie ») doivent se retrouver dans le titre trouvé : sinon c'est un autre tome
// Même tome = exactement les mêmes numéros (« Année 1, 1re partie » ≠ « Année 1, 2e partie »)

// Un ISBN saisi ou trouvé est parfois faux (celui d'un autre livre du même éditeur) : on le vérifie avant de s'en servir.
// Renvoie true (le titre correspond), false (c'est un autre livre) ou null (inconnu des bases).
const isbnCache = {};
async function isbnTitle(isbn) {
  if (isbn in isbnCache) return isbnCache[isbn];
  let t = null;
  try { const it = ((await (await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}&maxResults=1`)).json()).items || [])[0]?.volumeInfo; if (it?.title) t = `${it.title} ${it.subtitle || ''}`; } catch { }
  if (!t) try { const r = await fetch(`https://openlibrary.org/isbn/${isbn}.json`); if (r.ok) { const j = await r.json(); if (j.title) t = `${j.title} ${j.subtitle || ''}`; } } catch { }
  return (isbnCache[isbn] = t);
}
async function verifyIsbn(isbn, c) {
  const t = await isbnTitle(isbn); if (!t) return null;
  const want = wordsOf(c.title), shared = wordsOf(t).filter(w => want.includes(w) || wordsOf(c.series || '').includes(w)).length;
  return shared >= Math.min(2, want.length) && sameVolume(c.title, t) ? true : shared >= 1 && !numsOf(t).size ? null : false;
}
// Sans ISBN fiable : on cherche le bon tome dans Google Books et on prend SON ISBN (puis la couverture de cette édition)
async function findIsbnByTitle(c) {
  const want = wordsOf(c.title), first = (c.creators || '').split(',')[0].trim();
  for (const q of [...new Set([`intitle:${c.title}${first ? ' inauthor:' + first : ''}`, c.series && `${c.series} ${c.volume || ''} ${c.publisher || ''}`.trim(), `${c.title} ${c.publisher || ''}`.trim()].filter(Boolean))]) {
    try {
      const best = ((await (await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=10`)).json()).items || [])
        .map(v => { const vi = v.volumeInfo || {}, t = `${vi.title || ''} ${vi.subtitle || ''}`; return { vi, t, score: wordsOf(t).filter(w => want.includes(w)).length < Math.min(2, want.length) ? -1 : volScore(c.title, t) }; })
        .filter(x => x.score > 0).sort((a, b) => b.score - a.score); // le tome exact avant ceux qui contiennent seulement nos numéros
      for (const { vi } of best) { const id = (vi.industryIdentifiers || []).find(x => x.type === 'ISBN_13')?.identifier; if (id) return id; }
    } catch { }
  }
  try {
    const docs = (await (await fetch(`https://openlibrary.org/search.json?limit=10&fields=title,subtitle,isbn&q=${encodeURIComponent(c.title)}`)).json()).docs || [];
    const best = docs.map(d => ({ d, t: `${d.title || ''} ${d.subtitle || ''}` })).map(x => ({ ...x, sc: wordsOf(x.t).filter(w => want.includes(w)).length < Math.min(2, want.length) ? -1 : volScore(c.title, x.t) })).filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc);
    for (const { d } of best) { const id = (d.isbn || []).find(i => /^97[89]\d{10}$/.test(i)); if (id) return id; }
  } catch { }
  return '';
}

// Toutes les sources, dans l'ordre du plus fiable au moins sûr. strict : une seule image pour l'import ;
// sinon jusqu'à « max » images pour le sélecteur de la fiche (contrôles un peu plus souples).
async function coverCandidates(c, { max = 1, strict = true } = {}) {
  const out = [], seen = new Set();
  const add = async (u, min = 200) => { if (!u || seen.has(u) || out.length >= max) return; seen.add(u); if (await imgOK(u, min)) out.push(u); };
  const done = () => out.length >= max;
  const book = /^(livre|bd|manga)$/.test(c.type || ''), want = wordsOf(c.title);
  let isbn = cleanCode(c.isbn), verified = false;
  if (book && isbn && isBookCode(isbn)) { if (c.isbnChecked) verified = true; else { const v = await verifyIsbn(isbn, c); if (v === false) { c._badIsbn = isbn; isbn = ''; } else verified = v === true; } } // isbnChecked : ISBN vérifié à la main ou sur une source fiable
  if (book && (!isbn || !verified) && c.title) { const f = await findIsbnByTitle(c); if (f) { isbn = f; verified = true; if (cleanCode(c.isbn) !== f) c._foundIsbn = f; } }
  const titleOk = t => { const shared = wordsOf(t).filter(w => want.includes(w)).length; return shared >= (strict ? Math.min(2, want.length) : 1) && (!strict || sameVolume(c.title, t)); };
  if (book && isbn && isBookCode(isbn) && (verified || !strict)) { // un ISBN non vérifié ne sert qu'au sélecteur
    const i13 = isbn.length === 10 ? isbn10to13(isbn) : isbn, i10 = isbn.length === 10 ? isbn : isbn13to10(i13);
    if (i10) await add(`https://images-na.ssl-images-amazon.com/images/P/${i10}.01.LZZZZZZZ.jpg`, 250); // couverture de CETTE édition (souvent la française)
    if (!done()) await add(`https://covers.openlibrary.org/b/isbn/${i13}-L.jpg?default=false`, 250);
  }
  if (book && c.title && !done()) {
    const first = (c.creators || '').split(',')[0].trim();
    const queries = [...new Set([isbn && `isbn:${isbn}`, `intitle:${c.title}${first ? ' inauthor:' + first : ''}`, c.series && `${c.series} ${c.volume || ''} ${c.publisher || ''}`.trim(), c.title].filter(Boolean))];
    for (const q of queries) {
      if (done()) break;
      try {
        const items = ((await (await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=${strict ? 5 : 10}`)).json()).items || [])
          .map(v => ({ v, sc: volScore(c.title, `${v.volumeInfo?.title || ''} ${v.volumeInfo?.subtitle || ''}`) })).sort((a, b) => b.sc - a.sc).map(x => x.v);
        for (const v of items) {
          const vi = v.volumeInfo || {}, t = (vi.title || '') + ' ' + (vi.subtitle || '');
          if (!q.startsWith('isbn:') && !titleOk(t)) continue; // pas le même livre ou pas le même tome
          const il = vi.imageLinks; const raw = il && (il.extraLarge || il.large || il.medium || il.thumbnail || il.smallThumbnail);
          if (raw) await add(gbBig(raw), 250);
          if (done()) break;
        }
      } catch { }
    }
  }
  if (c.type === 'musique' && c.title && !done()) {
    try {
      const r = (await (await fetch(`https://itunes.apple.com/search?entity=album&limit=${strict ? 3 : 8}&term=${encodeURIComponent([c.creators, c.title].filter(Boolean).join(' '))}`)).json()).results || [];
      for (const al of r) { await add((al.artworkUrl100 || '').replace('100x100bb', '1000x1000bb')); if (done()) break; }
    } catch { }
  }
  // Open Library (recherche par titre) : connaît des éditions que Google Books n'a pas
  if (book && c.title && !done()) {
    try {
      const docs = (await (await fetch(`https://openlibrary.org/search.json?limit=10&fields=title,subtitle,cover_i&q=${encodeURIComponent(c.title)}`)).json()).docs || [];
      for (const d of docs.map(d => ({ d, sc: volScore(c.title, `${d.title || ''} ${d.subtitle || ''}`) })).sort((a, b) => b.sc - a.sc).map(x => x.d)) {
        if (!d.cover_i || !titleOk(`${d.title || ''} ${d.subtitle || ''}`)) continue;
        await add(`https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`, 250); if (done()) break;
      }
    } catch { }
  }
  // Wikipédia ne montre qu'UNE image pour toute une série : en automatique, jamais pour un tome numéroté (sinon 11 tomes = 11 fois la même)
  if (strict && book && (numsOf(c.title).size || String(c.volume || '').trim())) return out;
  const titles = [...new Set([c.originalTitle && norm(c.originalTitle) !== norm(c.title) ? c.originalTitle : '', c.title].filter(Boolean))]; // titre anglais d'abord
  const langs = /^(film|jeu_video|musique|jeu_societe)$/.test(c.type) ? ['en', 'fr'] : ['fr', 'en'];
  for (const title of titles) {
    const short = title.split(/\s[:–—-]\s|:\s/)[0].trim(), w2 = wordsOf(title);
    for (const lang of langs) {
      if (done()) return out;
      try {
        for (const t of [...new Set([title, short])]) for (const p of await wikiQuery(lang, `titles=${encodeURIComponent(t)}`)) if (rightKind(p, c.type, false)) await add(pageImg(p), 150);
        for (const q of [`${title} ${WIKI_HINT[lang][c.type] || ''}`.trim(), title]) {
          if (done()) break;
          for (const p of await wikiQuery(lang, `generator=search&gsrlimit=${strict ? 4 : 8}&gsrsearch=${encodeURIComponent(q)}`)) {
            const shared = wordsOf(p.title).filter(x => w2.includes(x)).length;
            if (shared < (strict ? Math.min(2, w2.length) : 1) || !rightKind(p, c.type, strict)) continue;
            await add(pageImg(p), 150); if (done()) break;
          }
        }
      } catch { }
    }
  }
  return out;
}
const findCover = async c => (await coverCandidates(c, { max: 1, strict: true }))[0] || '';
// Cherche l'image d'un objet enregistré et corrige son ISBN au passage (faux → retiré, retrouvé → enregistré)
async function coverForItem(it) {
  const c = { ...it, type: data.collections.find(x => x.id === it.collectionId)?.type || it.type || 'autre' };
  const u = await findCover(c).catch(() => '');
  if (c._badIsbn) { const b = c._badIsbn, b10 = b.length === 13 ? isbn13to10(b) : b; if (it.cover?.type === 'url' && (it.cover.src.includes(b) || (b10 && it.cover.src.includes(b10)))) it.cover = null; } // couverture d'un autre livre : retirée
  const other = o => o.id !== it.id && norm(o.title) !== norm(it.title);
  const sharedCover = src => data.items.some(o => other(o) && o.cover?.type === 'url' && o.cover.src === src);
  let url = u, changed = false;
  if (c._foundIsbn && data.items.some(o => other(o) && cleanCode(o.isbn) === c._foundIsbn)) { c._foundIsbn = ''; url = ''; } // ISBN déjà porté par un autre titre : douteux
  if (c._foundIsbn) { it.isbn = c._foundIsbn; changed = true; } else if (c._badIsbn) { it.isbn = ''; changed = true; }
  if (url && sharedCover(url) && /^(livre|bd|manga)$/.test(c.type)) url = ''; // déjà la couverture d'un autre titre
  const numbered = /^(livre|bd|manga)$/.test(c.type) && (seqOf(it.title).length || String(it.volume || '').trim());
  if (!url && it.cover?.type === 'url' && (sharedCover(it.cover.src) || (numbered && /wikimedia|wikipedia/.test(it.cover.src)))) { it.cover = null; changed = true; } // même image que d'autres tomes : fausse, Rocket à la place
  return { url, isbnChanged: changed };
}


/* ---------- UI : utilitaires ---------- */
let sheetOnClose = null;
// Une feuille = un calque de Cerveau (le bouton retour les referme une par une)
function openSheet(title, html, { onClose, re } = {}) {
  const pan = C.layer(title, `<div class="co co-sheet">${html}</div>`, { onClose: () => { onClose?.(); setTimeout(render); }, re: re || null });
  const body = $('.pb', pan); hydrateCovers(body); return body;
}
const closeSheet = then => C.closeLayer(then);
function go(v, id = '') { R = { v, id }; render(); }

// Sans image : Rocket garde la place, sur un fond aux couleurs de la collection
const rocketPH = (color, title = '') => `<div class="cph" style="--c:${color}"><i class="crn">ᚱ</i>${title ? `<span>${esc(title.slice(0, 40))}</span>` : ''}</div>`;
function placeholder(it) {
  const c = getColl(it.collectionId); const t = collType(c);
  return rocketPH(c?.color || t.color, it.title || '');
}
function coverHTML(it, { badges = true } = {}) {
  let b = '';
  if (badges) {
    if (it.tri) b += `<span class="badge pre">🛠️ ${esc(it.tri)}</span>`;
    else if (it.loan) b += `<span class="badge loan">Prêté</span>`;
    else if (it.status === 'souhait') b += `<span class="badge wish">Souhait</span>`;
    else if (it.status === 'precommande') b += `<span class="badge pre">Précommande</span>`;
    if (it.volume) b += `<span class="vol">#${esc(it.volume)}</span>`;
  }
  return `<div class="cover" data-cover="${esc(it.id)}">${placeholder(it)}${b}</div>`;
}
const io = 'IntersectionObserver' in window ? new IntersectionObserver(ents => { for (const e of ents) if (e.isIntersecting) { io.unobserve(e.target); loadCover(e.target); } }, { rootMargin: '200px' }) : null;
async function loadCover(el) {
  const it = getItem(el.dataset.cover) || el._item; if (!it?.cover) return;
  const u = await coverURL(it.cover); if (!u) return;
  const img = new Image(); img.alt = ''; img.referrerPolicy = 'no-referrer'; // pas de loading=lazy : une image hors page ne se charge jamais (l'observateur gère déjà le différé)
  img.onload = () => { const ph = el.querySelector('.cph'); if (ph) ph.replaceWith(img); };
  img.onerror = () => healCover(it, u, el); // image en ligne disparue ou refusée : on en cherche une autre
  img.src = u;
}
// Une image en ligne enregistrée ne s'affiche plus (fichier renommé sur Wikipédia, vignette refusée…) :
// l'appli cherche une nouvelle image, une seule fois par objet et par session, et l'enregistre si elle en trouve une.
const healed = new Set();
async function healCover(it, badUrl, el) {
  if (!it || it.cover?.type !== 'url' || healed.has(it.id) || !it.title) return;
  healed.add(it.id);
  const { url: u } = await coverForItem(it);
  if (!u || u === badUrl) return;
  it.cover = { type: 'url', src: u }; upsertItem(it);
  const img = new Image(); img.alt = ''; img.referrerPolicy = 'no-referrer';
  img.onload = () => { const ph = el?.querySelector('.cph'); if (ph) ph.replaceWith(img); };
  img.src = u;
}
function hydrateCovers(root = document) { for (const el of $$('.cover[data-cover]', root)) io ? io.observe(el) : loadCover(el); }
const creatorsOf = it => it.creators || '';
function itemCard(it) { return `<div class="it" data-open="${esc(it.id)}">${coverHTML(it)}<div class="ct">${esc(it.title || 'Sans titre')}</div><div class="cc">${esc(creatorsOf(it) || it.series || '')}</div></div>`; }
function itemRow(it) {
  const c = getColl(it.collectionId);
  const sub = [creatorsOf(it), it.series ? `${it.series}${it.volume ? ' #' + it.volume : ''}` : '', it.year].filter(Boolean).join(' · ');
  const st = it.loan ? `🤝 ${esc(it.loan.to)}` : it.status !== 'possede' ? STATUS[it.status] : (it.rating ? '★'.repeat(it.rating) : '');
  return `<div class="li" data-open="${esc(it.id)}">${coverHTML(it, { badges: false })}<div class="cmeta"><b>${esc(it.title || 'Sans titre')}</b><small>${esc(sub)}</small><small>${collType(c).icon} ${esc(c?.name || '')} ${st ? '· ' + st : ''}</small></div></div>`;
}
function bindOpen(root) { root.addEventListener('click', e => { const el = e.target.closest('[data-open]'); if (el) openDetail(el.dataset.open); }); }

/* ---------- Filtres / tri ---------- */
const filterItems = list => filterPure(list, ui);

/* ---------- Vues ---------- */
function render() {
  if (!V()) return; // la vue n'est pas a l'ecran (autre page de Cerveau)
  inRender = true;
  try {
    $('#selbar')?.remove(); // la barre de selection n'existe que dans les listes d'objets
    const { v, id } = R;
    $$('.co-tabs [data-r]').forEach(b => b.classList.toggle('on', b.dataset.r === (v === 'c' ? 'home' : v)));
    if (v === 'c' && getColl(id)) renderList(id);
    else if (v === 'all') renderList(null);
    else if (v === 'suivi') renderSuivi();
    else if (v === 'stats') renderStats();
    else renderHome();
  } finally { inRender = false; }
}


function renderHome() {
  setTitle('Collections');
  const items = data.items;
  const owned = items.filter(i => i.status === 'possede').length;
  const wish = items.filter(i => i.status !== 'possede').length;
  const lent = items.filter(i => i.loan).length;
  const recent = [...items].sort((a, b) => b.createdAt - a.createdAt).slice(0, 12);
  const toId = items.filter(i => i.tri);
  const tiles = data.collections.map(c => {
    const n = items.filter(i => i.collectionId === c.id).length;
    return `<button class="ctile" data-coll="${esc(c.id)}" style="--c:${c.color || collType(c).color}"><span class="ic">${c.icon || collType(c).icon}</span><span><b>${esc(c.name)}</b><small>${n} objet${n > 1 ? 's' : ''}</small></span></button>`;
  }).join('');
  V().innerHTML = `
    <label class="csearch">🔎<input id="homeQ" placeholder="Rechercher dans toutes les collections…" enterkeyhint="search"></label>
    <h2 class="sec">Mes collections</h2>
    ${data.collections.length ? '' : `<div class="card" style="margin-bottom:12px"><b>Bienvenue 👋</b><p class="chint" style="margin:6px 0 10px">Crée ta première collection en un tap, puis ajoute tes objets en photo : ils arrivent « à identifier » et le tri 🛠️ de l'accueil remplit les fiches.</p><div class="btns">${['livre', 'bd', 'manga', 'musique', 'film', 'jeu_video'].map(t => `<button class="btn line sm" data-preset="${t}">${TYPES[t].icon} ${TYPES[t].label}</button>`).join('')}</div></div>`}
    <div class="tiles">${tiles}<button class="ctile add" id="addColl"><span class="ic">＋</span><b>Nouvelle collection</b></button></div>
    ${toId.length ? `<h2 class="sec">🛠️ ${toId.length} à identifier</h2><p class="chint" style="margin-top:-4px">Le tri 🛠️ de l'accueil remplit ces fiches.</p><div class="row-scroll" id="toId">${toId.map(itemCard).join('')}</div>` : ''}
    ${recent.length ? `<h2 class="sec">Ajouts récents</h2><div class="row-scroll" id="recent">${recent.map(itemCard).join('')}</div>` : ''}`;
  $('#homeQ').addEventListener('keydown', e => { if (e.key === 'Enter') { ui.q = e.target.value; ui.filter = 'all'; saveUI(); go('all'); } });
  V().querySelectorAll('[data-coll]').forEach(b => b.onclick = () => go('c', b.dataset.coll));
  V().querySelectorAll('[data-preset]').forEach(b => b.onclick = () => { newCollection(b.dataset.preset); render(); });
  $('#addColl').onclick = () => openCollectionForm();
  if ($('#recent')) bindOpen($('#recent'));
  if ($('#toId')) bindOpen($('#toId'));
  hydrateCovers(V());
}

/* ---------- Sélection multiple et modifications en lot ---------- */
let selMode = false; const sel = new Set();
function bindSelection(root, list, redraw) {
  root.querySelectorAll('[data-open]').forEach(el => el.classList.toggle('picked', sel.has(el.dataset.open)));
  let timer = null, longDone = false;
  // appui long sur un objet : passe en mode sélection
  root.addEventListener('pointerdown', e => { const el = e.target.closest('[data-open]'); if (!el || selMode) return; longDone = false; timer = setTimeout(() => { longDone = true; selMode = true; sel.add(el.dataset.open); navigator.vibrate?.(15); redraw(); }, 480); });
  ['pointerup', 'pointerleave', 'pointercancel', 'scroll'].forEach(ev => root.addEventListener(ev, () => clearTimeout(timer), { passive: true }));
  root.addEventListener('click', e => {
    const el = e.target.closest('[data-open]'); if (!el) return;
    if (longDone) { longDone = false; return; }
    if (!selMode) return openDetail(el.dataset.open);
    const id = el.dataset.open; sel.has(id) ? sel.delete(id) : sel.add(id); el.classList.toggle('picked', sel.has(id)); drawSelBar(list, redraw);
  });
  drawSelBar(list, redraw);
}
function drawSelBar(list, redraw) {
  let bar = $('#selbar');
  if (!selMode) { bar?.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'selbar'; bar.className = 'selbar'; $('.co').appendChild(bar); }
  const n = sel.size;
  bar.innerHTML = `<div class="crow"><b>${n} sélectionné${n > 1 ? 's' : ''}</b><button class="btn line sm" data-s="all">${n === list.length ? 'Aucun' : 'Tout'}</button><button class="btn line sm" data-s="close">✕</button></div>
    <div class="crow"><button class="btn sm" data-s="edit" ${n ? '' : 'disabled'}>✎ Modifier</button><button class="btn line sm" data-s="images" ${n ? '' : 'disabled'}>🌐 Images auto</button><button class="btn line sm" data-s="tri" ${n ? '' : 'disabled'}>🛠️ À identifier</button><button class="btn line sm" data-s="del" style="color:#ff4f5e" ${n ? '' : 'disabled'}>🗑</button></div>`;
  bar.onclick = async e => {
    const a = e.target.closest('[data-s]')?.dataset.s; if (!a) return;
    const items = data.items.filter(i => sel.has(i.id));
    if (a === 'all') { if (sel.size === list.length) sel.clear(); else list.forEach(i => sel.add(i.id)); redraw(); }
    else if (a === 'close') { selMode = false; sel.clear(); bar.remove(); redraw(); }
    else if (a === 'edit') batchEdit(items, redraw);
    else if (a === 'images') batchImages(items, redraw);
    else if (a === 'tri') markToIdentify(items, redraw);
    else if (a === 'del') { if (!confirm(`Supprimer ${items.length} objet(s) ? C'est définitif.`)) return; items.forEach(i => deleteItem(i.id)); sel.clear(); toast(`${items.length} objet(s) supprimé(s)`); redraw(); }
  };
}
// Modifier en lot : seuls les champs remplis sont appliqués, les autres ne bougent pas
function batchEdit(items, redraw) {
  const keep = '— ne pas changer —';
  openSheet(`Modifier ${items.length} objet${items.length > 1 ? 's' : ''}`, `
    <p class="chint" style="margin-top:0">Seuls les champs que tu remplis sont appliqués à tous les objets sélectionnés.</p>
    <div class="field"><label>Collection</label><select id="bColl"><option value="">${keep}</option>${collOptions('', { allowNew: true })}</select></div>
    <div class="cols"><div class="field"><label>Statut</label><select id="bStatus"><option value="">${keep}</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
    <div class="field"><label>Format</label><input id="bFormat" placeholder="${keep}"></div></div>
    <div class="cols"><div class="field"><label>Série</label><input id="bSeries" list="dlSeries" placeholder="${keep}"></div>
    <div class="field"><label>Éditeur / studio</label><input id="bPublisher" placeholder="${keep}"></div></div>
    <div class="cols"><div class="field"><label>Emplacement</label><input id="bLocation" placeholder="${keep}"></div>
    <div class="field"><label>Ajouter des tags</label><input id="bTags" placeholder="ex. switch, à revendre"></div></div>
    <label class="field" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="bNumber"> Numéroter les tomes dans l'ordre de la sélection (1, 2, 3…)</label>
    <button class="btn block" id="bApply">Appliquer</button>`);
  $('#bApply').onclick = () => {
    let coll = $('#bColl').value; if (coll.startsWith('new:')) coll = newCollection(coll.slice(4)).id;
    const v = id => $(id).value.trim(), tags = v('#bTags').split(',').map(t => t.trim()).filter(Boolean);
    const ordered = [...sel].map(id => items.find(i => i.id === id)).filter(Boolean);
    ordered.forEach((it, k) => {
      if (coll) it.collectionId = coll;
      if (v('#bStatus')) it.status = v('#bStatus');
      for (const [f, id] of [['format', '#bFormat'], ['series', '#bSeries'], ['publisher', '#bPublisher'], ['location', '#bLocation']]) if (v(id)) it[f] = v(id);
      if (tags.length) it.tags = [...new Set([...(it.tags || []), ...tags])];
      if ($('#bNumber').checked) it.volume = String(k + 1);
    });
    upsertItems(ordered); closeSheet(); toast(`${ordered.length} objet(s) modifié(s)`); redraw();
  };
}
// Images en lot : recherche stricte (bon tome, bonne édition), on garde l'image actuelle si rien de sûr
async function batchImages(items, redraw) {
  const body = openSheet('Images automatiques', `<div class="spinner"></div><p class="chint" style="text-align:center" id="bMsg">…</p>`);
  let found = 0; const changed = [];
  for (let k = 0; k < items.length; k++) {
    if ($('#bMsg')) $('#bMsg').textContent = `Recherche ${k + 1}/${items.length} · ${found} trouvée(s)`;
    const it = items[k], { url: u, isbnChanged } = await coverForItem(it);
    if (u && u !== it.cover?.src) { it.cover = { type: 'url', src: u }; found++; }
    if ((u && it.cover?.src === u) || isbnChanged) changed.push(it);
  }
  if (changed.length) upsertItems(changed);
  closeSheet(); toast(`${found} image(s) trouvée(s) sur ${items.length}`); redraw();
}
// Marque les objets choisis « à identifier » : le tri 🛠️ de l'accueil complétera leurs fiches
function markToIdentify(items, redraw) {
  for (const it of items) it.tri = 'à identifier';
  upsertItems(items); toast(`${items.length} objet(s) à identifier 🛠️`); redraw();
}

function renderList(collId) {
  const c = collId ? getColl(collId) : null;
  setTitle(c ? `${c.icon || collType(c).icon} ${c.name}` : 'Tous les objets');
  const base = c ? data.items.filter(i => i.collectionId === c.id) : data.items;
  const list = filterItems(base);
  const F = { all: 'Tous', possede: 'Possédés', souhait: 'Souhaits', pret: 'Prêtés', encours: 'À faire / en cours' };
  V().innerHTML = `
    <label class="csearch">🔎<input id="q" value="${esc(ui.q)}" placeholder="Titre, auteur, série, ISBN, tag…" enterkeyhint="search"><button class="chip" id="clearQ" ${ui.q ? '' : 'hidden'}>✕</button></label>
    <div class="cchips">${Object.entries(F).map(([k, v]) => `<button class="chip ${ui.filter === k ? 'on' : ''}" data-f="${k}">${v}</button>`).join('')}</div>
    <div class="toolbar">
      <select id="sort">${Object.entries({ recent: 'Ajout récent', title: 'Titre', creator: 'Auteur / artiste', series: 'Série & tome', year: 'Année', rating: 'Note' }).map(([k, v]) => `<option value="${k}" ${ui.sort === k ? 'selected' : ''}>Tri : ${v}</option>`).join('')}</select>
      <div class="cseg"><button data-v="grid" class="${ui.view === 'grid' ? 'on' : ''}">▦</button><button data-v="list" class="${ui.view === 'list' ? 'on' : ''}">☰</button></div>
      <button class="btn line sm" id="selToggle" title="Sélectionner plusieurs objets">${selMode ? 'Terminer' : '☑︎ Sélection'}</button>
      ${c ? `<button class="btn line sm" id="editColl">⋯</button>` : ''}
    </div>
    <div class="count">${list.length} objet${list.length > 1 ? 's' : ''}${list.length !== base.length ? ` sur ${base.length}` : ''}</div>
    <div id="items" class="${ui.view === 'grid' ? 'grid' : 'clist'}${selMode ? ' selmode' : ''}">${list.map(ui.view === 'grid' ? itemCard : itemRow).join('')}</div>
    ${!base.length ? `<div class="cempty"><div class="big">${c ? c.icon || collType(c).icon : '📚'}</div><p>Rien ici pour l'instant.</p><button class="btn" id="emptyAdd">＋ Ajouter un objet</button></div>` : ''}`;
  let qt; $('#q').addEventListener('input', e => { clearTimeout(qt); qt = setTimeout(() => { ui.q = e.target.value; saveUI(); const pos = e.target.selectionStart; renderList(collId); const q = $('#q'); q.focus(); q.setSelectionRange(pos, pos); }, 250); });
  $('#clearQ').onclick = e => { e.preventDefault(); ui.q = ''; saveUI(); renderList(collId); };
  V().querySelectorAll('[data-f]').forEach(b => b.onclick = () => { ui.filter = b.dataset.f; saveUI(); renderList(collId); });
  V().querySelectorAll('[data-v]').forEach(b => b.onclick = () => { ui.view = b.dataset.v; saveUI(); renderList(collId); });
  $('#sort').onchange = e => { ui.sort = e.target.value; saveUI(); renderList(collId); };
  if ($('#editColl')) $('#editColl').onclick = () => openCollectionForm(c);
  if ($('#emptyAdd')) $('#emptyAdd').onclick = () => openAddMenu(collId);
  bindSelection($('#items'), list, () => renderList(collId));
  $('#selToggle').onclick = () => { selMode = !selMode; if (!selMode) sel.clear(); renderList(collId); };
  hydrateCovers(V());
}

function renderSuivi() {
  setTitle('Suivi');
  const loans = data.items.filter(i => i.loan).sort((a, b) => (a.loan.due || '9') < (b.loan.due || '9') ? -1 : 1);
  const wish = data.items.filter(i => i.status !== 'possede').sort((a, b) => b.createdAt - a.createdAt);
  const inprog = data.items.filter(i => i.progress === 'en_cours');
  const gaps = seriesGaps();
  const t = todayISO();
  V().innerHTML = `<div id="suiviWrap">
    <h2 class="sec">🤝 Prêts en cours <span>${loans.length}</span></h2>
    ${loans.length ? loans.map(it => `<div class="li card" style="display:flex;gap:12px;align-items:center;margin-bottom:8px">${coverHTML(it, { badges: false }).replace('class="cover"', 'class="cover" style="width:48px;flex:none"')}<div class="cmeta" style="flex:1;min-width:0" data-open="${esc(it.id)}"><b>${esc(it.title)}</b><small>à <b>${esc(it.loan.to)}</b> depuis le ${esc(it.loan.date ? new Date(it.loan.date).toLocaleDateString('fr-FR') : '?')}</small>${it.loan.due ? `<small class="${it.loan.due < t ? 'overdue' : ''}">retour prévu : ${new Date(it.loan.due).toLocaleDateString('fr-FR')}${it.loan.due < t ? ' — en retard' : ''}</small>` : ''}</div><button class="btn sm" data-ret="${esc(it.id)}">Rendu</button></div>`).join('') : '<p class="chint">Aucun prêt en cours.</p>'}
    <h2 class="sec">📖 En cours <span>${inprog.length}</span></h2>
    ${inprog.length ? `<div class="row-scroll" id="inprog">${inprog.map(itemCard).join('')}</div>` : '<p class="chint">Rien en cours.</p>'}
    <h2 class="sec">🧩 Séries incomplètes <span>${gaps.length}</span></h2>
    ${gaps.length ? `<div class="card">${gaps.map((g, i) => `<div class="gap"><div><b>${esc(g.series)}</b><br><small class="chint">${g.vols.size}/${g.max} · manquants : ${g.missing.slice(0, 15).join(', ')}${g.missing.length > 15 ? '…' : ''}</small></div><button class="btn line sm" data-gap="${i}">＋ Souhaits</button></div>`).join('')}</div>` : '<p class="chint">Aucun trou détecté dans tes séries numérotées.</p>'}
    <h2 class="sec">💜 Liste de souhaits <span>${wish.length}</span></h2>
    ${wish.length ? `<div class="clist" id="wish">${wish.map(itemRow).join('')}</div>` : '<p class="chint">Ta liste de souhaits est vide.</p>'}</div>`;
  V().querySelectorAll('[data-ret]').forEach(b => b.onclick = e => { e.stopPropagation(); const it = getItem(b.dataset.ret); addHistory(it, `Rendu par ${it.loan.to}`); it.loan = null; upsertItem(it); toast('Marqué comme rendu'); render(); });
  V().querySelectorAll('[data-gap]').forEach(b => b.onclick = () => { const g = gaps[+b.dataset.gap]; addMissingAsWish(g); render(); });
  bindOpen($('#suiviWrap'));
  hydrateCovers(V());
}
const seriesGaps = () => seriesGapsPure(data.items);
function addMissingAsWish(g) { const list = missingAsWishes(g); upsertItems(list); toast(`${list.length} tome(s) ajouté(s) aux souhaits`); }

function renderStats() {
  setTitle('Statistiques');
  const items = data.items, st = statsPure(items, data.collections);
  const maxC = Math.max(1, ...st.byColl.map(x => x.n)), maxCr = Math.max(1, ...st.topCr.map(x => x[1])), maxM = Math.max(1, ...st.months.map(m => m.n));
  V().innerHTML = `
    <div class="kpis"><div class="kpi"><b>${st.owned}</b><span>objets possédés</span></div><div class="kpi"><b>${data.collections.length}</b><span>collections</span></div><div class="kpi"><b>${st.done}</b><span>terminés</span></div></div>
    <div class="kpis two"><div class="kpi"><b>${money(st.paid) || '0 €'}</b><span>dépensés</span></div><div class="kpi"><b>${money(st.value) || '0 €'}</b><span>valeur estimée</span></div></div>
    <h2 class="sec">Par collection</h2><div class="card bars">${st.byColl.map(x => `<div class="cbar"><span>${esc(`${x.c.icon || collType(x.c).icon} ${x.c.name}`)}</span><span class="b"><i style="width:${x.n / maxC * 100}%"></i></span><em>${x.n}</em></div>`).join('') || '<p class="chint">—</p>'}</div>
    <h2 class="sec">Ajouts sur 12 mois</h2>
    <div class="card months">${st.months.map(m => `<div><small class="chint">${m.n || ''}</small><i style="height:${m.n / maxM * 80}%"></i><small class="chint">${esc(m.label)}</small></div>`).join('')}</div>
    <h2 class="sec">Auteurs / artistes favoris</h2><div class="card bars">${st.topCr.map(([n, c]) => `<div class="cbar"><span>${esc(n)}</span><span class="b"><i style="width:${c / maxCr * 100}%"></i></span><em>${c}</em></div>`).join('') || '<p class="chint">—</p>'}</div>
    <h2 class="sec">Données</h2>
    <div class="card"><div class="btns"><button class="btn line sm" id="expJson">⬇︎ Sauvegarde JSON</button><button class="btn line sm" id="expCsv">⬇︎ Export CSV</button><button class="btn line sm" id="imp">⬆︎ Importer (JSON / CSV Libib)</button></div><p class="chint">${items.length} objets · fichier <code>${esc(FILE)}</code></p></div>`;
  $('#expJson').onclick = () => download(`collections-${todayISO()}.json`, JSON.stringify(data, null, 1), 'application/json');
  $('#expCsv').onclick = () => download(`collections-${todayISO()}.csv`, toCSV(data.items, id => getColl(id)?.name), 'text/csv');
  $('#imp').onclick = openImport;
}

/* ---------- Détail d'un objet ---------- */
/* ---------- Sessions de jeu : chrono par objet, temps cumulé dans la fiche ---------- */
const playTxt = sec => sec >= 3600 ? `${Math.floor(sec / 3600)} h ${String(Math.floor(sec % 3600 / 60)).padStart(2, '0')}` : `${Math.max(1, Math.round(sec / 60))} min`;
const playTotal = it => (it.sessions || []).reduce((a, x) => a + x.s, 0);
const playing = () => C.read('col.play', null);
const clock = sec => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
const canPlay = c => ['jeu_video', 'jeu_societe'].includes(c?.type);
function playHTML(it, c) {
  const p = playing();
  if (p?.id === it.id) return `<div class="playbox">🎮 En jeu depuis <b id="pTime">${clock(Math.round((now() - p.t0) / 1000))}</b><button class="btn sm" id="pStop">Terminer la session</button></div>`;
  return canPlay(c) ? `<button class="btn line sm" id="play">🎮 Jouer</button>` : '';
}
function playBind(it) {
  if ($('#play')) $('#play').onclick = () => { if (playing()) return toast('Une session est déjà en cours sur un autre jeu'); C.write('col.play', { id: it.id, t0: now() }); openDetail(it.id); };
  if ($('#pStop')) $('#pStop').onclick = () => {
    const p = playing(), sec = Math.max(60, Math.round((now() - p.t0) / 1000)); C.write('col.play', null);
    it.sessions = [...(it.sessions || []), { d: todayISO(), s: sec }].slice(-200); if (!it.progress) it.progress = 'en_cours';
    upsertItem(it); toast(`Session de ${playTxt(sec)} notée. Au total : ${playTxt(playTotal(it))}.`); openDetail(it.id);
  };
  if ($('#pTime')) { const p = playing(), t = setInterval(() => { const e = document.getElementById('pTime'); if (!e) return clearInterval(t); e.textContent = clock(Math.round((now() - p.t0) / 1000)); }, 1000); }
}
function addHistory(it, txt) { it.history = [...(it.history || []), { at: now(), txt }].slice(-30); }
function openDetail(id) {
  const it = getItem(id); if (!it) return;
  const c = getColl(it.collectionId); const T = collType(c);
  const t = todayISO();
  const rows = [
    [T.creator, it.creators], ['Série', it.series ? `${it.series}${it.volume ? ' — tome ' + it.volume : ''}` : ''], ['Éditeur', it.publisher], ['Année', it.year], ['Format', it.format], ['Genre', it.genre], ['Langue', it.language],
    ['ISBN / EAN', it.isbn], ['État', it.condition ? CONDITION[it.condition] : ''], ['Avancement', it.progress ? PROGRESS[it.progress] : ''], ['Emplacement', it.location], ['Exemplaires', it.copies > 1 ? it.copies : ''],
    ['Temps de jeu', playTotal(it) ? `${playTxt(playTotal(it))} en ${it.sessions.length} session${it.sessions.length > 1 ? 's' : ''}` : ''], ['Prix payé', money(it.pricePaid)], ['Valeur', money(it.value)], ['Acquis le', it.acquiredAt ? new Date(it.acquiredAt).toLocaleDateString('fr-FR') : ''], ['Ajouté le', fmtDate(it.createdAt)],
  ].filter(r => r[1]);
  const body = openSheet(it.title || 'Objet', `
    <div class="detail-top">${coverHTML(it)}<div><h3>${esc(it.title)}</h3>${it.subtitle ? `<div class="chint">${esc(it.subtitle)}</div>` : ''}<div style="margin:6px 0">${esc(it.creators)}</div>
      <span class="ctag">${T.icon} ${esc(c?.name || '')}</span><span class="ctag">${STATUS[it.status]}</span>
      <div class="stars" id="stars">${[1, 2, 3, 4, 5].map(n => `<button data-r="${n}" class="${n <= (it.rating || 0) ? 'on' : ''}">★</button>`).join('')}</div></div></div>
    ${it.loan ? `<div class="loanbox">🤝 Prêté à <b>${esc(it.loan.to)}</b> le ${new Date(it.loan.date).toLocaleDateString('fr-FR')}${it.loan.due ? ` · retour ${new Date(it.loan.due).toLocaleDateString('fr-FR')} ${it.loan.due < t ? '<span class="overdue">(en retard)</span>' : ''}` : ''}<div style="margin-top:8px"><button class="btn sm" id="ret">Marquer comme rendu</button></div></div>` : ''}
    ${playHTML(it, c)}
    ${it.description ? `<p>${esc(it.description)}</p>` : ''}
    <dl class="kv">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
    ${(it.tags || []).length ? `<div>${it.tags.map(x => `<span class="ctag"># ${esc(x)}</span>`).join('')}</div>` : ''}
    ${it.notes ? `<div class="card" style="margin:12px 0;white-space:pre-wrap">${esc(it.notes)}</div>` : ''}
    <div class="btns" style="margin-top:14px">
      <button class="btn" id="edit">✏️ Modifier</button>
      ${it.loan ? '' : `<button class="btn line" id="lend">🤝 Prêter</button>`}
      ${it.status !== 'possede' ? `<button class="btn line" id="got">✅ Je l'ai !</button>` : ''}
    </div>
    <div class="btns" style="margin-top:8px">
      ${it.series && parseInt(it.volume) ? `<button class="btn line sm" id="next">＋ Tome ${parseInt(it.volume) + 1}</button>` : ''}
      <button class="btn line sm" id="dup">⧉ Dupliquer</button>
      <button class="btn bad sm" id="del">🗑 Supprimer</button>
    </div>
    ${(it.history || []).length ? `<details class="cmore"><summary>Historique</summary>${it.history.slice().reverse().map(h => `<div class="chint">${fmtDate(h.at)} — ${esc(h.txt)}</div>`).join('')}</details>` : ''}`, { re: { path: '@coi:' + it.id, ouvre: () => openDetail(it.id) } });
  playBind(it);
  body.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const n = +b.dataset.r; it.rating = it.rating === n ? 0 : n; upsertItem(it); body.querySelectorAll('[data-r]').forEach(x => x.classList.toggle('on', +x.dataset.r <= it.rating)); render(); });
  $('#edit').onclick = () => openItemForm(it);
  if ($('#lend')) $('#lend').onclick = () => openLend(it);
  if ($('#ret')) $('#ret').onclick = () => { addHistory(it, `Rendu par ${it.loan.to}`); it.loan = null; upsertItem(it); render(); openDetail(it.id); };
  if ($('#got')) $('#got').onclick = () => { it.status = 'possede'; it.acquiredAt = it.acquiredAt || todayISO(); addHistory(it, 'Acquis'); upsertItem(it); render(); openDetail(it.id); toast('Ajouté à ta collection 🎉'); };
  if ($('#next')) $('#next').onclick = () => { const v = parseInt(it.volume) + 1; openItemForm({ ...blankItem(it.collectionId), title: `${it.series} — Tome ${v}`, series: it.series, volume: String(v), creators: it.creators, publisher: it.publisher, format: it.format, genre: it.genre, language: it.language }, true); };
  $('#dup').onclick = () => openItemForm({ ...structuredClone(it), id: uid(), cover: it.cover?.type === 'url' ? it.cover : null, loan: null, history: [], createdAt: now() }, true);
  $('#del').onclick = () => { if (confirm(`Supprimer « ${it.title} » ?`)) { deleteItem(it.id); closeSheet(); render(); toast('Supprimé'); } };
}
function openLend(it) {
  const people = [...new Set(data.items.flatMap(i => [i.loan?.to, ...(i.history || []).map(h => (h.txt.match(/^Prêté à (.+)$/) || [])[1])]).filter(Boolean))];
  const due = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  const b = openSheet('Prêter « ' + it.title + ' »', `
    <div class="field"><label>À qui ?</label><input id="lto" list="lpeople" placeholder="Prénom"><datalist id="lpeople">${people.map(p => `<option value="${esc(p)}">`).join('')}</datalist></div>
    <div class="cols"><div class="field"><label>Date du prêt</label><input type="date" id="ldate" value="${todayISO()}"></div><div class="field"><label>Retour prévu</label><input type="date" id="ldue" value="${due}"></div></div>
    <button class="btn block" id="lok">Enregistrer le prêt</button>`);
  $('#lok').onclick = () => { const to = $('#lto').value.trim(); if (!to) return toast('Indique un nom'); it.loan = { to, date: $('#ldate').value || todayISO(), due: $('#ldue').value || '' }; addHistory(it, `Prêté à ${to}`); upsertItem(it); render(); openDetail(it.id); };
  setTimeout(() => $('#lto')?.focus(), 200);
}

/* ---------- Formulaire objet ---------- */
function collOptions(sel, { allowNew = false, newType = '' } = {}) {
  let h = data.collections.map(c => `<option value="${esc(c.id)}" ${c.id === sel ? 'selected' : ''}>${c.icon || collType(c).icon} ${esc(c.name)}</option>`).join('');
  if (allowNew) h += Object.entries(TYPES).map(([k, t]) => `<option value="new:${k}" ${sel === 'new:' + k ? 'selected' : ''}>➕ Nouvelle : ${t.label}</option>`).join('');
  return h;
}
function openItemForm(src, isNew = !getItem(src.id), startBlob = null) {
  const it = structuredClone(src);
  let newCoverBlob = null, newCoverURL = null;
  const c = getColl(it.collectionId);
  const T = collType(c);
  const allTags = [...new Set(data.items.flatMap(i => i.tags || []))];
  const locs = [...new Set(data.items.map(i => i.location).filter(Boolean))];
  const seriesList = [...new Set(data.items.map(i => i.series).filter(Boolean))];
  const f = (id, label, val, attrs = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" value="${esc(val)}" ${attrs}></div>`;
  const sel = (id, label, obj, val) => `<div class="field"><label for="${id}">${label}</label><select id="${id}">${Object.entries(obj).map(([k, v]) => `<option value="${k}" ${k === (val || '') ? 'selected' : ''}>${v}</option>`).join('')}</select></div>`;
  const body = openSheet(isNew ? 'Nouvel objet' : 'Modifier', `
    <div class="detail-top" style="align-items:flex-start;margin-bottom:12px"><div id="fcov" style="width:110px;flex:none">${coverHTML(it, { badges: false })}</div>
      <div class="btns" style="flex-direction:column;flex:1">
        <button class="btn line sm" id="cCam">📷 Prendre une photo</button>
        <button class="btn line sm" id="cGal">🖼️ Galerie</button>
        <button class="btn line sm" id="cWeb">🌐 Choisir une image en ligne</button>
        <button class="btn line sm" id="cUrl">🔗 Image par URL</button>
      </div></div>
    <div id="coverPick" hidden></div>
    <div class="field"><label>Collection</label><select id="fColl">${collOptions(it.collectionId || ui.lastCollection, { allowNew: true })}</select></div>
    ${f('fTitle', 'Titre *', it.title)}
    ${f('fCreators', T.creator + '(s)', it.creators)}
    <div class="cols"><div class="field"><label for="fSeries">Série</label><input id="fSeries" list="dlSeries" value="${esc(it.series)}"><datalist id="dlSeries">${seriesList.map(s => `<option value="${esc(s)}">`).join('')}</datalist></div>${f('fVolume', 'Tome / n°', it.volume, 'inputmode="numeric"')}</div>
    <div class="cols">${sel('fStatus', 'Statut', STATUS, it.status)}${sel('fProgress', 'Avancement', PROGRESS, it.progress)}</div>
    <div class="cols"><div class="field"><label for="fIsbn">ISBN / EAN</label><input id="fIsbn" value="${esc(it.isbn)}" inputmode="numeric"></div><div class="field"><label>&nbsp;</label><button class="btn line block" id="fLookup">🔎 Compléter</button></div></div>
    <details class="cmore" ${isNew ? '' : 'open'}><summary>Plus de détails</summary>
      ${f('fSubtitle', 'Sous-titre', it.subtitle)}
      <div class="cols">${f('fPublisher', 'Éditeur / label / studio', it.publisher)}${f('fYear', 'Année', it.year, 'inputmode="numeric"')}</div>
      <div class="cols">${f('fFormat', 'Format / support', it.format)}${f('fGenre', 'Genre', it.genre)}</div>
      <div class="cols">${f('fLanguage', 'Langue', it.language)}${sel('fCondition', 'État', CONDITION, it.condition)}</div>
      <div class="field"><label for="fTags">Tags (séparés par des virgules)</label><input id="fTags" list="dlTags" value="${esc((it.tags || []).join(', '))}"><datalist id="dlTags">${allTags.map(s => `<option value="${esc(s)}">`).join('')}</datalist></div>
      <div class="cols"><div class="field"><label for="fLoc">Emplacement</label><input id="fLoc" list="dlLoc" value="${esc(it.location)}" placeholder="ex. Salon, étagère 2"><datalist id="dlLoc">${locs.map(s => `<option value="${esc(s)}">`).join('')}</datalist></div>${f('fCopies', 'Exemplaires', it.copies || 1, 'type="number" min="1"')}</div>
      <div class="cols3">${f('fPaid', 'Prix payé €', it.pricePaid, 'inputmode="decimal"')}${f('fValue', 'Valeur €', it.value, 'inputmode="decimal"')}${f('fAcq', 'Acquis le', it.acquiredAt, 'type="date"')}</div>
      <div class="field"><label for="fDesc">Résumé</label><textarea id="fDesc">${esc(it.description)}</textarea></div>
    </details>
    <div class="field"><label for="fNotes">Notes perso</label><textarea id="fNotes" placeholder="Dédicace, édition limitée, où je l'ai trouvé…">${esc(it.notes)}</textarea></div>
    <div class="btns"><button class="btn" id="fSave">Enregistrer</button>${isNew ? '' : `<button class="btn line" id="fCancel">Annuler</button>`}</div>`,
    { onClose: () => { if (newCoverURL) setTimeout(() => URL.revokeObjectURL(newCoverURL), 5000); } });

  const setPreview = async url => { $('#fcov').innerHTML = `<div class="cover"><img src="${esc(url)}" alt="" referrerpolicy="no-referrer"></div>`; };
  if (it.cover && !getItem(it.id)) coverURL(it.cover).then(u => u && setPreview(u));
  const setBlob = blob => { newCoverBlob = blob; if (newCoverURL) URL.revokeObjectURL(newCoverURL); newCoverURL = URL.createObjectURL(blob); setPreview(newCoverURL); };
  if (startBlob) setBlob(startBlob); // ajout rapide par photo
  if (startBlob && isNew) setTimeout(() => $('#fTitle')?.focus(), 350);
  const fill = (o, overwrite = false) => {
    const map = { title: 'fTitle', subtitle: 'fSubtitle', creators: 'fCreators', series: 'fSeries', volume: 'fVolume', publisher: 'fPublisher', year: 'fYear', format: 'fFormat', genre: 'fGenre', language: 'fLanguage', description: 'fDesc', isbn: 'fIsbn' };
    for (const [k, id] of Object.entries(map)) { const el = $('#' + id); if (o[k] && (overwrite || !el.value.trim())) el.value = o[k]; }
    if (o.tags?.length && !$('#fTags').value.trim()) $('#fTags').value = o.tags.join(', ');
  };
  $('#cCam').onclick = async () => { const [file] = await pickImages({ camera: true }); if (file) setBlob(await canvasToBlob(drawScaled(await fileToImage(file), 900), 0.8)); };
  $('#cGal').onclick = async () => { const [file] = await pickImages(); if (file) setBlob(await canvasToBlob(drawScaled(await fileToImage(file), 900), 0.8)); };
  // Choix de la couverture : plusieurs images proposées (toutes sources), on touche celle qui correspond à son édition
  const pickBox = $('#coverPick');
  const searchCovers = async (q) => {
    const coll = data.collections.find(x => x.id === $('#fColl')?.value);
    const c = { type: coll?.type || it.type || 'autre', title: q || $('#fTitle').value.trim(), originalTitle: it.originalTitle || '', creators: $('#fCreators').value.trim(), series: $('#fSeries').value.trim(), volume: $('#fVolume')?.value.trim() || '', isbn: q ? '' : $('#fIsbn').value.trim() };
    pickBox.hidden = false;
    pickBox.innerHTML = `<div class="chint" style="margin:6px 0">Recherche de couvertures pour « ${esc(c.title)} »…</div><div class="spinner" style="margin:10px auto"></div>`;
    const list = await coverCandidates(c, { max: 9, strict: false }).catch(() => []);
    pickBox.innerHTML = `<div class="chint" style="margin:6px 0 8px">${list.length ? 'Touche la couverture de ton édition :' : 'Aucune image trouvée.'}</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${list.map(u => `<button type="button" class="pick" data-u="${esc(u)}" style="padding:0;border:2px solid transparent;border-radius:10px;overflow:hidden;background:var(--line);aspect-ratio:2/3"><img src="${esc(u)}" alt="" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:cover;display:block"></button>`).join('')}</div>
      <div style="display:flex;gap:6px;margin-top:10px"><input id="pickQ" placeholder="Autre recherche (titre, tome, éditeur…)" style="flex:1"><button type="button" class="btn line sm" id="pickGo">Chercher</button></div>`;
    pickBox.querySelectorAll('.pick').forEach(btn => btn.onclick = () => {
      pickBox.querySelectorAll('.pick').forEach(x => x.style.borderColor = 'transparent'); btn.style.borderColor = 'var(--acc)';
      it.cover = { type: 'url', src: btn.dataset.u }; newCoverBlob = null; setPreview(btn.dataset.u); toast('Couverture choisie ✓');
    });
    $('#pickGo').onclick = () => { const v = $('#pickQ').value.trim(); if (v) searchCovers(v); };
  };
  $('#cWeb').onclick = () => searchCovers('');
  $('#cUrl').onclick = () => { const u = prompt("URL de l'image :", it.cover?.type === 'url' ? it.cover.src : ''); if (u) { it.cover = { type: 'url', src: u.trim() }; newCoverBlob = null; setPreview(u.trim()); } };
  $('#fLookup').onclick = async () => {
    const code = cleanCode($('#fIsbn').value); if (!code) return toast('Saisis un ISBN / EAN');
    const btn = $('#fLookup'); btn.disabled = true; btn.textContent = '…';
    const r = isBookCode(code) ? await lookupISBN(code) : null;
    btn.disabled = false; btn.textContent = '🔎 Compléter';
    if (!r) return toast('Aucune fiche trouvée pour ce code');
    fill(r); if (r.cover && !it.cover && !newCoverBlob) { it.cover = { type: 'url', src: r.cover }; setPreview(r.cover); }
    toast('Fiche complétée');
  };
  if ($('#fCancel')) $('#fCancel').onclick = () => openDetail(it.id);
  $('#fSave').onclick = async () => {
    const title = $('#fTitle').value.trim(); if (!title) return toast('Le titre est obligatoire');
    let cid = $('#fColl').value;
    if (!cid) return toast('Choisis une collection');
    if (cid.startsWith('new:')) cid = newCollection(cid.slice(4)).id;
    const v = id => $('#' + id).value.trim();
    Object.assign(it, { collectionId: cid, title, subtitle: v('fSubtitle'), creators: v('fCreators'), series: v('fSeries'), volume: v('fVolume'), status: v('fStatus'), progress: v('fProgress'), isbn: cleanCode(v('fIsbn')),
      publisher: v('fPublisher'), year: v('fYear'), format: v('fFormat'), genre: v('fGenre'), language: v('fLanguage'), condition: v('fCondition'), tags: v('fTags').split(',').map(s => s.trim()).filter(Boolean),
      location: v('fLoc'), copies: Math.max(1, parseInt(v('fCopies')) || 1), pricePaid: v('fPaid').replace(',', '.'), value: v('fValue').replace(',', '.'), acquiredAt: v('fAcq'), description: v('fDesc'), notes: v('fNotes') });
    if (cleanCode(v('fIsbn')) !== cleanCode(src.isbn || '')) it.isbnChecked = !!cleanCode(v('fIsbn')); // ISBN tapé ou corrigé à la main : on lui fait confiance
    if (it.status === 'possede' && isNew && !it.acquiredAt) it.acquiredAt = todayISO();
    if (newCoverBlob) { const old = it.cover; it.cover = await storeCoverBlob(it.id, newCoverBlob); if (old?.type === 'repo') removeMedia(old.path); }
    if (isNew) { const d = findDuplicate(it); if (d && !confirm(`« ${d.title} » semble déjà présent. Ajouter quand même ?`)) return; }
    ui.lastCollection = cid; ui.lastStatus = it.status; saveUI();
    upsertItem(it); render(); openDetail(it.id); toast(isNew ? 'Ajouté ✓' : 'Enregistré ✓');
  };
}
const findDuplicate = (it, pool = data.items) => findDuplicatePure(it, pool);

/* ---------- Collections ---------- */
function openCollectionForm(c) {
  const isNew = !c; c = c ? { ...c } : { id: uid(), name: '', type: 'livre', icon: TYPES.livre.icon, color: TYPES.livre.color, createdAt: now() };
  const colors = ['#7c3aed', '#db2777', '#e11d48', '#ea580c', '#ca8a04', '#16a34a', '#0891b2', '#2563eb', '#4f46e5', '#64748b'];
  const n = data.items.filter(i => i.collectionId === c.id).length;
  openSheet(isNew ? 'Nouvelle collection' : 'Collection', `
    <div class="field"><label>Type</label><select id="cType">${Object.entries(TYPES).map(([k, t]) => `<option value="${k}" ${k === c.type ? 'selected' : ''}>${t.icon} ${t.label}</option>`).join('')}</select></div>
    <div class="field"><label>Nom</label><input id="cName" value="${esc(c.name)}" placeholder="ex. Mangas de Julien, Vinyles jazz…"></div>
    <div class="cols"><div class="field"><label>Icône (emoji)</label><input id="cIcon" value="${esc(c.icon)}" maxlength="4"></div><div class="field"><label>Couleur</label><div class="cchips" style="padding:4px 0">${colors.map(x => `<button class="chip ${x === c.color ? 'on' : ''}" data-col="${x}" style="background:${x};border-color:${x};width:30px;height:30px;padding:0"></button>`).join('')}</div></div></div>
    <div class="btns"><button class="btn" id="cSave">Enregistrer</button>${isNew ? '' : `<button class="btn bad" id="cDel">Supprimer${n ? ` (+${n} objets)` : ''}</button>`}</div>`);
  $('#cType').onchange = e => { const t = TYPES[e.target.value]; if (!$('#cName').value.trim() || Object.values(TYPES).some(x => x.label === $('#cName').value)) $('#cName').value = t.label; $('#cIcon').value = t.icon; };
  $$('[data-col]').forEach(b => b.onclick = () => { c.color = b.dataset.col; $$('[data-col]').forEach(x => x.classList.toggle('on', x === b)); });
  $('#cSave').onclick = () => { c.type = $('#cType').value; c.name = $('#cName').value.trim() || TYPES[c.type].label; c.icon = $('#cIcon').value.trim() || TYPES[c.type].icon; upsertCollection(c); closeSheet(() => { if (isNew) go('c', c.id); else render(); }); };
  if ($('#cDel')) $('#cDel').onclick = () => { if (confirm(`Supprimer la collection « ${c.name} »${n ? ` et ses ${n} objets` : ''} ? Action définitive.`)) { deleteCollection(c.id); closeSheet(() => { go('home'); }); } };
}

/* ---------- Ajout : menu ---------- */
function openAddMenu(preColl) {
  const sel = preColl || ui.lastCollection || '';
  const b = openSheet('Ajouter', `
    <div class="cols"><div class="field"><label>Dans la collection</label><select id="aColl">${collOptions(sel)}</select></div>
    <div class="field"><label>Statut</label><select id="aStatus">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === ui.lastStatus ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>
    <div class="menu">
      <button class="ai" id="mTriCam"><span class="ic">📸</span><span><b>Photo → à identifier</b><small>Prends l'objet en photo : la fiche est créée avec la photo, le tri 🛠️ de l'accueil la remplit ensuite</small></span></button>
      <button class="ai" id="mTriGal"><span class="ic">🖼️</span><span><b>Depuis la galerie → à identifier</b><small>Une ou plusieurs photos : une fiche par photo</small></span></button>
      <button id="mPhoto"><span class="ic">📷</span><span><b>Photo + je tape le titre</b><small>La photo devient l'image de la fiche, tu remplis toi-même</small></span></button>
      <button id="mScan"><span class="ic">▦</span><span><b>Scanner des codes-barres</b><small>En rafale, comme Libib : ISBN → fiche + couverture</small></span></button>
      <button id="mManual"><span class="ic">✍️</span><span><b>Saisie manuelle</b><small>Remplir la fiche soi-même</small></span></button>
    </div>`);
  const opts = () => { ui.lastStatus = $('#aStatus').value; saveUI(); return { coll: $('#aColl').value, status: $('#aStatus').value }; };
  // Photo(s) → une fiche par photo, statut « à identifier » : rien ne part ailleurs que dans ton dépôt
  const toIdentify = async camera => {
    const o = opts(), cid = o.coll || preColl || data.collections[0]?.id || '';
    if (!cid) { toast('Crée d\'abord une collection'); return; }
    const files = await pickImages({ camera, multiple: !camera });
    if (!files.length) return;
    const made = [];
    for (const f of files) {
      try { const it = { ...blankItem(cid), status: o.status, title: 'À identifier', tri: 'à identifier', source: 'photo' }; it.cover = await storeCoverBlob(it.id, await canvasToBlob(drawScaled(await fileToImage(f), 1568), 0.85)); made.push(it); } catch { }
    }
    if (!made.length) return toast('Photo illisible');
    upsertItems(made); closeSheet(); toast(`${made.length} objet${made.length > 1 ? 's' : ''} à identifier 🛠️`);
    go('c', cid);
  };
  $('#mTriCam').onclick = () => toIdentify(true);
  $('#mTriGal').onclick = () => toIdentify(false);
  $('#mScan').onclick = () => openScanner(opts());
  $('#mPhoto').onclick = async () => {
    const o = opts(), cid = o.coll || preColl || data.collections[0]?.id || '';
    if (!cid) { toast('Crée d\'abord une collection'); return; }
    const files = await pickImages({ multiple: true });
    if (!files.length) return;
    const blobs = [];
    for (const f of files) { try { blobs.push(await canvasToBlob(drawScaled(await fileToImage(f), 900), 0.8)); } catch { } }
    if (blobs.length === 1) return openItemForm({ ...blankItem(cid), status: o.status }, true, blobs[0]);
    // plusieurs photos : une fiche « À nommer » par photo, à compléter ensuite
    const made = [];
    for (let k = 0; k < blobs.length; k++) { const it = { ...blankItem(cid), status: o.status, title: `À nommer ${k + 1}`, tags: ['à nommer'] }; it.cover = await storeCoverBlob(it.id, blobs[k]); made.push(it); }
    upsertItems(made); closeSheet(); toast(`${made.length} fiches créées avec leur photo : touche-les pour taper le titre`);
    go('c', cid);
  };
  $('#mManual').onclick = () => { const o = opts(); let cid = o.coll || data.collections[0]?.id || ''; openItemForm({ ...blankItem(cid), status: o.status }, true); };
}

/* ---------- Scanner de codes-barres (rafale) ---------- */
async function openScanner(opts) {
  let stream = null, alive = true, timer = null;
  const scanned = []; // {code, state, data}
  const hasBD = 'BarcodeDetector' in window;
  const body = openSheet('Scanner', `
    ${hasBD ? `<div class="scanner"><video id="sv" playsinline muted></video><div class="aim"></div></div><p class="chint">Vise le code-barres : chaque code détecté s'ajoute à la liste.</p>` :
      `<div class="card"><b>Scan vidéo non disponible sur ce navigateur</b><p class="chint">(c'est le cas sur iPhone/Safari). Saisis le code à la main ci-dessous, ou ajoute l'objet en photo « à identifier ».</p></div>`}
    <div class="cols" style="margin-top:12px"><div class="field" style="margin:0"><input id="sCode" inputmode="numeric" placeholder="ISBN / EAN à la main"></div><button class="btn line" id="sAdd">Chercher</button></div>
    <div id="sList" style="margin-top:12px"></div>
    <button class="btn block" id="sSave" disabled>Ajouter</button>`,
    { onClose: () => { alive = false; clearTimeout(timer); stream?.getTracks().forEach(t => t.stop()); } });
  const draw = () => {
    $('#sList').innerHTML = scanned.map((s, i) => {
      const d = s.data; const dup = d && findDuplicate({ id: '_', isbn: s.code, title: d.title, collectionId: '' });
      return `<div class="li" style="display:flex;gap:10px;align-items:center;background:var(--card);border-radius:12px;padding:8px;margin-bottom:6px">
        <div class="cover" style="width:40px;flex:none">${d?.cover ? `<img src="${esc(d.cover)}" alt="" referrerpolicy="no-referrer">` : `<div class="cph" style="background:#a78bfa"><i style="font-size:16px">${s.state === 'busy' ? '⏳' : '▦'}</i></div>`}</div>
        <div class="cmeta" style="flex:1;min-width:0"><b>${esc(d?.title || (s.state === 'busy' ? 'Recherche…' : 'Non trouvé — à compléter'))}</b><small>${esc(d?.creators || '')} · ${esc(s.code)}</small>${dup ? `<small class="warn">⚠︎ déjà présent</small>` : ''}</div>
        <button class="icon-btn" data-rm="${i}">✕</button></div>`;
    }).join('');
    const n = scanned.length; const b = $('#sSave'); b.disabled = !n || scanned.some(s => s.state === 'busy'); b.textContent = `Ajouter ${n} objet${n > 1 ? 's' : ''}`;
  };
  $('#sList').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { scanned.splice(+b.dataset.rm, 1); draw(); } });
  const handle = async raw => {
    let code = cleanCode(raw); if (code.length === 10) code = isbn10to13(code);
    if (code.length < 8 || scanned.some(s => s.code === code)) return;
    navigator.vibrate?.(60);
    const s = { code, state: 'busy', data: null }; scanned.unshift(s); draw();
    s.data = isBookCode(code) ? await lookupISBN(code).catch(() => null) : null;
    s.state = 'done'; draw();
  };
  $('#sAdd').onclick = () => { handle($('#sCode').value); $('#sCode').value = ''; };
  $('#sCode').addEventListener('keydown', e => { if (e.key === 'Enter') $('#sAdd').click(); });
  $('#sSave').onclick = () => {
    let cid = opts.coll || data.collections.find(c => c.type === 'livre')?.id || data.collections[0]?.id;
    if (!cid) cid = newCollection('livre').id;
    const list = scanned.map(s => {
      const d = s.data || {};
      const it = { ...blankItem(cid), title: d.title || `Code ${s.code}`, subtitle: d.subtitle || '', creators: d.creators || '', publisher: d.publisher || '', year: d.year || '', isbn: s.code, description: d.description || '', genre: d.genre || '', language: d.language || '', status: opts.status, source: 'scan' };
      const m = (it.title).match(/^(.*?)(?:,|\s[-–—:]\s|\s)(?:t\.?|tome|vol\.?|volume|n°|#)\s*(\d+)\b/i);
      if (m) { it.series = m[1].trim(); it.volume = m[2]; }
      if (it.status === 'possede') it.acquiredAt = todayISO();
      if (d.cover) it.cover = { type: 'url', src: d.cover };
      return it;
    });
    upsertItems(list); ui.lastCollection = cid; saveUI(); closeSheet(); render();
    toast(`${list.length} objet${list.length > 1 ? 's' : ''} ajouté${list.length > 1 ? 's' : ''} ✓`);
  };
  draw();
  if (hasBD) {
    try {
      const formats = (await BarcodeDetector.getSupportedFormats?.()) || [];
      const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'].filter(f => !formats.length || formats.includes(f)) });
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } });
      if (!alive) { stream.getTracks().forEach(t => t.stop()); return; }
      const v = $('#sv'); v.srcObject = stream; await v.play();
      const loop = async () => { if (!alive) return; try { for (const c of await det.detect(v)) handle(c.rawValue); } catch {} timer = setTimeout(loop, 300); };
      loop();
    } catch (e) { toast('Caméra indisponible : ' + e.message); }
  }
}

/* ---------- Import / export ---------- */
function download(name, content, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }
function openImport() {
  openSheet('Importer', `
    <p class="chint" style="margin-top:0">• <b>JSON</b> : une sauvegarde de cette appli (fusionnée avec l'existant).<br>• <b>CSV</b> : export Libib, ou tout CSV avec des colonnes titre / auteur / ISBN…</p>
    <div class="field"><label>Collection cible (pour un CSV)</label><select id="iColl"><option value="">Selon la colonne « collection » / type</option>${collOptions('', { allowNew: true })}</select></div>
    <div class="field"><label>Fichier</label><input type="file" id="iFile" accept=".json,.csv,.tsv,.txt"></div>
    <label class="chint" style="display:flex;gap:6px;align-items:center;margin-bottom:12px"><input type="checkbox" id="iCovers" checked> Chercher les couvertures via l'ISBN</label>
    <button class="btn block" id="iGo">Importer</button><p class="chint" id="iMsg"></p>`);
  $('#iGo').onclick = async () => {
    const f = $('#iFile').files[0]; if (!f) return toast('Choisis un fichier');
    const text = await f.text();
    if (/\.json$/i.test(f.name) || text.trim().startsWith('{')) {
      try { const d = JSON.parse(text); if (!Array.isArray(d.items)) throw new Error('format inconnu'); data = mergeData(data, { ...emptyData(), ...d }); touch(); closeSheet(); render(); toast(`Import JSON : ${d.items.length} objets fusionnés`); }
      catch (e) { toast('JSON invalide : ' + e.message); }
      return;
    }
    const rows = parseCSV(text); if (!rows.length) return toast('CSV vide');
    const target = $('#iColl').value; const created = {}; const list = [];
    for (const r of rows) {
      let cid = target;
      if (!cid) { const cname = (r.collection || r.group || r.library || ''); const typ = typeOf(r.item_type || r.type || r.collection || r.group || 'livre'); const ex = cname ? data.collections.find(c => norm(c.name) === norm(cname)) : data.collections.find(c => c.type === typ); cid = ex ? ex.id : 'new:' + typ + (cname ? ':' + cname : ''); }
      const it = csvItem(r, 'tmp'); if (!it) continue;
      if (cid.startsWith('new:')) { const [, t, ...n] = cid.split(':'); cid = created[cid] ||= newCollection(t, n.join(':') || undefined).id; }
      it.collectionId = cid; it.status = it.status || ui.lastStatus || 'possede';
      if (!findDuplicate(it, [...data.items, ...list])) list.push(it);
    }
    if ($('#iCovers').checked) {
      const need = list.filter(i => i.title).slice(0, 300);
      for (let k = 0; k < need.length; k++) { $('#iMsg').textContent = `Belles images : ${k + 1}/${need.length}…`; const i = need[k]; const ty = i.type || data.collections.find(c => c.id === (i.collectionId || i.collection))?.type || (i.isbn ? 'livre' : 'autre'); const u = await findCover({ ...i, type: ty }).catch(() => ''); if (u) i.cover = { type: 'url', src: u }; }
    }
    upsertItems(list); closeSheet(); render(); toast(`${list.length} objets importés (doublons ignorés)`);
  };
}

/* ---------- Réglages ---------- */
function openSettings() {
  const sansImage = data.items.filter(i => !i.cover).length;
  const b = openSheet('Réglages des collections', `
    <h3>☁︎ Synchronisation</h3>
    <p class="chint">Les collections sont dans <code>${esc(FILE)}</code> et les photos dans <code>${esc(MEDIA)}/</code>, dans ton dépôt privé, avec la connexion de Cerveau. L'ancienne appli lit le même fichier : rien n'est copié ni perdu.</p>
    <div class="btns"><button class="btn line sm" id="sPull">Synchroniser maintenant</button></div>
    <h3>🌐 Belles images</h3>
    <p class="chint">${sansImage} objet(s) sans image. Cerveau cherche leur couverture, jaquette ou affiche en ligne, et revérifie les tomes qui partagent la même couverture.</p>
    <div class="btns"><button class="btn line sm" id="sCovers">Trouver et corriger les images</button></div>
    <h3>🧹 Cet appareil</h3>
    <button class="btn bad block" id="sReset">Vider les données locales de cet appareil</button>`);
  $('#sPull').onclick = () => { if (!gh.ok()) return toast('Connecte-toi à GitHub dans les réglages de Cerveau'); sync(); closeSheet(); };
  $('#sCovers').onclick = async () => {
    // objets sans image, et tomes différents qui partagent la même couverture (à revérifier un par un)
    const byUrl = {}; data.items.forEach(i => { if (i.cover?.type === 'url') (byUrl[i.cover.src] ||= []).push(i); });
    const shared = Object.values(byUrl).filter(l => new Set(l.map(i => norm(i.title))).size > 1).flat();
    const bt = $('#sCovers'), todo = [...data.items.filter(i => !i.cover && i.title), ...shared];
    if (!todo.length) return toast('Tous tes objets ont déjà une image');
    bt.disabled = true; let found = 0; const changed = [];
    for (let k = 0; k < todo.length; k++) {
      if (!$('#sCovers')) break; // feuille fermée : on s'arrête
      bt.textContent = `Recherche ${k + 1}/${todo.length}… (${found} trouvée${found > 1 ? 's' : ''})`;
      const it = todo[k], { url: u, isbnChanged } = await coverForItem(it);
      if (u && u !== it.cover?.src) { it.cover = { type: 'url', src: u }; found++; }
      if ((u && it.cover?.src === u) || isbnChanged) changed.push(it);
    }
    if (changed.length) upsertItems(changed);
    if ($('#sCovers')) { bt.disabled = false; bt.textContent = 'Trouver et corriger les images'; }
    render(); toast(`${found} image(s) trouvée(s) sur ${todo.length}`);
  };
  $('#sReset').onclick = () => { if (confirm('Effacer les données locales ? (celles déjà synchronisées sur GitHub seront rechargées)')) { data = emptyData(); syncMeta = { sha: null, dirty: false, lastSync: 0, pendingMedia: [] }; C.write(LS.data, data); saveSync(); closeSheet(); if (gh.ok()) sync(); } };
}


/* ---------- Dans Retrouver › Collections, Capturer, Aller à et l'accueil ---------- */
let loaded = false, wired = false;
function ensure() {
  if (!C || loaded) return; loaded = true; load();
  if (!wired) { wired = true; document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && gh.ok() && V()) sync(); }); }
  if (gh.ok()) setTimeout(sync, 1500);
}
export const collectionsHost = () => '<div class="co" id="coHost"><nav class="co-sub"><div class="co-tabs" aria-label="Collections">' + [['home', 'Collections'], ['all', 'Tous'], ['suivi', 'Suivi'], ['stats', 'Stats']].map(([k, l]) => `<button data-r="${k}">${l}</button>`).join('') + '</div><button class="co-sync local" id="coSync">Local</button><button class="ib" id="coSet" aria-label="Réglages des collections">⚙︎</button></nav><h2 class="co-head" id="coHead"></h2><div id="coView"></div></div>';
// A appeler apres chaque dessin de la page qui contient collectionsHost()
export function mountCollections() {
  ensure(); const h = document.getElementById('coHost'); if (!h) return;
  h.onclick = e => { const b = e.target.closest('[data-r]'); if (b) go(b.dataset.r); };
  document.getElementById('coSync').onclick = () => gh.ok() ? sync() : toast('Connecte-toi à GitHub dans les réglages de Cerveau');
  document.getElementById('coSet').onclick = openSettings;
  setSync(gh.ok() ? (syncMeta.dirty ? 'pending' : syncMeta.lastSync ? 'ok' : 'local') : 'local');
  render();
}
// Chiffres pour la tuile d'accueil
export function collectionsInfo() { ensure(); return { n: data.items.length, retard: data.items.filter(i => i.loan?.due && i.loan.due < todayISO()), envies: data.items.filter(i => i.status !== 'possede').length }; }
// Capturer : les collections comme destinations, et une photo = une fiche « à identifier »
export function collectionsTargets() { ensure(); return data.collections.map(c => ({ k: 'coll', cid: c.id, label: `${c.icon || collType(c).icon} ${c.name}`, sub: 'Collection · nouvel objet' })); }
export async function capturerCollection(cid, blobs, status, text) {
  ensure(); status = status || ui.lastStatus || 'possede'; const made = [], titre = String(text || '').split('\n')[0].trim();
  if (!blobs.length && !titre) return 0;
  for (const b of blobs.length ? blobs : [null]) {
    const it = { ...blankItem(cid), status, title: titre || 'À identifier', source: 'photo' }; if (!titre) it.tri = 'à identifier';
    if (status === 'possede') it.acquiredAt = todayISO();
    if (b) it.cover = await storeCoverBlob(it.id, b);
    made.push(it);
  }
  ui.lastCollection = cid; ui.lastStatus = status; saveUI(); upsertItems(made); return made.length;
}
// Aller à : objets dont le titre, l'auteur, la serie ou l'ISBN correspond
export function collectionsSearch(q) {
  ensure(); const W = norm(q).split(/\s+/).filter(Boolean); if (!W.length) return [];
  return data.items.filter(it => { const t = norm([it.title, it.creators, it.series, it.isbn, (it.tags || []).join(' ')].join(' ')); return W.every(w => t.includes(w)); }).slice(0, 6)
    .map(it => ({ id: it.id, title: it.title || 'Sans titre', sub: `${getColl(it.collectionId)?.name || 'Collection'} · ${STATUS[it.status] || ''}` }));
}
export const openObject = id => { ensure(); openDetail(id); };
