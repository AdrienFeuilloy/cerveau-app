import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solde, accueilCadeau, humeurApres } from '../cadeaux.js';

const T = (doneAt, done = true) => ({ done, doneAt });
test('solde : départ + tâches cochées depuis la date − dépenses, jamais négatif', () => {
  assert.equal(solde([T('2027-01-02'), T('2026-12-30'), T('', false)], { depuis: '2027-01-01', depart: 20 }, 5), 16);
  assert.equal(solde([], { depart: 3 }, 9), 0);
});
test('accueil : le thé console une Runa triste, le jouet tombe à plat', () => {
  const m = n => ({ id: 1, natures: n }), o = { rnd: () => .5, aujourdhui: '2027-01-05' };
  assert.equal(accueilCadeau('triste', m(['reconfort']), o).niveau, 'bien');
  assert.equal(accueilCadeau('triste', m(['reconfort', 'tendre']), o).niveau, 'adore');
  assert.equal(accueilCadeau('triste', m(['coquin3']), o).niveau, 'rate');
  assert.equal(accueilCadeau('coquine', m(['coquin3']), o).niveau, 'bien');
});
test('le hasard peut décaler d’un cran, l’usure compte', () => {
  const c = { id: 7, natures: ['gourmand'] }, o = { aujourdhui: '2027-01-05' };
  assert.equal(accueilCadeau('faim', c, { ...o, rnd: () => .99 }).score, 3);
  assert.equal(accueilCadeau('faim', c, { ...o, rnd: () => .5, recus: [{ id: 7, le: '2027-01-04' }, { id: 7, le: '2027-01-03' }] }).score, 0);
});
test('humeur après : pardon → tendre, coquin raté → vexée', () => {
  assert.equal(humeurApres('vexee', { natures: ['pardon'] }, 'bien'), 'tendre');
  assert.equal(humeurApres('triste', { natures: ['coquin3'] }, 'rate'), '');
  assert.equal(humeurApres('seche', { natures: ['coquin3'] }, 'rate'), 'vexee');
  assert.equal(humeurApres('coquine', { natures: ['coquin2'] }, 'adore'), 'coquine');
});
