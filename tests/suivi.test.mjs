// Outils « suivi » de Runa : node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const code = src.slice(src.indexOf('const SUIVI_F'), src.indexOf('async function aiTool'));
const bd = { clients: [{ id: 'c', firstname: 'Marie', lastname: 'B' }], projects: [{ id: 'p', name: 'Personnalisation chope', clientId: 'c', status: 'En cours', steps: [] }], sessions: [] };
function monde(note) {
  const put = [], taches = [];
  const gh = async (path, o = {}) => { if (o.body) { put.push(JSON.parse(Buffer.from(o.body.content, 'base64').toString())); return {}; } return { sha: 's1', content: Buffer.from(JSON.stringify(bd)).toString('base64') }; };
  const f = new Function('gh', 'cfg', 'norm', 'today', 'atob', 'btoa', 'unescape', 'suiviVu', 'noteDuProjet', 'appendTo', 'render', `${code}; return { suiviLire, suiviEcrire };`)(gh, { branch: 'main' }, s => String(s).toLowerCase(), () => '2026-12-29', atob, btoa, unescape, () => { }, () => note, (p, t) => taches.push([p, t]), () => { });
  return { ...f, put, taches };
}
test('lire : résumé des dossiers', async () => assert.match((await monde().suiviLire({})).t, /Personnalisation chope \(Marie B\) : En cours/));
test('écrire une étape : un seul enregistrement change', async () => {
  const m = monde(); const r = await m.suiviEcrire({ action: 'etape', projet: 'chope', libelle: 'Relance', date: '2027-01-02' });
  assert.ok(!r.err); assert.equal(m.put[0].projects[0].steps[0].label, 'Relance'); assert.equal(m.put[0].sessions.length, 0);
});
test('heures : session ajoutée, minutes bornées', async () => {
  const m = monde(); await m.suiviEcrire({ action: 'heure', projet: 'chope', minutes: 60 });
  assert.equal(m.put[0].sessions[0].durationSeconds, 3600);
  assert.ok((await m.suiviEcrire({ action: 'heure', projet: 'chope', minutes: 0 })).err);
});
test('projet relié à une note : la tâche va dans la note, le suivi n’est pas touché', async () => {
  const m = monde('Chope.md'); const r = await m.suiviEcrire({ action: 'etape', projet: 'chope', libelle: 'Relance', date: '2027-01-02' });
  assert.ok(!r.err); assert.deepEqual(m.taches, [['Chope.md', { text: '- [ ] Relance', task: true, due: '2027-01-02' }]]); assert.equal(m.put.length, 0);
});
