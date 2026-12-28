// Tuiles de l'écran Aujourd'hui : catalogue, ordre, largeur, visibilité. Calculs purs, testés dans tests/tuiles.test.mjs.
// Réglages gardés sur l'appareil : UI.tod = { ord: [ids], l: { id: 'f'|'h' }, v: { id: bool }, c: { id: couleur }, n: { id: lignes }, pins: [chemins] }
import { ranger } from './dossiers.js';

// id → [nom, largeur par défaut (f = pleine, h = demi), visible par défaut (0 = proposée mais masquée)]
export const TUILES = {
  runa: ['Runa', 'f'], maint: ['Et maintenant ?', 'f'], ajout: ['Ajouter une tâche', 'f'], acces: ['Raccourcis de Runa', 'f'], vic: ['Victoires', 'f'],
  n_faire: ['Chiffre : à faire', 'h'], n_rdv: ['Chiffre : prochain rendez-vous', 'h'], n_boite: ['Chiffre : boîte', 'h'], n_presque: ['Chiffre : presque finis', 'h'],
  n_semaine: ['Chiffre : cette semaine', 'h', 0], n_fait: ['Chiffre : faites aujourd’hui', 'h', 0],
  g_courbe: ['Courbe : tâches faites en 14 jours', 'h'], prog: ['Progression du jour', 'h'], g_semaine: ['Barres : charge de la semaine', 'f'],
  g_domaines: ['Anneau : répartition par domaine', 'h', 0], g_projets: ['Avancement des projets', 'h', 0],
  taches: ['À faire aujourd’hui', 'f'], agenda: ['Agenda du jour', 'f'], sansdate: ['Une tâche sans date', 'f'],
  perso: ['Violette et travail', 'f'], pills: ['PhantStudio et applis', 'f'], duo: ['Journal et revue', 'f'], asks: ['Pour l’assistant', 'f'],
};
// Tuiles sans cadre propre (elles ont déjà leur style) : pas de couleur à choisir
export const NUES = new Set(['runa', 'maint', 'ajout', 'acces', 'vic']);
export const epingle = id => id.startsWith('p:');
export const ids = (pins = []) => [...Object.keys(TUILES), ...pins.map(p => 'p:' + p)];
// Seuls les chiffres, les graphiques, la progression et les notes épinglées tiennent en demi-largeur : une liste de tâches y serait illisible
export const demiOk = id => epingle(id) || id.startsWith('n_') || id.startsWith('g_') || id === 'prog';
export const largeur = (id, l = {}) => !demiOk(id) ? 'f' : l[id] || TUILES[id]?.[1] || 'h';
export const visible = (id, v = {}) => v[id] ?? (TUILES[id]?.[2] ?? 1) === 1;
// Toutes les tuiles (masquées comprises) dans l'ordre choisi ; les nouvelles viennent à la suite
export const ordre = (tod = {}) => ranger(ids(tod.pins), tod.ord);
// Échange `id` avec sa voisine (sens -1 = monter, +1 = descendre)
export function decaler(liste, id, sens) {
  const i = liste.indexOf(id), j = i + sens; if (i < 0 || j < 0 || j >= liste.length) return liste;
  const l = [...liste]; [l[i], l[j]] = [l[j], l[i]]; return l;
}
// Une phrase par clé et par jour : le rang change chaque jour, donc jamais la même deux jours de suite (si la liste en compte au moins 2)
export function piocher(liste, cle, iso) {
  if (!Array.isArray(liste) || !liste.length) return '';
  const h = [...cle].reduce((a, c) => a + c.charCodeAt(0), 0), j = Math.floor(Date.parse(iso + 'T12:00:00Z') / 864e5);
  return String(liste[(h + j) % liste.length]);
}
