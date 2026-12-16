import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcStats, clampInputs, NATURES, calcRange, gradeOf } from '../site/js/stats.js';
import { effectiveness, weaknesses, TYPES } from '../site/js/types.js';
import { parseRoute, href } from '../site/js/route.js';
import { filterForms, generation, GENERATIONS } from '../site/js/search.js';
import { esc, num } from '../site/js/util.js';

const iv31 = Array(6).fill(31), ev0 = Array(6).fill(0);
test('stats Dracaufeu', () => {
  const base = [78, 84, 78, 109, 85, 100];
  assert.deepEqual(calcStats(base, { level: 50, nature: 'Hardi', ivs: iv31, evs: ev0 }, 6), [153, 104, 98, 129, 105, 120]);
  assert.equal(calcStats(base, { level: 100, nature: 'Hardi', ivs: iv31, evs: ev0 }, 6)[0], 297);
  assert.equal(calcStats(base, { level: 50, nature: 'Rigide', ivs: iv31, evs: ev0 }, 6)[1], 114);
  assert.equal(calcStats(base, { level: 50, nature: 'Rigide', ivs: iv31, evs: ev0 }, 6)[3], 116);
  assert.equal(calcStats([1, 90, 45, 30, 30, 40], { level: 50, nature: 'Hardi', ivs: iv31, evs: ev0 }, 292)[0], 1);
});
test('25 natures', () => assert.equal(NATURES.length, 25));
test('bornes', () => assert.deepEqual(clampInputs({ level: 0, ivs: [40, 31, 31, 31, 31, NaN], evs: [252, 252, 252, 0, 0, 0] }),
  { level: 1, ivs: [31, 31, 31, 31, 31, 31], evs: [252, 252, 6, 0, 0, 0] }));
test('bornes : EV > 252 et niveau vide', () => assert.deepEqual(clampInputs({ level: '', ivs: iv31, evs: [300, -5, 0, 0, 0, 0] }),
  { level: 50, ivs: iv31, evs: [252, 0, 0, 0, 0, 0] }));
