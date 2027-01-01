import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeData, canon, emptyData, filterItems, seriesGaps, missingAsWishes, findDuplicate, splitVolume, pretsEnRetard, stats, toCSV, parseCSV, csvItem, isbn10to13, isbn13to10, isBookCode, cleanCode, sameVolume, todayISO, blankItem } from '../collections.js';

const it = (o) => ({ id: o.id, collectionId: 'c1', title: '', creators: '', status: 'possede', createdAt: 1, updatedAt: 1, ...o });

test('fusion : le plus récent gagne, élément par élément', () => {
  const a = { ...emptyData(), items: [it({ id: 'x', title: 'Vieux', updatedAt: 1 }), it({ id: 'y', title: 'Seul ici' })] };
  const b = { ...emptyData(), items: [it({ id: 'x', title: 'Neuf', updatedAt: 5 })] };
  const m = mergeData(a, b);
  assert.equal(m.items.find(i => i.id === 'x').title, 'Neuf');
  assert.ok(m.items.find(i => i.id === 'y'));
  assert.equal(canon(mergeData(m, a)), canon(m)); // stable
});
test('fusion : une suppression plus récente l’emporte, pas une plus ancienne', () => {
  const a = { ...emptyData(), items: [it({ id: 'x', updatedAt: 3 })], tombstones: {} };
  assert.equal(mergeData(a, { ...emptyData(), tombstones: { x: 9 } }).items.length, 0);
  assert.equal(mergeData(a, { ...emptyData(), tombstones: { x: 2 } }).items.length, 1);
});
test('filtre, recherche sans accents et tri', () => {
  const l = [it({ id: '1', title: 'Été', volume: '2', series: 'S' }), it({ id: '2', title: 'Zèbre', status: 'souhait' }), it({ id: '3', title: 'Abeille', loan: { to: 'Léa' } })];
  assert.deepEqual(filterItems(l, { q: 'ete', filter: 'all', sort: 'title' }).map(x => x.id), ['1']);
  assert.deepEqual(filterItems(l, { q: '', filter: 'souhait', sort: 'title' }).map(x => x.id), ['2']);
  assert.deepEqual(filterItems(l, { q: 'lea', filter: 'pret', sort: 'title' }).map(x => x.id), ['3']);
  assert.deepEqual(filterItems(l, { q: '', filter: 'all', sort: 'title' }).map(x => x.id), ['3', '1', '2']);
});
test('séries : trous détectés et souhaits créés', () => {
  const l = [it({ id: 'a', series: 'Naruto', volume: '1' }), it({ id: 'b', series: 'naruto', volume: '4' })];
  const [g] = seriesGaps(l);
  assert.deepEqual(g.missing, [2, 3]);
  const w = missingAsWishes(g);
  assert.deepEqual(w.map(x => x.volume), ['2', '3']);
  assert.ok(w.every(x => x.status === 'souhait' && x.series === 'Naruto'));
});
test('doublons par ISBN ou par titre et tome', () => {
  const pool = [it({ id: 'a', title: 'Dune', isbn: '9780000000002' })];
  assert.ok(findDuplicate(it({ id: 'n', title: 'Autre', isbn: '9780000000002' }), pool));
  assert.ok(findDuplicate(it({ id: 'n', title: 'DUNE' }), pool));
  assert.equal(findDuplicate(it({ id: 'a', title: 'Dune' }), pool), undefined);
});
test('titre avec tome', () => {
  assert.deepEqual(splitVolume('One Piece, tome 12'), { series: 'One Piece', volume: '12' });
  assert.equal(splitVolume('Dune'), null);
});
test('prêts en retard', () => {
  const l = [it({ id: 'a', loan: { to: 'X', due: '2027-01-01' } }), it({ id: 'b', loan: { to: 'Y', due: '2027-02-01' } }), it({ id: 'c', loan: { to: 'Z' } })];
  assert.deepEqual(pretsEnRetard(l, '2027-01-15').map(x => x.id), ['a']);
});
test('stats', () => {
  const c = [{ id: 'c1', name: 'A' }];
  const s = stats([it({ id: 'a', pricePaid: '10', value: '15', progress: 'termine', creators: 'Toi, Moi' }), it({ id: 'b', pricePaid: '5', creators: 'Toi' }), it({ id: 'w', status: 'souhait', pricePaid: '99' })], c, new Date(2027, 0, 1));
  assert.equal(s.owned, 2); assert.equal(s.paid, 15); assert.equal(s.value, 20); assert.equal(s.done, 1);
  assert.deepEqual(s.topCr[0], ['Toi', 2]); assert.equal(s.months.length, 12);
});
test('CSV : aller-retour avec virgules, guillemets et retours à la ligne', () => {
  const l = [it({ id: 'a', title: 'Le « chat », noir', notes: 'ligne 1\nligne "2"', tags: ['x', 'y'], loan: { to: 'Léa', due: '2027-02-01' } })];
  const back = parseCSV(toCSV(l, () => 'Livres'));
  assert.equal(back[0].title, 'Le « chat », noir'); assert.equal(back[0].notes, 'ligne 1\nligne "2"'); assert.equal(back[0].loan_to, 'Léa'); assert.equal(back[0].collection, 'Livres');
});
test('CSV Libib : séparateur point-virgule, statut, ISBN et tome dans le titre', () => {
  const [r] = parseCSV('Title;Creators;EAN_ISBN13;Status\nNaruto, tome 3;Kishimoto;9782723433471;Completed\n');
  const x = csvItem(r, 'c1');
  assert.equal(x.title, 'Naruto, tome 3'); assert.equal(x.series, 'Naruto'); assert.equal(x.volume, '3'); assert.equal(x.progress, 'termine'); assert.equal(x.isbn, '9782723433471');
  assert.equal(csvItem({ author: 'sans titre' }, 'c1'), null);
});
test('ISBN', () => {
  assert.equal(isbn10to13('2070360024'), '9782070360024'); assert.equal(isbn13to10('9782070360024'), '2070360024');
  assert.ok(isBookCode('9782070360024')); assert.ok(!isBookCode('123'));
  assert.equal(cleanCode('978-2-07-036002-4'), '9782070360024');
  assert.ok(sameVolume('Année 1', 'Année 1 bis') === true && sameVolume('Année 1', 'Année 2') === false);
});
test('date locale et objet vierge', () => {
  assert.equal(todayISO(new Date(2027, 0, 1, 0, 30)), '2027-01-01');
  const b = blankItem('c1', 'souhait'); assert.equal(b.status, 'souhait'); assert.equal(b.collectionId, 'c1');
});

