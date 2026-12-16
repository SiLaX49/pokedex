import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parsePage } from '../scripts/bb2/parse.mjs';

const page = (k) => readFileSync(`tests/fixtures/${k}.html`, 'utf8');
const index = JSON.parse(readFileSync('tests/fixtures/index.json', 'utf8'));
const entry = (k) => index.find((e) => e.key === k);

test('Bulbizarre', () => {
  const p = parsePage(page('1-0'), entry('1-0'));
  assert.equal(p.height, 0.7);
  assert.deepEqual(p.abilities.map((a) => [a.id, a.hidden]), [[65, false], [34, true]]);
  assert.deepEqual(p.encounters[0], { location: 'Route 5', detail: 'Hidden Grotto · Pre-game', rate: 'Rate not documented', level: 'Lv. 32', story: null });
  assert.deepEqual(p.learnset.lv[0], { move: 33, at: '1' });
  assert.deepEqual(p.moves[33], { name: 'Tackle', type: 'Normal', category: 'Physical', power: '40', accuracy: '100%', pp: '35' });
  assert.equal(p.learnset.tm[0].at, 'TM06');
  assert.ok(p.sprite && p.shiny);
});
test('Méga/Gigamax de Florizarre', () => {
  const t = parsePage(page('3-0'), entry('3-0')).transformations;
  assert.equal(t[0].condition, 'Holding Venusaurite');
  assert.deepEqual(t[0].find, ['5 badges · after Clay — Mistralton City.']);
});
test('condition de scénario séparée', () => {
  const e = parsePage(page('105-1'), entry('105-1')).encounters.find((x) => x.story);
  assert.equal(e.detail, 'Grass · Johto');
  assert.equal(e.story, "After Professor Sada's scene");
});
test('blocs dépliés', () => {
  assert.deepEqual(parsePage(page('127-0'), entry('127-0')).special.at(-1), { title: 'Warp Ride · Grade 1', facts: [['Destination', 'Ultra Deep Sea · Lv 70–75']] });
  const m = parsePage(page('150-0'), entry('150-0')).special[0];
  assert.equal(m.title, 'Scripted encounter · Lv. 80');
  assert.deepEqual(m.facts[1], ['Requirement', 'Champion']);
});
test('page vide : pas de plantage', () => {
  const p = parsePage('<html><main></main></html>', entry('1-0'));
  assert.deepEqual([p.abilities, p.encounters, p.special, p.evolutions, p.learnset, p.sprite], [[], [], [], [], {}, null]);
});
