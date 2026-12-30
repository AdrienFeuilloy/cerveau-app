import test from 'node:test';
import assert from 'node:assert/strict';
import { motProche, comprendre, pourListe, articles, rayon, ferie, conges, courrier } from '../saisie.js';
const A = '2026-12-22'; // un mardi
const c = (t, h) => { const r = comprendre(t, A, h); return [r.texte, r.due, r.heure, r.tache]; };

test('dates courantes retirées du texte', () => {
  for (const [t, ...r] of [
    ['Appeler Ludo demain 18h', 'Appeler Ludo', '2026-12-23', '18:00', true],
    ['demain à 9h30 dentiste', 'Dentiste', '2026-12-23', '09:30', true],
    ['Poubelles ce soir', 'Poubelles', A, '19:00', true],
    ['Appeler la crèche demain matin', 'Appeler la crèche', '2026-12-23', '09:00', true],
    ['Payer la facture après-demain', 'Payer la facture', '2026-12-24', '', true],
    ['Garage lundi', 'Garage', '2026-12-28', '', true],
    ['Garage mardi', 'Garage', '2026-12-29', '', true],
    ['Vaccin le 12 janvier à 14h', 'Vaccin', '2027-01-12', '14:00', true],
    ['Vaccin mardi 1er février', 'Vaccin', '2027-02-01', '', true],
    ['Devis pour le 15/01', 'Devis', '2027-01-15', '', true],
    ['Relancer dans 3 jours', 'Relancer', '2026-12-25', '', true],
    ['Relancer dans deux semaines', 'Relancer', '2027-01-05', '', true],
    ['Tri la semaine prochaine', 'Tri', '2026-12-28', '', true],
    ['Acheter du pain', 'Acheter du pain', '', '', true],
  ]) assert.deepEqual(c(t), r, t);
});
test('heure seule : aujourd’hui, ou demain si elle est passée', () => {
  assert.deepEqual(c('Colis à 18h', '16:00'), ['Colis', A, '18:00', true]);
  assert.deepEqual(c('Colis à 9h', '16:00'), ['Colis', '2026-12-23', '09:00', true]);
});
test('ce qui n’est pas une tâche reste intact', () => {
  for (const t of ['Une idée de logo', 'Mer calme', 'J’ai vu Paul lundi', '3 h par semaine', '1/2 oignon', 'Ouvert le lundi', 'Fermé chaque lundi', 'https://exemple.fr/demain', 'Lendemain de fête', 'Le 31 février', 'demain', 'ligne demain\nautre']) assert.deepEqual(c(t), [t, '', '', false], t);
  assert.deepEqual(c('Dessin demain 3 h de travail').slice(0, 3), ['Dessin 3 h de travail', '2026-12-23', '']);
});
test('liste nommée, articles et rayons', () => {
  assert.deepEqual(pourListe('courses : lait, 1,5 L de jus; œufs', ['Courses']), { titre: 'Courses', articles: ['Lait', '1,5 L de jus', 'Œufs'] });
  assert.deepEqual(pourListe('Course: lait', ['Courses']).articles, ['Lait']);
  assert.equal(pourListe('Idée : un logo', ['Courses']), null);
  assert.equal(pourListe('Courses', ['Courses']), null);
  assert.deepEqual(articles('- [ ] sel\npoivre'), ['Sel', 'Poivre']);
  const R = ['Bébé', 'Frais', 'Épicerie', 'Maison'];
  assert.equal(rayon('6 œufs', R), 'Frais'); assert.equal(rayon('Pâtes', R), 'Épicerie'); assert.equal(rayon('Papier cuisson au beurre', R), 'Maison'); assert.equal(rayon('Trombone', R), ''); assert.equal(rayon('Whisky', R), '');
});

