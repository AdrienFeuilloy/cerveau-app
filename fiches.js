// Questionnaires clients et fiches techniques à ajouter à la demande d'un projet PhantStudio (repris de phant-suivi). Texte seul.
export const QUESTIONNAIRES = {
    mariage: { label: 'Mariage', text: `QUESTIONNAIRE MARIAGE
1. Vision et univers
Date et lieu :
Ambiance (3 mots) :
Palette de couleurs :
Histoire du couple :
Inspirations / Pinterest :
2. Papeterie
Avant le jour J (save the date, faire-part, RSVP…) :
Le jour J (livrets, plan de table, menus, signalétique…) :
Après le jour J (remerciements) :
3. Technique
Quantités (foyers) et marge :
Textes et langues :
Formats, papiers, finitions :
4. Calendrier et budget
Planning d'envoi :
Budget global :` },
    affiche: { label: 'Affiche', text: `QUESTIONNAIRE AFFICHE
1. Message
Nom de l'événement / du produit :
Message principal :
Infos à afficher (date, lieu, site, QR code) :
2. Direction artistique
Style (illustré, photo, typo…) :
Couleurs et ton :
Logos obligatoires :
3. Formats
Formats print (A3, 40 × 60, A0…) :
Déclinaisons web (post, story, bannière) :
Imprimeur et contraintes :
4. Calendrier
Validation du BAT :
Lancement :` },
    logo: { label: 'Logo', text: `QUESTIONNAIRE LOGO
1. L'entreprise
Nom et activité :
Clients visés :
Valeurs (3 à 5 mots) :
2. Graphisme
Style (minimaliste, illustré, emblème…) :
Couleurs et typos aimées / à éviter :
Concurrents et inspirations :
3. Livrables
Déclinaisons (principal, secondaire, picto) :
Charte graphique :
Supports prévus :
4. Planning
Date de livraison :
Usages prévus (droits d'utilisation inclus) :` }
};

