import { esc, num } from '../util.js';
import { href } from '../route.js';
import { calcStats, calcRange, clampInputs, NATURES, STAT_NAMES, DEFAULTS } from '../stats.js';
import { weaknesses } from '../types.js';
import { typeBadge } from './list.js';

const METHODS = { lv: ['Niveau', 'N.'], tm: ['CT / CS', 'CT'], egg: ['Œuf', null], tutor: ['Tuteur', null], relearn: ['Rappel', null] };
const FIELD = { stats: 'Stats de base', types: 'Types', abilities: 'Talents' };
const NONE = '<p class="muted">Non documenté.</p>';
// niveau d'une stat de base, pour la couleur de sa barre (la valeur reste écrite à côté)
const tier = (v) => (v < 50 ? 'lo' : v < 80 ? 'mid' : v < 110 ? 'hi' : 'top');
const SECTIONS = [['stats', 'Stats'], ['calc', 'Calculateur'], ['faiblesses', 'Faiblesses'], ['lieux', 'Où le trouver'], ['evolutions', 'Évolutions'], ['attaques', 'Attaques']];
// le calculateur garde ses réglages d'une fiche à l'autre
const calc = { level: DEFAULTS.level, nature: DEFAULTS.nature, ivs: Array(6).fill(DEFAULTS.iv), evs: Array(6).fill(DEFAULTS.ev), grades: Array(6).fill('S') };

