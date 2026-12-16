// Traducteur : dictionnaire d'abord (il peut corriger un nom officiel), puis nom officiel, sinon texte manquant.
export function createTranslator(dict) {
  const missing = new Map();
  const t = (en, official, context = '') => {
    if (en == null || en === '') return en;
    if (Object.hasOwn(dict, en)) return dict[en];
    if (official) return official;
    if (!missing.has(en)) missing.set(en, context);
    return en;
  };
  return { t, missing };
}
