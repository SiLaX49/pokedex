import { loadTable } from './csv.mjs';

const FR = '5', EN = '9';
export const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

// table de noms (id, langue, nom, …) → { byId, fr(nomAnglais) }
export async function loadNames(table) {
  const byId = {}, byEn = {};
  for (const [id, lang, name] of await loadTable(table)) {
    if (lang !== FR && lang !== EN) continue;
    (byId[id] ??= {})[lang === FR ? 'fr' : 'en'] = name;
  }
  for (const v of Object.values(byId)) if (v.en && v.fr) byEn[norm(v.en)] ??= v.fr;
  return { byId, fr: (en) => byEn[norm(en)] };
}

// description FR : version-group 14 (Noir 2/Blanc 2) en priorité, sinon la plus récente
export async function loadFlavor(table, idCol) {
  const rows = await loadTable(table);
  const best = {};
  for (const [id, vg, lang, text] of rows) {
    if (lang !== FR) continue;
    const v = Number(vg), cur = best[id];
    if (!cur || (cur.v !== 14 && (v === 14 || v > cur.v))) best[id] = { v, text: text.replace(/\\[nf]|\s+/g, ' ').trim() };
  }
  return Object.fromEntries(Object.entries(best).map(([id, b]) => [id, b.text]));
}

const CATEGORY = { 1: 'Statut', 2: 'Physique', 3: 'Spéciale' };
const numOrNull = (s) => (s === '' || s == null ? null : Number(s));

export async function loadOfficial() {
  const [pokemon, species, stats, types, abilities, moves, typeNames] = await Promise.all(
    ['pokemon', 'pokemon_species', 'pokemon_stats', 'pokemon_types', 'pokemon_abilities', 'moves', 'type_names'].map(loadTable));
  const typeFr = {};
  for (const [id, lang, name] of typeNames) if (lang === FR) typeFr[id] = name;

  const byId = {}, pokemonByIdentifier = {};
  for (const [id, identifier] of pokemon) {
    byId[id] = pokemonByIdentifier[identifier] = { id: Number(id), stats: [], types: [], abilities: [] };
  }
  for (const [pid, statId, base] of stats) if (byId[pid] && statId <= 6) byId[pid].stats[statId - 1] = Number(base);
  for (const [pid, typeId, slot] of types) if (byId[pid]) byId[pid].types[slot - 1] = typeFr[typeId];
  for (const [pid, abilityId] of abilities) byId[pid]?.abilities.push(Number(abilityId));

  const speciesIdentifier = {};
  for (const [id, identifier] of species) speciesIdentifier[id] = identifier;

  // moves.csv : id, identifier, generation_id, type_id, power, pp, accuracy, priority, target_id, damage_class_id, …
  const mv = {};
  for (const [id, , , typeId, power, pp, accuracy, , , dmg] of moves) {
    mv[id] = { p: numOrNull(power), a: numOrNull(accuracy), pp: numOrNull(pp), t: typeFr[typeId], c: CATEGORY[dmg] };
  }
  return { pokemonByIdentifier, speciesIdentifier, moves: mv };
}
