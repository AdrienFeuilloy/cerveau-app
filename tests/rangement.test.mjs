import test from 'node:test'; import assert from 'node:assert/strict';
import { lireNotes, deplacer, nouveauDossier, renommerDossier, supprimerDossier } from '../rangement.js';
const T = '---\ntype: projet\n---\n## Objectif\nx\n\n## Notes\n- [[A]] : un\n- [[B]] : deux\n\n## Autre\nfin\n';
test('lecture', () => { const s = lireNotes(T); assert.equal(s.items.length, 2); assert.equal(s.items[0].cible, 'A'); assert.equal(s.items[0].texte, 'un'); });
test('autre contenu : pas de tuiles', () => assert.equal(lireNotes(T.replace('- [[B]] : deux', 'du texte libre')), null));
test('dossier, déplacer, renommer, supprimer', () => {
  let t = nouveauDossier(T, 'Règles'); assert.deepEqual(lireNotes(t).dossiers, ['Règles']);
  t = deplacer(t, lireNotes(t).items[1].i, 'Règles'); assert.equal(lireNotes(t).items.find(z => z.cible === 'B').dossier, 'Règles');
  t = renommerDossier(t, 'Règles', 'Jeu'); assert.deepEqual(lireNotes(t).dossiers, ['Jeu']);
  t = supprimerDossier(t, 'Jeu'); const s = lireNotes(t); assert.deepEqual(s.dossiers, []); assert.equal(s.items.length, 2); assert.ok(t.includes('## Autre\nfin'));
});
