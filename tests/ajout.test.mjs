// Test de l'ajout direct dans une note : node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const code = src.slice(src.indexOf('function insertUnder'), src.indexOf('function appendTo')) + src.slice(src.indexOf('function quickAdd'), src.indexOf('/* ---------- Affichage Markdown'));
const add = (text, h, e, g = '') => { const n = { p: { text } }; new Function('notes', 'saveNote', 'escRe', 'TASK', `${code}; quickAdd('p', ${JSON.stringify(h)}, ${JSON.stringify(e)}, ${JSON.stringify(g)});`)(n, (p, t) => { n[p].text = t; }, s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), /^(\s*[-*+]\s+\[(.)\]\s+)(.*)$/); return n.p.text; };

test('section avec cases : une case de plus', () => assert.match(add('## A\n- [ ] x\n\n## B\n', 'A', 'y'), /- \[ \] x\n- \[ \] y\n/));
test('section vide dans une note de cases : une case', () => assert.match(add('## A\n- [ ] x\n\n## B\n', 'B', 'z'), /## B\n- \[ \] z/));
test('note sans cases : une puce, en fin de note', () => assert.equal(add('texte\n', '', 'idée'), 'texte\n- idée\n'));
test('plusieurs lignes ou fichier : texte tel quel, pas de puce', () => {
  assert.match(add('## A\n- x\n', 'A', 'ligne 1\nligne 2'), /- x\nligne 1\nligne 2\n/);
  assert.match(add('## A\n', 'A', '![[photo.jpg]]'), /## A\n!\[\[photo\.jpg\]\]/);
});
test('un lien seul devient une puce', () => assert.match(add('## A\n- x\n', 'A', 'https://a.fr'), /- https:\/\/a\.fr/));
test('liste : toujours des cases, même sous un rayon à puces', () => assert.match(add('---\ntype: liste\n---\n## Fruits\n- pomme\n', 'Fruits', 'poire'), /- pomme\n- \[ \] poire/));
test('type choisi : puce ou texte même dans une section à cases', () => {
  assert.match(add('## A\n- [ ] x\n', 'A', 'y', 'puce'), /- \[ \] x\n- y\n/);
  assert.match(add('## A\n- [ ] x\n', 'A', 'y', 'texte'), /- \[ \] x\ny\n/);
});
