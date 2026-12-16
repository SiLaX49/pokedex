import { parseRoute, href } from './route.js';
import { esc } from './util.js';
import * as list from './views/list.js';
import * as pokemon from './views/pokemon.js';
import * as moves from './views/moves.js';
import * as abilities from './views/abilities.js';

const STORE = 'pokedex.game';
const VIEWS = { list, pokemon, moves, move: moves, abilities, ability: abilities };
const TAB = { list: 'list', pokemon: 'list', moves: 'moves', move: 'moves', abilities: 'abilities', ability: 'abilities' };
const app = document.getElementById('app');
const getJson = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(`${url} : ${r.status}`); return r.json(); });
const games = await getJson('data/games.json').catch(() => null);
if (!games) { app.innerHTML = '<p>Impossible de charger la liste des jeux. Rechargez la page.</p>'; throw new Error('games.json'); }
const ids = games.map((g) => g.id);
const loaded = {};
// un échec n'est pas gardé en mémoire : la visite suivante réessaie
const loadGame = (g) => (loaded[g.id] ??= getJson(g.data).catch((e) => { delete loaded[g.id]; throw e; }));
// stockage local bloqué (navigation privée stricte) : le site marche sans mémoriser le jeu
const store = { get: () => { try { return localStorage.getItem(STORE); } catch { return null; } }, set: (v) => { try { localStorage.setItem(STORE, v); } catch { /* ignoré */ } } };

const select = document.getElementById('game');
select.innerHTML = games.map((g) => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('');
select.onchange = () => { location.hash = href(select.value, 'list'); };

export async function render() {
  if (!location.hash && ids.includes(store.get())) { location.replace(href(store.get(), 'list')); return; }
  const route = parseRoute(location.hash, ids);
  const game = games.find((g) => g.id === route.game);
  store.set(game.id);
  select.value = game.id;
  document.getElementById('brand').href = href(game.id, 'list');
  for (const a of document.querySelectorAll('.tabs-main a')) {
    a.href = href(game.id, a.dataset.view);
    a.toggleAttribute('aria-current', a.dataset.view === TAB[route.view]);
  }
  let data;
  try { data = await loadGame(game); } catch { app.innerHTML = '<p>Impossible de charger les données de ce jeu.</p>'; return; }
  document.getElementById('footer').innerHTML = `Données : <a href="${esc(data.game.source)}/wiki/" rel="noopener">wiki ${esc(data.game.name)}</a>, noms français officiels via PokéAPI. Site de fan non officiel.`;
  document.title = `Pokédex — ${game.name}`; // les fiches le remplacent par leur nom
  const ctx = { data, game, games, route, go: (h) => { location.hash = h; } };
  VIEWS[route.view].render(app, ctx);
}
addEventListener('hashchange', render);
render();
