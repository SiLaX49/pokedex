// Traduction des textes structurés du wiki BB2. ctx = { t, items, moves, types, locations } (fonctions anglais → français officiel).

const item = (en, ctx) => {
  const g = en.match(/^(.*) G$/); // pierres Gigamax propres au jeu : « Venusaurite G »
  return g ? `${ctx.t(g[1], ctx.items(g[1]), 'objet')} G` : ctx.t(en, ctx.items(en), 'objet');
};

export function condition(en, ctx) {
  return en.split(', ').map((s) => {
    let m;
    if ((m = s.match(/^Lv (\d+)$/))) return `N. ${m[1]}`;
    if ((m = s.match(/^Atk ([<>=]) Def$/))) return `Atq ${m[1]} Déf`;
    const lead = (lv, verb) => (lv ? `Niveau supérieur en ${verb}` : `en ${verb}`);
    if ((m = s.match(/^(Level up )?holding (.+)$/i))) return `${lead(m[1], 'tenant')} ${item(m[2], ctx)}`;
    if ((m = s.match(/^(Level up )?knowing an? (\w+)-type move$/i))) return `${lead(m[1], 'connaissant')} une attaque de type ${ctx.t(m[2], ctx.types(m[2]), 'type')}`;
    if ((m = s.match(/^(Level up )?knowing (.+)$/i))) return `${lead(m[1], 'connaissant')} ${ctx.t(m[2], ctx.moves(m[2]), 'attaque')}`;
    if (s === 'night') return 'la nuit';
    if (s === 'day') return 'le jour';
    if (s === 'High friendship') return 'Amitié élevée';
    if (s === 'Trade or Linking Cord') return `Échange ou ${item('Linking Cord', ctx)}`;
    if (ctx.items(s)) return item(s, ctx);
    return ctx.t(s, undefined, `évolution : ${en}`);
  }).join(', ');
}

// étage à l'anglaise → français, même numéro que dans le jeu : « 1F » 1er étage, « 3F » 3e étage, « B2F » sous-sol 2
export const floorFr = (f) => { const [, b, n] = f.match(/^(B?)(\d+)F$/); return b ? `sous-sol ${n}` : n === '1' ? '1er étage' : `${n}e étage`; };

export function place(en, ctx) {
  const [base, suffix] = en.split(/: (.+)/);
  const johto = / \(Johto\)$/.test(base) ? ' (Johto)' : '';
  let b = base.replace(/ \(Johto\)$/, '');
  const floor = b.match(/ (B?\d+F)$/)?.[1];
  if (floor && !ctx.locations(b)) b = b.slice(0, -floor.length - 1);
  const official = ctx.locations(b) ?? (/^Route \d+$/.test(b) ? b : undefined);
  const fr = ctx.t(b, official, `lieu : ${en}`) + (floor && b !== base.replace(/ \(Johto\)$/, '') ? `, ${floorFr(floor)}` : '') + johto;
  return suffix ? `${fr} : ${segments(suffix, ctx)}` : fr;
}

// Texte libre découpé en morceaux (« · » et « — ») : chaque morceau est traduit séparément.
export function segments(en, ctx) {
  if (en == null || en === '') return en;
  return en.split(' · ').map((part) => part.split(' — ').map((s) => {
    let m;
    if ((m = s.match(/^Lv\.? ([\d–-]+)$/))) return `N. ${m[1]}`;
    if (/^\d+%$/.test(s)) return s;
    if (/^B?\d+F$/.test(s)) return floorFr(s);
    if ((m = s.match(/^(\d+) badges?$/))) return s;
    return ctx.t(s, official(s, ctx), en);
  }).join(' — ')).join(' · ');
}

// nom officiel d'un lieu ou d'un objet cité tel quel (étage final traduit : « Grotte Électrolithe, sous-sol 2 »)
function official(text, ctx) {
  const dot = text.endsWith('.') ? '.' : ''; // la recherche ignore la ponctuation : on remet le point final
  const s = dot ? text.slice(0, -1) : text;
  const floor = s.match(/^(.+) (B?\d+F)$/);
  const fr = ctx.locations(s) ?? ctx.items(s) ?? (floor && ctx.locations(floor[1]) ? `${ctx.locations(floor[1])}, ${floorFr(floor[2])}` : undefined);
  return fr && fr + dot;
}

// précision d'une ligne de liste d'attaques : « 16 », « On evolution », « TM06 », « PWT, Blackthorn City », « Bulbasaur · Lv. 27 »
export function learnAt(method, at, ctx) {
  if (at == null || /^\d+$/.test(at)) return at;
  if (method === 'tm') return at.replace(/^TM/, 'CT').replace(/^HM/, 'CS');
  if (method === 'tutor') return at.split(', ').map((s) => place(s, ctx)).join(', ');
  const relearn = at.match(/^(.+) · Lv\. (\d+)$/);
  if (relearn) return `${ctx.species(relearn[1]) ?? ctx.forms?.(relearn[1]) ?? ctx.t(relearn[1])} · N. ${relearn[2]}`;
  return ctx.t(at, undefined, `attaque (${method})`);
}
