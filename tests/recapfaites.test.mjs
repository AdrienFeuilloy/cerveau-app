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
  assert.deepEqual(L, ['- Tâches faites : 4', '- **Cerveau** (2)', '- Rendre les tuiles déplaçables (v2.74.0)', '- Ranger les notes', '- **Clients** (1)', '- Relancer Marie', '- **Autres** (1)', '- Acheter du foin']);
  assert.equal(recapFaites(Array.from({ length: 9 }, (_, i) => ({ text: 't' + i, projet: 'P' }))).at(-1), '- … et 4 autres');
  assert.deepEqual(recapFaites([]), []);
});
