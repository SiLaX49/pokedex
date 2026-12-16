import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTranslator } from '../scripts/lib/i18n.mjs';
import { formName, pokeapiIdentifier } from '../scripts/lib/forms.mjs';
import { condition, place, segments, learnAt } from '../scripts/bb2/translate.mjs';
import { loadNames } from '../scripts/lib/pokeapi.mjs';

const t = createTranslator({ 'Hidden Grotto': 'Trouée Cachée', 'Pre-game': 'Avant la Ligue', 'after Clay': 'après Bardane', 'Mistralton City.': 'Parsemille.', 'Rock Star': 'Rockeur', cave: 'grotte' });
const [items, moves, types, locations] = await Promise.all(['item_names', 'move_names', 'type_names', 'location_names'].map(loadNames));
const species = await loadNames('pokemon_species_names');
const ctx = { t: t.t, items: items.fr, moves: moves.fr, types: types.fr, locations: locations.fr };
ctx.species = species.fr;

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
  assert.equal(segments('Chargestone Cave B2F', ctx), 'Grotte Électrolithe, sous-sol 2');
  assert.equal(segments('2F', ctx), '2e étage');
  assert.equal(segments('1F', ctx), '1er étage');
  assert.equal(segments('B1F', ctx), 'sous-sol 1');
});
test('le nom officiel gagne sur une entrée homonyme du dictionnaire', () => {
  const x = createTranslator({ Grass: 'Hautes herbes', '!Sprout Tower': 'Tour Chétiflor' });
  assert.equal(x.t('Grass', 'Plante'), 'Plante');
  assert.equal(x.t('Grass'), 'Hautes herbes');
  assert.equal(x.t('Sprout Tower', 'Tour CHETIFLOR'), 'Tour Chétiflor');
});
test('learnAt : précisions des listes d’attaques traduites', () => {
  const x = createTranslator({ 'On evolution': 'À l’évolution', PWT: 'PWT' });
  const c = { ...ctx, t: x.t };
  assert.equal(learnAt('lv', '16', c), '16');
  assert.equal(learnAt('lv', 'On evolution', c), 'À l’évolution');
  assert.equal(learnAt('tm', 'TM06', c), 'CT06');
  assert.equal(learnAt('tm', 'HM03', c), 'CS03');
  assert.equal(learnAt('tutor', 'PWT, Blackthorn City', c), 'PWT, Ebènelle');
  assert.equal(learnAt('relearn', 'Bulbasaur · Lv. 27', c), 'Bulbizarre · N. 27');
  assert.equal(learnAt('relearn', 'Mr. Mime · Lv. 5', c), 'M. Mime · N. 5');
  assert.equal(learnAt('relearn', 'Alolan Rattata · Lv. 1', { ...c, forms: (en) => ({ 'Alolan Rattata': 'Rattata d’Alola' })[en] }), 'Rattata d’Alola · N. 1');
  assert.equal(learnAt('egg', null, c), null);
  assert.equal(x.missing.size, 0);
});
test('place : étage en français', () => {
  assert.equal(place('Celestial Tower: 3F', ctx), 'Tour des Cieux : 3e étage');
  assert.equal(place('Ice Path B3F', ctx), 'Route de Glace, sous-sol 3');
});