test('tomes manquants : seulement les collections qui se lisent', async () => {
  const { seriesGaps } = await import('../collections.js');
  const l = [{ collectionId: 'j', series: 'Mario Kart', volume: '8' }, { collectionId: 'b', series: 'Saga', volume: '3' }];
  assert.deepEqual(seriesGaps(l, [{ id: 'j', type: 'jeu_video' }, { id: 'b', type: 'bd' }]).map(g => g.series), ['Saga']);
});
test('propositions : jeux disponibles et pas finis, en cours d\'abord', async () => {
  const { propositions } = await import('../collections.js');
  const c = [{ id: 'j', type: 'jeu_video' }, { id: 'b', type: 'bd' }], o = (id, x = {}) => ({ id, collectionId: 'j', status: 'possede', ...x });
  const l = [o('a'), o('pret', { loan: { to: 'Léa' } }), o('fini', { progress: 'termine' }), o('envie', { status: 'souhait' }), o('bd', { collectionId: 'b' }), o('d'), o('cours', { progress: 'en_cours' })];
  const r = propositions(l, c, 'x').map(i => i.id);
  assert.equal(r[0], 'cours'); assert.deepEqual([...r].sort(), ['a', 'cours', 'd']); assert.deepEqual(propositions(l, c, 'x').map(i => i.id), r);
});
