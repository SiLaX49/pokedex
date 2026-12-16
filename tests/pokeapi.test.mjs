import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadNames, loadFlavor, loadOfficial, norm } from '../scripts/lib/pokeapi.mjs';

test('norm', () => assert.equal(norm('M. Mime-É'), 'mmimee'));
test('noms officiels FR', async () => {
  const sp = await loadNames('pokemon_species_names');
  assert.equal(sp.byId['1'].fr, 'Bulbizarre');
  assert.equal(sp.fr('Mr. Mime'), 'M. Mime');
  assert.equal((await loadNames('move_names')).byId['33'].fr, 'Charge');
  assert.equal((await loadNames('item_names')).fr('Venusaurite'), 'Florizarrite');
});
test('description FR Noir 2/Blanc 2 prioritaire', async () => {
  assert.match((await loadFlavor('ability_flavor_text', 'ability_id'))['65'], /Plante/);
});
test('données officielles', async () => {
  const o = await loadOfficial();
  assert.deepEqual(o.pokemonByIdentifier['charizard'].stats, [78, 84, 78, 109, 85, 100]);
  assert.deepEqual(o.pokemonByIdentifier['charizard'].types, ['Feu', 'Vol']);
  assert.deepEqual(o.moves['33'], { p: 40, a: 100, pp: 35, t: 'Normal', c: 'Physique' });
  assert.equal(o.speciesIdentifier[6], 'charizard');
});
