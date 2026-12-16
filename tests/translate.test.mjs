import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTranslator } from '../scripts/lib/i18n.mjs';
import { formName, pokeapiIdentifier } from '../scripts/lib/forms.mjs';
import { condition, place, segments } from '../scripts/bb2/translate.mjs';
import { loadNames } from '../scripts/lib/pokeapi.mjs';

const t = createTranslator({ 'Hidden Grotto': 'Trouée Cachée', 'Pre-game': 'Avant la Ligue', 'after Clay': 'après Bardane', 'Mistralton City.': 'Parsemille.', 'Rock Star': 'Rockeur', cave: 'grotte' });
const [items, moves, types, locations] = await Promise.all(['item_names', 'move_names', 'type_names', 'location_names'].map(loadNames));
const ctx = { t: t.t, items: items.fr, moves: moves.fr, types: types.fr, locations: locations.fr };

test('formes', () => {
  assert.equal(formName('Mega Charizard X', 'Dracaufeu', 'Charizard', t.t), 'Méga-Dracaufeu X');
  assert.equal(formName('Alolan Rattata', 'Rattata', 'Rattata', t.t), "Rattata d'Alola");
  assert.equal(formName('Pikachu Rock Star', 'Pikachu', 'Pikachu', t.t), 'Pikachu (Rockeur)');
  assert.equal(formName('Paldean Tauros (Aqua Breed)', 'Tauros', 'Tauros', t.t), 'Tauros de Paldea (race Aquatique)');
  assert.equal(formName('Charizard', 'Dracaufeu', 'Charizard', t.t), 'Dracaufeu');
  assert.equal(formName('Paldean Wooper', 'Axoloto', 'Wooper', t.t), 'Axoloto de Paldea');
  assert.equal(pokeapiIdentifier('Paldean Wooper', 'wooper'), 'wooper-paldea');
  assert.equal(pokeapiIdentifier('Gigantamax Venusaur', 'venusaur'), 'venusaur-gmax');
  assert.equal(pokeapiIdentifier('Mega Charizard X', 'charizard'), 'charizard-mega-x');
  assert.equal(pokeapiIdentifier('Charizard', 'charizard', true), 'charizard');
  assert.equal(pokeapiIdentifier('Cosplay Pikachu', 'pikachu'), null);
});
test('conditions', () => {
  assert.equal(condition('Lv 20, night', ctx), 'N. 20, la nuit');
  assert.equal(condition('Holding Venusaurite G', ctx), 'en tenant Florizarrite G');
  assert.equal(condition('Level up knowing AncientPower', ctx), 'Niveau supérieur en connaissant Pouvoir Antique');
  assert.equal(condition('Lv 20, Atk > Def', ctx), 'N. 20, Atq > Déf');
  assert.equal(condition('Thunderstone', ctx), 'Pierre Foudre');
});
test('lieux', () => {
  assert.equal(place('Route 5', ctx), 'Route 5');
  assert.equal(place('Giant Chasm: cave', ctx), 'Grotte Cyclopéenne : grotte');
});
test('segments', () => {
  assert.equal(segments('Hidden Grotto · Pre-game', ctx), 'Trouée Cachée · Avant la Ligue');
  assert.equal(segments('5 badges · after Clay — Mistralton City.', ctx), '5 badges · après Bardane — Parsemille.');
  assert.equal(segments('Lv. 79–81', ctx), 'N. 79–81');
  assert.equal(segments('10%', ctx), '10%');
});
test('manquant collecté', () => {
  const x = createTranslator({});
  assert.equal(x.t('Moonlit shore', undefined, '6-0'), 'Moonlit shore');
  assert.deepEqual([...x.missing], [['Moonlit shore', '6-0']]);
  assert.equal(x.t('Route 9', 'Route 9'), 'Route 9');
  assert.equal(x.missing.size, 1);
});
test('segments : lieux et objets officiels reconnus', () => {
  assert.equal(segments('Bell Tower · Johto', { ...ctx, t: createTranslator({ Johto: 'Johto' }).t }), 'Tour Carillon · Johto');
  assert.equal(segments('Chargestone Cave B2F', ctx), 'Grotte Électrolithe B2F');
});
test('le nom officiel gagne sur une entrée homonyme du dictionnaire', () => {
  const x = createTranslator({ Grass: 'Hautes herbes', '!Sprout Tower': 'Tour Chétiflor' });
  assert.equal(x.t('Grass', 'Plante'), 'Plante');
  assert.equal(x.t('Grass'), 'Hautes herbes');
  assert.equal(x.t('Sprout Tower', 'Tour CHETIFLOR'), 'Tour Chétiflor');
});
