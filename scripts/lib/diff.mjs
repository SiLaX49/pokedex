// Écarts entre les données du jeu et les données officielles les plus récentes (PokéAPI).
const val = (v) => {
  if (v == null || ['', '—', 'Var.', 'N/A', 'Special'].includes(v)) return null;
  const n = Number(String(v).replace('%', ''));
  return Number.isNaN(n) ? v : n;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function diffForm(game, official) {
  if (!official) return [];
  const changes = [];
  if (!same(game.stats, official.stats)) changes.push({ field: 'stats', game: game.stats, official: official.stats });
  if (!same(game.types, official.types)) changes.push({ field: 'types', game: game.types, official: official.types });
  const sort = (a) => [...a].sort((x, y) => x - y);
  if (!same(sort(game.abilities), sort(official.abilities))) changes.push({ field: 'abilities', game: game.abilities, official: official.abilities });
  return changes;
}

export function diffMove(game, official) {
  if (!official) return [];
  return ['p', 'a', 'pp', 't', 'c']
    .map((field) => ({ field, game: val(game[field]), official: val(official[field]) }))
    .filter((c) => c.game !== c.official);
}
