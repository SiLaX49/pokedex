import { norm } from './util.js';

const STAT_INDEX = { hp: 0, atk: 1, def: 2, spa: 3, spd: 4, spe: 5 };

export function filterForms(forms, { q: raw = '', type = '', showForms = false, sort = 'num', order = 'asc' } = {}, abilities = {}) {
  const q = raw.trim().replace(/^#/, ''); // « #25 » comme affiché sur les cartes
  const nq = norm(q), isNum = /^\d+$/.test(q);
  const rows = forms.filter((p) => {
    if (!showForms && p.form) return false;
    if (type && !p.types.includes(type)) return false;
    if (!nq) return true;
    if (isNum) return p.num === Number(q);
    return [p.name, p.en, ...p.abilities.flatMap((a) => [abilities[a.id]?.n, abilities[a.id]?.en])].some((s) => s && norm(s).includes(nq));
  });
  const key = sort === 'name' ? null : sort === 'total' ? (p) => p.total : sort in STAT_INDEX ? (p) => p.stats[STAT_INDEX[sort]] : (p) => p.num;
  rows.sort(key ? (a, b) => key(a) - key(b) : (a, b) => a.name.localeCompare(b.name, 'fr'));
  return order === 'desc' ? rows.reverse() : rows;
}
