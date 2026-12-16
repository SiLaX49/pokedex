import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const FILE = 'site/data/bb2.json';
test('contrat bb2.json', { skip: !existsSync(FILE) && 'bb2.json absent (lancer npm run build)' }, () => {
  const d = JSON.parse(readFileSync(FILE, 'utf8'));
  assert.equal(d.game.id, 'bb2');
  assert.equal(d.pokemon.length, 1317);
  const c = d.pokemon.find((p) => p.key === '6-0');
  assert.equal(c.name, 'Dracaufeu');
  assert.deepEqual(c.types, ['Feu', 'Vol']);
  assert.equal(c.evolutions.at(-1).cond, 'N. 36');
  assert.equal(d.moves[33].n, 'Charge');
  assert.ok(d.pokemon.every((p) => p.icon === null || existsSync(`site/${p.icon}`)));
  assert.equal(d.pokemon.find((p) => p.key === '3-2').name, 'Florizarre Gigamax');
  assert.equal(d.pokemon.find((p) => p.key === '29-0').name, 'Nidoran♀');
  assert.equal(d.abilities[65].n, 'Engrais');
});
test('bb2.json : deux talents différents n’ont jamais le même nom', { skip: !existsSync('site/data/bb2.json') && 'bb2.json absent' }, () => {
  const d = JSON.parse(readFileSync('site/data/bb2.json', 'utf8'));
  const names = Object.values(d.abilities).map((a) => a.n);
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});
test('bb2.json : aucune description ne contient de « \\n » ou de retour à la ligne parasite', { skip: !existsSync(FILE) && 'bb2.json absent' }, () => {
  const d = JSON.parse(readFileSync(FILE, 'utf8'));
  const bad = [...Object.values(d.abilities), ...Object.values(d.moves)].filter((x) => /\\[nf]|[\n\f­]/.test(x.d ?? '')).map((x) => x.n);
  assert.deepEqual(bad, []);
});
