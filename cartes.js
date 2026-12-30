// Cartes thématiques : un mot double-cliqué devient un lien [[ ]] vers une carte qui regroupe ses mentions. Calculs purs, testés dans tests/cartes.test.mjs.
import { norm } from './saisie.js';
export const DOSSIER = '3-Ressources/Cartes';
const echapper = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Le mot sous la sélection d'un champ texte : null s'il est trop court, déjà dans un [[lien]] ou sans lettre.
export function motChoisi(texte, debut, fin) {
  const mot = texte.slice(debut, fin).replace(/^[\s.,;:!?'’"«»()]+|[\s.,;:!?'’"«»()]+$/g, '');
  if (mot.length < 3 || !/\p{L}/u.test(mot)) return null;
  const av = texte.lastIndexOf('[[', debut), fer = texte.lastIndexOf(']]', debut);
  if (av > fer && texte.indexOf(']]', debut) !== -1) return null;
  return mot;
}
// Remplace la sélection par [[Carte]] ou [[Carte|mot]] ; renvoie le texte et la position après le lien.
export function lierMot(texte, debut, fin, mot, carte) {
  const brut = texte.slice(debut, fin), g = brut.match(/^[\s.,;:!?'’"«»()]*/)[0], d = brut.match(/[\s.,;:!?'’"«»()]*$/)[0];
  const lien = `[[${carte}${norm(carte) === norm(mot) ? '' : '|' + mot}]]`, nouveau = texte.slice(0, debut) + g + lien + d + texte.slice(fin);
  return { texte: nouveau, curseur: debut + g.length + lien.length + d.length };
}
// Mot du titre d'une note : un nom de fichier ne peut pas porter de lien, la carte va sur la ligne « Cartes : » en bas de la note. Null si la note cite déjà cette carte.
export function lierTitre(texte, carte) {
  if ([...texte.matchAll(/(?<!!)\[\[([^\]|#]+)/g)].some(m => norm(m[1].trim()) === norm(carte))) return null;
  const L = texte.trimEnd().split('\n'), i = L.findLastIndex(l => /^Cartes : \[\[/.test(l));
  if (i >= 0) L[i] = L[i].trimEnd() + `, [[${carte}]]`; else L.push('', `Cartes : [[${carte}]]`);
  return L.join('\n') + '\n';
}
// La phrase qui contient le mot, raccourcie : le contexte de la mention.
export function contexte(texte, pos) {
  const a = Math.max(texte.lastIndexOf('\n', pos - 1), texte.lastIndexOf('. ', pos - 1) + 1), e = [texte.indexOf('\n', pos), texte.indexOf('. ', pos)].filter(i => i >= 0).sort((x, y) => x - y)[0] ?? texte.length;
  const s = texte.slice(a, e).replace(/\[\[([^\]|]+\|)?([^\]]+)\]\]/g, '$2').replace(/^[\s\-*>#]+(\[[ xX]\]\s*)?/, '').trim();
  return s.length > 140 ? s.slice(0, 140).replace(/\s+\S*$/, '') + '…' : s;
}
// Cartes proches d'un mot : même mot, ou l'un commence par l'autre (pluriel, accord), les plus proches d'abord.
export function proches(mot, titres) {
  const m = norm(mot), score = t => { const n = norm(t); return n === m ? 0 : n.startsWith(m) || m.startsWith(n) ? 1 : n.includes(m) || m.includes(n) ? 2 : 9; };
  return titres.map(t => [t, score(t)]).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1]).map(x => x[0]);
}
export const corpsCarte = (titre, date) => `---\ntype: carte\nsujet: ${titre}\nderniere: ${date}\nmentions: 0\ncree: ${date}\n---\n\n## Dernière fois\n\n\n## Ce qui s'est passé\n\n\n## Relié à\n`;
export const ligneMention = (date, source, extrait) => `- ${date} : [[${source}${source === date ? '|journal' : ''}]]${extrait ? ' : ' + extrait : ''}`; // note du jour : « journal », sinon la date se répète
// Ajoute une mention (sauf si cette note y est déjà à cette date) et met à jour « derniere » et « mentions ». Rien d'autre n'est modifié.
export function ajouterMention(texte, date, source, extrait) {
  const ligne = ligneMention(date, source, extrait);
  if (new RegExp('^- ' + date + ' : \\[\\[' + echapper(source) + '\\]\\]', 'm').test(texte)) return texte;
  const L = texte.split('\n'), h = L.findIndex(l => /^##\s+Ce qui s['’]est passé\s*$/i.test(l));
  if (h < 0) { while (L.length && !L[L.length - 1].trim()) L.pop(); L.push('', "## Ce qui s'est passé", ligne, ''); }
  else { let e = h + 1; while (e < L.length && !/^#{1,6}\s/.test(L[e])) e++; let at = e; while (at > h + 1 && !L[at - 1].trim()) at--; L.splice(at, 0, ligne); }
  let t = L.join('\n');
  const n = (t.match(/^- \d{4}-\d{2}-\d{2} : \[\[/gm) || []).length, der = (t.match(/^- (\d{4}-\d{2}-\d{2}) : \[\[/gm) || []).map(l => l.slice(2, 12)).sort().pop() || date;
  t = /^mentions:/m.test(t) ? t.replace(/^mentions:.*$/m, 'mentions: ' + n) : t;
  return /^derniere:/m.test(t) ? t.replace(/^derniere:.*$/m, 'derniere: ' + der) : t;
}
// Lie d'office chaque mot qui porte le titre d'une carte existante (hors [[liens]], `code`, liens Markdown, adresses, en-tête). Renvoie le texte et, par carte, le premier extrait.
export function lierAuto(texte, titres, source = '') {
  const lies = {}, ns = norm(source);
  const cibles = [...new Set(titres)].filter(t => t.trim().length >= 3 && norm(t) !== ns).sort((a, b) => b.length - a.length);
  if (!cibles.length) return { texte, liens: [] };
  const fm = /^---\n[\s\S]*?\n---\n/.exec(texte)?.[0] || '', corps = texte.slice(fm.length);
  const re = new RegExp(`(\\[\\[[^\\]]*\\]\\]|\`[^\`\\n]*\`|!?\\[[^\\]\\n]*\\]\\([^)\\n]*\\)|https?://\\S+)|(?<![\\p{L}\\p{N}_])(${cibles.map(echapper).join('|')})(?![\\p{L}\\p{N}_])`, 'giu');
  const out = corps.replace(re, (m, protege, mot, pos) => {
    if (protege) return m;
    const carte = cibles.find(t => t.toLowerCase() === mot.toLowerCase());
    if (!carte) return m;
    lies[carte] ??= contexte(corps, pos);
    return mot === carte ? `[[${carte}]]` : `[[${carte}|${mot}]]`;
  });
  return { texte: fm + out, liens: Object.entries(lies).map(([carte, extrait]) => ({ carte, extrait })) };
}
// Mode lecture : relie la n-ième occurrence (0 = première) du mot dans le texte source, hors liens, code, adresses et en-tête. Null si le mot n'y est pas.
export function lierNieme(texte, mot, n, carte) {
  const fm = /^---\n[\s\S]*?\n---\n/.exec(texte)?.[0] || '', corps = texte.slice(fm.length), trouves = [];
  const re = new RegExp(`(\\[\\[[^\\]]*\\]\\]|\`[^\`\\n]*\`|!?\\[[^\\]\\n]*\\]\\([^)\\n]*\\)|https?://\\S+)|(?<![\\p{L}\\p{N}_])(${echapper(mot)})(?![\\p{L}\\p{N}_])`, 'giu');
  for (const m of corps.matchAll(re)) if (m[2]) trouves.push({ i: m.index, mot: m[2] });
  const t = trouves[Math.min(n, trouves.length - 1)]; if (!t) return null;
  const lien = `[[${carte}${norm(carte) === norm(t.mot) ? '' : '|' + t.mot}]]`;
  return { texte: fm + corps.slice(0, t.i) + lien + corps.slice(t.i + t.mot.length), extrait: contexte(corps, t.i) };
}
