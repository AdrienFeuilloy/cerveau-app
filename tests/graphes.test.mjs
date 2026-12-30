// Test des petits graphiques : node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compter, somme, variation, pastille, courbe, barres, demi, anneau, segments, ilotDe, poserIlots, placeur, etiquette } from '../graphes.js';

test('compter : une valeur par jour demandé', () => {
  assert.deepEqual(compter(['a', 'b', 'b', 'x'], ['a', 'b', 'c']), [1, 2, 0]);
  assert.equal(somme([1, 2, 3]), 6);
});
test('variation : % par rapport à avant, sans diviser par zéro', () => {
  assert.equal(variation(12, 10), 20); assert.equal(variation(5, 10), -50);
  assert.equal(variation(3, 0), 100); assert.equal(variation(0, 0), 0);
  assert.match(pastille(5, 10), /dn.*↘ 50 %/); assert.match(pastille(12, 10), /up.*↗ 20 %/);
});
test('courbe, barres, anneau : tracés valides même sans donnée', () => {
  for (const s of [courbe([0, 0, 0]), courbe([4]), barres([0, 0, 0], 1, ['a', 'b', 'c']), barres([2, 5], 0), anneau([]), anneau([{ v: 3, c: 'red' }, { v: 1, c: 'blue' }])]) {
    assert.ok(s.startsWith('<svg') && s.endsWith('</svg>')); assert.ok(!/NaN|Infinity/.test(s), s);
  }
  assert.equal((barres([1, 2, 3], 2).match(/class="fg hot"/g) || []).length, 1);
});
test('demi : 0 % sans arc, 100 % arc complet, jamais hors bornes', () => {
  assert.ok(!demi(0).includes('class="fg"')); assert.ok(demi(100).includes('M14 58A46 46 0 0 1 106 58'));
  assert.equal(demi(250), demi(100)); assert.equal(demi(-5), demi(0));
});
test('segments : arrondi, aucun total = rien', () => {
  assert.equal((segments(3, 4).match(/class="on"/g) || []).length, 3);
  assert.equal((segments(0, 0).match(/class="on"/g) || []).length, 0);
  assert.equal((segments(9, 4).match(/class="on"/g) || []).length, 4);
});
test('réseau : chaque note va dans un îlot, aucun îlot n’en touche un autre', () => {
  assert.equal(ilotDe({ kind: 'ressource', sub: 'PhantStudio / Hero TCG / Synthèses' }), 'Hero TCG');
  assert.equal(ilotDe({ kind: 'ressource', sub: 'Runa / Récaps' }), 'Runa');
  assert.equal(ilotDe({ kind: 'ressource', sub: '' }), 'Ressources');
  assert.equal(ilotDe({ kind: 'projet', dom: 'Perso' }), 'Projets Perso');
  for (const forme of [.5, 1.6]) {
    const I = poserIlots([48, 43, 24, 19, 1, 3, 9].map((n, i) => ({ nom: 'g' + i, notes: Array.from({ length: n }, () => ({})) })), forme);
    for (const a of I) {
      for (const b of I) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r);
      for (const n of a.notes) assert.ok(Math.hypot(n.hx - a.x, n.hy - a.y) < a.r);
    }
  }
});
test('réseau : étiquettes courtes, jamais l’une sur l’autre', () => {
  assert.deepEqual(etiquette('Hero TCG - synthèse Zentara', 'Hero TCG'), ['synthèse Zentara']);
  assert.deepEqual(etiquette('2026-12-21 16-24 - Notes'), ['21 déc. Notes']); assert.deepEqual(etiquette('2026-12-21'), ['21 décembre 2026']);
  const l = etiquette('Augmenter les phrases d’accueil de Runa partout'); assert.equal(l.length, 2); assert.ok(l.every(x => x.length <= 18));
  const poser = placeur(); assert.ok(poser(0, 0, 10, 10)); assert.ok(!poser(5, 5, 10, 10)); assert.ok(poser(10, 0, 10, 10)); assert.ok(poser(5, 5, 1, 1, true));
});
test('version : la même dans app.js et sw.js, sinon la mise à jour ne s’installe jamais', () => {
  const lire = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  assert.equal(/Cerveau · v([\d.]+)/.exec(lire('app.js'))[1], /VERSION = "([\d.]+)"/.exec(lire('sw.js'))[1]);
});
