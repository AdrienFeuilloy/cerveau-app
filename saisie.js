// Saisie rapide : comprend une ligne tapée ou dictée (« appeler Ludo demain 18h », « courses : lait, œufs »). Calculs purs, testés dans tests/saisie.test.mjs.
export const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/gi, 'oe').toLowerCase().trim();
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
const MOMENTS = { matin: '09:00', midi: '12:00', 'apres-midi': '14:00', soir: '19:00' };
const NB = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4 };
const VERBES = new Set('acheter aller annuler appeler apporter arroser boucler changer chercher choisir commander commencer comparer completer confirmer contacter corriger creer deposer demander demonter dessiner donner ecrire emmener emporter envoyer essayer faire faxer fermer finir imprimer installer inscrire inviter jeter lancer laver lire mettre monter nettoyer noter organiser passer payer penser planifier poster prendre preparer prevenir prevoir programmer publier ranger racheter rappeler recuperer regler relancer relire remplacer remplir rendre renouveler renvoyer reparer repondre reserver retourner sauvegarder signer sortir supprimer telecharger telephoner terminer tester tondre trier trouver valider vendre verifier vider voir'.split(' '));
const AV = '(?<![\\p{L}\\d/])', AP = '(?![\\p{L}\\d/])', PREP = "(?:(?:pour|avant|d['’]ici)\\s+)?";
const J = JOURS.join('|'), M = 'janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[ée]cembre';
const HEURE = '(\\d{1,2})\\s*(?:h|:(?=\\d{2}))\\s*(\\d{2})?(?![\\p{L}\\d])(?!\\s*(?:de|d[\'’]|par)(?!\\p{L}))';
const re = s => new RegExp(AV + PREP + s + AP, 'iu');
const p2 = n => String(n).padStart(2, '0');
const plus = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
function jourMois(j, m, a, auj) { // sans année : la prochaine fois que ce jour arrive ; date impossible = ''
  let y = a ? (+a < 100 ? 2000 + +a : +a) : +auj.slice(0, 4), iso = `${y}-${p2(m)}-${p2(j)}`;
  if (!a && iso < auj) iso = `${++y}-${p2(m)}-${p2(j)}`;
  const d = new Date(iso + 'T12:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === iso ? iso : '';
}
const prochain = (j, auj) => plus(auj, (j - new Date(auj + 'T12:00:00Z').getUTCDay() + 7) % 7 || 7);
const DATES = [
  [re(`(?:le\\s+)?(?:(?:${J})\\s+)?(\\d{1,2})(?:er)?\\s+(${M})(?:\\s+(\\d{4}))?`), (m, a) => jourMois(m[1], MOIS.indexOf(norm(m[2])) + 1, m[3], a)],
  [re('(?:le\\s+(\\d{1,2})/(\\d{1,2})|(\\d{1,2})/(\\d{2}))(?:/(\\d{4}|\\d{2}))?'), (m, a) => jourMois(m[1] || m[3], m[2] || m[4], m[5], a)],
  [re('dans\\s+(\\d{1,3}|un|une|deux|trois|quatre)\\s+(jours?|semaines?)'), (m, a) => plus(a, (NB[norm(m[1])] || +m[1]) * (/^s/i.test(m[2]) ? 7 : 1))],
  [re('apr[èe]s[- ]demain'), (m, a) => plus(a, 2)], [re('demain'), (m, a) => plus(a, 1)], [re("aujourd['’]hui"), (m, a) => a],
  [re('ce(?:t(?:te)?)?\\s+(?=matin|midi|soir|apr[èe]s[- ]midi)').source, (m, a) => a],
  [re('la\\s+semaine\\s+prochaine'), (m, a) => prochain(1, a)],
  [new RegExp('(?<!(?:le|chaque)\\s+)' + AV + PREP + `(${J})(?:\\s+prochain)?` + AP, 'iu'), (m, a) => prochain(JOURS.indexOf(norm(m[1])), a)],
].map(([r, f]) => [typeof r === 'string' ? new RegExp(r.slice(0, -AP.length), 'iu') : r, f]);

const REPETE = new RegExp(AV + `(?:chaque|tous\\s+les|toutes\\s+les)\\s+(?:([2-9]|[1-9]\\d)\\s+)?(jours?|semaines?|mois|(?:${J})s?)` + AP, 'iu');
const ajouteMois = (iso, n) => { const [y, m, j] = iso.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + n, 1, 12)), fin = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 12)).getUTCDate(); d.setUTCDate(Math.min(j, fin)); return d.toISOString().slice(0, 10); };
// Prochaine échéance d'une tâche qui revient (rep = jour | semaine | mois | lundi…) : toujours après aujourd'hui, même si on la coche en retard.
// Premier tour (incl) : aujourd'hui compte pour un jour, un jour de semaine reste le prochain à venir.
export function suivante(rep, due, auj, premier = false) {
  const g = /^(\d+)(jour|semaine|mois)$/.exec(rep), k = g ? +g[1] : 1; rep = g ? g[2] : rep; // « 2jour » : tous les 2 jours
  const wd = JOURS.indexOf(rep);
  if (wd >= 0) return prochain(wd, due > auj ? due : auj);
  let d = due || auj; if (premier) return rep === 'jour' ? auj : rep === 'semaine' ? plus(auj, 7 * k) : ajouteMois(auj, k);
  const b = d; // le mois repart toujours de la date d'origine (31 janvier → 28 février → 31 mars)
  for (let i = 1; i < 400 && d <= auj; i++) d = rep === 'jour' ? plus(b, k * i) : rep === 'semaine' ? plus(b, 7 * k * i) : ajouteMois(b, k * i);
  return d;
}
// Ligne de la prochaine occurrence d'une tâche cochée avec 🔁, ou '' si elle ne revient pas
export function suiteLigne(ligne, auj) {
  const r = /🔁\s*(\S+)/u.exec(ligne); if (!r) return '';
  const rep = norm(r[1]), due = (/📅\s*(\d{4}-\d{2}-\d{2})/u.exec(ligne) || [])[1] || '', n = suivante(rep, due, auj);
  let l = ligne.replace(/\[[xX]\]/, '[ ]').replace(/\s*✅\s*\d{4}-\d{2}-\d{2}/gu, '').replace(/\s*🆔\s*[\w-]+/gu, '').replace(/(⏰\s*)\d{4}-\d{2}-\d{2}/u, '$1' + n);
  return /📅/u.test(l) ? l.replace(/(📅\s*)\d{4}-\d{2}-\d{2}/u, '$1' + n) : l.replace(/\s*$/, ' 📅 ' + n);
}

