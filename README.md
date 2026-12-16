# Pokédex FR

Pokédex statique, entièrement en français, pour les jeux Pokémon officiels et les fangames.
Premier jeu disponible : **Pokémon Boundless Black 2** (1 317 formes, 754 attaques).

Pour chaque jeu : la liste des Pokémon, les lieux de capture, les évolutions (niveau, objet, condition),
les Méga-Évolutions et Gigamax, les attaques apprises, un calculateur de stats selon le niveau, la nature, les IV et les EV,
les faiblesses, et les écarts avec les jeux officiels (stats, types, talents, attaques modifiés).

## Installer

```sh
npm install
```

## Mettre à jour les données

```sh
npm run scrape   # récupère le wiki du jeu (mis en cache dans .cache/, une relance ne retélécharge rien)
npm run build    # traduit et écrit site/data/bb2.json + les images dans site/img/bb2/
```

La construction **échoue** tant qu'un texte n'est pas traduit. La liste est dans `.cache/bb2-missing.json` :
ajoutez chaque texte anglais avec sa traduction dans `data/i18n/bb2.fr.json`, puis relancez `npm run build`.

- Les noms officiels (Pokémon, attaques, talents, objets, lieux) viennent de PokéAPI et passent en premier.
- Pour corriger un nom officiel, ajoutez une entrée précédée de `!` (par exemple `"!Sprout Tower": "Tour Chétiflor"`).
- `npm run build -- --offline` construit sans télécharger les images (utile derrière un pare-feu qui bloque le wiki).

## Tester

```sh
npm test
```

## Lancer le site en local

```sh
npx serve site
```

Puis ouvrir l'adresse affichée. Le site est 100 % statique : le dossier `site/` peut être publié tel quel (GitHub Pages ou autre).

## Sources

- Données du jeu : [wiki Pokémon Boundless Black 2](https://pokemonboundlessblack2.com/wiki/).
- Noms et descriptions officiels en français : [PokéAPI](https://pokeapi.co/).

Site de fan non officiel. Pokémon et tous les noms associés appartiennent à Nintendo, Game Freak et The Pokémon Company.
