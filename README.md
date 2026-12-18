# Impulzia — V24

Version de travail issue de V22, avec une section Réalisations étendue. L’archive V22 originale n’a pas été modifiée.

## Pages ajoutées
- `realisations/index.html` — portfolio
- `realisations/ecole-maternelle-lila.html` — étude de cas création de site vitrine
- `realisations/le-rubiks-cube.html` — étude de cas refonte et rebranding

Les captures issues du ZIP fourni ont été optimisées en WebP et rangées dans `assets/realisations/`. Les textes ne revendiquent aucun résultat chiffré. Les éléments du rebranding qui n’étaient pas explicitement confirmés ne sont pas détaillés.

## Prévisualisation
Lancer `npx serve` depuis ce dossier, puis ouvrir l'adresse indiquée. Les liens sont absolus et sans extension : ouvrir directement les fichiers, ou utiliser `python -m http.server`, ne permet pas de naviguer entre les pages.

## URL et référencement

- URL publiques sans extension (comportement de Cloudflare Pages, qui redirige `page.html` vers `page` en 308) : `/`, `/realisations/`, `/realisations/tizipedia`, `/mentions-legales`.
- Liens internes, `canonical`, `og:url`, données structurées et `sitemap.xml` utilisent toujours cette forme finale, jamais `.html`.
- `404.html` est servie avec un statut 404 pour toute adresse inconnue. La supprimer ferait réapparaître l'accueil en 200.
- Toute nouvelle page indexable est à ajouter à `sitemap.xml`.


## Filtres des réalisations

- Chaque projet de `realisations/index.html` porte un attribut `data-sector` : `sante`, `artisans`, `entreprises` ou `education`. Les filtres, leurs compteurs et la numérotation des projets affichés (01, 02…) en sont déduits par `js/realisations.js`.
- Seuls les projets livrés et validés figurent sur la page. Une catégorie sans projet est conservée : compteur à 0 et message « Aucune réalisation dans cette catégorie pour le moment. »
- `realisations.css` et `realisations.js` sont appelés avec `?v=AAAAMMJJ` sur cette page : changer la date à chaque modification, car le navigateur garde ces fichiers 4 h en cache.

## Fiches retirées temporairement

Cloudflare Pages publie tout le dépôt, sauf le dossier `functions/`. Une fiche retirée y est donc archivée, avec ses images, dans `functions/_archives/`.

- **Locappart** (projet non livré) : `/realisations/locappart` et ses images répondent 410 via `functions/realisations/locappart.js` et `functions/assets/`.
- **Remise en ligne après livraison**, depuis la racine du dépôt :
  1. `git mv functions/_archives/locappart/realisations/locappart.html realisations/`
  2. `git mv functions/_archives/locappart/assets/realisations/locappart assets/realisations/`
  3. `git rm -r functions/realisations functions/assets`
  4. Remettre l'URL dans `sitemap.xml`, puis la carte et l'entrée des données structurées dans `realisations/index.html` (dernière version : `git show efd0c6d:realisations/index.html`).

## Header et footer communs

Le header et le footer de la page d’accueil sont les références officielles du site. Ils sont conservés comme sources uniques dans `components/header.html` et `components/footer.html`. Pour les modifier, édite uniquement ces deux fichiers puis exécute `python sync-layout.py` depuis le dossier `impulzia` : le script synchronise toutes les pages HTML (liens internes absolus). Pour toute nouvelle page HTML, lance ce script après sa création afin qu’elle récupère exactement le même header et footer.


## Pages légales (version de travail)
- `mentions-legales.html`
- `politique-confidentialite.html`

Les deux pages sont liées depuis le pied de page. Certaines informations juridiques et pratiques de traitement restent à confirmer avant publication définitive, notamment l'identité juridique du responsable, les formalités applicables, la conservation des données et les éventuels transferts internationaux via les prestataires.


## CTA commun du portfolio

Le CTA final (« Et si le prochain projet était le vôtre ? ») et son réseau neuronal animé sont identiques sur toutes les pages du portfolio. Source unique : `components/portfolio-cta.html`, styles : `css/portfolio-cta.css`, animation : `initArticulatedNeuralNetwork()` dans `js/main.js`.

Dans une page, placer `<section class="portfolio-cta-shared"></section>` à l'emplacement voulu, charger `css/portfolio-cta.css`, puis lancer :

- `python sync-layout.py --cta` : synchronise uniquement le CTA (header et footer non modifiés) ;
- `python sync-layout.py` : synchronise header, footer et CTA.

Attention : le header de la page d'accueil et des pages légales diffère actuellement de `components/header.html` ; la synchronisation complète modifierait ces pages.

## Modèle d'étude de cas

Modèle prêt à copier : `components/etude-de-cas-modele.html` (header et footer inclus, repères `[[...]]` à remplacer). Structure : Hero textuel · Aperçu desktop + mobile · Le projet (avec lien vers le site publié) · Notre intervention (4 points) · CTA commun. Exemples : `realisations/tizipedia.html`, `realisations/ecole-maternelle-lila.html`. Styles : `css/etude-de-cas.css`.

Aperçu des sites (catalogue et fiches) : composant `.device-pair` de `css/realisations.css`, une capture desktop et une capture mobile réelles, sans fond décoratif. Captures attendues dans `assets/realisations/<projet>/` : desktop 1600×1000 (+ 900 px), mobile 780×1688 (+ 360 px), en WebP.

Ordre du catalogue : du projet le plus récent au plus ancien. En cas d'ajout, mettre à jour la numérotation, le badge « Nouvelle réalisation » et la liste JSON-LD de `realisations/index.html`.

Après création d'une fiche : `python sync-layout.py --cta`. L'emplacement du CTA (`<section class="portfolio-cta-shared">`) doit commencer sa ligne.
