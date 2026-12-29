import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8'), l = src.split('\n').find(l => l.startsWith('const repeteClair ='));
const f = new Function(l + 'return repeteClair;')();
test('récurrence en toutes lettres', () => { for (const [a, b] of [['2jour', 'tous les 2 jours'], ['jour', 'tous les jours'], ['semaine', 'toutes les semaines'], ['3semaine', 'toutes les 3 semaines'], ['mois', 'tous les mois'], ['2mois', 'tous les 2 mois'], ['lundi', 'chaque lundi']]) assert.equal(f(a), b); });
test('étiquette en double retirée, contenu et liens gardés', () => {
  const g = new Function('norm', src.split('\n').find(l => l.startsWith('const sansDoublon =')) + 'return sansDoublon;')(s => s.toLowerCase());
  assert.equal(g('Voir [Canva](https://a.b) · Cerveau · PhantStudio', 'Cerveau et Runa PhantStudio'), 'Voir [Canva](https://a.b)');
  assert.equal(g('Acheter pain · lait · œufs', 'Perso'), 'Acheter pain · lait · œufs');
});
