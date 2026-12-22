# Architecture du code

Pour retrouver où modifier quoi. Tout le code est dans `app.js` (un seul fichier, sans bibliothèque ni script extérieur).

## Fichiers
- `runa.js` : la voix et les calculs de Runa (phrases, « Et maintenant ? », presque finis, messages délicats), sans réseau ni dépendance, testés dans `tests/runa.test.mjs`.
- `dossiers.js` : calculs purs des dossiers de l'écran Notes (clés « Parent / Enfant », ordre, renommage), testés dans `tests/dossiers.test.mjs`.
- `index.html` : coquille minimale. `style.css` : styles. `sw.js` : cache hors ligne. `manifest.webmanifest` : installation.
- Les notes ne sont pas ici : ce sont des fichiers Markdown d'un dépôt privé (voir `README.md`).

## Publier une version
- Changer le numéro dans le pied du menu (`Cerveau · vX`, dans `app.js`) **et** `CACHE` dans `sw.js`.
- Tests : `node --test tests/*.test.mjs`.

## Repères dans `app.js` (à chercher avec grep)
- **Outils** : `$`, `$$`, `esc`, `norm` (texte sans accents ni majuscules). Stockage local préfixé `sc.`.
- **Organisation PARA** : `KINDS` (boîte, projet, domaine, ressource, archive, journal, fil), `SPHERES` (Perso, Salarié, PhantStudio), `dirOf`, `JDIR` (journal = `3-Ressources/Journal`), `uniquePath`, `subOf` (sous-dossier), `TIPS` (`3-Ressources/Astuces`).
- **Index des notes** : `buildIndex()` renvoie `idx` (chaque note : `path`, `title`, `kind`, `sub`, `fm`, `body`, `dom`), `projs`, `doms`. `info(path)`, `backlinks(x)` (« Mentionnée dans »).
- **Listes** : `noteRow` (une ligne), `locOf(x)` (domaine › dossier › sous-dossier).
- **Recherche** : `hits(q)` (tous les mots, dans le titre, l'emplacement, les tags et le texte), `search()` (écran « Aller à », touche `/`), champ `#nq` de l'écran Notes.
- **Écran Notes** : `vNotes`, `notesOf`, `GROUPES` (groupes vides proposés ; le bouton `data-newin` ouvre `editNote` dans ce dossier).
- **Note** : `openNote` (lecture), `editNote` (création et édition, `preset.sub` = sous-dossier), `bindTaskForm` (note → tâche, avec lien `[[ ]]` si on garde la note), `classify` (tri de la Boîte ; « Une note » propose un groupe via `groupChips`), `moveNote`.
- **Tâches** : `tasksOf`, format `- [ ] texte 📅 AAAA-MM-JJ`, `appendTo`.
- **Assistant** : en-tête de note `assistant: à traiter | fait`, `consigne`, `demande`, `traite`. `lancerClaude()` écrit `JSON_LANCER.json` à la racine du dépôt privé : un workflow de ce dépôt lance alors le traitement. Le bouton « Traiter » de la notification (`sw.js`, action `traiter`) ouvre l'appli avec `?traiter=1`.
- **Chat**, **vue réseau** (`openNet`), **réglages** (`settings`).
- **Clics** : un écouteur global gère `data-go`, `data-open`, `data-act`, `data-newin`.
- **Modèles** : une note du groupe `Modèles` affiche le bouton « Utiliser ce modèle » (`#nTpl` dans `openNote`) qui en copie le texte dans une nouvelle note de la Boîte.
- **Capturer** : `capture()`, champ de recherche « Ranger dans » alimenté par `captureTargets()` (Boîte, domaines, projets, groupes de Ressources, notes). Le choix est `dest` (`boite`, `note` ou `group`).
- **Blocs** : `md()` pose `data-ln` (lignes du bloc dans la note) sur titres, paragraphes, puces, citations et code. Appui long ou clic droit sur l'un d'eux (`contextmenu` dans `openNote`) ouvre `blockSheet()` : tâche, note liée ou déplacement. Une section va du titre jusqu'au titre suivant de même niveau ou plus haut. `undoToast()` + `restoreNotes()` annulent pendant 8 secondes.
- **Fichiers joints** : `prep(f)` (image réduite ou fichier ≤ 10 Mo), `dropZone(el, fn)` (dépôt et collage), `pickFiles`, `addMedia` (rangé dans `Fichiers/`, inséré avec `![[nom]]`). Une image s'affiche, les autres fichiers deviennent une pastille 📎 qui télécharge (`hydrate`). Branché sur Capturer, le fil d'une tâche et l'édition d'une note (bouton « 📎 fichier »).
- **Runa** (v2.24.0) : l'accueil est une carte de Runa (`runa` dans `vToday`), un gros bouton `maintenant()` (tâche choisie par `prochaine`, défi chronométré, victoire comptée avec la date `✅` du jour), `presqueSheet()` / `ninetyItems()` (projets à 60 % ou plus), `delicat()` (brouillon sans IA, réécriture par l'IA si une clé API est saisie), `recapDay()` (briefing avant midi, récap après 17 h). Ambiance dans la dernière partie de `style.css` (vert aurore `--hud`, braise `--ember`, thème sombre = nuit boréale). Le démarrage `splash()` grave la rune ᚱ.
- **Langage visuel** (v2.25.0) : une seule langue « runique et technologique » : relevés en mono, filets et coins d'aurore (`.runa`, `.hudm`), runes en glyphes, vague d'aurore animée, démarrage avec journal. Pas d'anneaux qui tournent, de scanner ni de police digitale.
- **Direction « ciel boréal »** (v2.26.0) : démarrage = nuit étoilée + aurore floue + la rune ᚱ se forme en reliant ses étoiles (aucun texte tapé) ; carte de Runa = ruban d'aurore flou et relevés reliés comme des étoiles ; plus de coins ni de journal.
- **Voix de Runa partout** (v2.27.0) : `parle(ecran, n, seed, n2)` dans runa.js commente Boîte, À faire, Notes et Agenda (`rsay` dans app.js) ; toast de victoire quand on coche une tâche ; toast « rangée » à la capture. Tout en local, sans clé API.
- **Mémoire de Runa** (v2.28.0) : `memoireSheet()` (bouton du menu, `data-act="memoire"`) affiche les notes de `3-Ressources/Runa/` : récaps non rangés lisibles en texte (dépliables), fiches, récaps déjà rangés. Lues dans le dépôt privé comme toute note.
- **Veille et questions du récap** (v2.29.0) : `recapDay()` affiche la note `3-Ressources/Veille/Veille du jour.md` (écrite chaque matin par l'automate, lue par `veilleBlocs()`) et deux questions à réponse en un clic (`.chip` dans `.br`) : la réponse est ajoutée au journal du jour par `noteJournal()`, ou la tâche est cochée avec `toggleLine`. La notification du matin ouvre l'appli sur `?act=recap` (`sw.js` navigue quand l'adresse a une requête).
- **Tout est cliquable** (v2.30.0) : une zone qui renvoie à une note, une tâche, un projet ou un écran porte `data-open` (chemin de la note) ou `data-go` (écran), plus la classe `lk` (+ `role="button" tabindex="0"` si ce n'est pas un bouton : Entrée ou espace déclenchent le clic). Le clic global gère tout ; depuis une feuille (récap, fiche), `nav()` la ferme avant de changer d'écran. Cible tactile de 44 px minimum (`.lk` dans `style.css`). Branché : cases de la carte de Runa, victoires, rendez-vous, récap matin/soir (chiffres, tâches, projets, rendez-vous), nom de la note dans la fiche tâche et dans « Et maintenant ? ».

- **Format des notes et dossiers** (v2.46.0) : le bandeau coloré (`band()`) fait passer une tuile de ligne à demi puis image ; notes `UI.fmt` et `UI.fmtDir` (défaut du dossier), dossiers `UI.bento[k].s`. `noteTile()` dessine une note. Ajout direct dans une note ouverte : `qaHTML()`, `quickAdd()`.
- **Notes en tuiles** (v2.38.0) : `bento()` dessine les dossiers de Ressources en tuiles (taille, couleur, ordre choisis, gardés sur l'appareil dans `UI.bento`, `UI.ord`, `UI.dirs`) ; `ndir` = dossier ouvert, `nedit` = mode Organiser. `folderSheet`, `newDirSheet`, `dirPick` (feuilles), `moveDir` (renomme/déplace un dossier et ses notes), `moveNoteToDir`. Glisser-déposer (appui long, ou souris) : moteur `pointerdown/move/up` en fin de bloc ; une ligne `data-dn` (note) se dépose sur un `data-tdir` (tuile ou fil d'Ariane), une tuile `data-dt` se réordonne en mode Organiser. Un dossier vide n'existe que sur l'appareil (git ne garde pas les dossiers vides) jusqu'à sa première note.
- **Aujourd'hui v2** (v2.39.0) : accueil sur un ciel d'aurore (`body[data-ecran="today"]::before` : aube sable en clair, nuit boréale en sombre ; jamais `data-view` sur body, le clic global le prendrait pour un bouton de navigation), Runa à plat, raccourcis en puces `.rchips` (Presque finis, Délicat, Récap), victoires dessous. Barre basse : Aujourd'hui, À faire, **+** (capturer, avec le compteur de la boîte), Agenda, Notes ; plus de bouton flottant ni d'onglet Boîte (la boîte reste sur l'accueil et dans le menu). `persoHTML()` : repli « Violette et travail » (menu du jour lu dans JSON_VIOLETTE, horaires via `travailDuJour`), fermé par défaut, état gardé dans `UI.perso`.
