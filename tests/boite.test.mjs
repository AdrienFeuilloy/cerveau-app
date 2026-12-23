// Test de ce qui reste à trier dans la Boîte : node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const code = src.slice(src.indexOf('const aTrier'), src.indexOf('function buildIndex'));
const re = /^(\s*[-*+] )\[([ xX])\]\s+(.*)$/;
const aTrier = new Function('TASK', 'tasksOf', `${code}; return aTrier;`)(re, x => x.body.split('\n').map(l => re.exec(l)).filter(Boolean).map(m => ({ done: m[2] !== ' ', due: /📅/u.test(m[3]) })));
const t = (body, o = {}) => !!aTrier({ body, fm: {}, ...o });

test('tâche cochée ou datée : plus rien à trier', () => {
  assert.equal(t('- [x] a ✅ 2026-12-23\n'), false);
  assert.equal(t('\n- [ ] a 📅 2026-12-24\n'), false);
});
test('tâche sans date, idée, note vide ou texte à côté d’une tâche : à trier', () => {
  for (const b of ['- [ ] a', 'une idée', '', '- [x] a\nun détail', '- [x] a\n- [ ] b']) assert.equal(t(b), true, b);
});
test('demande à l’assistant ou liste : toujours visible', () => {
  assert.equal(t('- [x] a', { ask: true }), true);
  assert.equal(t('- [x] a', { fm: { type: 'liste' } }), true);
});
