# Pokédex FR multi-jeux : première version, Pokémon Boundless Black 2

Date : 2026-12-16 · Repo : `SiLaX49/pokedex` (privé)

## Intention

Un Pokédex en français, « ultra complet », à consulter en pleine partie. On choisit le jeu, et tout ce qui
est affiché correspond à ce jeu : la liste des Pokémon, les lieux de capture, les attaques, les niveaux
d'évolution, les stats et ce que le jeu modifie. À terme, le site couvrira les jeux officiels et des fangames,
pour lesquels l'utilisateur fournira les sites sources. **Cette version couvre un seul jeu : le fangame
Pokémon Boundless Black 2 (BB2)**, mais le site est construit pour en recevoir d'autres.

Les sites de fangames sont en anglais : l'intérêt du projet est d'avoir **tout** en français.

## Objectifs

1. **Dex BB2 complet** : 1 025 espèces / 1 317 formes (Méga, Gigamax, formes régionales, costumes…),
   source https://pokemonboundlessblack2.com/wiki/pokedex/.
2. **Tout en français, sans exception visible.** Noms des Pokémon, attaques, talents, objets, types et lieux
   (officiels), conditions d'évolution, textes libres du wiki (où trouver un objet, conditions de rencontre,
   champions, talents et objets inventés par le jeu).
3. **Sélecteur de jeu** dans l'en-tête. Il ne contient que BB2 pour l'instant, mais le jeu choisi fait partie
   de l'adresse et ajouter un jeu ne demande pas de réécrire le site.
4. **Fiche Pokémon** : sprite normal et chromatique, types, taille et poids, stats de base, stats calculées
   selon le niveau, talents (dont caché) avec leur description, faiblesses et résistances, où le trouver,
   chaîne d'évolution avec conditions et niveaux, Méga/Gigamax avec l'objet et où le trouver, attaques par
   méthode (niveau, CT/CS, œuf, tuteur, rappel).
5. **« Modifié dans ce jeu »** : les écarts entre le jeu et les données officielles les plus récentes
   (stats de base, types, talents, puissance/précision/PP/type/catégorie des attaques) sont signalés sur la
   fiche, avec la valeur d'origine. Constat sur les 151 premiers Pokémon de BB2 : aucune stat de base ni
   puissance d'attaque modifiée. La détection se fait donc automatiquement et n'affiche rien quand rien
   ne change. Les formes inventées par BB2 (Méga-Raichu, Gigamax déclenchés par un objet « G »…) sont
   marquées « propre à ce jeu ».
6. **Pages Attaques et Talents** du jeu : liste filtrable. Chaque attaque ou talent mène à sa description
   en français et à la liste des Pokémon qui l'apprennent ou l'ont.

## Hors périmètre (pour cette version)

- Les autres jeux, officiels ou fangames. L'architecture doit les permettre, pas plus.
- Les dresseurs, la liste complète des objets, les guides, la Warp Ride en détail, l'outil de recherche de
  rencontres du wiki.
- Composer une équipe, comparer deux Pokémon, les comptes utilisateur, le mode hors ligne.

## Ce qui ferait échouer le projet même si « ça marche »

- Du texte anglais qui reste visible sans qu'on le sache. Tout texte non traduit doit faire échouer la
  construction du site.
- Des noms traduits « à la main » qui diffèrent des noms officiels français (par exemple « Bulbasaur »
  traduit en « Bulbe-saure ») : les noms officiels priment toujours.
- Un site lent ou lourd à consulter sur téléphone en pleine partie.
- Surcharger le site source : les requêtes sont espacées et mises en cache.

## Contraintes

- **Site statique** (HTML/CSS/JS) sans serveur, hébergeable sur GitHub Pages.
- **Repo privé** : GitHub Pages sur un repo privé demande GitHub Pro. *Décision ouverte, voir la fin.*
- Les données du wiki BB2 sont récupérées sur ses pages HTML (aucune API). Il publie un index JSON du dex
  (`/wiki-index/pokedex-<hash>.json`), qui sert à lister les formes. Le détail se trouve sur la page de
  chaque forme.
