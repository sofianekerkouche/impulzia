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

## Fiches retirées temporairement

Cloudflare Pages publie tout le dépôt, sauf le dossier `functions/`. Une fiche retirée y est donc archivée, avec ses images, dans `functions/_archives/`.

- **Locappart** (projet non livré) : `/realisations/locappart` et ses images répondent 410 via `functions/realisations/locappart.js` et `functions/assets/`.
- **Remise en ligne après livraison**, depuis la racine du dépôt :
  1. `git mv functions/_archives/locappart/realisations/locappart.html realisations/`
  2. `git mv functions/_archives/locappart/assets/realisations/locappart assets/realisations/`
  3. `git rm -r functions/realisations functions/assets`
  4. Remettre l'URL dans `sitemap.xml`, puis la carte et l'entrée des données structurées dans `realisations/index.html` (dernière version : `git show efd0c6d:realisations/index.html`).

## Synchronisation des pages (`sync-layout.py`)

Après toute modification dans `components/`, `css/` ou `js/`, et après la création d'une page, lancer `python sync-layout.py` depuis la racine du dépôt. Le script met à jour :

- le header, le footer, le script de thème et la couleur de la barre du navigateur, dont les sources uniques sont `components/header.html`, `components/footer.html`, `components/theme-init.html` et `components/theme-color.html` ;
- le CTA commun du portfolio (`components/portfolio-cta.html`) ;
- la version `?v=` de tous les liens CSS et JS. Elle est calculée à partir du contenu de chaque fichier : elle change seulement quand le fichier change, ce qui évite les anciennes copies gardées 4 h en cache.

Périmètre : les pages HTML de la racine et de `realisations/`, plus le modèle d'étude de cas. Le script ne parcourt jamais `functions/` (archive Locappart) ni les autres dossiers.

- `python sync-layout.py --check` : ne modifie rien et signale les pages à synchroniser. À lancer avant chaque publication.
- `python sync-layout.py --cta` : CTA du portfolio uniquement.

## Thèmes

DARK est le thème par défaut (`:root` dans `css/style.css`). LIGHT est en préparation : **le sélecteur est désactivé pour les visiteurs.**

- **Couleurs :** chaque composant utilise un rôle CSS (`--text-body`, `--border-control`…). La section 2 de `:root` donne la valeur DARK, le bloc `[data-theme="light"]` la valeur LIGHT. Ne jamais écrire une couleur en dur dans un composant.
- **Nouveau rôle :** l'ajouter dans `:root`, puis dans le bloc LIGHT si sa valeur diffère. Le footer LIGHT, sur fond bleu profond, redéfinit ses propres rôles.
- **Barre du navigateur :** `components/theme-color.html` contient la seule balise `theme-color` de chaque page et la fait suivre `data-theme`. Ses deux couleurs reprennent `--bg` : les changer ensemble.

- `components/theme-init.html`, placé dans le `<head>` avant toute feuille de style, pose `data-theme="dark"` ou `"light"` sur `<html>` avant le premier rendu.
- `initThemeToggle()` dans `js/main.js` gère le bouton, l'enregistrement (`localStorage`, clé `impulzia_theme`) et la synchronisation entre onglets. La préférence du système n'est jamais suivie.
- **Interrupteur unique :** la ligne `var enabled = …` de `components/theme-init.html`. Le sélecteur n'est actif que sur `localhost` et `127.0.0.1`. Ailleurs, y compris sur les aperçus Cloudflare, le site reste en DARK et tout choix enregistré est ignoré.
- **Activation publique, une fois LIGHT validé :** remplacer cette ligne par `var enabled = true;`, puis lancer `python sync-layout.py`.
- Sans JavaScript, le site reste en DARK et le bouton est absent.

## Pages légales (version de travail)
- `mentions-legales.html`
- `politique-confidentialite.html`

Les deux pages sont liées depuis le pied de page. Certaines informations juridiques et pratiques de traitement restent à confirmer avant publication définitive, notamment l'identité juridique du responsable, les formalités applicables, la conservation des données et les éventuels transferts internationaux via les prestataires.


## CTA commun du portfolio

Le CTA final (« Et si le prochain projet était le vôtre ? ») et son réseau neuronal animé sont identiques sur toutes les pages du portfolio. Source unique : `components/portfolio-cta.html`, styles : `css/portfolio-cta.css`, animation : `initArticulatedNeuralNetwork()` dans `js/main.js`.

Dans une page, placer `<section class="portfolio-cta-shared"></section>` à l'emplacement voulu, charger `css/portfolio-cta.css`, puis lancer `python sync-layout.py`.

## Modèle d'étude de cas

Modèle prêt à copier : `components/etude-de-cas-modele.html` (header et footer inclus, repères `[[...]]` à remplacer). Structure : Hero textuel · Aperçu desktop + mobile · Le projet (avec lien vers le site publié) · Notre intervention (4 points) · CTA commun. Exemples : `realisations/tizipedia.html`, `realisations/ecole-maternelle-lila.html`. Styles : `css/etude-de-cas.css`.

Aperçu des sites (catalogue et fiches) : composant `.device-pair` de `css/realisations.css`, une capture desktop et une capture mobile réelles, sans fond décoratif. Captures attendues dans `assets/realisations/<projet>/` : desktop 1600×1000 (+ 900 px), mobile 780×1688 (+ 360 px), en WebP.

Ordre du catalogue : du projet le plus récent au plus ancien. En cas d'ajout, mettre à jour la numérotation, le badge « Nouvelle réalisation » et la liste JSON-LD de `realisations/index.html`.

Après création d'une fiche : `python sync-layout.py`. L'emplacement du CTA (`<section class="portfolio-cta-shared">`) doit commencer sa ligne.