// → { texte (sans la date), due, heure, tache }. Récit au passé ou long texte : laissé tel quel.
export function comprendre(brut, auj, maintenant = '00:00') {
  const t = String(brut).trim(), rien = { texte: t, due: '', heure: '', tache: false, repete: '' };
  if (!t || t.includes('\n') || t.length > 160 || /https?:\/\//.test(t) || /(?<!\p{L})(?:j['’]ai|j['’]étais|c['’]était|on a|il a|elle a|hier)(?!\p{L})/iu.test(t)) return rien;
  let texte = t, due = '', heure = '', repete = '';
  const rp = REPETE.exec(texte); // « chaque lundi », « tous les mois », « tous les 2 jours » (2jour)
  if (rp) { repete = (rp[1] || '') + norm(rp[2]).replace(/(?<!moi)s$/, ''); texte = texte.slice(0, rp.index) + ' ' + texte.slice(rp.index + rp[0].length); }
  const prendre = (i, n) => { texte = texte.slice(0, i) + ' ' + texte.slice(i + n); };
  const hh = (h, m) => +h < 24 && +(m || 0) < 60 ? `${p2(h)}:${m || '00'}` : '';
  for (const [r, f] of DATES) {
    const m = r.exec(texte); if (!m) continue;
    const d = f(m, auj); if (!d) continue;
    due = d; let n = m[0].length; const suite = texte.slice(m.index + n);
    const mo = /^\s*(matin|midi|soir|apr[èe]s[- ]midi)(?!\p{L})/iu.exec(suite), h = new RegExp('^[\\s,]*(?:(?:à|a|vers)\\s+)?' + HEURE, 'iu').exec(suite.slice(mo ? mo[0].length : 0));
    if (mo) { heure = MOMENTS[norm(mo[1]).replace(' ', '-')]; n += mo[0].length; }
    if (h && hh(h[1], h[2])) { heure = hh(h[1], h[2]); n += h[0].length; }
    prendre(m.index, n); break;
  }
  const h = new RegExp(AV + '(?:à|vers)\\s+' + HEURE, 'iu').exec(texte);
  if (h && hh(h[1], h[2])) { heure = hh(h[1], h[2]); if (!due) due = heure > maintenant ? auj : plus(auj, 1); prendre(h.index, h[0].length); }
  if (repete && !due && !VERBES.has(norm(t.split(/[\s,:]/)[0]))) return rien; // « Fermé chaque lundi » est un constat, pas une tâche
  if (repete && !due) due = suivante(repete, '', auj, true);
  texte = texte.replace(/\s+/g, ' ').replace(/\s+([,.;])/g, '$1').replace(/^[\s,;:–-]+|[\s,;:–-]+$/g, '');
  if (!/\p{L}/u.test(texte)) return rien;
  texte = texte[0].toUpperCase() + texte.slice(1);
  return { texte, due, heure, repete, tache: !!due || VERBES.has(norm(t.split(/[\s,:]/)[0])) };
}

// « Courses : lait, œufs » → { titre, articles } si une liste porte ce nom
export const articles = s => s.split(/\n|;|,(?!\d)/).map(x => x.replace(/^\s*[-*+]\s*(\[[ xX]\]\s*)?/, '').trim()).filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1));
export function pourListe(texte, titres) {
  const m = /^\s*([^:\n]{2,40}?)\s*(?::\s*|\n)([\s\S]+)$/.exec(texte); if (!m) return null;
  const s = x => norm(x).replace(/s$/, ''), titre = titres.find(t => s(t) === s(m[1])), A = articles(m[2]);
  return titre && A.length ? { titre, articles: A } : null;
}

