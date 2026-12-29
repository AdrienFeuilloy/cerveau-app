import { test } from 'node:test';
import assert from 'node:assert/strict';
import { majClient, creerProjet, majProjet, prix, duree, nomClient, societe, corpsProjet } from '../phant.js';
const D = () => ({ clients: [{ id: 'c1', firstname: 'Marie', lastname: 'B', company: '/', fictif: false }], projects: [], sessions: [] });
test('client : création, modification sans toucher au reste, nom obligatoire', () => {
  const d = D(); assert.equal(majClient(d, { phone: '06' }), null); assert.equal(d.clients.length, 1);
  const c = majClient(d, { company: 'Food truck' }); assert.equal(nomClient(c), 'Food truck'); assert.equal(c.company, '');
  majClient(d, { email: 'a@b.c' }, 'c1'); assert.deepEqual(d.clients[0], { id: 'c1', firstname: 'Marie', lastname: 'B', company: '/', fictif: false, email: 'a@b.c' });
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
