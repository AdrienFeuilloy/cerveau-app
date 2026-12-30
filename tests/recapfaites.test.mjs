import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recapFaites } from '../saisie.js';

test('récap : une puce par tâche, groupée par projet, sans flèche ni suffixe', () => {
  const L = recapFaites([
    { text: 'Rendre les tuiles déplaçables (v2.74.0) · Cerveau', projet: '' },
    { text: 'Acheter du foin', projet: '' },
    { text: 'Ranger les notes · Cerveau ⏫', projet: '' },
    { text: 'Relancer Marie', projet: 'Clients' },
  ]);
  assert.deepEqual(L, ['- Tâches faites : 4', '- ✅ Cerveau : Rendre les tuiles déplaçables (v2.74.0)', '- ✅ Cerveau : Ranger les notes', '- ✅ Clients : Relancer Marie', '- ✅ Autres : Acheter du foin']);
  assert.deepEqual(recapFaites([]), []);
});