// Rayon probable d'un article, parmi les titres que la liste contient déjà
const RAYONS = {
  bebe: 'couche lingette tetine tutut bavoir biberon petit pot liniment compote gourde',
  viande: 'poulet boeuf porc jarret steak saucisse jambon lardon merguez dinde veau agneau poisson saumon viande knack',
  alcool: 'whisky biere vin rhum vodka champagne gin pastis cidre',
  vetements: 'culotte chaussette pantalon tshirt pull chaussure pyjama body manteau',
  frais: 'lait oeuf beurre creme yaourt fromage salade tomate pomme banane carotte oignon citron fruit legume courgette avocat poireau champignon ail emmental mozzarella',
  epicerie: 'pate riz farine sucre sel poivre huile cafe the chocolat pain cereale conserve sauce moutarde biscuit confiture miel chips eau jus sirop lentille epice',
  maison: 'papier eponge lessive savon shampoing dentifrice poubelle pile ampoule liquide javel gel deodorant croquette litiere mouchoir',
};
export function rayon(article, titres) {
  const mots = norm(article).split(/[^a-z0-9]+/).map(w => w.replace(/s$/, ''));
  let mieux = null; // le premier mot reconnu l'emporte : « papier cuisson au beurre » = maison
  for (const t of titres) { const L = RAYONS[norm(t)]?.split(' '); const i = L ? mots.findIndex(w => L.includes(w)) : -1; if (i >= 0 && (!mieux || i < mieux.i)) mieux = { t, i }; }
  return mieux?.t || '';
}

// Mot du texte le plus proche d'un mot mal tapé (lettre oubliée, en trop, changée ou inversée), '' sinon.
// Le début d'un mot suffit : « questionair » trouve « questionnaires ». texte = déjà passé par norm().
export function motProche(mot, texte) {
  const n = mot.length, max = n < 4 ? 0 : n < 7 ? 1 : 2, vus = new Map(); if (!max) return '';
  for (const m of texte.match(/\p{L}{3,}/gu) || []) vus.set(m, (vus.get(m) || 0) + 1);
  let mieux = '', note = Infinity;
  for (const [m, nb] of vus) {
    if (m.length < n - max) continue;
    const L = Math.min(m.length, n + max); let p2 = [], p = Array.from({ length: n + 1 }, (_, i) => i), d = p[n];
    for (let j = 1; j <= L; j++) {
      const c = [j];
      for (let i = 1; i <= n; i++) {
        c[i] = Math.min(p[i] + 1, c[i - 1] + 1, p[i - 1] + (mot[i - 1] !== m[j - 1]));
        if (i > 1 && j > 1 && mot[i - 1] === m[j - 2] && mot[i - 2] === m[j - 1]) c[i] = Math.min(c[i], p2[i - 2] + 1);
      }
      d = Math.min(d, c[n]); p2 = p; p = c;
    }
    const s = d + (p[n] > d ? .5 : 0) - Math.min(nb, 99) / 1000; // à distance égale : mot entier d'abord, puis le plus fréquent
    if (d <= max && s < note) { mieux = m; note = s; }
  }
  return mieux;
}

// Jour férié (France) : son nom, ou ''
export function ferie(iso) {
  const y = +iso.slice(0, 4), a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  const paques = `${y}-${p2(Math.floor(n / 31))}-${p2(n % 31 + 1)}`;
  return { '01-01': 'jour de l’An', '05-01': 'fête du Travail', '05-08': '8 mai', '07-14': '14 juillet', '08-15': 'Assomption', '11-01': 'Toussaint', '11-11': '11 novembre', '12-25': 'Noël' }[iso.slice(5)]
    || { [plus(paques, 1)]: 'lundi de Pâques', [plus(paques, 39)]: 'Ascension', [plus(paques, 50)]: 'lundi de Pentecôte' }[iso] || '';
}