- Sur le wiki, les identifiants d'attaques (`#move-33`) et de talents (`#ability-65`) sont les numéros
  officiels. Le numéro national est celui de l'espèce. La traduction officielle se fait donc par
  identifiant, via les tables CSV de PokéAPI (langue 5 = français).
- Site de fan non officiel : on cite la source (wiki BB2) et PokéAPI en pied de page.

## Approches envisagées

| | Approche | Pour | Contre |
|---|---|---|---|
| **A, retenue** | **Récupération + traduction au moment de la construction**, puis un JSON par jeu servi au site statique | Rapide à l'usage, aucune dépendance au site source quand on consulte, traductions relisibles et corrigeables dans le repo | Il faut relancer les scripts si le wiki change |
| B | Le site interroge le wiki et PokéAPI en direct depuis le navigateur | Toujours à jour | Lent, dépend de deux services tiers à chaque visite, impossible de traduire les textes libres proprement |
| C | Un framework (Astro, Next…) avec une page HTML générée par Pokémon | Bon référencement, pages légères | Plus de complexité et de dépendances pour un site privé où le référencement ne compte pas |

**A est retenue** (choix de Claude, l'utilisateur lui a laissé la technique) : la maquette l'a validée, c'est la
plus simple et la traduction est contrôlée.

## Conception

### Chaîne de données (scripts Node, `scripts/`)

1. **`scrape-bb2.mjs`** : lit l'index du dex, puis chaque page de forme (≈ 1 317 pages, 300 ms entre deux
   requêtes, cache disque `.cache/`, donc une relance ne re-télécharge rien). Il extrait toutes les
   sections de la fiche, plus la page `/wiki/moves/` (type, catégorie, puissance, précision, PP de chaque
   attaque) et `/wiki/abilities/` (description anglaise des talents, utile pour les talents inventés). Il
   déplie aussi les blocs « Reveal… » (rencontres secrètes, conditions de scénario) : les infos qu'ils
   contiennent sont gardées.
   Sortie : `.cache/bb2-raw.json`, en anglais et fidèle au wiki.
