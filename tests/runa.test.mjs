// Test de la voix et des calculs de Runa : node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bonjour, BONJOURS, accueil, phrase, moment, prochaine, defi, minutes, presque, message, MESSAGES, TONS, choisir, complicite, episode } from '../runa.js';

test('moment : matin, jour, soir', () => {
  assert.deepEqual([4, 5, 11, 12, 16, 17, 23].map(moment), ['soir', 'matin', 'matin', 'jour', 'jour', 'soir', 'soir']);
});

test('la phrase du jour est stable pour un même jour', () => {
  assert.equal(phrase('matin', '2026-12-18'), phrase('matin', '2026-12-18'));
});

const T = (key, text, due, near = false) => ({ key, text, due, near });
test('« Et maintenant ? » : le retard passe avant, puis le petit morceau, et on peut en refuser', () => {
  const l = [T('a', 'Ranger le garage', ''), T('b', 'Appeler', '2026-12-17'), T('c', 'Envoyer la facture', '2026-12-18'), T('d', 'Finir le site', '2026-12-30', true)];
  assert.equal(prochaine(l, '2026-12-18').key, 'b');
  assert.equal(prochaine(l, '2026-12-18', ['b']).key, 'c');
  assert.equal(prochaine(l, '2026-12-18', ['b', 'c', 'd']).key, 'a');
  assert.equal(prochaine(l, '2026-12-18', ['a', 'b', 'c', 'd']), null);
});

test('« Et maintenant ? » : échéance proche avant lointaine, priorité prise en compte, aujourd’hui toujours devant', () => {
  const l = [T('loin', 'Visuels', '2027-01-25', true), T('lundi', 'Choisir douze œuvres pour la page d’accueil du site', '2026-12-28'), T('mi', 'Devis', '2027-01-11')];
  assert.equal(prochaine(l, '2026-12-23').key, 'lundi');
  assert.equal(prochaine([T('a', 'Trier', '2027-01-11'), T('b', 'Relire 🔽', '2027-01-11'), T('c', 'Payer ⏫', '2027-01-11')], '2026-12-23').key, 'c');
  assert.equal(prochaine([T('d', 'Appeler ⏫', '2026-12-24', true), T('j', 'Ranger 🔽', '2026-12-23')], '2026-12-23').key, 'j');
});

test('défi : la durée suit la longueur de la tâche', () => {
  assert.deepEqual(['Appeler', 'x'.repeat(50), 'x'.repeat(90)].map(minutes), [10, 15, 25]);
  assert.match(defi(T('a', 'Appeler', ''), 's'), /Appeler/);
});

test('presque finis : seuil 60 %, au moins une tâche ouverte, tri par avancement', () => {
  const r = presque([{ title: 'A', done: 4, total: 5 }, { title: 'B', done: 5, total: 5 }, { title: 'C', done: 1, total: 4 }, { title: 'D', done: 2, total: 3 }, { title: 'E', done: 1, total: 1 }]);
  assert.deepEqual(r.map(p => [p.title, p.pc, p.reste]), [['A', 80, 1], ['D', 67, 1]]);
});

test('messages délicats : chaque type et chaque ton donnent un brouillon complet', () => {
  for (const [type] of MESSAGES) for (const [ton] of TONS) {
    const m = message(type, { nom: 'Claire', sujet: 'le devis', ton });
    assert.ok(m.startsWith('Bonjour Claire,') && m.endsWith('Bien cordialement,'), type + ton);
    assert.ok(m.split('\n\n').length >= 4, type + ton);
  }
  assert.ok(message('non', {}).startsWith('Bonjour,'));
});

import { parle } from '../runa.js';
test('Runa commente chaque écran, vide ou plein, sans texte vide', () => {
  for (const e of ['boite', 'afaire', 'notes', 'agenda']) for (const [n, n2] of [[0, 0], [2, 0], [9, 3]]) assert.ok(parle(e, n, '2026-12-18', n2).length > 10, e + n);
  assert.match(parle('boite', 9, 's'), /9/);
});

