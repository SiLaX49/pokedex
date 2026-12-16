import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diffForm, diffMove } from '../scripts/lib/diff.mjs';

test("pas d'écart → vide", () => assert.deepEqual(diffForm({ stats: [78, 84, 78, 109, 85, 100], types: ['Feu', 'Vol'], abilities: [66, 94] }, { stats: [78, 84, 78, 109, 85, 100], types: ['Feu', 'Vol'], abilities: [94, 66] }), []));
test('stats modifiées', () => assert.deepEqual(diffForm({ stats: [1, 2, 3, 4, 5, 6], types: ['Feu'], abilities: [] }, { stats: [1, 2, 3, 4, 5, 9], types: ['Feu'], abilities: [] }), [{ field: 'stats', game: [1, 2, 3, 4, 5, 6], official: [1, 2, 3, 4, 5, 9] }]));
test('sans données officielles → vide', () => assert.deepEqual(diffForm({ stats: [1], types: [], abilities: [] }, undefined), []));
test('attaque : précision « — » = null', () => assert.deepEqual(diffMove({ p: '—', a: '—', pp: '20', t: 'Psy', c: 'Statut' }, { p: null, a: null, pp: 20, t: 'Psy', c: 'Statut' }), []));
test('attaque : puissance modifiée', () => assert.deepEqual(diffMove({ p: '90', a: '100%', pp: '15', t: 'Feu', c: 'Spéciale' }, { p: 95, a: 100, pp: 15, t: 'Feu', c: 'Spéciale' }), [{ field: 'p', game: 90, official: 95 }]));
test('attaque : valeurs « sans objet » de PokéAPI (0, 1) ignorées', () => {
  assert.deepEqual(diffMove({ p: '—', a: '—', pp: '10', t: 'Normal', c: 'Physique' }, { p: 1, a: 0, pp: 10, t: 'Normal', c: 'Physique' }), []);
});
test('attaque de statut : précision non affichée en jeu ignorée', () => {
  assert.deepEqual(diffMove({ p: '—', a: '—', pp: '5', t: 'Normal', c: 'Statut' }, { p: null, a: 100, pp: 5, t: 'Normal', c: 'Statut' }), []);
});
