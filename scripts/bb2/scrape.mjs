// Récupère le dex du wiki Boundless Black 2 → .cache/bb2-raw.json
// Usage : npm run scrape [-- <numéro national max>]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import * as cheerio from 'cheerio';
import { parsePage } from './parse.mjs';
import { fetchRetry } from '../lib/http.mjs';

const BASE = 'https://pokemonboundlessblack2.com';
const CACHE = '.cache/bb2';
const LIMIT = Number(process.argv[2] ?? Infinity);
await mkdir(`${CACHE}/pages`, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Cache disque : une relance ne recharge rien. 300 ms entre deux requêtes, par politesse.
async function get(path, file) {
  if (file && existsSync(file)) return readFile(file, 'utf8');
  await sleep(300);
  const res = await fetchRetry(BASE + path);
  if (!res.ok) throw new Error(`HTTP ${res.status} ${path}`);
  const txt = await res.text();
  if (file) await writeFile(file, txt);
  return txt;
}

const listHtml = await get('/wiki/pokedex/');
const idxPath = listHtml.match(/\/wiki-index\/pokedex-[a-f0-9]+\.json/)?.[0];
if (!idxPath) throw new Error('Index JSON du dex introuvable sur /wiki/pokedex/');
const index = JSON.parse(await get(idxPath, `${CACHE}/index.json`));

const out = { source: BASE, fetchedAt: new Date().toISOString(), pokemon: [], moves: {} };
const report = { noMoves: [], noSprite: [], noAbilities: [], summaries: new Set(), facts: new Set() };
const todo = index.filter((e) => e.d <= LIMIT);
for (const [i, e] of todo.entries()) {
  const html = await get(e.u, `${CACHE}/pages/${e.key}.html`);
  const { moves, ...form } = parsePage(html, e);
  Object.assign(out.moves, moves);
  out.pokemon.push(form);
  if (!Object.keys(form.learnset).length) report.noMoves.push(e.key);
  if (!form.sprite) report.noSprite.push(e.key);
  if (!form.abilities.length) report.noAbilities.push(e.key);
  // en-têtes de blocs de la section « Where to find », pour repérer une structure non gérée
  const $ = cheerio.load(html);
  $('#acquisition details > summary').each((_, s) => report.summaries.add($(s).clone().children().remove().end().text().replace(/[\d.,–-]+/g, '#').trim()));
  for (const s of form.special) for (const [label] of s.facts) report.facts.add(label);
  if (i % 50 === 0) console.log(`${i + 1}/${todo.length} ${e.n}`);
}
await writeFile('.cache/bb2-raw.json', JSON.stringify(out));
console.log(`OK : ${out.pokemon.length} formes, ${Object.keys(out.moves).length} attaques`);
console.log('Sans attaques :', report.noMoves.join(' ') || '—');
console.log('Sans sprite :', report.noSprite.join(' ') || '—');
console.log('Sans talents :', report.noAbilities.join(' ') || '—');
console.log('Blocs « Where to find » :', [...report.summaries].join(' | '));
console.log('Champs des blocs spéciaux :', [...report.facts].join(' | '));