test('chaque phrase demandée par l’appli existe, quels que soient le nombre et le jour', () => {
  const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8'), cles = f => new Set([...src.matchAll(new RegExp(`\\b${f}\\('([^']+)'`, 'g'))].map(m => m[1]));
  const ok = (v, k) => assert.ok(typeof v === 'string' && v.length > 5 && !/undefined|NaN/.test(v), k);
  const cA = [...src.matchAll(/\bditA\('([^']+)'/g)].map(m => m[1]);
  assert.ok(cA.includes('calme') && cles('phrase').size > 3 && cles('parleH').size > 1);
  for (let j = 0; j < 30; j++) for (const n of [0, 1, 2, 6]) {
    for (const k of cA) ok(accueil(k, n, 'j' + j), k);
    for (const k of [...cles('phrase'), 'matin', 'soir']) ok(phrase(k, 'j' + j), k);
    for (const k of cles('parleH')) for (const r of [0, 2]) ok(parle(k, n, 'j' + j, r), k);
  }
});

test('bonjour vocal : jamais deux fois la même, prénom facultatif, rien de coquin', () => {
  for (const h of [8, 14, 21]) for (let last = -1; last < 3; last++) for (const r of [0, .5, .99]) {
    const b = bonjour(h, '', last, () => r);
    assert.notEqual(b.i, last); assert.ok(b.texte.length < 110 && !b.texte.includes('{p}'));
  }
  assert.match(bonjour(8, 'Léa', -1, () => 0).texte, /, Léa/);
  assert.ok(Object.values(BONJOURS).flat().every(t => !/cul|bite|baise|sexe|chaud(e)? comme/i.test(t)));
});

test('bonjour vocal : retour rapide et longue absence ont leurs phrases', () => {
  assert.ok(BONJOURS.vite.includes(bonjour(14, '', -1, () => 0, 5).texte.replace('{p}', '')) || /Déjà de retour/.test(bonjour(14, '', -1, () => 0, 5).texte));
  assert.match(bonjour(14, '', -1, () => 0, 4000).texte, /revenant/);
});

test('accueil vocal : matin et soir disent le récap en phrases courtes, sans rien de perso', async () => {
  const { accueilVocal } = await import('../runa.js');
  const m = accueilVocal({ creneau: 'matin', reste: 4, retard: 2, rdv: '10:30', fait: 0, demain: 0 }, 'Léa', -1, () => 0);
  assert.match(m.phrases.join(' '), /4 tâches, dont 2 en retard/);
  assert.match(m.phrases.join(' '), /10 heures 30/);
  assert.match(m.phrases[0], /, Léa/);
  const s = accueilVocal({ creneau: 'soir', reste: 1, retard: 0, rdv: null, fait: 3, demain: 0 }, '', m.i, () => 0.99);
  assert.match(s.phrases.join(' '), /3 tâches/);
  assert.match(s.phrases.join(' '), /Demain est vide/);
  const v = accueilVocal({ creneau: 'matin', reste: 0, retard: 0, rdv: null }, '', 2, () => 0);
  assert.notEqual(v.i, 2);
  assert.match(v.phrases.join(' '), /Aucun rendez-vous/);
});

test('choisir : humeur, palier, variables manquantes, pas de redite', () => {
  const L = ['a', { t: 'b', h: ['seche'] }, { t: 'c', min: 2 }, 'fait {n}'], tout = o => { const s = new Set(); for (let i = 0; i < 60; i++) s.add(choisir(L, { ...o, dits: [], rnd: () => i / 60 })); return [...s].sort().join(); };
  assert.equal(tout({}), 'a'); assert.equal(tout({ humeur: 'seche' }), 'a,b'); assert.equal(tout({ niveau: 2 }), 'a,c'); assert.equal(tout({ vars: { n: 3 } }), 'a,fait 3');
  const dits = [], six = Array.from({ length: 6 }, () => choisir(['x', 'y', 'z'], { dits }));
  assert.equal(new Set(six.slice(0, 3)).size, 3); assert.deepEqual(six.slice(3), six.slice(0, 3));
  assert.equal(choisir(undefined), '');
});

test('complicité : tâches récentes et différentes seulement', () => {
  const t = (n, d) => Array.from({ length: n }, (_, i) => ({ done: true, doneAt: d, text: 't' + i }));
  assert.equal(complicite(t(9, '2026-12-28'), '2026-12-15'), 0); assert.equal(complicite(t(10, '2026-12-28'), '2026-12-15'), 1);
  assert.equal(complicite([...t(5, '2026-12-28'), ...t(5, '2026-12-28')], '2026-12-15'), 0); assert.equal(complicite(t(40, '2026-12-01'), '2026-12-15'), 0);
});

test('voix : une même tournure ne revient pas partout', () => {
  const src = readFileSync(new URL('../runa.js', import.meta.url), 'utf8');
  for (const tic of [/je ne juge/gi, /je ne dis (pas|rien)/gi]) assert.ok((src.match(tic) || []).length <= 2, String(tic));
});

test('episode : la bonne humeur à la bonne heure, celle de la veille avant le premier passage', () => {
  const e = { jour: '2027-01-05', fil: [{ a: 0, h: 'fatiguee' }, { a: 6.5, h: 'colere' }, { a: 9, h: 'joueuse' }, { a: 24.75, h: 'fatiguee' }] }, h = (j, v, x) => episode(e, j, v, x)?.h;
  assert.equal(h('2027-01-05', '2027-01-04', 7), 'colere'); assert.equal(h('2027-01-05', '2027-01-04', 9), 'joueuse');
  assert.equal(h('2027-01-06', '2027-01-05', 0.5), 'joueuse'); assert.equal(h('2027-01-06', '2027-01-05', 7), 'fatiguee');
  assert.equal(h('2027-01-08', '2027-01-07', 7), undefined); assert.equal(episode({ jour: '2027-01-05' }, '2027-01-05', '', 7), null);
});
test('poses : chacune une ou deux humeurs, toutes rangées, rien de chaud en mode discret ni sur les écrans de travail', () => {
  const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8'), lis = n => new Function(`${/const DOUX_JOUR = .*/.exec(src)[0]}; return ${new RegExp(`const ${n} = (?:new Set\\()?([\\[{][\\s\\S]*?[\\]}])\\)?;\\n`).exec(src)[1]}`)();
  const P = lis('POSES'), n = {}, chaudes = new Set(lis('CHAUDES'));
  for (const L of Object.values(P)) for (const x of L) n[x] = (n[x] || 0) + 1;
  assert.equal(Object.keys(n).length, 154); assert.ok(Object.values(n).every(k => k <= 2));
  for (const L of ['DOUX_JOUR', 'DOUX_MATIN', 'DOUX_NUIT']) assert.ok(!lis(L).some(x => chaudes.has(x)), L);
  for (const l of ['calme', 'delicat']) assert.ok(!lis('LIEUX')[l].some(x => chaudes.has(x)), l);
  for (const [h, L] of Object.entries(P)) assert.ok(L.filter(x => !chaudes.has(x)).length >= 3, h);
});
