const RACE = { Combat: 'Combative', Blaze: 'Flamboyante', Aqua: 'Aquatique' };
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Nom français d'une forme à partir de son nom anglais sur le wiki.
export function formName(enName, speciesFr, speciesEn, t) {
  let m;
  if ((m = enName.match(/^Mega .+?( [XY])?$/))) return `Méga-${speciesFr}${m[1] ?? ''}`;
  if (/^Gigantamax /.test(enName)) return `${speciesFr} Gigamax`;
  if (/^Alolan /.test(enName)) return `${speciesFr} d'Alola`;
  if (/^Galarian /.test(enName)) return `${speciesFr} de Galar`;
  if (/^Hisuian /.test(enName)) return `${speciesFr} de Hisui`;
  if ((m = enName.match(/^Paldean .*\((\w+) Breed\)$/))) return `${speciesFr} de Paldea (race ${RACE[m[1]]})`;
  if (/^Paldean /.test(enName)) return `${speciesFr} de Paldea`;
  if (/^Primal /.test(enName)) return `Primo-${speciesFr}`;
  if (enName.toLowerCase() === speciesEn.toLowerCase()) return speciesFr;
  const rest = enName.replace(new RegExp(escapeRe(speciesEn), 'i'), '').replace(/\s+/g, ' ').trim();
  return rest ? `${speciesFr} (${t(rest, undefined, enName)})` : speciesFr;
}

// Identifiant PokéAPI de la forme (ex. venusaur-gmax), ou null si inconnu.
export function pokeapiIdentifier(enName, speciesIdentifier, isDefault = false) {
  let m;
  if ((m = enName.match(/^Mega .+?(?: ([XY]))?$/))) return `${speciesIdentifier}-mega${m[1] ? '-' + m[1].toLowerCase() : ''}`;
  if (/^Gigantamax /.test(enName)) return `${speciesIdentifier}-gmax`;
  if (/^Alolan /.test(enName)) return `${speciesIdentifier}-alola`;
  if (/^Galarian /.test(enName)) return `${speciesIdentifier}-galar`;
  if (/^Hisuian /.test(enName)) return `${speciesIdentifier}-hisui`;
  if ((m = enName.match(/^Paldean .*\((\w+) Breed\)$/))) return `${speciesIdentifier}-paldea-${m[1].toLowerCase()}-breed`;
  if (/^Paldean /.test(enName)) return `${speciesIdentifier}-paldea`;
  if (/^Primal /.test(enName)) return `${speciesIdentifier}-primal`;
  return isDefault ? speciesIdentifier : null;
}
