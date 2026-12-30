import test from 'node:test';
import assert from 'node:assert/strict';
import { motChoisi, lierMot, lierTitre, contexte, proches, corpsCarte, ajouterMention } from '../cartes.js';

test('mot choisi : trimé, refusé si court ou déjà lié', () => {
  const t = 'Parler de Gemini ce soir et [[Déjà lié]] ok';
  assert.equal(motChoisi(t, 10, 16), 'Gemini');
  assert.equal(motChoisi(t, 9, 17), 'Gemini');
  assert.equal(motChoisi(t, 0, 2), null);
  assert.equal(motChoisi(t, t.indexOf('Déjà'), t.indexOf('Déjà') + 4), null);
  assert.equal(motChoisi(t, t.indexOf('ok'), t.indexOf('ok') + 2), null);
});
test('lier : [[Carte]] si même mot, sinon [[Carte|mot]], ponctuation gardée', () => {
  assert.deepEqual(lierMot('vu Gemini, ok', 3, 10, 'Gemini', 'gemini'), { texte: 'vu [[gemini]], ok', curseur: 14 });
  assert.equal(lierMot('la carte graphique', 3, 18, 'carte graphique', 'IA locale').texte, 'la [[IA locale|carte graphique]]');
});
test('contexte : la phrase du mot, sans les liens', () => {
  const t = 'Première phrase. J\'ai testé [[Gemini|Gem]] hier soir.\nAutre ligne';
  assert.equal(contexte(t, t.indexOf('Gem')), "J'ai testé Gem hier soir.");
});
test('proches : exact avant préfixe avant contenu', () => {
  assert.deepEqual(proches('avatar', ['Avatars', 'Avatar', 'Site', 'Les avatars de Runa']), ['Avatar', 'Avatars', 'Les avatars de Runa']);
});
test('mention : ajoutée une fois, compteur et dernière fois à jour, reste intact', () => {
  const c = corpsCarte('IA locale', '2026-12-19');
  const a = ajouterMention(c, '2026-12-19', 'Note A', 'idée de NAS');
  assert.match(a, /mentions: 1/); assert.match(a, /derniere: 2026-12-19/); assert.match(a, /- 2026-12-19 : \[\[Note A\]\] : idée de NAS/);
  assert.equal(ajouterMention(a, '2026-12-19', 'Note A', 'autre'), a);
  const b = ajouterMention(a, '2026-12-28', 'Note B', '');
  assert.match(b, /mentions: 2/); assert.match(b, /derniere: 2026-12-28/);
  assert.ok(b.includes('## Relié à') && b.includes('## Dernière fois') && b.includes('type: carte'));
});

import { lierAuto } from '../cartes.js';
test('lier auto : tous les mots, hors liens/code/en-tête/titre de la note', () => {
  const t = '---\ntitre: Runa\n---\nRuna a dit. runa encore, [[Runa]] et `Runa` et Runas, https://x.fr/Runa.\n';
  const r = lierAuto(t, ['Runa', 'Gemini'], 'Autre');
  assert.equal(r.texte, '---\ntitre: Runa\n---\n[[Runa]] a dit. [[Runa|runa]] encore, [[Runa]] et `Runa` et Runas, https://x.fr/Runa.\n');
  assert.deepEqual(r.liens.map(l => l.carte), ['Runa']);
  assert.equal(lierAuto('Runa', ['Runa'], 'Runa').liens.length, 0);
});

import { lierNieme } from '../cartes.js';
test('lierNieme : deuxième occurrence, hors liens et code', () => {
  const t = '---\nx: 1\n---\nRdv ostéopathe, voir [[ostéopathe]] puis `ostéopathe` et ostéopathe.';
  const r = lierNieme(t, 'ostéopathe', 1, 'Ostéopathe');
  assert.equal(r.texte, '---\nx: 1\n---\nRdv ostéopathe, voir [[ostéopathe]] puis `ostéopathe` et [[Ostéopathe]].');
  assert.equal(lierNieme('rien', 'ostéopathe', 0, 'X'), null);
});

import { ligneMention } from '../cartes.js';
test('mention depuis le journal du jour : pas de date répétée', () => {
  assert.equal(ligneMention('2026-12-30', '2026-12-30', 'x'), '- 2026-12-30 : [[2026-12-30|journal]] : x');
  assert.equal(ligneMention('2026-12-30', 'Note', 'x'), '- 2026-12-30 : [[Note]] : x');
});
test('titre : la carte va sur la ligne « Cartes : », une seule fois', () => {
  const a = lierTitre('Texte\n', 'Runa'); assert.equal(a, 'Texte\n\nCartes : [[Runa]]\n');
  assert.equal(lierTitre(a, 'Gemini'), 'Texte\n\nCartes : [[Runa]], [[Gemini]]\n');
  assert.equal(lierTitre(a, 'runa'), null); assert.equal(lierTitre('Voir [[Runa|elle]]', 'Runa'), null);
});
