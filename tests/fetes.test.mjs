import test from 'node:test';
import assert from 'node:assert/strict';
import { fete, paques } from '../fetes.js';

test('fêtes mobiles et fixes', () => {
  assert.equal(paques(2027), '2027-03-28');
  for (const [d, id] of [['2026-12-31', 'vei'], ['2027-01-01', 'an'], ['2027-02-09', 'gras'], ['2027-03-27', 'paq'], ['2027-03-29', 'paq'], ['2027-05-30', 'meres'], ['2027-06-20', 'peres'], ['2027-07-14', 'j14'], ['2027-10-30', 'hallo'], ['2027-12-25', 'noel']]) assert.equal(fete(d)?.id, id, d);
  assert.equal(fete('2027-03-01'), null);
});
test('fête des mères repoussée si Pentecôte (2012 : 27 mai = Pentecôte)', () => {
  assert.equal(fete('2012-05-27'), null); assert.equal(fete('2012-06-03')?.id, 'meres');
});
