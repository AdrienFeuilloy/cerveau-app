// Dossiers de l'écran Notes : calculs purs (sans écran ni réseau), testés dans tests/dossiers.test.mjs.
// Un dossier = une clé « Parent / Enfant » (comme `sub` d'une note). La racine est ''.
export const SEP = ' / ';
export const TAILLES = { l: [2, .5, 'Ligne'], s: [1, 1, 'Petite'], w: [2, 1, 'Large'], t: [1, 2, 'Haute'], b: [2, 2, 'Grande'] };
export const COULEURS = ['--phant', '--salarie', '--perso', '--ember', '--acc', '--mut'];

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
// Placer `k` juste avant `avant` (ou à la fin) dans la liste `liste` ; renvoie le nouvel ordre.
export function placer(liste, k, avant) {
  const l = liste.filter(x => x !== k), i = avant ? l.indexOf(avant) : -1;
  l.splice(i < 0 ? l.length : i, 0, k); return l;
}
// Renommer / déplacer `de` vers `vers` : applique le changement à une clé quelconque.
export const remap = (k, de, vers) => k === de ? vers : k.startsWith(de + SEP) ? vers + k.slice(de.length) : k;
export const remapObj = (o, de, vers) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [remap(k, de, vers), v]));
export const couleurDe = k => COULEURS[[...k].reduce((a, c) => a + c.charCodeAt(0), 0) % COULEURS.length];
export const nettoyer = s => String(s || '').replace(/[\\/:*?"<>|#^[\]]/g, ' ').replace(/^[.\s]+/, '').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
