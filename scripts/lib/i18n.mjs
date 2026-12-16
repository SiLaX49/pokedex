// Traducteur : le nom officiel d'abord, puis le dictionnaire, sinon texte manquant (collecté).
// Une entrée « !<texte> » du dictionnaire force la traduction même quand un nom officiel existe (correction).
export function createTranslator(dict) {
  const missing = new Map();
  const t = (en, official, context = '') => {
    if (en == null || en === '') return en;
    if (Object.hasOwn(dict, `!${en}`)) return dict[`!${en}`];
    if (official) return official;
    if (Object.hasOwn(dict, en)) return dict[en];
    if (!missing.has(en)) missing.set(en, context);
    return en;
  };
  return { t, missing };
}