export function render(el, { data, game, route }) {
  const p = data.pokemon.find((x) => x.key === route.id);
  if (!p) { location.replace(href(game.id, 'list')); return; } // adresse inconnue : retour à la liste
  document.title = `${p.name} — ${game.name}`;
  const G = game.ivGrades?.scale;
  const evRow = `<tr><th>EV</th>${calc.evs.map((v, i) => `<td><input data-ev="${i}" type="number" min="0" max="252" step="4" value="${v}" aria-label="EV ${STAT_NAMES[i]}"></td>`).join('')}</tr>`; // jeu qui note les IV par lettre (S, A, B…) au lieu de les afficher
  const link = (key, name) => (key ? `<a href="${href(game.id, 'pokemon', key)}">${esc(name)}</a>` : esc(name));
  const abilityLink = (id) => `<a href="${href(game.id, 'ability', id)}">${esc(data.abilities[id]?.n ?? id)}</a>`;
  const showChange = (c) => {
    const fmt = (v) => (c.field === 'abilities' ? v.map((id) => data.abilities[id]?.n ?? `n° ${id}`).join(', ') : Array.isArray(v) ? v.join(' / ') : v);
    return `<li>${FIELD[c.field]} : <b>${esc(fmt(c.game))}</b> <span class="muted">(officiel : ${esc(fmt(c.official))})</span></li>`;
  };
  const edges = (list) => `<ul class="edges">${list.map((e) => `<li>${link(e.fromKey, e.from)} <span class="cond">→ ${esc(e.cond)} →</span> ${link(e.toKey, e.to)}
    ${e.find.length ? `<div class="muted">Où trouver l'objet : ${e.find.map(esc).join(' ; ')}</div>` : ''}</li>`).join('')}</ul>`;
  const learn = Object.entries(p.learnset).filter(([, rows]) => rows.length);
  const weak = weaknesses(p.types);
  const WEAK = [['4', '×4'], ['2', '×2'], ['0.5', '×½'], ['0.25', '×¼'], ['0', '×0']];

  const i = data.pokemon.indexOf(p), prev = data.pokemon[i - 1], next = data.pokemon[i + 1];
  el.innerHTML = `
    <nav class="crumbs" aria-label="Navigation entre les fiches">
      <a href="${href(game.id, 'list')}">← Retour à la liste</a>
      <span class="pager">${prev ? `<a href="${href(game.id, 'pokemon', prev.key)}" rel="prev">‹ ${esc(prev.name)}</a>` : ''}${next ? `<a href="${href(game.id, 'pokemon', next.key)}" rel="next">${esc(next.name)} ›</a>` : ''}</span>
    </nav>
    <section class="profile">
      <div class="spritebox">${p.sprite ? `<img id="sprite" src="${esc(p.sprite)}" alt="${esc(p.name)}" class="pixel sprite">` : '<span class="noimg big"></span>'}
        ${p.shiny ? '<button id="shiny" type="button" aria-pressed="false">Chromatique</button>' : ''}</div>
      <div><small>${num(p.num)} · ${esc(p.en)}</small><h1>${esc(p.name)}</h1>
        <div>${p.types.map(typeBadge).join('')}</div>
        ${p.height != null ? `<p class="muted">Taille ${esc(String(p.height).replace('.', ','))} m · Poids ${esc(String(p.weight).replace('.', ','))} kg</p>` : ''}
        ${p.custom ? '<p><span class="tag custom">Propre à ce jeu</span></p>' : ''}
        ${p.changes.length ? `<div class="changed"><strong>Modifié dans ce jeu</strong><ul>${p.changes.map(showChange).join('')}</ul></div>` : ''}</div>
    </section>
    <nav class="toc" aria-label="Sur cette fiche"><ul>${SECTIONS.map(([id, l]) => `<li><a href="#${id}" data-jump="${id}">${l}</a></li>`).join('')}</ul></nav>
    <div class="cols" id="stats">
      <section class="panel"><h2>Stats de base <small>Total ${esc(p.total)}</small></h2>
        <dl class="stats">${p.stats.map((v, i) => `<dt>${STAT_NAMES[i]}</dt><dd><b>${esc(v)}</b><i class="bar ${tier(Number(v))}" style="width:${Math.min(100, Number(v) / 2.55) || 0}%"></i></dd>`).join('')}</dl></section>
      <section class="panel"><h2>Talents</h2>${p.abilities.length ? p.abilities.map((a) =>
        `<p>${abilityLink(a.id)}${a.hidden ? ' <small class="tag">caché</small>' : ''}<br><span class="muted">${esc(data.abilities[a.id]?.d)}</span></p>`).join('') : NONE}</section>
    </div>
    <section class="panel" id="calc"><h2>Stats selon le niveau</h2>
      <div class="calc-in">
        <label>Niveau <input id="c-level" type="number" min="1" max="100" value="${calc.level}"></label>
        <label>Nature <select id="c-nature">${NATURES.map((n) => `<option ${n.name === calc.nature ? 'selected' : ''}>${n.name}</option>`).join('')}</select></label>
      </div>
      <div class="tablewrap"><table class="calc"><thead><tr><th></th>${STAT_NAMES.map((s) => `<th>${s}</th>`).join('')}</tr></thead><tbody>
        ${G ? `<tr><th>Lettre</th>${calc.grades.map((g, i) => `<td><select data-grade="${i}" aria-label="Lettre ${STAT_NAMES[i]}">${G.map(([l, lo, hi]) => `<option value="${esc(l)}" ${l === g ? 'selected' : ''}>${esc(l)} (IV ${lo === hi ? lo : `${lo}–${hi}`})</option>`).join('')}</select></td>`).join('')}</tr>`
          : `<tr><th>IV</th>${calc.ivs.map((v, i) => `<td><input data-iv="${i}" type="number" min="0" max="31" value="${v}" aria-label="IV ${STAT_NAMES[i]}"></td>`).join('')}</tr>${evRow}`}
        <tr class="result"><th>Stat</th>${STAT_NAMES.map((_, i) => `<td id="r-${i}"></td>`).join('')}</tr>
        <tr class="muted"><th>N. 50</th>${STAT_NAMES.map((_, i) => `<td id="m50-${i}"></td>`).join('')}</tr>
        <tr class="muted"><th>N. 100</th>${STAT_NAMES.map((_, i) => `<td id="m100-${i}"></td>`).join('')}</tr>
      </tbody></table></div>
      ${G ? `<details class="advanced"><summary>Réglages avancés (EV)</summary><div class="tablewrap"><table class="calc"><thead><tr><th></th>${STAT_NAMES.map((s) => `<th>${s}</th>`).join('')}</tr></thead><tbody>${evRow}</tbody></table></div></details>` : ''}
      <p class="muted" id="ev-total"></p>
      ${G && !game.ivGrades.confirmed ? '<p class="muted">Ce jeu note les IV par lettre. L’échelle utilisée ici (IV de chaque lettre) n’est pas encore confirmée pour ce jeu.</p>' : ''}</section>
    <section class="panel" id="faiblesses"><h2>Faiblesses et résistances</h2>
      <dl class="weak">${WEAK.filter(([k]) => weak[k].length).map(([k, label]) => `<dt>${label}</dt><dd>${weak[k].map(typeBadge).join('')}</dd>`).join('')}</dl></section>
    <section class="panel" id="lieux"><h2>Où le trouver</h2>
      ${p.encounters.length ? `<ul class="enc">${p.encounters.map((e) => `<li><strong>${esc(e.loc)}</strong> <span class="muted">${esc(e.det)}</span>
        <span>${esc(e.rate)}${e.lv ? ` · ${esc(e.lv)}` : ''}</span>${e.story ? `<br><small class="muted">${esc(e.story)}</small>` : ''}</li>`).join('')}</ul>` : (p.special.length ? '' : NONE)}
      ${p.special.length ? `<details><summary>Rencontres spéciales (${p.special.length})</summary>${p.special.map((s) => `<div class="special"><strong>${esc(s.title)}</strong>
        <dl>${s.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>`).join('')}</details>` : ''}</section>
    <section class="panel" id="evolutions"><h2>Évolutions</h2>${p.evolutions.length ? edges(p.evolutions) : '<p class="muted">Aucune évolution indiquée.</p>'}
      ${p.transformations.length ? `<h3>Méga-Évolution / Gigamax</h3>${edges(p.transformations)}` : ''}</section>
    <section class="panel" id="attaques"><h2>Attaques</h2>${learn.length ? `
      <div class="tabs" role="tablist" aria-label="Façon d'apprendre">${learn.map(([k, rows]) => `<button role="tab" type="button" id="tab-${esc(k)}" aria-controls="moves" data-k="${esc(k)}">${METHODS[k]?.[0] ?? esc(k)} (${rows.length})</button>`).join('')}</div>
      <div id="moves" role="tabpanel" tabindex="0"></div>` : NONE}</section>`;

  // calculateur
  const read = (edited) => {
    const v = clampInputs({ level: el.querySelector('#c-level').value, ivs: [...el.querySelectorAll('[data-iv]')].map((i) => i.value), evs: [...el.querySelectorAll('[data-ev]')].map((i) => i.value) }, edited);
    Object.assign(calc, G ? { level: v.level, evs: v.evs } : v, { nature: el.querySelector('#c-nature').value });
    if (G) calc.grades = [...el.querySelectorAll('[data-grade]')].map((g) => g.value);
    return calc;
  };
  const update = (fix, edited) => {
    const c = read(edited);
    if (fix) { // remet dans les champs les valeurs ramenées dans les bornes
      el.querySelector('#c-level').value = c.level;
      el.querySelectorAll('[data-iv]').forEach((i, k) => { i.value = c.ivs[k]; });
      el.querySelectorAll('[data-ev]').forEach((i, k) => { i.value = c.evs[k]; });
    }
    const r = G ? calcRange(p.stats, c, p.num, G).map(([a, b]) => (a === b ? a : `${a}–${b}`)) : calcStats(p.stats, c, p.num);
    // pour chaque stat, une nature qui la baisse (min) ou l'augmente (max)
    const bound = (lv, iv, ev, key) => p.stats.map((_, i) => calcStats(p.stats, { level: lv, ivs: Array(6).fill(iv), evs: Array(6).fill(ev),
      nature: (NATURES.find((n) => n[key] === i) ?? NATURES[0]).name }, p.num)[i]);
    const lo = (lv) => bound(lv, 0, 0, 'down');
    const hi = (lv) => bound(lv, 31, 252, 'up');
    for (let i = 0; i < 6; i++) {
      el.querySelector(`#r-${i}`).textContent = r[i];
      el.querySelector(`#m50-${i}`).textContent = `${lo(50)[i]}–${hi(50)[i]}`;
      el.querySelector(`#m100-${i}`).textContent = `${lo(100)[i]}–${hi(100)[i]}`;
    }
    el.querySelector('#ev-total').textContent = `Total EV : ${c.evs.reduce((a, b) => a + b, 0)} / 510. Lignes N. 50 et N. 100 : minimum (IV 0, EV 0, nature défavorable) – maximum (IV 31, EV 252, nature favorable).`;
  };
  el.querySelectorAll('.calc-in input, .calc-in select, .calc input, .calc select').forEach((i) => { i.oninput = () => update(false); i.onchange = () => update(true, i.dataset.ev != null ? Number(i.dataset.ev) : null); });
  update(false);

  const sh = el.querySelector('#shiny');
  if (sh) sh.onclick = () => {
    const on = sh.getAttribute('aria-pressed') !== 'true';
    sh.setAttribute('aria-pressed', on);
    el.querySelector('#sprite').src = on ? p.shiny : p.sprite;
  };

  const show = (k) => {
    const col = METHODS[k]?.[1];
    el.querySelectorAll('.tabs button').forEach((b) => { const on = b.dataset.k === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    el.querySelector('#moves').setAttribute('aria-labelledby', `tab-${k}`);
    el.querySelector('#moves').innerHTML = `<div class="tablewrap"><table><thead><tr>${col ? `<th>${col}</th>` : ''}
      <th>Attaque</th><th>Type</th><th>Catégorie</th><th>Puiss.</th><th>Préc.</th><th>PP</th></tr></thead><tbody>
      ${p.learnset[k].map(([id, at]) => { const m = data.moves[id] ?? {}; return `<tr>${col ? `<td>${esc(at)}</td>` : ''}
        <td><a href="${href(game.id, 'move', id)}">${esc(m.n ?? id)}</a></td><td>${m.t ? typeBadge(m.t) : ''}</td><td>${esc(m.c)}</td><td>${esc(m.p)}</td><td>${esc(m.a)}</td><td>${esc(m.pp)}</td></tr>`; }).join('')}
      </tbody></table></div>`;
  };
  const tabs = [...el.querySelectorAll('.tabs button')];
  tabs.forEach((b, n) => {
    b.onclick = () => show(b.dataset.k);
    // onglets au clavier : flèches gauche/droite, Début, Fin
    b.onkeydown = (e) => {
      const to = { ArrowRight: n + 1, ArrowLeft: n - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to == null) return;
      e.preventDefault();
      const t = tabs[(to + tabs.length) % tabs.length];
      show(t.dataset.k); t.focus();
    };
  });
  // sommaire : défile sans changer l'adresse (le # sert au routage)
  el.querySelectorAll('[data-jump]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); const t = el.querySelector(`#${a.dataset.jump}`); t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); t.querySelector('h2')?.setAttribute('tabindex', '-1'); t.querySelector('h2')?.focus({ preventScroll: true }); }; });
  if (learn.length) show(learn[0][0]);
  window.scrollTo(0, 0);
}
