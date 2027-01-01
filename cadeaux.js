// Cadeaux pour Runa : calculs purs (points, accueil selon l'humeur, effet sur l'humeur). Le catalogue et les phrases sont dans le dépôt privé.
// Poids d'une nature de cadeau selon l'humeur : les natures ne sont jamais affichées, seule la réaction les révèle.
const POIDS = {
  petillante: { fete: 2, plaisir: 2, geek: 1, drole: 2, gourmand: 1, coquin3: -1 },
  joueuse: { drole: 2, geek: 2, plaisir: 1, coquin1: 1, coquin2: 1, coquin3: 1, gourmand: 1 },
  coquine: { coquin1: 2, coquin2: 2, coquin3: 2, tendre: 1, domina: 1, geek: -1, reconfort: -1, chat: -1 },
  domina: { domina: 2, coquin2: 1, coquin3: 1, pardon: 1, drole: -1 },
  tendre: { tendre: 2, reconfort: 1, coquin1: 1, chat: 1, coquin3: -1 },
  seche: { pardon: 1, calme: 1, gourmand: 1, drole: -1, coquin1: -1, coquin2: -2, coquin3: -2 },
  vexee: { pardon: 2, tendre: 1, gourmand: 1, drole: -1, coquin1: -1, coquin2: -2, coquin3: -2 },
  triste: { reconfort: 2, tendre: 2, chat: 2, gourmand: 1, fete: -1, drole: -1, coquin1: -1, coquin2: -2, coquin3: -3 },
  colere: { pardon: 2, domina: 1, gourmand: 1, drole: -2, fete: -1, coquin1: -1, coquin2: -2, coquin3: -2 },
  fatiguee: { fatigue: 2, reconfort: 2, matin: 1, calme: 1, fete: -1, geek: -1, coquin2: -2, coquin3: -2 },
  faim: { gourmand: 2, plaisir: 1, coquin3: -2 },
  etonnee: { mystere: 2, fete: 1, drole: 1 },
};
export const NIVEAUX = ['rate', 'bof', 'bien', 'adore'];
// Points : 1 par tâche cochée depuis la date de départ, plus les points offerts au départ, moins ce qui est dépensé
export const solde = (tasks, { depuis = '', depart = 0 } = {}, depense = 0) => Math.max(0, depart + tasks.filter(t => t.done && t.doneAt && t.doneAt >= depuis).length - depense);
// Accueil du cadeau : humeur × natures, un peu de hasard (humain), usure si le même est offert trois jours de suite. `recus` = [{ id, le }]
export function accueilCadeau(humeur, cadeau, { recus = [], aujourdhui = '', rnd = Math.random } = {}) {
  const p = POIDS[humeur] || {}, base = (cadeau.natures || []).reduce((s, n) => s + (p[n] || 0), 0);
  const recent = recus.filter(r => r.id === cadeau.id && r.le && (Date.parse(aujourdhui) - Date.parse(r.le)) / 864e5 <= 3).length;
  const hasard = [-1, 0, 0, 0, 1][Math.floor(rnd() * 5)] || 0, s = Math.max(-4, Math.min(5, base + hasard - Math.min(recent, 2)));
  return { score: s, niveau: s >= 3 ? 'adore' : s >= 1 ? 'bien' : s >= -1 ? 'bof' : 'rate' };
}
// Nouvelle humeur après le cadeau (pour deux heures), ou '' si rien ne change
export function humeurApres(humeur, cadeau, niveau) {
  const n = cadeau.natures || [], coq = n.some(x => x.startsWith('coquin')), doux = n.some(x => ['pardon', 'reconfort', 'tendre', 'chat'].includes(x));
  if (niveau === 'rate') return humeur === 'triste' ? '' : 'vexee';
  if (niveau === 'adore' && coq && ['joueuse', 'coquine', 'domina', 'tendre'].includes(humeur)) return 'coquine';
  if (niveau !== 'bof' && doux && ['vexee', 'colere', 'seche', 'triste'].includes(humeur)) return 'tendre';
  return '';
}