test('tâche qui revient : comprise, puis recréée à la coche', async () => {
  const { comprendre, suiteLigne } = await import('../saisie.js');
  const a = '2026-12-23';
  assert.deepEqual([comprendre('sortir les poubelles chaque lundi', a).repete, comprendre('sortir les poubelles chaque lundi', a).due], ['lundi', '2026-12-28']);
  assert.equal(comprendre('payer le loyer tous les mois', a).repete, 'mois');
  assert.equal(suiteLigne('- [x] Loyer 📅 2026-01-31 🔁 mois ✅ 2026-12-23', a), '- [ ] Loyer 📅 2026-12-31 🔁 mois');
  assert.equal(suiteLigne('- [x] Arroser 📅 2026-12-10 🔁 jour ⏰ 2026-12-10 18:00 🆔 ab1', a), '- [ ] Arroser 📅 2026-12-24 🔁 jour ⏰ 2026-12-24 18:00');
  assert.equal(comprendre('appeler Ludo tous les 2 jours', a).repete, '2jour');
  assert.equal(suiteLigne('- [x] SMS 📅 2026-12-23 🔁 2jour ⏰ 2026-12-23 19:00', a), '- [ ] SMS 📅 2026-12-25 🔁 2jour ⏰ 2026-12-25 19:00');
  assert.equal(suiteLigne('- [x] Une fois ✅ 2026-12-23', a), '');
});

test('mot mal tapé : le mot connu le plus proche', () => {
  const t = 'le questionnaire de sarah, la recette et la facture ; import du logo';
  for (const [a, b] of [['questionaire', 'questionnaire'], ['questionair', 'questionnaire'], ['recete', 'recette'], ['sarha', 'sarah'], ['factrue', 'facture']]) assert.equal(motProche(a, t), b, a);
  for (const a of ['xyzxyz', 'lgo', 'violette']) assert.equal(motProche(a, t), '', a);
});

test('jours fériés, fixes et mobiles', () => {
  assert.deepEqual(['2026-12-25', '2027-03-29', '2027-05-06', '2027-05-17', '2026-12-24'].map(ferie), ['Noël', 'lundi de Pâques', 'Ascension', 'lundi de Pentecôte', '']);
});

test('congés : une période ou un jour, rien d’autre', () => {
  for (const [t, ...r] of [
    ['congés du 24 au 31 décembre', '2026-12-24', '2026-12-31'],
    ['Congés du 24/12 au 3/1', '2026-12-24', '2027-01-03'],
    ['congés du 21 au 31 décembre', '2026-12-21', '2026-12-31'], // déjà commencés
    ['en congé demain', '2026-12-23', '2026-12-23'],
    ['vacances du 28 décembre au 3 janvier', '2026-12-28', '2027-01-03'],
  ]) assert.deepEqual(conges(t, A), r, t);
  for (const t of ['poser mes congés demain', 'vacances de Violette', 'congés', 'congés à valider avec le chef', 'vacances chez Ludo vendredi', 'congés du 5 janvier au 3 janvier']) assert.equal(conges(t, A), null, t);
});

test('mail collé : une seule tâche ; liste : une par ligne', () => {
  const mail = 'Références\n\nN° Compte : 123\n\nBonjour,\n\nVous devez déclarer votre chiffre d’affaires du trimestre, même s’il est égal à zéro.\n\n+ Rapide : en quelques clics.\n\n+ Sûr : évitez tout retard.';
  assert.match(courrier(mail), /^Vous devez déclarer .+…$/);
  assert.equal(courrier('Objet : Relance facture\nBonjour Léa,\nMerci de payer.'), 'Relance facture');
  assert.ok(courrier('Le fichier est prêt pour demain\nCordialement\nLéa'));
  for (const t of ['lait\nœufs\npain', '- appeler Ludo\n- payer la crèche', 'Appeler Ludo demain\nEnvoyer le logo à Marie avant vendredi', 'Appeler Ludo', 'bonjour', '1. Trier\n2. Ranger'])
    assert.equal(courrier(t), '', t);
});
test('dates affichées en clair, adresses et noms de fichiers intacts', async () => {
  const { lisible } = await import('../saisie.js');
  for (const [a, b] of [['2026-12-30', '30 décembre 2026'], ['Veille 2026-12-01', 'Veille 1er décembre 2026'], ['2026-12-19 21-05 - Sujet', 'Sujet · 19 décembre 2026, 21 h 05'], ['du 2026-12-24 au 2026-12-31.', 'du 24 décembre 2026 au 31 décembre 2026.'], ['(2026-02-03)', '(3 février 2026)'],
    ['https://a.fr/2026-12-30/x', 'https://a.fr/2026-12-30/x'], ['2026-12-30.md', '2026-12-30.md'], ['2026-13-40', '2026-13-40'], ['AB-2026-12-30', 'AB-2026-12-30']]) assert.equal(lisible(a), b);
});
