# Siklon : design

Direction retenue : **G · Isobare** (2026-12-07, issue #196), qui remplace
C · Lagon. Une app sobre, papier et encre, où seule la vigilance porte de
la couleur, lisible en situation d'urgence, en thème clair et en
« Veilleuse » (noir pur).

Prototype de référence (privé) : https://claude.ai/artifact/GBbAsKjqwShfHZGVFBzTjU
La refonte se fait par étapes : ces fondations (jetons, polices, thème,
navigation), puis un écran par US (US-24 à US-29, issues #197 à #202).

## Principes
- Mobile d'abord (390 px de large), utilisable à une main.
- Contraste AA minimum partout : 4,5:1 pour le texte, 3:1 pour les
  éléments graphiques (icônes, contours, carte). Les paires de jetons sont
  vérifiées par `src/lib/contraste.test.ts`.
- La couleur est réservée à la vigilance. Le reste de l'interface est en
  encre (`--text`) sur papier (`--bg`) ; le Lagon (`--accent`) ne sert
  qu'aux actions et à l'onglet actif, et ne ressemble à aucune vigilance.
- Sur la page d'une île en alerte, l'en-tête prend la couleur de la
  vigilance en cours à la place de `--header`.
- Chaque écran affiche la source et l'heure de mise à jour des données,
  et la mention « Siklon ne remplace pas les consignes officielles ».
- Aucune couleur hors des jetons ci-dessous ; une transparence s'obtient
  par `opacity` ou par un mélange de jetons, jamais par une nouvelle valeur.

## Thèmes : Clair et Veilleuse

Trois choix, par le bouton Auto / Clair / Veilleuse de la page Compte :
- **Auto** (par défaut) : suit le réglage du téléphone (`prefers-color-scheme`) ;
- **Clair** ou **Veilleuse** : forcé, quel que soit le téléphone.

Le choix est conservé sur le téléphone (`localStorage`) et appliqué avant
le premier affichage (attribut `data-theme` de `<html>`), sans éclair de
l'autre thème. La barre d'état (`theme-color`) prend le `--bg` du thème
affiché. La Veilleuse est en noir pur : elle ménage les yeux la nuit et la
batterie des écrans OLED pendant une coupure de courant.

## Jetons de couleur

| Jeton | Clair | Veilleuse | Usage |
|---|---|---|---|
| `--bg` | #F6F3EC | #000000 | Fond des écrans, barre d'onglets |
| `--surface` | #FFFFFF | #121618 | Cartes, encadrés, champs |
| `--soft` | #DCD5C8 | #262C2F | Filets, séparateurs, piste de progression |
| `--text` | #12181B | #EEF0EC | Texte principal (encre) |
| `--text-2` | #4F5559 | #A3AAAD | Texte secondaire, onglets inactifs |
| `--header` | #0E5E6F | #121618 | En-têtes sans vigilance (Lagon en clair, neutre en Veilleuse) |
| `--header-text` | #FFFFFF | #EEF0EC | Texte des en-têtes |
| `--accent` | #0E5E6F | #5EC4C9 | Boutons, liens, onglet actif |
| `--on-accent` | #FFFFFF | #00282C | Texte et icône sur `--accent` |
| `--field` | #4F5559 | #A3AAAD | Contour des champs, interrupteur éteint |
| `--map-sea` | #E3E5DF | #0D1113 | Mer sur la carte |
| `--map-land` | #6B7470 | #6A7376 | Îles |
| `--map-land-hi` | #12181B | #EEF0EC | Île suivie |
| `--danger` | #B91C1C | #DC2626 | Ouragan, cône, alerte rouge (fond) |
| `--danger-text` | #B91C1C | #F87171 | Texte rouge sur `--surface` |
| `--danger-soft` | #FDECEC | #3A1A1F | Ligne mise en évidence (échéance proche) |

Contrastes clés : `--text` sur `--bg` 16,2:1 (clair) et 18,3:1 (Veilleuse) ;
`--text-2` sur `--surface` 7,6:1 et 7,7:1 ; `--text-2` sur `--soft` 5,2:1
et 6,0:1 ; blanc sur Lagon 7,4:1 ; `--accent` Veilleuse sur `--bg` 10,2:1 ;
îles sur la mer 3,8:1 et 3,9:1.

## Couleurs de vigilance (Météo-France)

Inchangées par la refonte G. Ce sont les seules couleurs vives de l'app.

| Niveau | Consigne | Clair : fond / texte | Veilleuse : fond / texte |
|---|---|---|---|
| Vert | Pas de vigilance | `--header` / `--header-text` | idem |
| Jaune | Soyez attentifs | #FACC15 / #10292E (9,9:1) | idem |
| Orange | Préparez-vous | #EA7A00 / #10292E (5,3:1) | idem |
| Rouge | Protégez-vous | #B91C1C / #FFFFFF (6,5:1) | #DC2626 / #FFFFFF (4,8:1) |
| Violet | Confinez-vous | #6B21A8 / #FFFFFF (8,7:1) | #9333EA / #FFFFFF (5,4:1) |
| Gris | Restez prudents | #4B5563 / #FFFFFF (7,6:1) | #64748B / #FFFFFF (4,7:1) |

Les îles sans vigilance Météo-France affichent les watches/warnings NHC
avec les mêmes règles de contraste.

## Phénomènes en vigilance (US-30)
Sur la page d'une île suivie par Météo-France, sous l'en-tête de
vigilance (donc sous ses actions « Voir l'alerte » et checklist, même en
rouge) et avant le reste de la page : la section « Phénomènes en
vigilance », absente quand tous les phénomènes sont verts.
- **Une ligne par phénomène au moins jaune**, séparée par un filet
  `--soft`, pas de carte : icône en trait de 24 px (`--text`), nom en
  gras, pastille de niveau à droite, puis la chronologie en mots en
  `--text-2` (« Jaune depuis ce matin 9 h, orange à partir de demain
  6 h »). Source et heure Météo-France sous la liste.
- **Pastille** : pilule aux couleurs de vigilance ci-dessus, qui écrit
  toujours le niveau (« Orange ») ; la couleur ne reste que dans la
  pastille, l'en-tête garde le signal principal.
- **Icônes** (`IconesPhenomenes.tsx`, trait de 1,8 px) : vent (filets
  d'air), pluie et orages (nuage et éclair), vagues et submersion (deux
  vagues sur une ligne), cyclone (œil et deux bras).
- **Tri** : violet, rouge, orange, jaune, puis gris (phase qui suit le
  passage) ; à niveau égal, cyclone, vent, pluie et orages, vagues et
  submersion.

## Couleurs des watches/warnings (NHC)

Échelle bleu → magenta, reprise des cartes du NHC (bleu pour
l'avertissement de tempête tropicale, rose pour la veille d'ouragan),
sans le jaune ni le rouge réservés à la vigilance Météo-France, et loin
du Lagon de la marque. L'en-tête de la page île prend la couleur du type
le plus grave en cours ; sans watch ni warning, il garde `--header`.

| Type (terme d'origine) | Jeton | Clair : fond / texte | Veilleuse : fond / texte |
|---|---|---|---|
| Avertissement d'ouragan (Hurricane Warning) | `--nhc-hwr` | #9D174D / #FFFFFF (7,9:1) | #DB2777 / #FFFFFF (4,6:1) |
| Avertissement de tempête tropicale (Tropical Storm Warning) | `--nhc-twr` | #1D4ED8 / #FFFFFF (6,7:1) | #2563EB / #FFFFFF (5,2:1) |
| Veille d'ouragan (Hurricane Watch) | `--nhc-hwa` | #F9A8D4 / #10292E (8,4:1) | idem |
| Veille de tempête tropicale (Tropical Storm Watch) | `--nhc-twa` | #93C5FD / #10292E (8,4:1) | idem |

Le texte utilise `--on-vig-clair` / `--on-vig-fonce`. Le libellé
français est toujours écrit, suivi du terme d'origine entre parenthèses,
et de la définition du NHC : veille = conditions possibles (environ
48 h avant), avertissement = conditions attendues (environ 36 h avant).

## Isobares décoratives

Les blocs de vigilance (bloc de l'accueil, en-tête de la page île) portent
des isobares : 7 ellipses concentriques, inclinées de -18°, centrées vers
le bord droit du bloc, tracées en trait de 1,6 px dans la couleur du texte
de la vigilance (`--on-vig-clair` ou `--on-vig-fonce`) à 20–24 %
d'opacité. Elles sont purement décoratives (`aria-hidden`), ne passent
jamais sous un texte au point d'en baisser le contraste sous AA, et sont
**absentes en vigilance rouge et violette** : l'écran devient alors un
écran d'action, sans ornement.

## Typographie

Deux polices, servies depuis le domaine de Siklon par `next/font`
(sous-ensemble latin, aucune requête vers Google à l'affichage) :
- **Bricolage Grotesque** (600 à 800) : titres d'écran et de section, et
  consigne de vigilance (« Préparez-vous. »). Variable `--police-titre`,
  classe Tailwind `font-titre` ; appliquée d'office aux `h1` et `h2`.
- **Atkinson Hyperlegible Next** (400 et 700) : tout le reste, chiffres
  compris, conçue pour distinguer sans ambiguïté I, l et 1. Variable
  `--police-texte`, classe `font-sans` (par défaut). Les heures, distances et
  compteurs utilisent ses chiffres tabulaires (`tabular-nums`, vérifiés
  le 2026-12-07 : Atkinson Hyperlegible Mono est donc inutile).

| Rôle | Police | Taille | Graisse |
|---|---|---|---|
| Consigne, chiffre clé | Bricolage | 48–52 px, interlignage 0,95 | 800 |
| Titre d'écran | Bricolage | 28–40 px | 800 |
| Titre de section | Bricolage | 18–22 px | 700 |
| Corps | Atkinson Next | 16–17 px | 400 |
| Secondaire | Atkinson Next | 14 px | 400 |
| Mention, légende, onglets | Atkinson Next | 12–13 px | 400 (700 actif) |

Le corps du texte ne descend jamais sous 16 px. Les grands titres
Bricolage se resserrent (`letter-spacing` de -0,02 à -0,045 em).

## Logo et icône
Le logo fourni par le porteur (spirale et lettrage « Siklon ») est repris
tel quel, mais recoloré : son rouge et son orange sont des couleurs de
vigilance. Tracés : `src/lib/logo/traces.ts`. Maquettes : canevas
https://claude.ai/artifact/DnRE5t57qgUzCwVyaztsjz (artboards Icone, LogoApp).
La refonte G le garde tel quel, plutôt que la spirale du prototype G
(décision du porteur, 2026-12-15, #207).

- **Deux teintes** : les bras et les lettres « rouges » d'origine en
  `--text`, les bras « orange » et le « o » en `--accent`. En clair : encre
  #12181B et Lagon #0E5E6F ; en Veilleuse : #EEF0EC et turquoise #5EC4C9.
  Jamais de rouge, d'orange ni d'autre couleur.
- **Logo dans l'app** (`LogoSiklon`) : spirale puis lettrage, côte à côte,
  le lettrage aux 30/44 de la hauteur de la spirale (44 px sur l'accueil,
  36 px sur la connexion et l'inscription). Une seule image nommée
  « Siklon » pour le lecteur d'écran. Il remplace le titre texte de
  l'accueil et coiffe les pages de connexion et d'inscription.
- **Icône d'app** : la spirale seule, en blanc (`--header-text`) et
  turquoise #5EC4C9 (`--accent` Veilleuse) sur fond Lagon #0E5E6F
  (`--header`). Contraste de chaque teinte sur le fond ≥ 3:1. La spirale
  occupe 74 % de la hauteur, 56 % pour l'icône Android découpée
  (« maskable »). Fichiers : `src/app/icon.svg` (onglet), `favicon.ico`
  (16, 32 et 48 px, rendu de `icon.svg` par `scripts/favicon.mts`), PNG
  192 et 512 px, icône Android et icône Apple 180 px carrée, dessinés au build
  (`src/lib/pwa/DessinIcone.tsx`). iOS arrondit lui-même les angles.
- **Écran de démarrage** : aucun pour l'instant. iOS 27 ignore les images
  `apple-touch-startup-image` et affiche un écran blanc (clair) ou noir
  (Veilleuse) ; constaté sur un iPhone et dans le simulateur (novembre 2026).
- **Barre d'état** de l'app installée : opaque, couleur `--bg` du thème
  en cours (`theme-color`) ; le contenu ne passe ni dessous ni sous la
  barre d'accueil.

## E-mails
Connexion (US-05) et alertes (US-07), mis en page par `src/lib/emails/gabarit.ts`
(#207) : encre sur papier (`--text` sur `--bg`), mot « Siklon » en tête avec
le « o » en `--accent`, titre en Bricolage Grotesque, texte en Atkinson
Hyperlegible Next, chacune avec des polices système en repli (aucune police
téléchargée, aucune image). Lien principal en bouton `--accent` / `--on-accent`
de 44 px ; source, mention et réglages en `--text-2`. Une règle
`prefers-color-scheme: dark` passe en Veilleuse les clients qui la lisent ;
les autres inversent eux-mêmes des couleurs restées lisibles. Le texte brut
porte les mêmes informations que le HTML.

E-mails d'alerte (US-35), dans cet ordre :
- **Sujet** : le fait principal (« Guadeloupe : vigilance orange,
  préparez-vous », « Martinique : fin de la vigilance jaune »). L'aperçu,
  masqué à l'ouverture, cite les phénomènes en cause ou le retour au vert,
  puis l'heure.
- **Bandeau de niveau** : tableau arrondi (20 px, marge intérieure 20 px)
  aux couleurs de vigilance ou des watches/warnings ci-dessus, dans les
  deux thèmes. Nom de l'île en gras, consigne en titre de 30 px (graisse
  800), niveau en toutes lettres. Au retour au vert : « Pas de vigilance
  particulière », libellé de Météo-France, sur `--header`. Une entrée dans
  le rayon garde `--header` et écrit « Estimation Siklon » : jamais la
  couleur ni la consigne d'un niveau officiel.
- **Niveau précédent** : une phrase courte, une seule fois.
- **Phénomènes en vigilance** : mêmes libellés et même tri que l'US-30, une
  ligne par phénomène au moins jaune, filet `--soft`, pastille à droite
  qui écrit le niveau. Sans icône : aucune image dans un e-mail.
- **Source et heure** : chaque heure est suivie de son fuseau (« 16 h 42,
  heure de la Guadeloupe »), et précédée de la date si elle n'est pas du
  jour.
- **Bouton** : il dit où il mène (« Voir quoi faire », « Voir la
  Martinique », « Voir la fiche de Kyle »).

## Formes et espacements
- Rayons : 12 / 16 / 20 / 24 px ; boutons et pastilles en pilule.
- Espacements : 4 / 8 / 12 / 16 / 24 px ; marges d'écran 16–18 px.
- Zones tactiles : 44 px minimum, 48–52 px pour les actions principales.
- Listes en lignes séparées par un filet `--soft` plutôt qu'en cartes.
- Pastille de catégorie : rond de 46 px, chiffre de la catégorie.

## Navigation
Barre d'onglets fixe en bas de l'écran (`BarreNavigation`), pleine
largeur, fond `--bg`, filet `--soft` au-dessus, marge basse de la zone
sûre de l'iPhone. Onglets de largeur égale, icône en trait au-dessus du
libellé. Quatre onglets (décision 7) : **Accueil**, **Carte**,
**Alertes**, **Compte**. L'onglet actif a son icône sur une pastille
`--accent` (icône `--on-accent`) et son libellé en `--text` gras ; les
autres sont en `--text-2`. Chaque onglet mesure au moins 52 px de haut.

Accueil mène à `/` (en cours aussi sur la liste et les pages des îles et
l'historique), Carte à `/carte` (en cours aussi sur les fiches des
systèmes), Alertes à `/alertes` (US-29, #202 : le fil complet de ce qui a
changé, filtré par l'adresse `?ile=…` ou `?systeme=…`), Compte à
`/compte`. Sans compte, l'île choisie est mémorisée
un an sur le téléphone (cookie `siklon-ile`).

## En-tête
En haut de chaque page (`EnTete`, US-32, #223), dans le flux (pas fixe),
aligné à droite dans la colonne de 448 px : le lien **Confidentialité**
(bouclier en trait + mot, `--accent` souligné ; `--text` gras et
`aria-current` sur la page elle-même), puis, à l'extrême droite, le choix
de langue : drapeau de la langue d'arrivée suivi de son nom écrit dans
cette langue (« English », « Français »), en `--accent` souligné. Cibles
de 44 px au moins, texte 14 px. Le lien d'évitement passe avant l'en-tête.
Il n'y a plus de pied de page.

Drapeaux : France pour le français, Royaume-Uni pour l'anglais, SVG
simplifiés de 24 × 16 px, coins de 3 px, liseré `--soft`. Ce sont les
**seules couleurs hors jetons** de l'app (décision du 2026-12-11) : un
drapeau ne se reconnaît qu'à ses vraies couleurs. Ils restent décoratifs
(`aria-hidden`) et toujours accompagnés du nom de la langue, jamais
seuls ; jamais d'emoji drapeau.

## Carte
- Carte réelle et interactive (zoom, déplacement), centrée par défaut sur
  l'île suivie et le système le plus proche, stylée avec les jetons
  `--map-*`. Bibliothèque envisagée : MapLibre GL avec un fond OpenFreeMap
  ou Protomaps (dépendance à valider avant ajout).
- Cône et trajectoire tracés à partir des fichiers officiels du NHC.
- Zone de surveillance (`RADIUS_WATCH_KM`) en cercle pointillé autour de
  l'île choisie (US-28) : trait `--text-2` sur halo `--surface`. Île
  choisie : anneau épais `--accent` et son nom ; autres îles suivies :
  petit anneau `--accent`. Une phrase sous les boutons dit ce qu'est le
  cercle.
- Boutons des îles, au-dessus de la carte : rangée qui défile, pastilles de
  44 px ; île choisie en `--text` sur `--bg` inversés, les autres au
  contour `--text-2`.
- Carte simplifiée en SVG en secours quand la connexion est trop faible
  (US-14) : MapLibre en échec, pas prête après `DELAI_CARTE_INTERACTIVE_S`,
  ou économiseur de données et 2G signalés par le téléphone (MapLibre n'est
  alors pas téléchargée). Fond `--map-sea`, trajectoire prévue (trait
  `--text` sur halo `--surface`), îles du référentiel en points nommés
  (noms omis faute de place, jamais superposés), marqueurs des systèmes
  identiques à ceux de la carte interactive. Pas de trait de côte. Une
  phrase sous le dessin dit pourquoi la carte est simplifiée.
- Carte d'une saison (page « Saisons », US-18) : SVG rendu côté serveur,
  fond `--map-sea` et terres `--map-land`, une trace par système nommé
  selon son intensité maximale. Tempête : trait `--text` ; ouragan
  (catégories 1 et 2) : trait `--danger` ; ouragan majeur (3 et plus) :
  trait `--danger` deux fois plus épais. Jamais de couleur de vigilance.
  Chaque trace a un liseré `--map-sea` et un point à son intensité
  maximale, où s'écrivent son nom et sa catégorie (« Isaias · cat. 3 »),
  en haut à droite d'abord, puis aux trois autres coins ; un nom sans
  place est omis, et la légende renvoie alors à la liste des systèmes.
  La légende montre les trois traits avec leur nom.

## Historique (#206)
Le prototype G n'a pas d'écran d'historique : ces pages reprennent son vocabulaire.
- **Retour** (`LienRetour`) en tête : chevron en trait et texte `--accent` gras, 44 px.
- **Titres** : 32 px pour la liste des îles et l'historique d'une île, 40 px pour la fiche d'une
  tempête ; sections en 22 px. Pas de cartes encadrées : sections sur `--bg`, listes et chiffres
  en lignes séparées par un filet `--soft` (îles en lignes de 56 px avec chevron).
- **Fiche d'une tempête** : retour, titre, carte de la trajectoire, chiffres (intensité,
  période, passage près de l'île), « Mesuré sur l'île », « Catastrophe naturelle », points de
  la trajectoire derrière un bouton pilule, source.
- **Carte de la trajectoire** (SVG) : tracé à l'encre `--text` sur un liseré `--map-sea`, points
  d'ouragan en carrés `--danger`, autres points en ronds `--text-2`, chacun bordé de `--map-sea`
  (2 px) : 3:1 au moins sur la mer comme sur les terres, en clair et en Veilleuse.
- **Saison à risque** : barres à l'encre `--text` ; la saison officielle a un fond `--soft` et,
  pour le 3:1, un filet `--text-2` de 4 px sous ses mois, repris dans la légende.

## Fiche d'un système (#206)
D'après le prototype G, aucune fonction ne change :
- **Retour** vers la carte (`LienRetour`), puis le **nom** en titre de 40 px, sa catégorie en gras
  à côté, et dessous, en `--text-2` 14 px avec une horloge, l'avis NHC, son heure et son ancienneté
  (« Avis NHC n° 14 · 10 septembre à 11 h 00 · il y a 2 h »).
- **Carte** du système seul (`CarteSystemes` en mode fiche, 192 px de haut), avec sa trajectoire et
  son cône. La pastille de chaque système porte un liseré `--map-sea` de 2 px : son contour rouge ou
  Lagon n'a que 1,0 à 1,5:1 sur les terres (3:1 en clair et en Veilleuse). Le cône et la trajectoire
  gardent leur halo `--surface`.
- **Quatre chiffres** en lignes de 44 px séparées par un filet `--soft` : libellé `--text-2` à
  gauche, valeur en gras à droite ; le déplacement a une flèche tournée vers sa direction.
- Puis « Pour vos îles » (US-27), la chronologie des alertes (US-09) et les valeurs d'origine du NHC.
- **Actions** : « Avis complet (NHC) », pilule de 52 px à l'encre (`--text` sur `--bg` inversés),
  et « Partager », rond de 52 px au contour `--text` (nom accessible « Partager cette alerte »).
- La source datée de l'avis termine la fiche.

## Compte et pages simples (#206)
Pages sans équivalent dans le prototype G, composées avec son vocabulaire et celui de l'historique.
- **Titre d'écran** (`TitreEcran`, `src/components/ecran/`) : Bricolage 32 px, 800, resserré, suivi
  au besoin d'une phrase d'introduction en `--text-2`.
- **Retour** (`LienRetour`) en tête des pages du compte : « Retour au compte » (connexion,
  inscription, confirmation, nouveau mot de passe, guide « écran d'accueil »), « Retour à la
  connexion » (mot de passe oublié). Pas de retour sur « Compte supprimé » : le compte n'existe plus.
- **Formulaires** posés sur le fond, sans carte : champs `--surface` au contour `--field`, action
  principale en pilule `--accent` de 52 px, bouton Google de 52 px au contour `--field`.
- **Liste des îles** : lignes de 56 px séparées par un filet `--soft`, nom en `--accent` et chevron,
  comme la liste de l'historique.
- **Confidentialité** : sections séparées par un filet `--soft`, titres de section en 22 px.
- **Guide « écran d'accueil »** : étapes en lignes séparées par un filet, numéro dans un rond à
  l'encre (`--text` / `--bg`) ; le Lagon ne marque que l'élément à toucher dans l'illustration.
- **Page introuvable** et **Compte supprimé** : titre, phrase, action principale de 52 px.
- L'ancienne page « alerte » d'une île est fondue dans l'onglet Alertes (décision du porteur du
  2026-12-16) : `/iles/<île>/alerte` redirige vers `/alertes?ile=<île>`, et les liens « Fil des
  alertes » de la page de l'île y mènent. Le bandeau de vigilance reste sur la checklist.

## Accessibilité
- Vrais éléments interactifs (`button`, `a`, `input` avec `label`),
  `aria-label` sur les boutons à icône seule, `aria-pressed` sur les
  bascules et `role="switch"` sur les interrupteurs.
- Les états ne reposent jamais sur la couleur seule : texte, position ou
  icône les accompagnent toujours.
- Icônes en trait (SVG en ligne), jamais d'emoji.
- Pendant un envoi, le bouton reste à sa place dans le parcours du clavier :
  `BoutonEnvoi` (`aria-disabled`), jamais `disabled`, qui lui retirerait le focus.
