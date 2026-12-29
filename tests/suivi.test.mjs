// Outils « suivi » de Runa : node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const code = src.slice(src.indexOf('const SUIVI_F'), src.indexOf('async function aiTool'));
const bd = { clients: [{ id: 'c', firstname: 'Marie', lastname: 'B' }], projects: [{ id: 'p', name: 'Personnalisation chope', clientId: 'c', status: 'En cours', steps: [] }], sessions: [] };
function monde() {
  const put = [];
  const gh = async (path, o = {}) => { if (o.body) { put.push(JSON.parse(Buffer.from(o.body.content, 'base64').toString())); return {}; } return { sha: 's1', content: Buffer.from(JSON.stringify(bd)).toString('base64') }; };
  const f = new Function('gh', 'cfg', 'norm', 'today', 'atob', 'btoa', 'unescape', `${code}; return { suiviLire, suiviEcrire };`)(gh, { branch: 'main' }, s => String(s).toLowerCase(), () => '2026-12-29', atob, btoa, unescape);
  return { ...f, put };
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
