import { esc, norm } from '../util.js';
import { href } from '../route.js';

const holders = new WeakMap();
const state = {};

function index(data) {
  if (!holders.has(data)) {
    const idx = {};
    for (const p of data.pokemon) for (const a of p.abilities) (idx[a.id] ??= []).push([p, a.hidden]);
    holders.set(data, idx);
  }
  return holders.get(data);
}

export function render(el, ctx) { (ctx.route.id ? one : list)(el, ctx); }

function list(el, { data, game }) {
  const s = (state[game.id] ??= { q: '' });
  el.innerHTML = `<h1 class="page-title">Talents</h1><div class="filters" role="search"><input id="q" type="search" placeholder="Nom (FR ou EN) ou description" value="${esc(s.q)}" aria-label="Rechercher un talent"></div>
    <p class="muted" id="count"></p><ul class="abil" id="rows"></ul>`;
  const draw = () => {
    const q = norm(s.q);
    const rows = Object.entries(data.abilities).filter(([, a]) => !q || [a.n, a.en, a.d].some((x) => norm(x).includes(q))).sort(([, a], [, b]) => a.n.localeCompare(b.n, 'fr'));
    el.querySelector('#count').textContent = `${rows.length} ${rows.length > 1 ? 'talents' : 'talent'}`;
    el.querySelector('#rows').innerHTML = rows.map(([id, a]) => `<li><a href="${href(game.id, 'ability', id)}">${esc(a.n)}</a>${a.custom ? ' <small class="tag custom">Propre à ce jeu</small>' : ''}<br><span class="muted">${esc(a.d)}</span></li>`).join('');
  };
  el.querySelector('#q').oninput = (e) => { s.q = e.target.value; draw(); };
  draw();
}

function one(el, { data, game, route }) {
  const a = data.abilities[route.id];
  if (!a) { location.replace(href(game.id, 'abilities')); return; } // adresse inconnue : retour à la liste
  document.title = `${a.n} — ${game.name}`;
  const rows = index(data)[route.id] ?? [];
  const group = (hidden) => rows.filter(([, h]) => h === hidden).map(([p]) => `<li><a href="${href(game.id, 'pokemon', p.key)}">${esc(p.name)}</a></li>`).join('');
  el.innerHTML = `<p><a href="${href(game.id, 'abilities')}">← Tous les talents</a></p>
    <section class="profile"><div><small>${esc(a.en)}</small><h1>${esc(a.n)}</h1>${a.custom ? '<p><span class="tag custom">Propre à ce jeu</span></p>' : ''}<p>${esc(a.d)}</p></div></section>
    <section class="panel"><h2>Talent normal</h2>${group(false) ? `<ul class="chips">${group(false)}</ul>` : '<p class="muted">Aucun.</p>'}</section>
    <section class="panel"><h2>Talent caché</h2>${group(true) ? `<ul class="chips">${group(true)}</ul>` : '<p class="muted">Aucun.</p>'}</section>`;
  window.scrollTo(0, 0);
}