2. **`build-bb2.mjs`** : traduit, compare aux données officielles et écrit `site/data/bb2.json`, puis
   copie les images dans `site/img/bb2/`.
   - Noms officiels par identifiant (PokéAPI) : espèces, attaques, talents, types. Objets et lieux par
     nom anglais. Descriptions françaises des talents et attaques : version Noir 2/Blanc 2 en priorité,
     sinon la plus récente. *Choix de Claude :* pour les **noms**, ce sont les noms français officiels les plus
     récents (ceux de PokéAPI), même si certains ont changé depuis Noir 2/Blanc 2. Revenir aux anciens noms
     ne toucherait que les données.
   - Noms de formes par règles (« Méga-X », « X Gigamax », « X d'Alola », « X de Galar/Hisui/Paldea »…).
   - **Textes libres → dictionnaire `data/i18n/bb2.fr.json`** (clé = texte anglais exact, valeur = français),
     enregistré dans le repo. Claude le remplit lui-même lors de l'implémentation : noms français officiels
     des personnages (Skyla → Carolina, Clay → Bardane, Elesa → Inezia…), des lieux et des objets, et
     traduction soignée des phrases. Les objets et talents inventés reçoivent un nom français construit
     sur le modèle officiel (Charizardite G → Dracaufite G).
   - **Contrôle de complétude** : la construction échoue si un texte n'a ni traduction officielle ni
     entrée dans le dictionnaire. Elle produit alors `.cache/bb2-missing.json` (les textes manquants), à
     traduire avant de relancer. Traduire tous les textes libres des 1 317 pages est une **tâche à part
     entière**, de taille importante, à faire par lots à partir de ce fichier.
   - **Écarts avec l'officiel** : stats de base, types, talents et données d'attaques comparés aux CSV de
     PokéAPI (`pokemon_stats`, `pokemon_types`, `pokemon_abilities`, `moves`) pour la même forme. Les
     différences sont enregistrées sur la forme ou l'attaque. Les formes absentes de PokéAPI sont
     marquées « propre au jeu ».
3. **`site/data/games.json`** : liste des jeux disponibles (`id`, nom affiché, fichier de données, source).
   Ajouter un jeu = ajouter ses scripts, son JSON et une ligne ici.

Un fichier par jeu (~1 317 formes plus leurs listes d'attaques) ; il doit rester ≲ 3 Mo compressé. S'il dépasse, le
constructeur peut le découper (liste légère plus détail par forme). *Choix laissé au constructeur.*

### Site (`site/`, JS sans framework, comme la maquette)

- **Adresses** : `#/bb2` (liste), `#/bb2/p/<forme>` (fiche), `#/bb2/attaques`, `#/bb2/attaques/<id>`,
  `#/bb2/talents`, `#/bb2/talents/<id>`. Le dernier jeu choisi est mémorisé (localStorage).
- **En-tête** : nom du site, sélecteur de jeu, onglets Pokédex · Attaques · Talents.
- **Liste** : recherche (nom FR ou EN, numéro, talent), filtre type, case « afficher les formes », tri
  (numéro, nom, stats, total).
- **Fiche**, de haut en bas :
  ```
  ← Retour   #0006 · Charizard
  [sprite ⇄ chromatique]  Dracaufeu   Feu Vol   1,7 m · 90,5 kg   [Modifié dans ce jeu : …]
  Stats de base (barres)          | Talents (caché marqué) + description
  Stats au niveau : [N. 50 ▾] [Nature ▾] IV [31] EV [0..252]  → PV 153 · Atq 104 …  (min/max N.50 et N.100)
  Faiblesses / résistances / immunités (×4 ×2 ×½ ×¼ ×0)
  Où le trouver (lieu, méthode, saison, avant/après la Ligue, taux, niveaux ; rencontres spéciales)
  Évolutions : Salamèche → N. 16 → Reptincel → N. 36 → Dracaufeu
  Méga / Gigamax : objet, où le trouver
  Attaques : onglets Niveau · CT/CS · Œuf · Tuteur · Rappel ; colonnes N./CT, Attaque (lien), Type, Cat., Puiss., Préc., PP
  ```
- **Calcul des stats** (formule des générations 3 et suivantes) : PV = ⌊(2B + IV + ⌊EV/4⌋) × N / 100⌋ + N + 10 ;
  autres = ⌊(⌊(2B + IV + ⌊EV/4⌋) × N / 100⌋ + 5) × nature⌋ (nature : ×1,1 / ×0,9 / ×1). Valeurs par défaut :
  N. 50, nature neutre, IV 31, EV 0. Exception : Munja, dont les PV valent 1.
- **Table des types** : celle de la génération 6 et suivantes (Fée comprise, BB2 ayant le type Fée).
- Accessible au clavier, lisible sur téléphone.
- Tout texte venant des données passe par un échappement HTML (les données viennent d'un site tiers).

### Tests

- `node --test` : formule des stats (valeurs connues, Munja compris), table des types, règles de noms de
  formes, analyse d'une page de fixture (`tests/fixtures/bulbasaur.html`, plus une forme avec rencontres
  secrètes) et contrôle de complétude des traductions.
- Vérification manuelle dans le navigateur : liste, recherche, une fiche avec Méga et Gigamax, une forme
  régionale, la page d'une attaque.

## Laissé au constructeur

Le découpage des fichiers JS et CSS, le style visuel (dans l'esprit de la maquette), un éventuel
découpage du JSON, le format exact des données, l'ordre de travail.

## Questions ouvertes

- **Hébergement** (voir Contraintes) : repo privé + GitHub Pro, repo public, ou hébergeur gratuit
  depuis le repo privé. N'empêche pas de construire : le site tourne en local en attendant.
