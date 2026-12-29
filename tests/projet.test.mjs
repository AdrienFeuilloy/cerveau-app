// Page projet : le lundi à venir. node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const code = src.slice(src.indexOf('const lundiProchain ='), src.indexOf('function tilesHTML'));
const lundi = jour => new Function('today', 'todayISO', `${code}; return lundiProchain;`)(() => jour, d => d.toISOString().slice(0, 10))();

test('lundi à venir : toujours strictement après aujourd’hui', () => {
  assert.equal(lundi('2026-12-29'), '2027-01-04'); // mardi
  assert.equal(lundi('2027-01-03'), '2027-01-04'); // dimanche
  assert.equal(lundi('2027-01-04'), '2027-01-11'); // lundi : le suivant
});
