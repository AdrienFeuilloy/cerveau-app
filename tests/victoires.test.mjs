// Une tâche cochée dans la Boîte (note sans domaine) compte dans les victoires, même avec une sphère choisie
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const code = src.slice(src.indexOf('const inS ='), src.indexOf('let TK'));
const mk = sphere => new Function('sphere', `${code}; return { inS2, inF };`)(sphere);
const t = dom => ({ note: { dom } });

test('sphère choisie : la Boîte compte, une autre sphère non', () => {
  const { inS2, inF } = mk('Perso');
  assert.equal(inS2(t('')), false);
  assert.equal(inF(t('')), true);
  assert.equal(inF(t('Perso')), true);
  assert.equal(inF(t('Salarié')), false);
});
