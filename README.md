# Mes lectures

Application de suivi de lecture : bibliothèque, pages lues par jour, par mois et par année.

- **Recherche en direct** dans [Open Library](https://openlibrary.org) et au [catalogue de la Bibliothèque nationale de France](https://catalogue.bnf.fr), avec un catalogue intégré de 4 827 livres.
- **Couvertures en direct** depuis Open Library.
- **Lectures privées** : tout reste sur l'appareil. Rien n'est envoyé ici. La sauvegarde se fait dans « Objectifs et sauvegarde ».

## Mise en ligne

1. **Settings › General › Danger Zone › Change visibility** : rendre l'espace public (obligatoire avec un compte GitHub gratuit).
2. **Settings › Pages** : choisir « Deploy from a branch », la branche `main`, le dossier `/ (root)`, puis « Save ».
3. Sur iPhone, ouvrir l'adresse dans Safari, puis Partager › Sur l'écran d'accueil.

## Fichiers

`index.html` contient toute l'application. `books.json` est le catalogue intégré. `sw.js` permet de l'ouvrir hors ligne. Les polices Figtree et Young Serif sont sous licence OFL (voir `fonts/`).
