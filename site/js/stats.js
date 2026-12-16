// Indices de stats : 0 PV, 1 Atq, 2 Déf, 3 Atq. Spé., 4 Déf. Spé., 5 Vit.
export const STAT_NAMES = ['PV', 'Attaque', 'Défense', 'Atq. Spé.', 'Déf. Spé.', 'Vitesse'];
const N = (name, up = null, down = null) => ({ name, up, down });
export const NATURES = [
  N('Hardi'), N('Solo', 1, 2), N('Brave', 1, 5), N('Rigide', 1, 3), N('Mauvais', 1, 4),
  N('Assuré', 2, 1), N('Docile'), N('Relax', 2, 5), N('Malin', 2, 3), N('Lâche', 2, 4),
  N('Timide', 5, 1), N('Pressé', 5, 2), N('Sérieux'), N('Jovial', 5, 3), N('Naïf', 5, 4),
  N('Modeste', 3, 1), N('Doux', 3, 2), N('Discret', 3, 5), N('Pudique'), N('Foufou', 3, 4),
  N('Calme', 4, 1), N('Gentil', 4, 2), N('Malpoli', 4, 5), N('Prudent', 4, 3), N('Bizarre'),
];
export const DEFAULTS = { level: 50, nature: 'Hardi', iv: 31, ev: 0 };
const SHEDINJA = 292;

const clamp = (v, min, max, def) => {
  const n = Math.trunc(Number(v));
  return v === '' || v == null || Number.isNaN(n) ? def : Math.min(max, Math.max(min, n));
};

// edited : indice du champ EV qui vient d'être modifié, rogné en premier si le total dépasse 510
export function clampInputs({ level, ivs, evs }, edited = null) {
  const out = { level: clamp(level, 1, 100, DEFAULTS.level), ivs: ivs.map((v) => clamp(v, 0, 31, DEFAULTS.iv)), evs: evs.map((v) => clamp(v, 0, 252, DEFAULTS.ev)) };
  let excess = out.evs.reduce((a, b) => a + b, 0) - 510;
  const order = [5, 4, 3, 2, 1, 0].filter((i) => i !== edited);
  if (edited != null) order.unshift(edited);
  for (const i of order) { if (excess <= 0) break; const cut = Math.min(out.evs[i], excess); out.evs[i] -= cut; excess -= cut; }
  return out;
}

// Formule des générations 3 et suivantes
export function calcStats(base, { level, nature, ivs, evs }, num) {
  const nat = NATURES.find((n) => n.name === nature) ?? NATURES[0];
  return base.map((b, i) => {
    const core = Math.floor(((2 * b + ivs[i] + Math.floor(evs[i] / 4)) * level) / 100);
    if (i === 0) return num === SHEDINJA ? 1 : core + level + 10;
    const mult = nat.up === nat.down ? 1 : i === nat.up ? 1.1 : i === nat.down ? 0.9 : 1;
    return Math.floor((core + 5) * mult);
  });
}

// Jeux qui notent les IV par lettre (échelle [lettre, IV mini, IV maxi]) : une lettre couvre plusieurs IV, d'où une fourchette
const range = (scale, letter) => scale.find(([l]) => l === letter) ?? scale[0];
export const gradeOf = (scale, iv) => scale.find(([, lo, hi]) => iv >= lo && iv <= hi)?.[0] ?? scale[0][0];
export function calcRange(base, { level, nature, grades, evs }, num, scale) {
  const at = (k) => calcStats(base, { level, nature, evs, ivs: grades.map((g) => range(scale, g)[k]) }, num);
  const lo = at(1), hi = at(2);
  return lo.map((v, i) => [v, hi[i]]);
}
