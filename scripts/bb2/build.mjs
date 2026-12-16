// Traduit .cache/bb2-raw.json en français → site/data/bb2.json + images.
// Sortie 1 s'il reste des textes non traduits (liste dans .cache/bb2-missing.json) ou si le JSON dépasse 3 Mo gzip.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { loadNames, loadFlavor, loadOfficial } from '../lib/pokeapi.mjs';
import { createTranslator } from '../lib/i18n.mjs';
import { formName, pokeapiIdentifier } from '../lib/forms.mjs';
import { diffForm, diffMove } from '../lib/diff.mjs';
import { condition, place, segments, learnAt } from './translate.mjs';
import { fetchRetry } from '../lib/http.mjs';

const MAX_GZIP = 3 * 1024 * 1024;
const CAT = { Physical: 'Physique', Special: 'Spéciale', Status: 'Statut' };

const raw = JSON.parse(await readFile('.cache/bb2-raw.json', 'utf8'));
const dict = JSON.parse(await readFile('data/i18n/bb2.fr.json', 'utf8'));
const [species, moveNames, abilityNames, types, items, locations] = await Promise.all(
  ['pokemon_species_names', 'move_names', 'ability_names', 'type_names', 'item_names', 'location_names'].map(loadNames));
const [abilityFlavor, moveFlavor, official] = await Promise.all([
  loadFlavor('ability_flavor_text', 'ability_id'), loadFlavor('move_flavor_text', 'move_id'), loadOfficial()]);

const { t, missing } = createTranslator(dict);
// les corrections « !<lieu> » du dictionnaire s'appliquent aussi aux lieux cités dans les textes libres
const ctx = { t, species: species.fr, forms: (en) => frByEn[en], items: items.fr, moves: moveNames.fr, types: types.fr, locations: (en) => dict[`!${en}`] ?? locations.fr(en) };
const type = (en) => t(en, types.fr(en), 'type');
const seg = (s) => segments(s, ctx);

await mkdir('site/img/bb2', { recursive: true });
// --offline : aucune image téléchargée, celles déjà copiées sont utilisées (les autres → null, comptées)
const OFFLINE = process.argv.includes('--offline');
let skippedImages = 0;
async function image(path) {
  if (!path) return null;
  const file = `img/bb2/${path.split('/').pop()}`;
  if (!existsSync(`site/${file}`)) {
    if (OFFLINE) { skippedImages++; return null; }
    await new Promise((r) => setTimeout(r, 150)); // politesse envers le wiki
    const res = await fetchRetry(raw.source + path);
    if (!res.ok) { console.warn(`Image absente (${res.status}) : ${path}`); return null; }
    await writeFile(`site/${file}`, Buffer.from(await res.arrayBuffer()));
  }
  return file;
}

// noms et clés de chaque forme, pour les liens d'évolution
const frByEn = {}, nameByUrl = {}, keyByUrl = {}, identifierByKey = {};
for (const p of raw.pokemon) {
  const sp = species.byId[p.national] ?? {};
  const isDefault = p.group === 'Default';
  frByEn[p.name] = nameByUrl[p.url] = isDefault ? t(p.name, sp.fr, p.key) : formName(p.name, sp.fr ?? p.name, sp.en ?? p.name, t);
  keyByUrl[p.url] = p.key;
  identifierByKey[p.key] = pokeapiIdentifier(p.name, official.speciesIdentifier[p.national] ?? '', isDefault);
}
const edge = (e) => ({
  from: nameByUrl[e.fromUrl] ?? t(e.from, undefined, 'évolution'), fromKey: keyByUrl[e.fromUrl] ?? null,
  to: nameByUrl[e.toUrl] ?? t(e.to, undefined, 'évolution'), toKey: keyByUrl[e.toUrl] ?? null,
  cond: condition(e.condition, ctx), find: e.find.map(seg),
});

