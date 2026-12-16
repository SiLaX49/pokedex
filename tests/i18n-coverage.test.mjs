import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const FILE = 'site/data/bb2.json';
const EN = /\b(city|town|lv|evolution|the|after|before|with|holding|knowing|when|from|once|defeated|fled|night|day|friendship|trade|grass|fishing|surfing|reveal|requirement|location)\b/i;
const SKIP = ['en', 'icon', 'sprite', 'shiny', 'source', 'key', 'fromKey', 'toKey', 'fetchedAt'];

test('aucun mot anglais dans les textes affichés', { skip: !existsSync(FILE) && 'bb2.json absent' }, () => {
  const d = JSON.parse(readFileSync(FILE, 'utf8'));
  const leaks = [];
  const walk = (v, path) => {
    if (typeof v === 'string') { if (EN.test(v) || /\bB?\d+F\b/.test(v)) leaks.push(`${path}: ${v}`); }
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!SKIP.includes(k)) walk(x, `${path}.${k}`);
  };
  walk({ pokemon: d.pokemon, moves: d.moves, abilities: d.abilities }, '');
  assert.deepEqual(leaks.slice(0, 20), []);
});
