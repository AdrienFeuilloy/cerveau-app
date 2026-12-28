// Petits graphiques des tuiles d'Aujourd'hui : calculs et tracés SVG sans dépendance, testés dans tests/graphes.test.mjs.
// Les couleurs viennent du CSS (classes .tr = fond, .fg = trait, .hot = mis en avant) : aucun script ni image extérieurs.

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
