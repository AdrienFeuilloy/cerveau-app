import { test } from 'node:test';
import assert from 'node:assert/strict';
import { majClient, creerProjet, majProjet, prix, duree, nomClient, societe, corpsProjet, parts, ecoule, pause, noterTemps, noterJournal, relances, caisse } from '../phant.js';
const D = () => ({ clients: [{ id: 'c1', firstname: 'Léa', lastname: 'T', company: '/', fictif: false }], projects: [], sessions: [] });
test('client : création, modification sans toucher au reste, nom obligatoire', () => {
  const d = D(); assert.equal(majClient(d, { phone: '06' }), null); assert.equal(d.clients.length, 1);
  const c = majClient(d, { company: 'Food truck' }); assert.equal(nomClient(c), 'Food truck'); assert.equal(c.company, '');
  majClient(d, { email: 'a@b.c' }, 'c1'); assert.deepEqual(d.clients[0], { id: 'c1', firstname: 'Léa', lastname: 'T', company: '/', fictif: false, email: 'a@b.c' });
  majClient(d, { memo: 'x' }, 'c1'); majClient(d, { memo: '' }, 'c1'); assert.ok(!('memo' in d.clients[0]));
  assert.equal(majClient(d, { firstname: 'Z' }, 'inconnu'), null); assert.equal(societe(d.clients[0]), '');
});
test('projet : client obligatoire, prix lu à la française, statut daté', () => {
  const d = D(); assert.equal(creerProjet(d, { nom: 'Logo', clientId: 'zz' }, 'n'), null);
  const p = creerProjet(d, { nom: 'Logo', clientId: 'c1', prix: '1 250,50', type: 'logo' }, 'n'); assert.equal(p.price, 1250.5); assert.equal(p.status, 'Premier contact'); assert.deepEqual(p.steps, []);
  majProjet(d, p.id, { statut: 'En cours' }, 'm'); assert.equal(p.price, 1250.5); assert.equal(p.statusChangedAt, 'm');
  majProjet(d, p.id, { statut: 'Bidon', prix: '' }, 'o'); assert.equal(p.status, 'En cours'); assert.equal(p.price, null);
});
test('affichage', () => { assert.equal(duree(5532), '1 h 32'); assert.equal(duree(3600), '1 h'); assert.equal(duree(1500), '25 min'); assert.equal(duree(0), '0 h'); assert.equal(prix('abc'), null); assert.match(corpsProjet('logo'), /## Tâches\n- \[ \] Brief\n/); });
test('chrono : pause, reprise, renvoi sans doublon', () => {
  let c = { t0: 1000, acc: 0 }; assert.equal(ecoule(c, 61000), 60); c = pause(c, 61000); assert.equal(ecoule(c, 9e9), 60); assert.equal(ecoule({ ...c, t0: 100000 }, 130000), 90); assert.equal(ecoule(null, 1), 0);
  const d = D(); d.projects.push({ id: 'p1' }); const v = { id: 's1', projectId: 'p1', date: '2027-01-02', durationSeconds: 60 };
  noterTemps(d, v); noterTemps(d, v); assert.equal(d.sessions.length, 1); noterTemps(d, { ...v, durationSeconds: 120 }); assert.equal(d.sessions[0].durationSeconds, 120); assert.equal(noterTemps(d, { ...v, projectId: 'zz' }), null);
});
test('facturation : acompte, solde reçu termine un projet livré, caisse', () => {
  const d = D(), p = creerProjet(d, { nom: 'Logo', clientId: 'c1', prix: '99,99' }, '2027-01-01T12:00:00Z'); assert.deepEqual(parts(99.99), { acompte: 40, solde: 59.99 });
  majProjet(d, p.id, { acompte: true, statut: 'Livré', facture: 'javascript:alert(1)' }, '2027-01-02T12:00:00Z'); assert.equal(p.invoiceUrl, ''); assert.equal(p.depositPaidAt, '2027-01-02'); assert.deepEqual(caisse(d, '2027'), { recu: 40, reste: 59.99 });
  majProjet(d, p.id, { solde: true }, '2027-01-03T12:00:00Z'); assert.equal(p.status, 'Terminé'); assert.deepEqual(caisse(d, '2027'), { recu: 99.99, reste: 0 }); assert.equal(caisse(d, '2028').recu, 0);
});
test('journal et relances', () => {
  const d = D(); d.projects.push({ id: 'p1' }); noterJournal(d, 'p1', '', 'Appel', 'n'); const j = d.projects[0].journal; noterJournal(d, 'p1', j[0].id, 'Appel 2', 'n'); assert.equal(j[0].text, 'Appel 2'); noterJournal(d, 'p1', j[0].id, '', 'n'); assert.equal(j.length, 0); assert.equal(noterJournal(d, 'p1', 'zz', 'x', 'n'), null);
  const R = (status, depuis, paye) => relances([{ id: 'a', name: 'A', status, depuis, paye }], '2027-01-20').length;
  assert.equal(R('Devis envoyé', '2027-01-10'), 1); assert.equal(R('Devis envoyé', '2027-01-11'), 0); assert.equal(R('Livré', '2027-01-05'), 1); assert.equal(R('Livré', '2027-01-05', true), 0); assert.equal(R('En cours', '2026-01-05'), 0);
});
