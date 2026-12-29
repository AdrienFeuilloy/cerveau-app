// Test des dossiers de l'écran Notes : node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cle, parent, nom, dans, enfants, trier, ranger, bouger, remap, remapObj, nettoyer } from '../dossiers.js';

test('clés : parent, nom, appartenance', () => {
  assert.equal(cle('', 'Journal', 'Janvier 2027'), 'Journal / Janvier 2027');
  assert.equal(parent('Journal / Janvier 2027'), 'Journal'); assert.equal(parent('Journal'), '');
  assert.equal(nom('Journal / Janvier 2027'), 'Janvier 2027');
  assert.ok(dans('Journal / A', 'Journal') && dans('Journal', 'Journal') && dans('X', ''));
  assert.ok(!dans('Journalier', 'Journal'), 'un préfixe de nom n’est pas un parent');
});

test('enfants : directs seulement, parents implicites, sans doublon', () => {
  const k = ['Journal / Janvier', 'Journal / Janvier / S1', 'Journal / Février', 'Clients', 'Journalier'];
  assert.deepEqual(enfants(k, '').sort(), ['Clients', 'Journal', 'Journalier']);
  assert.deepEqual(enfants(k, 'Journal').sort(), ['Journal / Février', 'Journal / Janvier']);
  assert.deepEqual(enfants(k, 'Journal / Janvier'), ['Journal / Janvier / S1']);
});

test('trier : l’ordre choisi gagne, le reste suit l’alphabet', () => {
  assert.deepEqual(trier(['b', 'a', 'c', 'é'], ['c', 'a']), ['c', 'a', 'b', 'é']);
});

test('remap : renomme le dossier et ses descendants, pas ses voisins', () => {
  assert.equal(remap('A / B / C', 'A', 'Z'), 'Z / B / C');
  assert.equal(remap('AA', 'A', 'Z'), 'AA');
  assert.deepEqual(remapObj({ 'A': 1, 'A / B': 2, 'C': 3 }, 'A', 'Z / A'), { 'Z / A': 1, 'Z / A / B': 2, C: 3 });
});

test('nettoyer : pas de « / » ni de caractères interdits dans un nom de dossier', () => {
  assert.equal(nettoyer(' Maison / travaux: ? '), 'Maison travaux');
  assert.equal(nettoyer('///'), '');
});

test('ranger : ordre choisi, puis nouveaux venus dans leur ordre', () => {
  assert.deepEqual(ranger(['@b', 'z', 'a', 'n:1'], ['n:1', 'z', 'disparu']), ['n:1', 'z', '@b', 'a']);
  assert.deepEqual(ranger(['b', 'a']), ['b', 'a']);
});

test('bouger : la tuile prend la place visée, dans les deux sens', () => {
  assert.deepEqual(bouger(['a', 'b', 'c'], 'c', 'a'), ['c', 'a', 'b']);
  assert.deepEqual(bouger(['a', 'b', 'c'], 'a', 'b'), ['b', 'a', 'c']);
  assert.deepEqual(bouger(['a', 'b', 'c'], 'a', 'c'), ['b', 'c', 'a']);
  assert.deepEqual(bouger(['a', 'b'], 'a', null), ['b', 'a']);
  assert.deepEqual(bouger([], 'x', 'zz'), ['x']);
});

import { parentDe, sousTaches, dedenter } from '../dossiers.js';
test('sous-projets : parent, sous-tâches, indentation', () => {
  assert.equal(parentDe('[[Lancement site et Instagram]]'), 'Lancement site et Instagram');
  assert.equal(parentDe('Refonte'), 'Refonte'); assert.equal(parentDe(undefined), '');
  const L = ['- [ ] Papeterie', '  - [ ] Choisir le papier', '  - [x] Devis', '    - [ ] Relancer', '- [ ] Autre'];
  assert.deepEqual(sousTaches(L, 0), L.slice(1, 4)); assert.deepEqual(sousTaches(L, 4), []);
  assert.deepEqual(dedenter(L.slice(1, 4)), ['- [ ] Choisir le papier', '- [x] Devis', '  - [ ] Relancer']);
});