const FICHE_COMMUNE = {
    decide: ['Format fini (et ouvert si pli)', 'Gabarit de l’imprimeur reçu (fond perdu, sécurité, profil, PDF demandé)', 'Grille choisie', 'Niveaux de lecture, dans l’ordre', 'Polices et graisses retenues', 'Couleurs retenues', 'Épreuve prévue (imprimée, pliée ou montée)'],
    rules: ['Le gabarit de l’imprimeur prime sur tous les chiffres ci-dessous.', 'Sans gabarit : 3 mm de fond perdu, 5 mm de sécurité à l’intérieur.', 'Images à 300 ppp effectifs à la taille imprimée ; textes et traits fins en vectoriel.', 'Paragraphes : 45 à 70 caractères par ligne, interlignage 120 à 145 %.', 'Version écran : contraste 4,5:1 pour le texte courant, 3:1 pour le grand texte.', 'Faire valider cette version précise sur épreuve avant la production.']
};
export const FICHES = {
    affiche: { label: 'Affiche',
        decide: ['Distance et temps de lecture', 'L’information qui doit rester en mémoire', 'Partie masquée par un cadre ou une fixation', 'Résolution demandée par l’imprimeur (grand format)'],
        rules: ['3 niveaux : accroche, information essentielle, détails.', '1 à 2 familles, 2 à 3 graisses au total.', 'Lecture à 2 m : capitale du titre d’environ 5 cm (≈ 200 pt).', 'Détails en 12 à 16 pt seulement s’ils se lisent de près (40 à 60 cm), sinon agrandir ou supprimer.', 'Accroche sur 1 à 2 lignes.', '2 à 3 couleurs, hors photographie.'],
        piege: 'Convaincante à l’écran, mais la date ou l’accroche disparaît à la vraie distance.' },
    flyer: { label: 'Flyer ou dépliant',
        decide: ['L’action attendue du lecteur', 'Où il trouvera le support', 'Recto-verso ou dépliant, et quel pli', 'Mentions, coordonnées ou dates obligatoires'],
        rules: ['3 niveaux : promesse, explication, action ; un seul appel à l’action prioritaire.', '1 à 2 familles, 2 à 3 graisses, mêmes styles sur chaque panneau.', 'Corps 10 à 12 pt ; 8 à 9 pt seulement pour des mentions secondaires testées.', 'Volet étroit : réécrire en blocs courts avant de réduire le corps.', 'Ne jamais distinguer des catégories par la couleur seule.', 'Dépliant roulé à 3 volets : le volet rentrant est plus étroit ; gabarit du façonnier et maquette papier pliée.', 'Vérifier recto et verso, format ouvert et fermé, orientation, QR code.'],
        piege: 'Pensé comme une page à plat : le pli coupe une information, ou le lecteur ouvre sur le mauvais panneau.' },
    carte: { label: 'Carte de visite',
        decide: ['Le moyen de contact à utiliser en premier', 'Remise en main propre ou libre-service', 'Papier et finitions', 'QR code : oui ou non'],
        rules: ['85 × 55 mm + 3 mm de fond perdu par côté (91 × 61 mm).', 'Informations à 3 mm minimum du trait de coupe ; pas de filet fin parallèle au bord.', '1 famille (2 au plus), 2 graisses.', 'Nom 11 à 14 pt, coordonnées 9 à 10 pt ; tester avant de descendre à 8 pt.', 'Interlignage du bloc contacts : 120 à 140 % ; l’e-mail tient sur une ligne.', 'Logo vectoriel ; dorure, gaufrage, vernis : vérifier les épaisseurs minimales.', 'QR code : garder sa marge blanche, le scanner sur épreuve, laisser une coordonnée lisible sans téléphone.'],
        piege: 'Réduire toutes les coordonnées pour tout faire tenir : mieux vaut en retirer une.' },
    fairepart: { label: 'Faire-part',
        decide: ['Noms, date, horaires, adresse et RSVP validés', 'Qui doit pouvoir le lire confortablement', 'Format d’enveloppe, pli et finitions imposés'],
        rules: ['3 niveaux : annonce, date et lieu, détails pratiques.', '2 familles au plus, 2 à 3 graisses ; écriture script réservée aux prénoms ou à une ligne courte.', 'Texte 10 à 12 pt, date et lieu 11 à 14 pt (lecture à 30-40 cm).', '2 à 3 couleurs, hors illustration ; jamais la date ni le RSVP en dorure seule sans épreuve.', 'Repérer les zones interdites autour du pli, de la découpe ou de la dorure.', 'Prototype à 100 %, plié et mis sous enveloppe : sens d’ouverture, ordre des faces, dates cohérentes.'],
        piege: 'Les informations pratiques dans la même écriture décorative que les prénoms.' },
    logo: { label: 'Logo et identité',
        decide: ['Les 3 usages prioritaires, dont le plus petit', 'Fonds, matériaux ou procédés imposés (broderie, gravure, tampon)', 'Éléments à garder reconnaissables sans couleur ni slogan', 'Compositions : principale et compacte'],
        rules: ['Taille minimale testée par version : symbole à 16, 24 et 32 px, signature à 20, 25 et 30 mm.', 'Zone de protection : 1 unité interne (hauteur d’une lettre) sur les 4 côtés.', '3 traitements : couleur, 1 couleur sombre, 1 couleur claire ; tient sans dégradé.', 'Identité : 1 à 2 familles, 2 à 3 graisses, 3 rôles (titre, texte, accent) ; vérifier accents et licences.', 'Palette : 1 à 2 couleurs principales, 1 accent, des neutres.', 'Master vectoriel : SVG pour le web, PDF vectoriel pour l’impression, PNG 256 et 512 px pour un avatar.', 'Procédés (broderie, gravure, tampon) : épaisseur minimale des traits et version simplifiée.'],
        piege: 'Valider le logo en grand sans jamais essayer le plus petit usage réel.' },
    couverture: { label: 'Pochette ou couverture',
        decide: ['Où elle doit convaincre : rayon, miniature en ligne, les deux', 'Fabricant ou éditeur qui fournit le gabarit définitif', 'Textes, codes, logos et finitions imposés', 'Livre : pagination définitive, papier, reliure'],
        rules: ['Partir du gabarit exact : 1re, dos, 4e, plus rabats ou zones de collage.', 'Ne jamais reprendre le fond perdu d’un autre fournisseur (KDP : 3,2 mm).', 'Zones de sécurité propres au dos, aux plis et au code-barres (KDP : texte sur le dos dès 79 pages).', 'Face avant : 2 à 3 niveaux ; tester à taille réelle puis à 120 px de large.', 'Titre sur image : contraste vérifié sur toutes les zones traversées.', '4e de couverture : 10 à 12 pt ; couper le résumé avant de réduire le texte.', '2 épreuves : maquette papier montée et vignette écran.'],
        piege: 'Finir la face avant sans connaître le dos, les plis et la place du code-barres.' }
};
// withCommon = false : le tronc commun est déjà dans le brief (2e fiche du même projet), on ne le répète pas
export function ficheText(key, withCommon = true) {
    const f = FICHES[key], decide = [...(withCommon ? FICHE_COMMUNE.decide : []), ...f.decide], rules = [...(withCommon ? FICHE_COMMUNE.rules : []), ...f.rules];
    return `FICHE TECHNIQUE ${f.label.toUpperCase()}\nÀ décider\n${decide.map(d => d + ' :').join('\n')}\nRègles\n${rules.map(r => '• ' + r).join('\n')}\nPiège : ${f.piege}`;
}
