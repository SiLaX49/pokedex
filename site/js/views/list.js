import { esc, num } from '../util.js';
import { href } from '../route.js';
import { filterForms, GENERATIONS } from '../search.js';
import { TYPES } from '../types.js';

export const typeBadge = (t) => `<span class="type t-${t.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}">${esc(t)}</span>`;
const SORTS = [['num', 'Numéro'], ['name', 'Nom'], ['hp', 'PV'], ['atk', 'Attaque'], ['def', 'Défense'], ['spa', 'Atq. Spé.'], ['spd', 'Déf. Spé.'], ['spe', 'Vitesse'], ['total', 'Total']];
const state = {}; // par jeu : filtres conservés quand on revient d'une fiche

export function render(el, { data, game }) {
  const s = (state[game.id] ??= { q: '', type: '', gen: '', hidden: '', showForms: false, sort: 'num', order: 'asc' });
  const opt = (v, label, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(label)}</option>`;
  // talents cachés présents dans ce jeu, triés par nom français
  const hiddenIds = [...new Set(data.pokemon.flatMap((p) => p.abilities.filter((a) => a.hidden).map((a) => String(a.id))))]
    .sort((a, b) => (data.abilities[a]?.n ?? '').localeCompare(data.abilities[b]?.n ?? '', 'fr'));
  el.innerHTML = `
    <div class="filters">
      <input id="q" type="search" placeholder="Nom (FR ou EN), numéro ou talent" value="${esc(s.q)}" aria-label="Rechercher">
      <select id="type" aria-label="Type">${opt('', 'Tous les types', s.type)}${TYPES.map((t) => opt(t, t, s.type)).join('')}</select>
      <select id="gen" aria-label="Génération">${opt('', 'Toutes les générations', s.gen)}${GENERATIONS.map((g) => opt(String(g), `Génération ${g}`, s.gen)).join('')}</select>
      <select id="hidden" aria-label="Talent caché">${opt('', 'Tous les talents cachés', s.hidden)}${hiddenIds.map((id) => opt(id, data.abilities[id]?.n ?? id, s.hidden)).join('')}</select>
      <select id="sort" aria-label="Trier par">${SORTS.map(([v, l]) => opt(v, `Tri : ${l}`, s.sort)).join('')}</select>
      <select id="order" aria-label="Ordre">${opt('asc', 'Croissant', s.order)}${opt('desc', 'Décroissant', s.order)}</select>
      <label><input id="forms" type="checkbox" ${s.showForms ? 'checked' : ''}> Méga, Gigamax et formes</label>
    </div>
    <p class="muted" id="count" aria-live="polite"></p>
    <ul class="grid" id="grid"></ul>`;
  const grid = () => {
    const rows = filterForms(data.pokemon, s, data.abilities);
    el.querySelector('#count').textContent = `${rows.length} Pokémon`;
    el.querySelector('#grid').innerHTML = rows.map((p) => `
      <li><a href="${href(game.id, 'pokemon', p.key)}" class="card" data-key="${esc(p.key)}">
        ${p.icon ? `<img src="${esc(p.icon)}" alt="" loading="lazy" class="pixel">` : '<span class="noimg"></span>'}
        <small>${num(p.num)}</small><strong>${esc(p.name)}</strong>
        <span>${p.types.map(typeBadge).join('')}</span></a></li>`).join('');
  };
  el.querySelector('#q').oninput = (e) => { s.q = e.target.value; grid(); };
  el.querySelector('#type').onchange = (e) => { s.type = e.target.value; grid(); };
  el.querySelector('#gen').onchange = (e) => { s.gen = e.target.value; grid(); };
  el.querySelector('#hidden').onchange = (e) => { s.hidden = e.target.value; grid(); };
  el.querySelector('#sort').onchange = (e) => { s.sort = e.target.value; grid(); };
  el.querySelector('#order').onchange = (e) => { s.order = e.target.value; grid(); };
  el.querySelector('#forms').onchange = (e) => { s.showForms = e.target.checked; grid(); };
  // retour depuis une fiche : on revient au dernier Pokémon ouvert plutôt qu'en haut de la liste
  el.querySelector('#grid').onclick = (e) => { const a = e.target.closest('a.card'); if (a) s.last = a.dataset.key; };
  grid();
  const last = s.last && [...el.querySelectorAll('a.card')].find((a) => a.dataset.key === s.last);
  if (last) { last.scrollIntoView({ block: 'center' }); last.focus({ preventScroll: true }); } else window.scrollTo(0, 0);
}
