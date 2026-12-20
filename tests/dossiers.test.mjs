// Test des dossiers de l'écran Notes : node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cle, parent, nom, dans, enfants, trier, placer, remap, remapObj, nettoyer } from '../dossiers.js';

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

test('trier et placer : l’ordre choisi gagne, le reste suit l’alphabet', () => {
  assert.deepEqual(trier(['b', 'a', 'c', 'é'], ['c', 'a']), ['c', 'a', 'b', 'é']);
  assert.deepEqual(placer(['a', 'b', 'c'], 'c', 'a'), ['c', 'a', 'b']);
  assert.deepEqual(placer(['a', 'b'], 'a', null), ['b', 'a']);
  assert.deepEqual(placer([], 'x', 'zz'), ['x']);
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
