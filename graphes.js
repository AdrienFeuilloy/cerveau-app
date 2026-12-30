// Petits graphiques des tuiles d'Aujourd'hui : calculs et tracés SVG sans dépendance, testés dans tests/graphes.test.mjs.
// Les couleurs viennent du CSS (classes .tr = fond, .fg = trait, .hot = mis en avant) : aucun script ni image extérieurs.
import { lisible } from './saisie.js';

// Nombre de dates (AAAA-MM-JJ) égales à chacun des jours demandés
export const compter = (dates, jours) => jours.map(d => dates.filter(x => x === d).length);
export const somme = v => v.reduce((a, b) => a + b, 0);
// Variation en % de a par rapport à b ; sans point de comparaison, +100 % si a > 0
export const variation = (a, b) => b ? Math.round((a - b) * 100 / b) : a ? 100 : 0;
export const pastille = (a, b) => { const v = variation(a, b); return `<span class="dl ${v < 0 ? 'dn' : 'up'}">${v < 0 ? '↘' : '↗'} ${Math.abs(v)} %</span>`; };

const pt = n => +n.toFixed(1);
// Courbe fine avec un point sur la dernière valeur
export function courbe(v, w = 120, h = 38) {
  const m = Math.max(1, ...v), n = Math.max(1, v.length - 1), P = v.map((y, i) => [pt(3 + i * (w - 6) / n), pt(h - 4 - (h - 8) * y / m)]);
  return `<svg class="gr" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path class="fg" d="${P.map((q, i) => (i ? 'L' : 'M') + q[0] + ' ' + q[1]).join('')}"/><circle class="dot" cx="${P.at(-1)[0]}" cy="${P.at(-1)[1]}" r="3"/></svg>`;
}
// Barres arrondies : une par valeur, `hot` = index mis en avant, `noms` = lettres sous les barres
export function barres(v, hot = -1, noms = [], h = 64) {
  const m = Math.max(1, ...v), w = 330, pas = w / v.length, bw = 16;
  const g = v.map((y, i) => { const x = pt(i * pas + (pas - bw) / 2), hh = pt(Math.max(bw, (h - 8) * y / m)); return `<rect class="tr" x="${x}" y="4" width="${bw}" height="${h - 8}" rx="8"/><rect class="${i === hot ? 'fg hot' : 'fg'}" x="${x}" y="${pt(h - 4 - hh)}" width="${bw}" height="${hh}" rx="8" ${y ? '' : 'opacity="0"'}/>`; }).join('');
  const t = noms.map((n, i) => `<text x="${pt(i * pas + pas / 2)}" y="${h + 12}" text-anchor="middle" class="${i === hot ? 'hot' : ''}">${n}</text>`).join('');
  return `<svg class="gr bar" viewBox="0 0 ${w} ${h + (noms.length ? 16 : 0)}" aria-hidden="true">${g}${t}</svg>`;
}
// Demi-cercle de progression, pc de 0 à 100
export function demi(pc) {
  const p = Math.max(0, Math.min(100, pc)), a = Math.PI * p / 100, x = pt(60 - 46 * Math.cos(a)), y = pt(58 - 46 * Math.sin(a));
  return `<svg class="gr demi" viewBox="0 0 120 64" aria-hidden="true"><path class="tr" d="M14 58A46 46 0 0 1 106 58"/>${p ? `<path class="fg" d="M14 58A46 46 0 0 1 ${x} ${y}"/>` : ''}</svg>`;
}
// Anneau de répartition : parts = [{ v: nombre, c: couleur CSS }]
export function anneau(parts, r = 24) {
  const C = 2 * Math.PI * r, tot = somme(parts.map(p => p.v)) || 1; let off = 0;
  const arcs = parts.filter(p => p.v).map(p => { const l = C * p.v / tot, s = `<circle cx="31" cy="31" r="${r}" fill="none" stroke="${p.c}" stroke-width="8" stroke-dasharray="${pt(Math.max(0, l - 3))} ${pt(C)}" stroke-dashoffset="${-pt(off)}" transform="rotate(-90 31 31)"/>`; off += l; return s; }).join('');
  return `<svg class="gr ring" viewBox="0 0 62 62" aria-hidden="true"><circle class="tr" cx="31" cy="31" r="${r}" fill="none" stroke-width="8"/>${arcs}</svg>`;
}
// Avancement en n segments (ex. 3 sur 4)
export const segments = (fait, total, n = 4) => { const on = total ? Math.round(fait * n / total) : 0; return `<span class="seg" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i${i < on ? ' class="on"' : ''}></i>`).join('')}</span>`; };

// ---------- Vue réseau : îlots, place des notes et étiquettes ----------
// Nom de l'îlot d'une note { kind, dom, sub } : son type, ou son premier dossier de Ressources (le second si le premier porte le nom d'un domaine)
export function ilotDe({ kind, dom, sub }) {
  if (kind !== 'ressource') return { boite: 'Boîte', archive: 'Archives', domaine: 'Domaines', fil: 'Fils de tâches', journal: 'Journal' }[kind] || (dom ? 'Projets ' + dom : 'Projets');
  const [a, b] = (sub || '').split('/').map(s => s.trim());
  return (['Perso', 'Salarié', 'PhantStudio'].includes(a) ? b : a) || 'Ressources';
}
// Pose les îlots sans qu'ils se touchent, le plus grand au centre. `forme` = largeur / hauteur de l'écran.
// Reçoit [{ nom, notes }], renvoie [{ nom, notes, x, y, r }] et donne à chaque note sa place { hx, hy } en spirale (la première au centre).
export function poserIlots(groupes, forme = 1.6, pas = 30, marge = 34) {
  const faits = [], e = Math.sqrt(forme);
  for (const g of [...groupes].sort((a, b) => b.notes.length - a.notes.length || a.nom.localeCompare(b.nom))) {
    const r = Math.max(66, pas * Math.sqrt(g.notes.length) + 16); let x = 0, y = 0;
    for (let t = 0; faits.some(f => Math.hypot(f.x - x, f.y - y) < f.r + r + marge); t += .12) { const d = 6 * t; x = Math.cos(t) * d * e; y = Math.sin(t) * d / e; }
    g.notes.forEach((n, i) => { const d = pas * Math.sqrt(i), a = i * 2.39996; n.hx = x + Math.cos(a) * d; n.hy = y + Math.sin(a) * d; });
    faits.push({ ...g, x, y, r });
  }
  return faits;
}
// Rectangles déjà occupés : poser(x, y, l, h) réserve la place et répond vrai, ou faux si quelque chose y est déjà
export function placeur() {
  const pris = [];
  return (x, y, l, h, force) => {
    if (!force && pris.some(p => x < p[0] + p[2] && x + l > p[0] && y < p[1] + p[3] && y + h > p[1])) return false;
    pris.push([x, y, l, h]); return true;
  };
}
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
// Titre court dans son îlot, sur deux lignes au plus : sans le nom de l'îlot en tête, date en clair, abrégée devant un sujet (« 2026-12-21 16-24 - Sujet » → « 21 déc. Sujet »)
export function etiquette(titre, ilot = '', max = 18) {
  let t = titre.toLowerCase().startsWith(ilot.toLowerCase() + ' - ') ? titre.slice(ilot.length + 3) : titre;
  t = lisible(t.replace(/^\d{4}-(\d\d)-(\d\d)( \d\d-\d\d)? - /, (_, m, j) => `${+j} ${MOIS[m - 1]} `)).trim();
  const L = [''];
  for (const mot of t.split(/\s+/)) { const s = L.at(-1); if (!s) L[L.length - 1] = mot; else if ((s + ' ' + mot).length <= max) L[L.length - 1] = s + ' ' + mot; else L.push(mot); }
  const court = s => s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s;
  return L.length > 2 ? [court(L[0]), court(L[1] + ' ' + L[2])] : L.map(court);
}
