// Dossiers de l'écran Notes : calculs purs (sans écran ni réseau), testés dans tests/dossiers.test.mjs.
// Un dossier = une clé « Parent / Enfant » (comme `sub` d'une note). La racine est ''.
export const SEP = ' / ';
export const TAILLES = { l: [2, .5, 'Ligne'], s: [1, 1, 'Petite'], w: [2, 1, 'Large'], t: [1, 2, 'Haute'], b: [2, 2, 'Grande'] };
// Les rangs déjà choisis ne bougent jamais : on ajoute à la suite. ORDRE = ce qu'on propose (orange, vert, bleu, gris de l'appli, puis des couleurs bien à part).
export const COULEURS = ['--phant', '--salarie', '--perso', '--ember', '--acc', '--mut', '--c-violet', '--c-jaune', '--c-rose', '--c-brun'];
export const ORDRE = [0, 2, 1, 5, 6, 7, 8, 9];

export const cle = (...p) => p.filter(Boolean).join(SEP);
export const parent = k => k.split(SEP).slice(0, -1).join(SEP);
export const nom = k => k.split(SEP).pop();
export const dans = (k, dir) => !dir || k === dir || k.startsWith(dir + SEP);

// Sous-dossiers directs de `dir` ; les parents implicites comptent (« a / b » crée « a »).
export function enfants(cles, dir) {
  const pre = dir ? dir + SEP : '';
  return [...new Set(cles.filter(k => k.startsWith(pre) && k.length > pre.length).map(k => pre + k.slice(pre.length).split(SEP)[0]))];
}
// Ordre mémorisé d'abord, le reste par ordre alphabétique.
export function trier(noms, ordre = []) {
  const r = n => { const i = ordre.indexOf(n); return i < 0 ? 1e9 : i; };
  return [...noms].sort((a, b) => r(a) - r(b) || a.localeCompare(b, 'fr'));
}
// Ordre choisi d'abord ; les nouveaux venus gardent leur ordre d'arrivée, à la suite.
export function ranger(ids, ordre = []) {
  const o = new Map(ordre.map((k, i) => [k, i])); return ids.map((k, i) => [k, o.get(k) ?? 1e9 + i]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
}
// `k` prend la place de `cible` : avant elle en remontant, après elle en descendant (sinon glisser sur la voisine ne ferait rien).
export function bouger(liste, k, cible) {
  const i = liste.indexOf(k), j = liste.indexOf(cible), l = liste.filter(x => x !== k);
  l.splice(cible == null || j < 0 ? l.length : i >= 0 && i < j ? l.indexOf(cible) + 1 : l.indexOf(cible), 0, k); return l;
}
// Renommer / déplacer `de` vers `vers` : applique le changement à une clé quelconque.
export const remap = (k, de, vers) => k === de ? vers : k.startsWith(de + SEP) ? vers + k.slice(de.length) : k;
export const remapObj = (o, de, vers) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [remap(k, de, vers), v]));
export const couleurDe = k => COULEURS[[0, 1, 2, 0, 2, 5][[...k].reduce((a, c) => a + c.charCodeAt(0), 0) % 6]]; // défaut : une des 4 couleurs de l'appli (ember→orange, acc→vert)
export const nettoyer = s => String(s || '').replace(/[\\/:*?"<>|#^[\]]/g, ' ').replace(/^[.\s]+/, '').replace(/\s+/g, ' ').trim().slice(0, 60).trim();

// Sous-projets : `parent: [[Titre]]` dans l'en-tête d'un projet. Deux niveaux seulement (un sous-projet n'a pas de sous-projet).
export const parentDe = v => (/\[\[([^\]|#]+)/.exec(v || '') || [])[1]?.trim() || String(v || '').trim();
// Lignes de tâches indentées sous la tâche `i` (ses sous-tâches).
export function sousTaches(L, i) {
  const ind = /^\s*/.exec(L[i])[0].length, out = [];
  for (let j = i + 1; j < L.length; j++) { const m = /^(\s*)[-*+] \[[ xX]\]/.exec(L[j]); if (!m || m[1].length <= ind) break; out.push(L[j]); }
  return out;
}
// Retire l'indentation commune.
export function dedenter(lignes) {
  const b = Math.min(...lignes.map(l => /^\s*/.exec(l)[0].length)); return lignes.map(l => l.slice(b));
}
