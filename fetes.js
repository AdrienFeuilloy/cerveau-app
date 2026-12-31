// Accueils de fête : une date → la fête du jour (ou null). Calculs purs, testés dans tests/fetes.test.mjs.
const p2 = n => String(n).padStart(2, '0');
const jour = d => `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;
const date = iso => new Date(iso + 'T12:00:00Z');
const plus = (iso, n) => { const d = date(iso); d.setUTCDate(d.getUTCDate() + n); return jour(d); };

export function paques(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return `${y}-${p2(Math.floor(n / 31))}-${p2(n % 31 + 1)}`;
}
// n-ième dimanche d'un mois (n = -1 : le dernier)
const dimanche = (y, m, n) => {
  if (n > 0) { const d = date(`${y}-${p2(m)}-01`); return plus(jour(d), (7 - d.getUTCDay()) % 7 + 7 * (n - 1)); }
  const d = date(`${y}-${p2(m)}-01`); d.setUTCMonth(m); d.setUTCDate(0); return plus(jour(d), -d.getUTCDay());
};

// Chaque fête : id, nom, emoji(s) qui tombent, ciel (4 couleurs : a, b, c, haut), mot de Runa. `du`/`au` = fenêtre d'affichage.
const F = {
  an: { nom: 'Nouvel an', e: ['🎆', '✨', '🥂'], c: ['#f6c453', '#e0568a', '#6a5af9', '#1a1440'], mot: 'Bonne année, Adrien. Que 2027 te soit bonne.' },
  rois: { nom: 'Épiphanie', e: ['👑', '✨'], c: ['#f2c14e', '#d98e04', '#a35d00', '#2a1c05'], mot: 'Les Rois : la fève est pour qui ?' },
  chand: { nom: 'Chandeleur', e: ['🥞', '🕯️'], c: ['#f4d58d', '#e9a23b', '#c26b12', '#2b1a08'], mot: 'Chandeleur : une pièce dans la main, et on retourne la crêpe.' },
  valen: { nom: 'Saint-Valentin', e: ['💘', '❤️'], c: ['#f08aa6', '#d63a6c', '#9c2150', '#2a0d1b'], mot: 'Saint-Valentin. Un petit mot à ta femme ?' },
  gras: { nom: 'Mardi gras', e: ['🎭', '🎉'], c: ['#f2c14e', '#e0568a', '#3fb6a8', '#1d1738'], mot: 'Mardi gras : déguise-toi, ou fais semblant de bosser.' },
  paq: { nom: 'Pâques', e: ['🐣', '🥚', '🌷'], c: ['#f7e08a', '#9fd8a6', '#f2a7c3', '#1c2a1a'], mot: 'Joyeuses Pâques. Fais gaffe aux cloches.' },
  mai: { nom: '1er mai', e: ['🌿', '💐'], c: ['#cfe8a0', '#8fcf8a', '#4aa36a', '#10261a'], mot: '1er mai : muguet et jour férié, profites-en.' },
  meres: { nom: 'Fête des mères', e: ['🌸', '💐'], c: ['#f6b6c8', '#f08aa6', '#c05a86', '#2a1220'], mot: 'Fête des mères. Un coup de fil, ça compte.' },
  peres: { nom: 'Fête des pères', e: ['⭐', '🏆'], c: ['#9ec5f2', '#5b8def', '#3a58b8', '#101a33'], mot: 'Fête des pères : tu es papa, patron.' },
  musique: { nom: 'Fête de la musique', e: ['🎵', '🎸'], c: ['#f2c14e', '#e0568a', '#5b8def', '#1a1440'], mot: 'Fête de la musique : monte le son.' },
  j14: { nom: '14 juillet', e: ['🎆', '🇫🇷'], c: ['#5b8def', '#f4f4f4', '#e0443a', '#0f1a3a'], mot: '14 juillet : feu d’artifice et jour férié.' },
  hallo: { nom: 'Halloween', e: ['🎃', '🦇', '👻'], c: ['#f08a2e', '#8a4fd1', '#3b2a5a', '#160d24'], mot: 'Halloween : bonbons ou sort.' },
  tous: { nom: 'Toussaint', e: ['🕯️', '🍂'], c: ['#d9a35b', '#8a6a4a', '#5a4636', '#1c1510'], mot: 'Toussaint : jour férié, bougie allumée.' },
  noel: { nom: 'Noël', e: ['❄️', '🎄', '✨'], c: ['#e0443a', '#2f8f5b', '#f6c453', '#0f2a1e'], mot: 'Joyeux Noël, Adrien. Mange, dors, ne bosse pas.' },
  vei: { nom: 'Réveillon', e: ['🥂', '✨', '🎆'], c: ['#f6c453', '#e0568a', '#6a5af9', '#1a1440'], mot: 'Réveillon : c’est ce soir. Ferme les écrans.' },
};

export function fete(iso) {
  const y = +iso.slice(0, 4), md = iso.slice(5), P = paques(y), dans = (a, b) => iso >= a && iso <= b;
  let id = '';
  if (md === '12-31') id = 'vei';
  else if (md >= '01-01' && md <= '01-02') id = 'an';
  else if (dans(`${y}-01-06`, `${y}-01-06`)) id = 'rois';
  else if (md === '02-02') id = 'chand';
  else if (md === '02-14') id = 'valen';
  else if (iso === plus(P, -47)) id = 'gras';
  else if (dans(plus(P, -1), plus(P, 1))) id = 'paq';
  else if (md === '05-01') id = 'mai';
  else if (iso === (plus(dimanche(y, 5, -1), 0) === plus(P, 49) ? dimanche(y, 6, 1) : dimanche(y, 5, -1))) id = 'meres'; // pas le jour de Pentecôte
  else if (iso === dimanche(y, 6, 3)) id = 'peres';
  else if (md === '06-21') id = 'musique';
  else if (md === '07-14') id = 'j14';
  else if (md >= '10-28' && md <= '10-31') id = 'hallo';
  else if (md === '11-01') id = 'tous';
  else if (md >= '12-20' && md <= '12-26') id = 'noel';
  return id ? { id, ...F[id] } : null;
}
