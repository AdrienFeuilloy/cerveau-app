// Dossiers dans la section « Notes » d'un projet : les dossiers sont des sous-titres « ### Nom » de la note elle-même (synchronisés, lisibles ailleurs).
const TITRE = /^##\s+(notes?|documents?)\s*$/i, FIN = /^#{1,2}\s/;

// Lit la section : { debut, fin, items:[{i, cible, texte, dossier}], dossiers:[noms] } ; null si la section contient autre chose que des puces avec [[lien]].
export function lireNotes(text) {
  const L = text.split('\n'); let d = L.findIndex(l => TITRE.test(l)); if (d < 0) return null;
  let f = L.findIndex((l, i) => i > d && FIN.test(l)); if (f < 0) f = L.length;
  const items = [], dossiers = []; let cur = '';
  for (let i = d + 1; i < f; i++) {
    const l = L[i], h = /^###\s+(.+?)\s*$/.exec(l);
    if (!l.trim()) continue;
    if (h) { cur = h[1]; if (!dossiers.includes(cur)) dossiers.push(cur); continue; }
    const m = /^\s*[-*+]\s+(?!\[[ xX]\])(.*)$/.exec(l), k = m && /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/.exec(m[1]);
    if (!k) return null;
    items.push({ i, cible: k[1].trim(), texte: m[1].replace(k[0], '').replace(/^\s*[:·—–-]\s*/, '').trim(), dossier: cur });
  }
  return items.length || dossiers.length ? { debut: d, fin: f, items, dossiers } : null;
}

// Place la ligne i à la fin du dossier (« » = racine, avant le premier « ### »).
export function deplacer(text, i, dossier) {
  const s = lireNotes(text); if (!s) return text;
  const L = text.split('\n'), ligne = L[i], it = s.items.find(z => z.i === i); if (!it || it.dossier === dossier) return text;
  L.splice(i, 1); const t = lireNotes(L.join('\n')); if (!t) return text;
  let pos;
  if (dossier) {
    const h = L.findIndex((l, j) => j > t.debut && j < t.fin && /^###\s+/.test(l) && l.replace(/^###\s+/, '').trim() === dossier);
    if (h < 0) return text;
    const suite = t.items.filter(z => z.dossier === dossier); pos = suite.length ? suite.at(-1).i + 1 : h + 1;
  } else {
    const h = L.findIndex((l, j) => j > t.debut && j < t.fin && /^###\s+/.test(l)), racine = t.items.filter(z => !z.dossier);
    pos = racine.length ? racine.at(-1).i + 1 : h >= 0 ? h : t.debut + 1;
  }
  L.splice(pos, 0, ligne); return L.join('\n');
}

export function nouveauDossier(text, nom) {
  const s = lireNotes(text) || (TITRE.test(text) || text.split('\n').some(l => TITRE.test(l)) ? { debut: text.split('\n').findIndex(l => TITRE.test(l)), fin: text.split('\n').length, dossiers: [] } : null);
  if (!s || !nom || s.dossiers?.includes(nom)) return text;
  const L = text.split('\n'); let p = s.fin; while (p > s.debut + 1 && !L[p - 1].trim()) p--;
  L.splice(p, 0, '', '### ' + nom); return L.join('\n');
}

export function renommerDossier(text, de, vers) {
  const s = lireNotes(text); if (!s || !vers || s.dossiers.includes(vers)) return text;
  const L = text.split('\n'), h = L.findIndex((l, j) => j > s.debut && j < s.fin && /^###\s+/.test(l) && l.replace(/^###\s+/, '').trim() === de);
  if (h < 0) return text; L[h] = '### ' + vers; return L.join('\n');
}

// Supprime un dossier : ses notes reviennent à la racine.
export function supprimerDossier(text, nom) {
  let t = text; for (const it of (lireNotes(t)?.items || []).filter(z => z.dossier === nom).reverse()) t = deplacer(t, it.i, '');
  const s = lireNotes(t); if (!s) return t;
  const L = t.split('\n'), h = L.findIndex((l, j) => j > s.debut && j < s.fin && /^###\s+/.test(l) && l.replace(/^###\s+/, '').trim() === nom);
  if (h >= 0) L.splice(h, 1); return L.join('\n');
}
