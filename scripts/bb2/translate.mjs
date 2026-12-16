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

export function place(en, ctx) {
  const [base, suffix] = en.split(/: (.+)/);
  const johto = / \(Johto\)$/.test(base) ? ' (Johto)' : '';
  let b = base.replace(/ \(Johto\)$/, '');
  const floor = b.match(/ (B?\d+F)$/)?.[1];
  if (floor && !ctx.locations(b)) b = b.slice(0, -floor.length - 1);
  const official = ctx.locations(b) ?? (/^Route \d+$/.test(b) ? b : undefined);
  const fr = ctx.t(b, official, `lieu : ${en}`) + (floor && b !== base.replace(/ \(Johto\)$/, '') ? ` ${floor}` : '') + johto;
  return suffix ? `${fr} : ${segments(suffix, ctx)}` : fr;
}

// Texte libre découpé en morceaux (« · » et « — ») : chaque morceau est traduit séparément.
export function segments(en, ctx) {
  if (en == null || en === '') return en;
  return en.split(' · ').map((part) => part.split(' — ').map((s) => {
    let m;
    if ((m = s.match(/^Lv\.? ([\d–-]+)$/))) return `N. ${m[1]}`;
    if (/^\d+%$/.test(s) || /^B?\d+F$/.test(s)) return s;
    if ((m = s.match(/^(\d+) badges?$/))) return s;
    return ctx.t(s, official(s, ctx), en);
  }).join(' — ')).join(' · ');
}

// nom officiel d'un lieu ou d'un objet cité tel quel (étage final conservé : « Grotte Électrolithe B2F »)
function official(text, ctx) {
  const dot = text.endsWith('.') ? '.' : ''; // la recherche ignore la ponctuation : on remet le point final
  const s = dot ? text.slice(0, -1) : text;
  const floor = s.match(/^(.+) (B?\d+F)$/);
  const fr = ctx.locations(s) ?? ctx.items(s) ?? (floor && ctx.locations(floor[1]) ? `${ctx.locations(floor[1])} ${floor[2]}` : undefined);
  return fr && fr + dot;
}
