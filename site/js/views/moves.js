import { esc, norm } from '../util.js';
import { href } from '../route.js';
import { TYPES } from '../types.js';
import { typeBadge } from './list.js';

const METHOD = { lv: 'Par niveau', tm: 'Par CT / CS', egg: 'Par reproduction', tutor: 'Par tuteur', relearn: 'Par rappel' };
const FIELD = { p: 'Puissance', a: 'Précision', pp: 'PP', t: 'Type', c: 'Catégorie' };
const learners = new WeakMap(); // index attaque → [forme, méthode, niveau], calculé une fois par jeu
const state = {};

function index(data) {
  if (!learners.has(data)) {
    const idx = {};
    for (const p of data.pokemon) for (const [m, rows] of Object.entries(p.learnset)) for (const [id, at] of rows) (idx[id] ??= []).push([p, m, at]);
    learners.set(data, idx);
  }
  return learners.get(data);
}

export function render(el, ctx) { (ctx.route.id ? one : list)(el, ctx); }

function list(el, { data, game }) {
  const s = (state[game.id] ??= { q: '', type: '', cat: '' });
  const opt = (v, l, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`;
  el.innerHTML = `<h1 class="page-title">Attaques</h1>
    <div class="filters" role="search">
      <input id="q" type="search" placeholder="Nom (FR ou EN)" value="${esc(s.q)}" aria-label="Rechercher une attaque">
      <select id="type" aria-label="Type">${opt('', 'Tous les types', s.type)}${TYPES.map((t) => opt(t, t, s.type)).join('')}</select>
      <select id="cat" aria-label="Catégorie">${[['', 'Toutes catégories'], ['Physique', 'Physique'], ['Spéciale', 'Spéciale'], ['Statut', 'Statut']].map(([v, l]) => opt(v, l, s.cat)).join('')}</select>
    </div><p class="muted" id="count"></p><div class="tablewrap"><table><thead><tr><th>Nom</th><th>Type</th><th>Cat.</th><th>Puiss.</th><th>Préc.</th><th>PP</th></tr></thead><tbody id="rows"></tbody></table></div>`;
  const draw = () => {
    const q = norm(s.q);
    const rows = Object.entries(data.moves).filter(([, m]) => (!q || norm(m.n).includes(q) || norm(m.en).includes(q)) && (!s.type || m.t === s.type) && (!s.cat || m.c === s.cat))
      .sort(([, a], [, b]) => a.n.localeCompare(b.n, 'fr'));
    el.querySelector('#count').textContent = `${rows.length} ${rows.length > 1 ? 'attaques' : 'attaque'}`;
    el.querySelector('#rows').innerHTML = rows.map(([id, m]) => `<tr><td><a href="${href(game.id, 'move', id)}">${esc(m.n)}</a>${m.changes.length ? ' <small class="tag custom">Modifiée</small>' : ''}</td>
      <td>${typeBadge(m.t)}</td><td>${esc(m.c)}</td><td>${esc(m.p)}</td><td>${esc(m.a)}</td><td>${esc(m.pp)}</td></tr>`).join('');
  };
  el.querySelector('#q').oninput = (e) => { s.q = e.target.value; draw(); };
  el.querySelector('#type').onchange = (e) => { s.type = e.target.value; draw(); };
  el.querySelector('#cat').onchange = (e) => { s.cat = e.target.value; draw(); };
  draw();
}

function one(el, { data, game, route }) {
  const m = data.moves[route.id];
  if (!m) { location.replace(href(game.id, 'moves')); return; } // adresse inconnue : retour à la liste
  document.title = `${m.n} — ${game.name}`;
  const by = {};
  for (const [p, method, at] of index(data)[route.id] ?? []) (by[method] ??= []).push([p, at]);
  el.innerHTML = `<p><a href="${href(game.id, 'moves')}">← Toutes les attaques</a></p>
    <section class="profile"><div><small>${esc(m.en)}</small><h1>${esc(m.n)}</h1><div>${typeBadge(m.t)} <span class="tag">${esc(m.c)}</span></div>
      <p>Puissance <b>${esc(m.p)}</b> · Précision <b>${esc(m.a)}</b> · PP <b>${esc(m.pp)}</b></p>
      <p class="muted">${esc(m.d ?? 'Pas de description.')}</p>
      ${m.changes.length ? `<div class="changed"><strong>Modifiée dans ce jeu</strong><ul>${m.changes.map((c) => `<li>${FIELD[c.field]} : <b>${esc(c.game ?? '—')}</b> <span class="muted">(officiel : ${esc(c.official ?? '—')})</span></li>`).join('')}</ul></div>` : ''}</div></section>
    <section class="panel"><h2>Pokémon qui l'apprennent</h2>${Object.keys(by).length ? Object.entries(by).map(([method, rows]) => `<h3>${METHOD[method] ?? esc(method)} (${rows.length})</h3>
      <ul class="chips">${rows.map(([p, at]) => `<li><a href="${href(game.id, 'pokemon', p.key)}">${esc(p.name)}</a>${at ? ` <small class="muted">${esc(method === 'lv' ? `N. ${at}` : at)}</small>` : ''}</li>`).join('')}</ul>`).join('') : '<p class="muted">Aucun.</p>'}</section>`;
  window.scrollTo(0, 0);
}