test('types', () => {
  assert.equal(TYPES.length, 18);
  assert.equal(effectiveness('Roche', ['Feu', 'Vol']), 4);
  assert.equal(effectiveness('Sol', ['Feu', 'Vol']), 0);
  assert.equal(effectiveness('Dragon', ['Fée']), 0);
  assert.deepEqual(weaknesses(['Feu', 'Vol'])['4'], ['Roche']);
  assert.deepEqual(weaknesses(['Feu', 'Vol'])['0'], ['Sol']);
});
test('adresses', () => {
  assert.deepEqual(parseRoute('#/bb2/p/6-1', ['bb2']), { game: 'bb2', view: 'pokemon', id: '6-1' });
  assert.deepEqual(parseRoute('#/bb2/attaques/33', ['bb2']), { game: 'bb2', view: 'move', id: '33' });
  assert.deepEqual(parseRoute('#/bb2/talents', ['bb2']), { game: 'bb2', view: 'abilities', id: null });
  assert.deepEqual(parseRoute('#/zz', ['bb2']), { game: 'bb2', view: 'list', id: null });
  assert.deepEqual(parseRoute('#/bb2/nimporte', ['bb2']), { game: 'bb2', view: 'list', id: null });
  assert.deepEqual(parseRoute('', ['bb2']), { game: 'bb2', view: 'list', id: null });
  assert.equal(href('bb2', 'pokemon', '6-1'), '#/bb2/p/6-1');
  assert.equal(href('bb2', 'list'), '#/bb2');
});
test('recherche', () => {
  const forms = [{ num: 145, name: 'Électhor', en: 'Zapdos', types: ['Électrik', 'Vol'], abilities: [{ id: 46 }], form: false, stats: [90, 90, 85, 125, 90, 100], total: 580 },
    { num: 122, name: 'M. Mime', en: 'Mr. Mime', types: ['Psy', 'Fée'], abilities: [], form: false, stats: [40, 45, 65, 100, 120, 90], total: 460 },
    { num: 145, name: 'Électhor de Galar', en: 'Galarian Zapdos', types: ['Combat', 'Vol'], abilities: [], form: true, stats: [90, 125, 90, 85, 90, 100], total: 580 }];
  const abilities = { 46: { n: 'Pression', en: 'Pressure' } };
  for (const q of ['electhor', 'ÉLECTHOR', 'zapdos', '145', 'pression']) assert.equal(filterForms(forms, { q }, abilities)[0]?.num, 145, q);
  assert.equal(filterForms(forms, { q: 'm. mime' }, abilities)[0].num, 122);
  assert.equal(filterForms(forms, {}, abilities).length, 2);
  assert.equal(filterForms(forms, { showForms: true }, abilities).length, 3);
  assert.equal(filterForms(forms, { type: 'Psy' }, abilities)[0].num, 122);
  assert.equal(filterForms(forms, { sort: 'spa', order: 'desc' }, abilities)[0].num, 145);
  assert.equal(filterForms(forms, { sort: 'name' }, abilities)[0].num, 145);
});
test('util', () => {
  assert.equal(esc('<a href="x">'), '&lt;a href=&quot;x&quot;&gt;');
  assert.equal(num(6), '#0006');
});
test('route : hash mal encodé → liste du jeu par défaut', () => {
  assert.deepEqual(parseRoute('#/%E0', ['bb2']), { game: 'bb2', view: 'list', id: null });
  assert.deepEqual(parseRoute('#/bb2/p/%', ['bb2']), { game: 'bb2', view: 'list', id: null });
});
test('bornes : le total EV > 510 est rogné sur le champ modifié', () => {
  assert.deepEqual(clampInputs({ level: 50, ivs: [31, 31, 31, 31, 31, 31], evs: [252, 252, 0, 0, 0, 252] }, 0).evs, [6, 252, 0, 0, 0, 252]);
});
test('recherche : « #25 » trouve le numéro', () => {
  const forms = [{ num: 25, name: 'Pikachu', en: 'Pikachu', types: ['Électrik'], abilities: [], stats: [35, 55, 40, 50, 50, 90], total: 320 }];
  assert.equal(filterForms(forms, { q: '#25' }).length, 1);
  assert.equal(filterForms(forms, { q: '#0025' }).length, 1);
});
test('génération d’après le numéro national', () => {
  for (const [n, g] of [[1, 1], [151, 1], [152, 2], [251, 2], [252, 3], [386, 3], [387, 4], [493, 4], [494, 5], [649, 5], [650, 6], [721, 6], [722, 7], [809, 7], [810, 8], [905, 8], [906, 9], [1025, 9]]) assert.equal(generation(n), g, String(n));
  assert.equal(GENERATIONS.length, 9);
});
test('recherche : filtre par génération (formes régionales comprises)', () => {
  const f = (num, form = false) => ({ num, form, name: `P${num}`, en: '', types: ['Normal'], abilities: [], stats: [1, 1, 1, 1, 1, 1], total: 6 });
  const forms = [f(25), f(152), f(19, true), f(906)];
  assert.deepEqual(filterForms(forms, { gen: '1', showForms: true }).map((p) => p.num), [19, 25]);
  assert.deepEqual(filterForms(forms, { gen: '9' }).map((p) => p.num), [906]);
  assert.equal(filterForms(forms, { gen: '' }).length, 3);
});
test('recherche : filtre par talent caché', () => {
  const f = (num, abilities) => ({ num, form: false, name: `P${num}`, en: '', types: ['Normal'], abilities, stats: [1, 1, 1, 1, 1, 1], total: 6 });
  const forms = [f(1, [{ id: 65, hidden: false }, { id: 34, hidden: true }]), f(4, [{ id: 66, hidden: false }, { id: 94, hidden: true }]), f(7, [{ id: 34, hidden: false }])];
  assert.deepEqual(filterForms(forms, { hidden: '34' }).map((p) => p.num), [1]); // talent normal ailleurs : exclu
  assert.equal(filterForms(forms, { hidden: '' }).length, 3);
});
const GRADES = [['S', 31, 31], ['A', 23, 30], ['B', 16, 22], ['C', 8, 15], ['D', 1, 7], ['F', 0, 0]];
test('lettres : fourchette de stats d’après la lettre de chaque IV', () => {
  // Lianaja N. 22, nature -Atq +Déf. Spé., EV 0 : la fourchette couvre IV mini–maxi de la lettre
  const r = calcRange([60, 60, 75, 60, 75, 83], { level: 22, nature: 'Gentil', grades: ['C', 'B', 'D', 'C', 'B', 'B'], evs: [0, 0, 0, 0, 0, 0] }, 495, GRADES);
  assert.deepEqual(r[0], calcStats([60, 60, 75, 60, 75, 83], { level: 22, nature: 'Gentil', ivs: [8, 16, 1, 8, 16, 16], evs: Array(6).fill(0) }, 495).map((v, i) => [v, calcStats([60, 60, 75, 60, 75, 83], { level: 22, nature: 'Gentil', ivs: [15, 22, 7, 15, 22, 22], evs: Array(6).fill(0) }, 495)[i]])[0]);
  assert.deepEqual(calcRange([100, 100, 100, 100, 100, 100], { level: 100, nature: 'Hardi', grades: Array(6).fill('S'), evs: Array(6).fill(0) }, 1, GRADES)[1], [236, 236]);
});
test('lettres : lettre inconnue → S', () => {
  assert.deepEqual(calcRange([100, 100, 100, 100, 100, 100], { level: 100, nature: 'Hardi', grades: Array(6).fill('?'), evs: Array(6).fill(0) }, 1, GRADES)[1], [236, 236]);
  assert.equal(gradeOf(GRADES, 20), 'B');
  assert.equal(gradeOf(GRADES, 0), 'F');
});
