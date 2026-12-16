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
  // PokéAPI met 0 ou 1 pour « sans objet » ; une attaque de statut sans précision affichée en jeu n'est pas un écart
  const off = (field) => {
    const v = val(official[field]);
    if ((field === 'p' || field === 'a') && (v === 0 || v === 1)) return null;
    if (field === 'a' && game.c === 'Statut' && val(game.a) === null) return null;
    return v;
  };
  return ['p', 'a', 'pp', 't', 'c']
    .map((field) => ({ field, game: val(game[field]), official: off(field) }))
    .filter((c) => c.game !== c.official);
}