// « congés du 24 au 31 décembre », « en congé vendredi » → [premier jour, dernier jour], ou null si la phrase dit autre chose
export function conges(brut, auj) {
  const m = /^(?:je suis\s+|en\s+)*(?:cong[ée]s?|vacances)\s*:?\s+(?:du\s+|de\s+)?(.+?)(?:\s+(?:jusqu['’]au|au|à)\s+(.+?))?\s*\.?$/iu.exec(String(brut).trim()); if (!m) return null;
  const date = s => { for (const t of [s, 'le ' + s]) for (const [r, f] of DATES) { const x = r.exec(t); if (x && !t.replace(x[0], '').trim()) { const d = f(x, auj); if (d) return d; } } return ''; };
  const [, a, b] = m; if (!b) { const d = date(a); return d ? [d, d] : null; }
  const fin = date(b); let deb = date(/^\d{1,2}(?:er)?$/.test(a) ? a + b.replace(/^(?:le\s+)?\d{1,2}(?:er)?/iu, '') : a);
  if (deb && fin && deb > fin) deb = plus(deb, -365).slice(0, 4) + deb.slice(4); // congés déjà commencés
  return deb && fin && deb <= fin && plus(deb, 120) > fin ? [deb, fin] : null; // au-delà de 4 mois : dates mal lues
}

// Texte collé d'un seul tenant (mail, courrier) → titre proposé pour LA tâche ; '' si c'est une liste, une ligne = une tâche
const SALUT = /^(?:bonjour|bonsoir|salut|hello|coucou|madame|monsieur|cher|chère|chers)(?:[\s,]+[\p{L}.'’-]+){0,4}\s*[,!.]?$/iu, FIN = /^(?:bien\s+)?(?:cordialement|sincèrement|bien à vous|à bientôt|merci d['’]avance|(?:veuillez|je vous prie).+)/iu;
export function courrier(texte) {
  const L = String(texte).split('\n').map(l => l.trim()).filter(Boolean); if (L.length < 2) return '';
  const salut = L.findIndex(l => SALUT.test(l)), liste = L.every(l => /^(?:[-*+•]|\d+[.)])\s/.test(l) || VERBES.has(norm(l.split(/[\s,:]/)[0])));
  if (salut < 0 && (liste || !(L.some(l => FIN.test(l)) || L.some(l => l.length > 140) || L.filter(l => l.length > 60 && /[.!?…]$/.test(l)).length > 1))) return '';
  const objet = L.map(l => /^(?:objet|sujet|subject)\s*:\s*(.+)$/i.exec(l)?.[1]).find(Boolean);
  const t = (objet || L.slice(salut + 1).find(l => l.length > 12) || L[0]).replace(/^(?:[-*+•#>]\s*)+/, '').replace(/[[\]]/g, '');
  return t.length > 70 ? t.slice(0, 70).replace(/\s+\S*$/, '') + '…' : t;
}

// « 2026-12-30 » → « 30 décembre 2026 », « 2026-12-30 21-21 - Sujet » → « Sujet · 30 décembre 2026, 21 h 21 » (le sujet d'abord : les listes coupent la fin).
// À l'affichage seulement : les noms de fichiers et le texte des notes gardent la date ISO (tri, liens, automates). Adresses et noms de fichiers intacts.
const MOIS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const lisible = s => String(s ?? '').replace(/^(\d{4}-\d\d-\d\d \d\d-\d\d) - (.+)$/, '$2 · $1').replace(/(?<![\w/-])(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(?: ([01]\d|2[0-3])-([0-5]\d)(?= - |$))?(?![\w/-]|\.\w)/g,
  (_, a, m, j, h, mn) => `${j === '01' ? '1er' : +j} ${MOIS_LONG[m - 1]} ${a}${h ? `, ${+h} h ${mn}` : ''}`);

// Tâches faites du jour pour le « Récap du jour » : titre court, projet en préfixe, une puce par tâche, groupées par projet.
// `t` = { text, projet } ; le suffixe « · Projet » et les flèches de priorité sont retirés du texte.
export function recapFaites(done) {
  const G = new Map();
  for (const t of done) {
    let x = String(t.text).replace(/[⏫🔼🔽⏬🔺]/gu, '').replace(/\s+/g, ' ').trim(), g = t.projet || '';
    const m = /^(.*?)\s+·\s+([^·]+)$/u.exec(x);
    if (m) { x = m[1].trim(); g = m[2].trim(); }
    if (!x) continue;
    (G.get(g || 'Autres') || G.set(g || 'Autres', []).get(g || 'Autres')).push(x);
  }
  const n = [...G.values()].reduce((a, v) => a + v.length, 0);
  if (!n) return [];
  // Un titre par projet, puis ses tâches (5 au plus, le reste est compté : les cases cochées restent dans les notes)
  return [`- Tâches faites : ${n}`, ...[...G].sort(([a], [b]) => (a === 'Autres') - (b === 'Autres') || a.localeCompare(b, 'fr')).flatMap(([g, v]) => [`- **${g}** (${v.length})`, ...v.slice(0, 5).map(x => `- ${x}`), ...(v.length > 5 ? [`- … et ${v.length - 5} autres`] : [])])];
}
