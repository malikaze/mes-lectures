# Reading Society

Application de suivi de lecture : bibliothèque, profil, pages lues par jour, par mois et par année.

- **Recherche en direct** dans [Open Library](https://openlibrary.org) et au [catalogue de la Bibliothèque nationale de France](https://catalogue.bnf.fr), avec un catalogue intégré de 4 827 livres.
- **Recherche de lecteurs** dans la même barre, par prénom ou pseudo, avec un compte. « @ » devant : des lecteurs seulement. « Trouver », sur l'accueil, ouvre une barre rien que pour eux.
- **Couvertures en direct** depuis Open Library.
- **Lectures privées** : tout reste sur l'appareil. Avec un compte, une copie part aussi en ligne, lisible par son propriétaire seulement. La sauvegarde se fait dans « Paramètres ».

## Mise en ligne

1. **Settings › General › Danger Zone › Change visibility** : rendre l'espace public (obligatoire avec un compte GitHub gratuit).
2. **Settings › Pages** : choisir « Deploy from a branch », la branche `main`, le dossier `/ (root)`, puis « Save ».
3. Sur iPhone, ouvrir l'adresse dans Safari, puis Partager › Sur l'écran d'accueil.

## Fichiers

`index.html` contient la bibliothèque et le suivi. `lecteurs.js` et `lecteurs.css` contiennent le profil, les comptes, les stories et les messages. Le service de comptes est Supabase : son adresse et sa clé publique sont en haut de `lecteurs.js`. Si l'adresse est vide, cette partie est cachée. `base/communaute.sql`, `base/messages.sql`, `base/duo.sql` puis `base/stories.sql` créent la base de données et ses règles d'accès. Aucune clé secrète ne doit entrer dans ce dépôt. `books.json` est le catalogue intégré. `sw.js` permet de l'ouvrir hors ligne. `logo.webp` et `sceau.webp` sont le logo et le sceau de The Reading Society. Les titres et les noms de livres sont en EB Garamond, le reste en Figtree : deux polices sous licence OFL (voir `fonts/`).

## Langues

L'application existe en français et en anglais. Le choix est dans « Paramètres › Langue » ; au premier lancement, elle suit la langue du téléphone, et une bibliothèque déjà là reste en français. Les textes sont écrits en français dans le code et passent par `tx` (`tx('Fermer')`, ``tx`${n} pages sur ${m}` ``). `langues/en.js` donne la version anglaise de chacun ; un texte oublié s'affiche en français et son nom est ajouté à `tx.manque`. Tout nouveau texte doit donc passer par `tx` et avoir sa ligne dans chaque fichier de `langues/`. `langues/resumes-en.json` traduit `resumes.json` ; pour les autres livres, le résumé anglais vient d'Open Library. Pour ajouter une langue, suivre la note en haut de `langue.js`. Les genres, régions et listes restent enregistrés en français : seul l'affichage est traduit. Ce que les lecteurs écrivent n'est jamais traduit.

## Importer d'une autre application

`readList`, dans `index.html`, lit un fichier CSV ou une liste écrite et range chaque livre dans Lus, En cours, À lire ou Abandonnés. Le statut vient d'abord de la colonne de statut (`COLS.status`, mots reconnus par `shelfOf`), puis des colonnes à cocher (`TICKS`), puis d'une preuve de lecture (date de fin, nombre de lectures, étoiles). S'il reste inconnu, l'application demande (`askShelf`) : elle ne devine jamais. Les étagères et étiquettes du fichier (`LISTS`) deviennent des listes personnelles, sauf si la personne décoche la case. Réimporter le même fichier corrige les livres déjà là dont le statut n'a pas été touché depuis (`stale`).

## Listes publiques ou privées

Chaque liste (En cours, À lire, Lus, Abandonnés) est privée tant que la personne ne change pas « Mettre ma liste en privé » dans la Bibliothèque. Une liste publique est copiée dans `suivis_partages.contenu.listes` (titres, auteurs, couvertures, jamais les étoiles ni les commentaires) et s'affiche sur le profil vu par les autres. La remettre en privé l'efface de cette ligne. Les listes personnelles suivent la même règle : leurs noms sont dans `b.listes`, et leur clé partout ailleurs est « ~Nom ». La table `bibliotheques` reste lisible par sa propriétaire seulement. La ligne est limitée à 20 000 octets : au-delà, seuls les livres les plus récents partent.

## Stories

`stories.js` et `stories.css` ouvrent la photo en plein écran : on touche pour écrire, on dessine, on colle un chat, un emoji, un lieu ou un livre. Tout est posé sur l'image dans le téléphone, puis `lecteurs.js` l'envoie. Le lieu est un mot tapé par la personne, jamais une position. La lecture (cœur, réponse, vues) est dans `lecteurs.js`. Une réponse est un message privé. `base/stories.sql` garde qui a vu une story : seuls son auteur et le lecteur concerné peuvent lire la ligne.

## Lecture à deux

`duo.js` et `duo.css` relient deux lecteurs sur un livre. Chacun laisse à sa page un mot, un chat, un emoji ou un selfie. La réaction reste fermée pour l'autre jusqu'à cette page, comparée en proportion quand les éditions n'ont pas le même nombre de pages. C'est la base (`base/duo.sql`) qui garde le contenu fermé, pas l'application. Les douze chats sont dessinés dans `duo.js`.

## Badges

`badges.js` et `badges.css` donnent 21 badges, déduits des livres finis et des jours lus. Un badge s'annonce en plein écran le jour où il est gagné, et la collection est dans le Profil. La fin d'un livre a sa propre fête (« Bravo ! », bouquet qui sort du sceau, fleurs et confettis) : `fini-cire`, `fini-bouquet` et `fleurs` servent à l'animer. Les images du dossier `badges/` associent la cire du sceau et des tableaux du Metropolitan Museum of Art (Open Access, CC0, donc libres de droits). Le nom du tableau est écrit sous chaque badge.

## Bilan à partager : le wrap

`bilan.js` dessine sur l'appareil le bilan du mois ou de l'année. On voit l'étagère de la personne (`tableau` dans `etageres.js` ; sans style choisi, la librairie en bois clair), on s'approche d'un livre rouge, il tombe sur la table et s'ouvre sur la première page. Ensuite les pages se tournent : un toucher à droite ou un glissé avance, à gauche recule, le doigt posé met en pause, un toucher pendant l'arrivée du livre va droit à la première page. Si le téléphone demande moins de mouvement, il n'y a pas d'animation. Les boutons sont dans le Profil.

`scene` prépare les pages dans cet ordre : ouverture, chiffres, livre lu le plus vite, genres, meilleur mois (année) ou calendrier des jours lus (mois), plus longue série (année), coup de cœur, plus gros pavé, badges gagnés pendant la période, prochaines lectures (période en cours), livres dans l'enveloppe, couvertures et étoiles. Une page sans rien à dire n'existe pas. Les pages livre par livre s'ajoutent jusqu'à 8 livres ; au-delà, elles sont dans « Voir livre par livre ». Chaque page est un collage : un fond (`encre`) et des papiers posés un par un (`objets`). Chacune se partage en image de 1080 × 1920.

Un site web ne peut pas ouvrir une story Instagram ou TikTok directement : on passe par la feuille de partage du téléphone. Trois fonds au choix : beige, rouge ou noir. Seulement les polices de la charte, EB Garamond et Figtree.

`resumes.json` contient nos propres résumés des livres les plus lus, montrés dans les pages livre par livre du bilan (clé : titre sans accents|nom de l’auteur). Pour les autres, `bilan.js` cherche au catalogue de la BnF une notice du même titre et du même tome, puis garde le résumé sur l’appareil (`mes-lectures-resumes`).

## Étagères et ordre des blocs

`etageres.js` et `etageres.css` dessinent la Bibliothèque en étagère (livres à déplacer, déco, porte) et permettent de changer l'ordre des blocs de l'Accueil et du Profil. La place des livres est gardée dans `prefs.shelf`, l'ordre des blocs dans `prefs.blocs` : les livres eux-mêmes ne sont jamais modifiés. Les images du dossier `etageres/` sont des rendus 3D faits pour l'application. Exception : la porte `fantasy-cadre`, `fantasy-battants`, `fantasy-anneau` et `fantasy-porte` vient d'une image trouvée en ligne, dont les droits restent à vérifier avant une ouverture au public.

`tranches.js` dessine la tranche de chaque livre à partir de sa couverture, ou montre la photo prise par la personne (`b.dos`). L'image et les lettres du titre viennent de la vraie couverture. `titres.json` dit où sont les textes sur chaque couverture du catalogue. Pour un autre livre, `textes/` les repère sur l'appareil, sans rien envoyer : ONNX Runtime Web (Microsoft, licence MIT) et le modèle de détection PP-OCRv3 (PaddleOCR, licence Apache 2.0). Les polices Cinzel, Oswald et Playfair Display sont sous licence OFL (voir `fonts/`).

## Couleurs

Rouge cire `#5E0A12` (logo, titres, boutons), beige `#F0E4D8` (accueil), rose clair `#F9DFE5` (petits boutons, bulles). Pages blanches, texte noir. Dans le CSS : `--rouge`, `--beige`, `--tint`.