const out = { game: { id: 'bb2', name: 'Pokémon Boundless Black 2', source: raw.source, fetchedAt: raw.fetchedAt }, pokemon: [], moves: {}, abilities: {} };

for (const [id, m] of Object.entries(raw.moves)) {
  const mv = { n: t(m.name, moveNames.byId[id]?.fr, 'attaque'), en: m.name, t: type(m.type), c: CAT[m.category] ?? t(m.category),
    p: m.power === 'N/A' ? '—' : m.power === 'Special' ? 'Var.' : m.power,
    a: m.accuracy === 'Special' ? '—' : m.accuracy, pp: m.pp, d: moveFlavor[id] ?? null };
  mv.changes = diffMove(mv, official.moves[id]);
  out.moves[id] = mv;
}

for (const [i, p] of raw.pokemon.entries()) {
  for (const a of p.abilities) {
    const fr = abilityNames.byId[a.id]?.fr;
    // « As One (Chilling Neigh) » : même nom officiel pour deux talents, on précise la variante (« Osmose Équine (Blanche Ruade) »)
    const variant = fr && a.name.match(/\((.+)\)$/)?.[1];
    out.abilities[a.id] ??= { n: t(a.name, fr, 'talent') + (variant ? ` (${abilityNames.fr(variant) ?? t(variant, undefined, 'talent')})` : ''), en: a.name,
      d: abilityFlavor[a.id] ?? t(a.desc, undefined, `description du talent ${a.name}`), custom: !fr };
  }
  const off = official.pokemonByIdentifier[identifierByKey[p.key]];
  const form = {
    key: p.key, num: p.national, name: nameByUrl[p.url], en: p.name, form: p.group !== 'Default',
    // propre au jeu : Méga / Gigamax / Primo absent des données officielles
    custom: p.group === 'Mega' && !off,
    types: p.types.map(type), stats: p.stats, total: p.total, height: p.height, weight: p.weight,
    icon: await image(p.icon), sprite: await image(p.sprite), shiny: await image(p.shiny),
    abilities: p.abilities.map((a) => ({ id: a.id, hidden: a.hidden })),
    encounters: p.encounters.map((e) => ({ loc: place(e.location, ctx), det: seg(e.detail), rate: seg(e.rate), lv: seg(e.level), story: e.story ? seg(e.story) : null })),
    special: p.special.map((s) => ({ title: seg(s.title), facts: s.facts.map(([k, v]) => [t(k, undefined, 'champ'), seg(v)]) })),
    evolutions: p.evolutions.map(edge), transformations: p.transformations.map(edge),
    learnset: Object.fromEntries(Object.entries(p.learnset).map(([k, rows]) => [k, rows.map((r) => [r.move, learnAt(k, r.at, ctx)])])),
  };
  form.changes = diffForm({ stats: p.stats, types: form.types, abilities: p.abilities.map((a) => a.id) }, off);
  out.pokemon.push(form);
  if (i % 200 === 0) console.log(`${i + 1}/${raw.pokemon.length}`);
}

const json = JSON.stringify(out);
await mkdir('site/data', { recursive: true });
await writeFile('site/data/bb2.json', json);
const gz = gzipSync(json).length;
console.log(`OK : ${out.pokemon.length} formes → site/data/bb2.json (${(json.length / 1e6).toFixed(1)} Mo, ${(gz / 1e6).toFixed(2)} Mo gzip)`);

const list = [...missing].map(([en, context]) => ({ en, context })).sort((a, b) => a.en.localeCompare(b.en));
await writeFile('.cache/bb2-missing.json', JSON.stringify(list, null, 1));
let code = 0;
if (skippedImages) { console.log(`Mode hors ligne : ${skippedImages} images non copiées (relancer sans --offline)`); code = 1; }
if (list.length) { console.log(`${list.length} textes non traduits → .cache/bb2-missing.json`); code = 1; }
if (gz > MAX_GZIP) { console.log('bb2.json dépasse 3 Mo une fois compressé'); code = 1; }
process.exit(code);
