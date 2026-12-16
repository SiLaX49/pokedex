// #/<jeu> · #/<jeu>/p/<forme> · #/<jeu>/attaques[/<id>] · #/<jeu>/talents[/<id>]
const VIEWS = { p: ['pokemon', 'pokemon'], attaques: ['moves', 'move'], talents: ['abilities', 'ability'] };
const SEGMENT = { pokemon: 'p', moves: 'attaques', move: 'attaques', abilities: 'talents', ability: 'talents' };

export function parseRoute(hash, games) {
  let decoded;
  try { decoded = decodeURIComponent(hash ?? ''); } catch { decoded = ''; } // hash mal encodé (#/%E0) : liste par défaut
  const [game, section, id] = decoded.replace(/^#\/?/, '').split('/');
  const fallback = { game: games[0], view: 'list', id: null };
  if (!games.includes(game)) return fallback;
  if (!section) return { game, view: 'list', id: null };
  const v = VIEWS[section];
  if (!v || (section === 'p' && !id)) return { game, view: 'list', id: null };
  return id ? { game, view: v[1], id } : { game, view: v[0], id: null };
}

export const href = (game, view, id) =>
  view === 'list' ? `#/${game}` : `#/${game}/${SEGMENT[view]}${id != null ? `/${encodeURIComponent(id)}` : ''}`;
