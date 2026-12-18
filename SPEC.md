# Siklon : spécification V1

## Objectif
Permettre aux habitants des Antilles de suivre les cyclones en cours, de
savoir quand et comment un système menace leur île, de s'y préparer, et de
consulter l'historique des cyclones passés près de chez eux.

## Périmètre V1

| Sujet | Décision |
|---|---|
| Zone | Bassin Atlantique entier (tous les systèmes suivis par le NHC), avec un focus sur les îles des Antilles |
| Temps réel | Flux NHC `CurrentStorms.json` et produits associés (avis, cône, prévisions de trajectoire) |
| Historique | HURDAT2 (trajectoire, vents, pression toutes les 6 h) et mesures des stations Météo-France des îles françaises (US-19), importés dans Postgres |
| Alertes | Vigilance Météo-France (vert, jaune, orange, rouge, violet, gris) pour Guadeloupe, Martinique, Saint-Martin et Saint-Barthélemy ; watches/warnings NHC pour les autres îles |
| Comptes | Oui : inscription, îles suivies, préférences de notification, checklist personnelle |
| Authentification | Compte Google ou email + mot de passe, via la bibliothèque Better Auth |
| Notifications | Web push (canal principal des alertes), email via Brevo (authentification et complément des alertes) |
| Langues | Français et anglais |
| Cible | Mobile d'abord, utilisable avec une connexion faible |

## User stories

Le « visiteur » n'a pas de compte ; l'« utilisateur » est connecté.

### US-01 : Voir les systèmes actifs sur une carte
En tant que visiteur, je veux voir sur une carte tous les systèmes actifs de
l'Atlantique, afin de savoir d'un coup d'œil si une menace existe.
- La carte affiche chaque système du flux NHC avec son nom, son type
  (dépression, tempête, ouragan) et sa catégorie.
- La trajectoire prévue et le cône d'incertitude sont affichés.
- Si aucun système n'est actif, un message l'indique clairement.
- L'heure du dernier avis NHC est affichée ; au-delà de 6 h sans mise à
  jour, un avertissement « données possiblement obsolètes » apparaît.
- La page reste utilisable sur un écran de 360 px de large.

### US-02 : Consulter la fiche d'une tempête active
En tant que visiteur, je veux ouvrir la fiche d'un système, afin de
connaître son intensité et son déplacement.
- La fiche affiche : vents maximaux soutenus, pression centrale, direction
  et vitesse de déplacement, position, catégorie.
- Elle affiche le numéro et l'heure de l'avis NHC, avec un lien vers
  la source officielle.
- Les unités sont affichées dans le système métrique, avec les valeurs
  d'origine du NHC (nœuds, mph) consultables.

### US-03 : Savoir dans combien de temps un système menace mon île
En tant que visiteur, je veux choisir une île et voir quand le système le
plus proche pourrait l'atteindre, afin d'organiser ma préparation.
- Pour chaque système actif dont la trajectoire prévue passe dans le rayon
  de menace de l'île, l'app affiche l'heure estimée du plus proche passage
  et la distance prévue.
- L'estimation est calculée à partir des positions prévues par le NHC
  (12 h, 24 h, 36 h, 48 h, 72 h, 96 h, 120 h) et présentée comme une
  estimation, avec l'heure de l'avis utilisé.
- Si aucun système ne menace l'île, l'app l'indique.
- Le rayon de menace est `RADIUS_WATCH_KM`, mesuré depuis le point de
  référence de l'île (voir « Constantes et référentiels »).

### US-04 : Consulter l'historique des cyclones d'une île
En tant que visiteur, je veux voir la liste des cyclones passés près d'une
île, afin de connaître le risque historique.
- La liste contient les cyclones HURDAT2 dont la trajectoire passe à moins
  de `RADIUS_IMPACT_KM` du point de référence de l'île, du plus récent au
  plus ancien.
- Chaque entrée affiche : nom, année, intensité maximale près de l'île,
  distance minimale et date du plus proche passage.
- La fiche d'un cyclone historique affiche sa trajectoire complète sur
  une carte.
- La liste peut être filtrée par catégorie et par période.

### US-05 : Créer un compte et suivre des îles
En tant que visiteur, je veux créer un compte et choisir les îles que je
suis, afin de recevoir des informations ciblées.
- L'inscription et la connexion se font avec un compte Google, ou avec
  un email et un mot de passe.
- Avec email et mot de passe : l'adresse est confirmée par un lien envoyé
  par email avant toute notification ; le mot de passe fait au moins
  12 caractères, n'est jamais stocké en clair, et peut être réinitialisé
  par un lien envoyé par email.
- Les tentatives de connexion répétées sont limitées.
- L'utilisateur choisit sa langue (FR ou EN) à l'inscription.
- L'utilisateur peut suivre une ou plusieurs îles et les retirer.
- L'utilisateur peut supprimer son compte et toutes ses données.

### US-06 : Voir le niveau d'alerte en cours de mon île
En tant que visiteur, je veux voir le niveau d'alerte officiel actuel
d'une île, afin de savoir quelle conduite adopter.
- Pour Guadeloupe, Martinique, Saint-Martin et Saint-Barthélemy : le
  niveau de vigilance Météo-France en cours, avec sa couleur et son
  libellé officiel. Aux Antilles, vigilance et alerte cyclonique forment
  un seul dispositif : ce flux suffit.
- Pour une autre île : les watches/warnings NHC en cours.
- La source et l'heure de mise à jour sont affichées.
- Sans alerte en cours, l'app l'indique.

### US-07 : Recevoir une notification quand mon île est menacée
En tant qu'utilisateur, je veux être prévenu quand une île que je suis
est menacée, afin de ne rien manquer même sans ouvrir l'app.
- Une notification est envoyée quand un système entre dans le rayon de
  menace d'une île suivie (US-03), et à chaque changement de niveau
  d'alerte de cette île (US-06).
- L'utilisateur choisit ses canaux : web push, email, ou les deux. Le web
  push est proposé en premier comme canal recommandé pour les alertes.
- Si le quota d'envoi d'emails est atteint, les emails d'authentification
  restent prioritaires sur les emails d'alerte, et l'échec est journalisé.
- Une même alerte n'est pas envoyée deux fois par le même canal.
- Chaque notification contient le lien vers la fiche concernée et la
  source officielle.
- La notification d'entrée dans le rayon de menace explique ce que ce
  rayon signifie, par exemple : « Ce système est prévu à moins de 300 km
  de votre île. Pour un cyclone de taille moyenne, cette alerte arrive
  avant que les vents de tempête n'atteignent l'île : c'est le moment de
  se préparer. » Le chiffre affiché provient de `RADIUS_WATCH_KM`.

### US-08 : Suivre une checklist de préparation
En tant qu'utilisateur, je veux une liste de choses à faire et à acheter
adaptée au niveau d'alerte, afin de me préparer sans rien oublier.
- La checklist de base existe pour chaque niveau d'alerte et provient des
  guides officiels (préfectures, Croix-Rouge) ; chaque élément cite sa
  source. Le contenu est relu et validé par le porteur du projet.
- La checklist affichée correspond au niveau d'alerte en cours de l'île
  choisie.
- L'utilisateur peut cocher des éléments, en ajouter et masquer ceux qui
  ne le concernent pas ; son état est conservé dans son compte.
- Un visiteur voit la checklist de base sans pouvoir l'enregistrer.

### US-09 : Garder l'historique des alertes
En tant que visiteur, je veux voir quand les niveaux d'alerte ont été
déclenchés pour une île et combien de temps ils ont duré.
- À partir de la mise en ligne de la V1, l'app enregistre chaque
  changement de niveau d'alerte (US-06) : île, niveau, début, fin, source.
- Pour un cyclone, la fiche affiche la chronologie des alertes de l'île
  et la durée de chaque niveau.
- Les alertes antérieures à la mise en ligne ne sont pas couvertes
  (voir hors périmètre).

### US-10 : Utiliser l'app en français ou en anglais
En tant que visiteur, je veux choisir ma langue, afin de comprendre toutes
les informations.
- Toute l'interface, les checklists et les notifications existent en
  français et en anglais.
- La langue par défaut suit celle du navigateur ; le choix est conservé.
- Les libellés officiels (vigilance, watches/warnings) sont traduits
  sans perdre le terme d'origine.

### US-11 : Avoir des données à jour
En tant que visiteur, je veux que les informations affichées soient les
plus récentes publiées, afin de ne pas me préparer sur une situation
dépassée.
- Le flux NHC `CurrentStorms.json` est interrogé au moins toutes les
  15 minutes.
- Le fichier de contrôle de la vigilance Météo-France est lu chaque minute ;
  le flux n'est téléchargé que si son checksum a changé.
- Un changement détecté (nouvel avis, nouveau niveau de vigilance) déclenche
  les notifications (US-07) sans attendre le cycle suivant.
- Si une source ne répond pas, l'app continue d'afficher la dernière donnée
  connue avec son heure, et un avertissement indique que la mise à jour a
  échoué.

### US-12 : Savoir d'où viennent les informations
En tant que visiteur, je veux voir la source de chaque information et le
rappel des consignes officielles, afin de savoir à qui me fier.
- Chaque donnée affichée indique sa source (NHC, Météo-France, HURDAT2) et
  son heure de mise à jour.
- Chaque fiche renvoie par un lien vers la source officielle.
- La mention « Siklon ne remplace pas les consignes officielles. Suivez
  les autorités locales. » est visible sur chaque page.

### US-13 : Maîtriser mes données personnelles
En tant qu'utilisateur, je veux savoir quelles données Siklon garde et
pouvoir les contrôler, afin d'utiliser l'app en confiance (RGPD).
- Aucune notification n'est envoyée sans consentement explicite ; la
  permission web push n'est demandée qu'après une action de l'utilisateur.
- L'utilisateur peut télécharger ses données (îles suivies, préférences,
  checklist) dans un fichier.
- La suppression du compte (US-05) efface toutes ses données, y compris
  chez le service d'envoi d'emails.
- Une page de confidentialité, accessible sans compte, explique les données
  collectées, leur usage et leur durée de conservation.
- Aucun secret (clés d'API, mots de passe) n'est présent dans le code : ils
  sont stockés dans les secrets Vercel et GitHub.

### US-14 : Utiliser l'app avec une connexion faible
En tant que visiteur pendant un cyclone, je veux que l'app s'affiche
rapidement même avec un réseau dégradé, afin d'obtenir l'information
quand j'en ai besoin.
- La première page utile s'affiche en moins de 3 s sur une connexion 3G.
- Si la carte interactive ne se charge pas, une carte simplifiée s'affiche
  à la place (voir DESIGN.md).
- Les informations essentielles (niveau de vigilance, passage au plus
  près dit en mots, voir US-25) s'affichent avant la carte : sur l'accueil
  `/`, rendu par le serveur (US-24) ; `/carte` commence par la liste des
  systèmes (décision du 2026-12-15).

### US-15 : Utiliser l'app quelles que soient mes capacités
En tant que visiteur malvoyant, daltonien ou utilisant un lecteur d'écran,
je veux pouvoir lire et utiliser toute l'app, afin de recevoir les mêmes
informations que tout le monde.
- Tous les textes respectent un contraste AA (4,5:1), les éléments
  graphiques 3:1.
- Les zones tactiles font au moins 44 px ; le corps du texte au moins 16 px.
- Toutes les actions sont utilisables au clavier et au lecteur d'écran
  (libellés sur les boutons, champs et icônes).
- Aucune information ne repose sur la couleur seule : chaque niveau de
  vigilance est aussi écrit en toutes lettres.

### US-16 : Utiliser l'app en mode sombre
En tant que visiteur, je veux un affichage sombre la nuit ou pendant une
coupure de courant, afin de ménager mes yeux et ma batterie.
- Le thème suit le réglage du téléphone (clair ou sombre).
- Un bouton permet de forcer le thème clair ou sombre ; le choix est
  conservé. Depuis la refonte G (#196) : bouton Auto / Clair / Veilleuse
  de la page Compte, le sombre devenant « Veilleuse » en noir pur.
- En mode sombre, tous les contrastes restent AA et l'en-tête de la page
  île garde la couleur de la vigilance en cours (voir DESIGN.md).

## Évolutions après la V1
Issues #126 à #131. L'ordre de livraison reste à fixer. Les maquettes
sont dans le canevas « Siklon · US-17 à US-22 » (lien dans chaque issue).

### Refonte G · Isobare (#196 à #202)
Direction graphique adoptée le 2026-12-07 (DESIGN.md), livrée par étapes,
sans changer les fonctions des écrans :
1. #196 : fondations (DESIGN.md, polices Bricolage Grotesque et Atkinson
   Hyperlegible Next, thème Veilleuse et bouton Auto / Clair / Veilleuse,
   barre d'onglets ; l'onglet Alertes, 4e onglet de la décision 7,
   est venu avec sa page dans l'US-29) ;
2. puis un écran par US : US-24 (#197), US-26 (#199), US-25 (#198),
   US-27 (#200), US-28 (#201), US-29 (#202) ;
3. ensuite US-18 à US-22 dans le nouveau style, et la fin de l'US-15.

### US-24 : Voir d'un coup d'œil la consigne de mon île (#197)
En tant qu'habitant d'une île suivie, je veux voir dès l'ouverture de
l'app la vigilance de mon île et la consigne à suivre, afin de savoir en
une seconde si je dois agir.
- L'onglet Accueil est `/` (l'app installée s'ouvre dessus, manifeste
  `start_url: "/"`) ; la carte passe à `/carte` (décision A du 2026-12-07).
- Un grand bloc par île, à la couleur de la vigilance en cours (DESIGN.md) :
  nom de l'île, niveau en toutes lettres, consigne en une phrase, source et
  heure du bulletin ; tout le bloc mène à la page de l'île. Îles suivies
  par le NHC : veille « Conditions possibles : préparez-vous. »,
  avertissement « Conditions attendues : protégez-vous. » (devenu, avec
  l'US-27, « suivez les consignes des autorités de <île> »).
- Sans compte, le visiteur choisit une île, mémorisée un an dans le cookie
  `siklon-ile` (httpOnly, lax), lu par le serveur (décision B). Avec un
  compte, un bloc par île suivie, dans l'ordre de la liste ; le classement
  est venu avec l'US-27 (décision C).
- Sans système actif : « Rien à signaler », l'heure de la dernière
  vérification NHC et un conseil de saison (`DEBUT_SAISON` à `FIN_SAISON`,
  heure des Antilles) : « Saison cyclonique en cours : vérifiez votre
  kit. » ou « La saison reprend le 1er juin : préparez votre kit. ».
- Isobares décoratives seulement en dessous du rouge (absentes en rouge,
  violet et sous avertissement NHC).
- Livraison 2 : sous le bloc, le système le plus proche (`MenaceIle`) et
  les deux derniers changements d'alerte de l'île (US-09) (décision D).
  Décisions du 2026-12-15 : un groupe par île (bloc ou écran d'action,
  passage en mots de son système le plus proche, ses deux derniers
  changements), sans section commune aux îles ; sans système actif, les
  changements restent sous leur île et « Rien à signaler » vient une seule
  fois, après les îles. Le résumé des îles suivies quitte `/carte` :
  l'accueil le montre déjà.

### US-25 : Savoir en mots quand le cyclone passera au plus près (#198)
En tant qu'habitant d'une île menacée, je veux lire en mots quand le
cyclone passera au plus près de mon île et à quelle distance, afin de
comprendre la menace sans interpréter des chiffres trop précis.
- Chronologie, sur la trajectoire prévue interpolée par quarts d'heure :
  passage sous `RADIUS_WATCH_KM`, plus proche passage, éloignement ;
  l'étape en cours est « Maintenant » (distance du moment arrondie aux
  50 km supérieurs), les étapes passées disparaissent.
- Moments relatifs à l'heure locale de l'île : « ce matin », « cet
  après-midi », « ce soir », « cette nuit », « demain matin », « samedi
  soir », « dans la nuit de vendredi à samedi » ; de 0 h à 6 h, c'est la
  nuit qui suit la veille. Distances arrondies à 50 km (« moins de
  50 km » en dessous), direction en 8 secteurs.
- Petite ligne exacte (« vendredi 11 sept. vers 3 h · environ 180 km de
  Pointe-à-Pitre »), phrase d'incertitude, avis NHC d'origine et son
  heure, mention « Estimation Siklon » ; le partage garde les heures
  absolues (décision du 2026-11-27).
- Accueil (livraison 1) : à la place du lien vers la carte, le système
  qui passe le plus près de l'île en tête ; les autres systèmes dans le
  rayon sont nommés en une ligne ; sans système dans le rayon, une phrase
  le dit ; le lien vers la carte reste dessous (décisions du 2026-12-11).
- Page de l'île (livraison 2) : chaque système menaçant garde sa carte
  (pastille, nom, catégorie), dont la chronologie remplace l'affichage de
  l'US-03 (délai en heures et phrase de passage). Les moments sont dits par rapport à
  l'heure du serveur à la requête. Le partage et les notifications gardent
  les heures absolues.
- En-tête d'alerte de la page de l'île (US-33, #228) : en alerte, avec un
  passage à venir, il dit « Kyle passera au plus près cette nuit
  (estimation Siklon, avis NHC n° 14). » (en anglais « Kyle will pass
  closest tonight (Siklon estimate, NHC advisory 14). ») à la place du
  délai en heures. Même calcul (`momentEnMots`), même heure du serveur à la
  requête et même heure locale de l'île que la carte du système ; la phrase
  disparaît quand l'heure estimée du passage est atteinte. Le partage et
  les notifications gardent les heures absolues.

### US-27 : Suivre plusieurs îles classées par gravité (#200)
En tant qu'utilisateur qui suit plusieurs îles, je veux voir mes îles
classées de la plus menacée à la moins menacée, afin de savoir laquelle
demande mon attention en premier.
- Ordre Siklon (décision 6 de la refonte G), le même que l'US-28 : violet,
  rouge, avertissement d'ouragan NHC, orange, avertissement de tempête,
  veille d'ouragan, jaune, veille de tempête, rien ; à égalité, l'île où
  un système passe au plus près (distance de l'estimation Siklon, dans
  `RADIUS_WATCH_KM`), puis l'ordre de la liste. L'accueil dit que cet
  ordre est proposé par Siklon et n'est pas une équivalence officielle
  entre Météo-France et le NHC.
- Livraison 1, accueil (décisions du 2026-12-15) : seule l'île en tête
  garde son groupe de l'US-24 (bloc, ou écran d'action si elle est en
  rouge, en violet ou sous avertissement NHC ; passage en mots ; deux
  derniers changements). Les autres suivent sous « Vos autres îles », une
  ligne compacte chacune : niveau écrit sur sa couleur, nom et consigne,
  passage du système le plus proche en une phrase (estimation Siklon et
  avis NHC), source et heure ; la ligne ouvre la page de l'île. Leurs
  changements restent dans « Tout le fil ». Une île sous avertissement de
  tempête classée après une vigilance orange n'a donc pas d'écran d'action.
- Île sans vigilance Météo-France sous avertissement NHC : « Conditions
  attendues : suivez les consignes des autorités de <île>. » (bloc,
  écran d'action et ligne).
- Livraison 2 : la fiche d'un système et son partage donnent une ligne
  par île suivie (« Pour vos îles »).

### US-28 : Centrer la carte sur une de mes îles (#201)
En tant qu'utilisateur qui suit plusieurs îles, je veux centrer la carte
sur l'une de mes îles avec son cercle de surveillance, afin de voir où
passe le système par rapport à elle.
- Au-dessus de la carte, un bouton par île suivie à partir de deux îles ;
  celui de l'île choisie est marqué. Une seule île suivie, ou l'île
  mémorisée d'un visiteur (`siklon-ile`), a son cercle sans bouton. Sans
  île, la carte reste celle des systèmes (décisions du 2026-12-11).
- L'île choisie a un cercle de `RADIUS_WATCH_KM` et son nom ; les autres
  îles suivies, un simple repère. Choisir une île recadre la carte sur son
  cercle, le système le plus proche d'elle et sa prévision.
- Au départ : l'île de l'adresse (`/carte?ile=<identifiant>`, suivie ou
  non, pour venir de sa page), sinon la plus grave des îles suivies ; à
  gravité égale, la plus proche d'un système, puis la première de la liste.
- Échelle de gravité commune à Météo-France et au NHC : violet, rouge,
  avertissement d'ouragan, orange, avertissement de tempête, veille
  d'ouragan, jaune, veille de tempête, puis sans alerte.
- La liste des systèmes donne la distance de chacun à la ville de
  référence de l'île choisie (position actuelle, arrondie à 10 km,
  « estimation Siklon ») : c'est l'équivalent texte de la carte.
- La carte de secours (US-14) montre le même cercle et les mêmes repères.
- Hors périmètre : plusieurs cercles en même temps.

### US-29 : Voir ce qui a changé dans un seul fil (#202)
En tant qu'utilisateur, je veux voir dans un seul fil tout ce qui a
changé pour mes îles et les systèmes actifs, afin de rattraper en un coup
d'œil ce que j'ai manqué.
- Le fil vient de l'historique des alertes (US-09) : chaque début ou fin de
  vigilance Météo-France, de veille ou d'avertissement du NHC, à l'heure
  enregistrée, avec sa source ; rien n'est déduit ni inventé.
- Accueil : sous chaque île, ses 2 derniers changements ; après les îles,
  un seul lien « Tout le fil » vers l'onglet Alertes.
- Onglet Alertes (`/alertes`) : tout le fil des îles suivies (sans compte,
  l'île mémorisée `siklon-ile`), du plus récent au plus ancien. Filtres
  Tout, une île (à partir de deux), un système (nom du flux NHC s'il est
  actif, sinon son identifiant NHC), gardés dans l'adresse
  (`?ile=…`, `?systeme=…`). Une ligne NHC ouvre la fiche du système, une
  ligne Météo-France la page de l'île.
- Livraison 3 : pour chaque île menacée (trajectoire prévue dans
  `RADIUS_WATCH_KM`), le fil montre aussi l'entrée et la sortie du système
  dans ce rayon, marquées « Estimation Siklon » avec l'avis NHC d'origine,
  et ses changements de catégorie (stade NHC, catégorie Saffir-Simpson)
  annoncés par un avis du NHC, à l'heure de l'avis. Enregistrés par la
  vérification planifiée (table `evenements_systemes`), seulement d'après
  le flux et les positions lus en direct ; un système disparu du flux n'est
  pas déclaré sorti. Ces lignes ouvrent la fiche du système.

### US-17 : Connaître la saison à risque de mon île
En tant que visiteur, je veux voir à quels mois les cyclones passent près
de mon île, afin de savoir quand être le plus vigilant.
- La page historique d'une île affiche un bloc « Saison à risque » : un
  graphique de 12 barres, une par mois, qui compte les passages HURDAT2 à
  moins de `RADIUS_IMPACT_KM` du point de référence (même règle que US-04).
- Un cyclone compte une fois, au mois de son plus proche passage.
- La saison officielle (`DEBUT_SAISON` à `FIN_SAISON`) est repérée ; les
  mois hors saison restent affichés, même à zéro.
- Une phrase calculée résume le graphique (« 7 passages sur 10 entre
  mi-août et fin septembre ») ; un tableau des 12 mois sert d'équivalent
  texte (US-15).
- Le bloc cite HURDAT2, la période utilisée et la date du dernier import.
- Les barres utilisent les jetons de DESIGN.md, jamais une couleur de
  vigilance.
- Période : de `ANNEE_DEBUT_SAISON_RISQUE` (1966, ère satellite) à la
  dernière saison importée ; découpage en 12 mois ; la phrase cite la plus
  courte suite de mois qui regroupe au moins `PART_SAISON_RISQUE` des
  passages (« X passages sur 10 », chiffres exacts sous 10 passages).

### US-18 : Voir le bilan de la saison en cours et de la dernière saison terminée
En tant que visiteur, je veux voir le bilan de la saison en cours et celui
de la dernière saison terminée, afin de savoir si la saison est calme ou
active.
- Une page « Saisons » affiche les deux bilans ; hors saison, la dernière
  saison terminée passe en premier.
- Chaque bilan compte les tempêtes nommées, les ouragans et les ouragans
  majeurs (catégorie 3 et plus) du bassin Atlantique, et les compare aux
  moyennes `MOYENNE_TEMPETES_NOMMEES`, `MOYENNE_OURAGANS` et
  `MOYENNE_OURAGANS_MAJEURS`.
- Chaque bilan liste ses systèmes (nom, dates, intensité maximale, îles
  approchées à moins de `RADIUS_IMPACT_KM`) et montre leurs trajectoires
  sur une carte ; chaque ligne ouvre la fiche du système.
- La saison en cours est marquée « données provisoires » tant qu'elle
  n'est pas dans HURDAT2 ; la source et l'heure de mise à jour sont
  affichées.
- La page d'accueil affiche un résumé d'une ligne qui mène à la page.
  Décision du 2026-12-16 : en dernier sur l'accueil, avant la mention
  officielle, avec sa source et son heure dessous ; jamais sur l'écran
  d'action (rouge ou violet) ; chargé à part, il ne retarde pas la consigne.
- Les comparaisons sont écrites en toutes lettres (« 2 de plus que la
  moyenne »), pas seulement en couleur.
- Décisions du 2026-12-07 :
  - une saison absente de HURDAT2 se lit dans les « best tracks »
    provisoires du NHC (b-decks ATCF, `ftp.nhc.noaa.gov/atcf/btk/`, puis
    `atcf/archive/<année>/` compressés), à la demande, en cache une heure ;
    la fiche historique d'un de ses systèmes lit aussi son b-deck ;
  - la page montre la plus récente saison commencée (au 1er juin, ou dès
    une tempête nommée formée avant), puis la précédente ; une saison est
    « en cours » jusqu'au 30 novembre inclus, heure des Antilles ;
  - seuls les systèmes nommés (tempête tropicale ou subtropicale et plus)
    sont comptés et listés ; l'intensité maximale ne tient compte que des
    phases tropicales ou subtropicales.
- Livraisons : 1. page, bilans, liste et fiches (#127) ; 2. carte des
  trajectoires ; 3. résumé sur l'accueil, après la refonte de l'accueil.

### US-19 : Voir ce qui a été mesuré sur mon île pendant un cyclone passé
En tant que visiteur, je veux voir le vent et la pression mesurés sur mon
île pendant un cyclone passé, afin de comprendre ce que l'île a vraiment
subi.
- La fiche d'un cyclone historique ouverte depuis une île affiche la
  rafale maximale, le vent moyen maximal et la pression minimale, avec la
  station et l'heure locale de chaque valeur. Une heure dont la minute n'a
  pas été notée est signalée comme approchée.
- Les valeurs viennent des données horaires de Météo-France (voir
  « Stations de mesure Météo-France »), sur la période où le centre était
  à moins de `RADIUS_WATCH_KM` de l'île.
- Si la station n'a pas relevé toutes les heures de la période (panne,
  relevés toutes les 3 h), le bloc donne le nombre d'heures relevées et
  prévient que la vraie valeur a pu être plus forte (ou plus basse).
- Une phrase compare la rafale mesurée au vent HURDAT2 autour du centre
  quand il était au plus près de l'île (vent interpolé entre deux points).
  Elle est absente si l'une des deux valeurs manque. Si la rafale est la
  plus forte, la phrase explique qu'elle ne dure que quelques secondes,
  alors que le vent du NHC est une moyenne sur une minute.
- Sans mesure (saison non couverte, station en panne, île non française),
  le bloc l'écrit ; aucune valeur n'est estimée.
- Un script calcule ces extrêmes et les importe dans Postgres
  (`npm run import:mesures -- <dossier>`), à relancer après chaque import
  HURDAT2 : les trajectoires fixent les heures retenues.

### US-20 : Savoir si ma commune a été reconnue en catastrophe naturelle
En tant qu'habitant d'une île française, je veux savoir si ma commune a
été reconnue en état de catastrophe naturelle après un cyclone, afin de
faire valoir mes droits auprès de mon assureur.
- La fiche d'un cyclone historique ouverte depuis une île française liste
  les communes reconnues pour un événement qui recoupe le passage du
  cyclone, avec le type et les dates de l'arrêté (signature et
  publication au Journal officiel). Le passage, ce sont les jours locaux
  où le centre était à moins de `RADIUS_WATCH_KM` de l'île (comme US-19).
- La page historique de l'île affiche le nombre d'arrêtés liés aux
  cyclones sur `PERIODE_BILAN_CATNAT_ANS` ans et la date du dernier : les
  arrêtés distincts (`id_gaspar`) rapprochés d'au moins un cyclone HURDAT2
  par la même règle que la fiche, et publiés au Journal officiel depuis le
  jour même, `PERIODE_BILAN_CATNAT_ANS` ans plus tôt (heure de l'île). Les
  cyclones de la saison en cours ne comptent qu'après leur entrée dans
  HURDAT2. Saint-Martin et Saint-Barthélemy, absents de la base : le bloc
  le dit.
- Données, types retenus et codes des îles : voir « Arrêtés de
  catastrophe naturelle ». La date du fichier est affichée avec la
  source.
- Une phrase rappelle de déclarer le sinistre à son assureur au plus tard
  `DELAI_DECLARATION_CATNAT_JOURS` jours après la publication de l'arrêté,
  avec le lien vers la page officielle qui fixe ce délai.
- Sans arrêté connu, le bloc l'écrit et précise que la reconnaissance
  peut prendre plusieurs semaines. Avant le plus ancien arrêté de la base,
  ou pour une île que la base ne couvre pas, il le dit aussi. Rien pour
  les îles non françaises.
- Un script importe les arrêtés dans Postgres
  (`npm run import:catnat -- <chemin>/catnat_gaspar_AAAA-MM-JJ.csv`), à
  relancer à chaque nouvelle version de la base : il calcule aussi le
  rapprochement des arrêtés et des cyclones (table `catnat_cyclones`).
  L'import HURDAT2 (une fois par an) refait ce rapprochement avec les
  arrêtés déjà en base, dans sa transaction (US-34) : pas de second import
  à relancer.

### US-21 : Partager une alerte
En tant que visiteur, je veux partager en un geste la menace qui pèse sur
une île, afin de prévenir mes proches avec une information officielle et
datée.
- Un bouton « Partager » figure sur la fiche d'un système actif et sur la
  page d'une île menacée.
- Il ouvre le partage du téléphone avec un texte court et le lien ; sans
  partage natif, il copie le lien et le confirme à l'écran.
- Le texte ne contient que des données officielles, avec leur source et
  leur heure.
- Le lien affiche un aperçu (image 1200 × 630) qui suit le dernier
  bulletin : système, distance et délai, niveau d'alerte, source et heure.
- Le lien ne contient pas de langue (US-10).

### US-22 : Savoir quoi faire après le passage du cyclone
En tant qu'habitant d'une île qui vient d'être touchée, je veux que l'app
me dise quoi faire après le passage, afin de rester en sécurité et de
faire les bonnes démarches.
- La page de l'île passe en mode « Après le passage » quand un système
  venu à moins de `RADIUS_WATCH_KM` s'éloigne et que l'alerte retombe
  (vigilance grise ou fin de vigilance, levée des watches/warnings NHC).
- Ce mode dure `DUREE_APRES_PASSAGE_JOURS` ; un nouveau système menaçant
  reprend toujours la priorité.
- Le bloc affiche, dans cet ordre : consignes de sécurité officielles
  avec leur source, numéros utiles de l'île (liste relue et datée),
  démarches auprès de l'assureur (lien vers US-20).
- Le contenu est relu et validé par le porteur du projet, comme la
  checklist ; celle-ci gagne une section « Après le passage » (US-08).
- À décider : notifier ou non la fin d'alerte (US-07).

### US-23 : Voir les côtes sur la carte de secours (#182)
En tant que visiteur dont la carte interactive ne se charge pas, je veux
voir les côtes des îles sur la carte simplifiée, afin de situer les
systèmes par rapport à mon île.
- La carte simplifiée dessine les terres visibles, sous la trajectoire,
  les marqueurs et les noms d'îles, avec la même projection.
- Les tracés sont découpés et simplifiés sur le serveur : le fichier des
  côtes n'est jamais envoyé au navigateur (environ 5 ko de chemin SVG).
- Les terres utilisent le jeton `--map-land` (DESIGN.md), en clair et en
  Veilleuse.

## Constantes et référentiels
Les tests et le code utilisent ces noms ; aucune valeur en dur ailleurs.

| Constante | Valeur | Justification |
|---|---|---|
| `RADIUS_IMPACT_KM` | 120 | « La tempête est passée sur l'île ». Équivaut aux 65 milles nautiques du rayon de recherche par défaut de l'outil Historical Hurricane Tracks de la NOAA. |
| `RADIUS_WATCH_KM` | 300 | Rayon de surveillance et d'alerte. Choix produit : les vents de force tempête peuvent s'étendre à plus de 300 km du centre (jusqu'à 335 km pour l'ouragan Alex), l'alerte part donc avant leur arrivée pour un cyclone de taille moyenne. |
| `QUOTA_EMAILS_JOUR` | 300 | E-mails par jour de l'offre gratuite de Brevo (voir « Choix techniques »). |
| `RESERVE_EMAILS_AUTH` | 50 | Part du quota quotidien jamais prise par les alertes (US-07) : au plus 250 e-mails d'alerte par jour (UTC), pour que les e-mails de confirmation et de réinitialisation restent prioritaires. |
| `DEBUT_SAISON` · `FIN_SAISON` | 1er juin · 30 novembre | Saison cyclonique officielle de l'Atlantique (NHC), utilisée par US-17 et US-18. |
| `ANNEE_DEBUT_SAISON_RISQUE` | 1966 | Première saison comptée par « Saison à risque » (US-17) : début de l'ère satellite, où les trajectoires sont plus fiables. |
| `PART_SAISON_RISQUE` | 75 % | La phrase de « Saison à risque » (US-17) cite la plus courte suite de mois consécutifs qui regroupe au moins cette part des passages. |
| `MOYENNE_TEMPETES_NOMMEES` | 14 | Moyenne annuelle 1991-2020 du bassin Atlantique publiée par la NOAA (US-18). |
| `MOYENNE_OURAGANS` | 7 | Même source. |
| `MOYENNE_OURAGANS_MAJEURS` | 3 | Même source ; catégorie 3 et plus. |
| `INTERVALLE_MAX_LECTURE_NHC_MIN` | 15 | Écart maximal entre deux lectures du flux NHC `CurrentStorms.json` (US-11). Au-delà sans lecture réussie d'une source, la vérification de chaque minute le signale au journal. |
| `INTERVALLE_CONTROLE_VIGILANCE_S` | 60 | Le fichier de contrôle de la vigilance Météo-France est relu chaque minute (US-11). |
| `RETARD_MAX_JOURNAL_MIN` | 30 | Âge maximal du journal des lectures `dernieres_lectures`, toutes sources confondues (#164). Au-delà, la route publique `/api/sante` répond « en retard » (503, sans autre détail) et le surveillant GitHub Actions (`.github/workflows/surveillance.yml`, toutes les 15 minutes, indépendant de pg_cron) ouvre une issue, fermée au retour à la normale. Deux fois `INTERVALLE_MAX_LECTURE_NHC_MIN`, pour ne pas alerter sur une source lente ou un déploiement. |
| `DUREE_APRES_PASSAGE_JOURS` | 7 (à confirmer) | Durée du mode « Après le passage » (US-22). Proposition, à valider avant de coder. |
| `DELAI_DECLARATION_CATNAT_JOURS` | 30 | Délai de déclaration d'un sinistre à l'assureur après la publication d'un arrêté de catastrophe naturelle au Journal officiel (US-20). Fixé par service-public.gouv.fr, fiche F3076 (vérifiée le 10 avril 2026). |
| `PERIODE_BILAN_CATNAT_ANS` | 20 | Années glissantes, jusqu'au jour même, sur lesquelles la page historique d'une île compte les arrêtés de catastrophe naturelle liés aux cyclones, d'après leur date de publication au Journal officiel (US-20). Choix de l'utilisateur du 15 décembre 2026. |
| `DELAI_CARTE_INTERACTIVE_S` | 8 | Délai laissé à la carte interactive pour se charger (US-14). Au-delà, ou dès que le téléphone signale l'économiseur de données ou une connexion 2G, la carte simplifiée en SVG la remplace. Choix produit du 2 décembre 2026. |
| `PHENOMENES_VIGILANCE` | 1 vent · 2 pluie et orages · 9 vagues et submersion · 10 cyclone | Identifiants `phenomenon_id` des phénomènes de la vigilance Météo-France aux Antilles (US-30), d'après le descriptif « Vigilance Outre-Mer et Alertes cycloniques », version 5 du 10/04/2025. |

Toutes les distances sont des distances orthodromiques (sur la sphère)
entre le centre du système et le point de référence de l'île.

### Flux vigilance Météo-France
- API Vigilance du portail `portail-api.meteofrance.fr`
  (DonneesPubliquesVigilance), web services `/vigilanceom/controle/dernier`
  et `/vigilanceom/flux/dernier`. Clé gratuite, stockée dans les secrets
  Vercel et GitHub sous `METEOFRANCE_API_KEY`.
- Fichiers JSON : `CDPV85TFFF` (Martinique), `CDPV85TFFR` (Guadeloupe),
  `CDPV85TFFJ` (Saint-Martin et Saint-Barthélemy).
- Polling : lire le fichier de contrôle chaque minute ; télécharger le
  flux uniquement quand son checksum change.
- Phénomènes (US-30) : seul le domaine de l'île entière est lu (`VIGI971`,
  `VIGI972`, `VIGI978-977`), pas ses zones. Pour chaque phénomène de
  `phenomenon_items` : `phenomenon_id` (voir `PHENOMENES_VIGILANCE`),
  `phenomenon_max_color_id` et la chronologie `timelaps_items`
  (`color_id`, `begin_time`). Codes de couleur : 1 à 6 comme le niveau de
  l'île ; 0 et -1 (sans objet, pas de prévision) valent « pas de
  vigilance » ; tout autre code, un phénomène inconnu ou une heure
  invalide écartent ce phénomène seul (décision du 2026-12-15).

### Îles et points de référence
Un point par île : sa ville principale. Coordonnées à 0,01° près
(environ 1 km), retenues telles quelles pour la V1 ; elles pourront être
affinées plus tard sans changer le reste de la spec.

| Île | Point de référence | Lat | Lon | Source d'alerte |
|---|---|---|---|---|
| Guadeloupe | Pointe-à-Pitre | 16.24 | −61.53 | Météo-France |
| Martinique | Fort-de-France | 14.60 | −61.07 | Météo-France |
| Saint-Martin | Marigot | 18.07 | −63.08 | Météo-France |
| Saint-Barthélemy | Gustavia | 17.90 | −62.85 | Météo-France |
| Dominique | Roseau | 15.30 | −61.39 | NHC |
| Sainte-Lucie | Castries | 14.01 | −60.99 | NHC |
| Barbade | Bridgetown | 13.10 | −59.62 | NHC |
| Trinité | Port of Spain | 10.66 | −61.51 | NHC |
| Porto Rico | San Juan | 18.47 | −66.11 | NHC |
| Haïti | Port-au-Prince | 18.54 | −72.34 | NHC |
| République dominicaine | Saint-Domingue | 18.49 | −69.93 | NHC |
| Jamaïque | Kingston | 17.97 | −76.79 | NHC |
| Cuba | La Havane | 23.13 | −82.38 | NHC |

### Watches/warnings NHC et emprises des îles
- Source : couche « ATn Watch-Warning » du service cartographique NOAA
  `NHC_tropical_weather/MapServer` (export GeoJSON), une couche par
  système actif de l'Atlantique (AT1 = couche 9, puis +26 par
  emplacement). Chaque entité est un segment de côte (polyligne) portant
  le code `tcww` : `TWA`, `TWR`, `HWA`, `HWR`.
- Rattachement : un segment concerne une île dès qu'un de ses points
  tombe dans l'emprise de l'île (rectangle latitude/longitude, bornes
  incluses, à 0,01° près). Une emprise couvre toute l'île, au-delà du
  seul point de référence : un avertissement pour l'est de Cuba concerne
  Cuba même loin de La Havane.
- Limites connues : l'emprise de Trinité touche la pointe de la
  péninsule de Paria (Venezuela) ; celle de Cuba contient quelques îlots
  du sud des Bahamas (Ragged Island, Cay Lobos, Cay Santo Domingo). Un
  segment sur ces côtes s'affiche donc aussi pour Trinité ou Cuba.
- Haïti et la République dominicaine partagent la longitude −71.75 : un
  point sur la frontière compte pour les deux.

| Île | Lat min | Lat max | Lon min | Lon max |
|---|---|---|---|---|
| Dominique | 15.18 | 15.67 | −61.51 | −61.22 |
| Sainte-Lucie | 13.68 | 14.13 | −61.10 | −60.85 |
| Barbade | 13.02 | 13.35 | −59.67 | −59.40 |
| Trinité | 10.02 | 10.86 | −61.95 | −60.88 |
| Porto Rico | 17.86 | 18.54 | −67.29 | −65.20 |
| Haïti | 17.98 | 20.10 | −74.50 | −71.75 |
| République dominicaine | 17.45 | 19.95 | −71.75 | −68.30 |
| Jamaïque | 17.68 | 18.55 | −78.39 | −76.16 |
| Cuba | 19.80 | 23.30 | −84.97 | −74.12 |

Gravité, de la plus forte à la plus faible : `HWR` (avertissement
d'ouragan), `TWR` (avertissement de tempête tropicale), `HWA` (veille
d'ouragan), `TWA` (veille de tempête tropicale). Un avertissement
annonce des conditions attendues, une veille des conditions possibles :
les avertissements passent donc avant les veilles.

### Stations de mesure Météo-France
- Source : « Données climatologiques de base - horaires » de Météo-France
  sur data.gouv.fr (Licence Ouverte 2.0), fichiers CSV compressés
  `H_971_…` et `H_972_…`, par département et par décennie. Le fichier 971
  contient aussi Saint-Martin et Saint-Barthélemy (US-19).
- L'archive SYNOP OMM, prévue au départ, a été écartée le 12 décembre 2026 :
  un relevé toutes les 3 h et presque aucune rafale avant 2025.
- Colonnes lues : `FXI` (rafale maximale de l'heure) et son heure `HXI` ;
  `FF` et `FXY` (vent moyen sur 10 min, à l'heure ronde et maximum de
  l'heure) et `HXY` ; `PMER` et `PMERMIN` (pression au niveau de la mer).
  Vent en m/s, pression en hPa. Une valeur de code qualité 2 (douteuse) est
  écartée.
- Les heures sont locales (UTC−4 toute l'année), pas en UTC : vérifié contre
  l'archive SYNOP. La ligne de l'heure HH couvre l'heure qui précède.
- Import : fichiers des deux départements depuis 1950, sans période
  manquante. Avant 1990, les rafales sont rares et les relevés souvent
  espacés de 3 h.

| Île | Stations (numéro de poste Météo-France) |
|---|---|
| Guadeloupe | Le Raizet (97101015), La Désirade (97110002) |
| Martinique | Lamentin (97213004), Trinité-Caravel (97230001) |
| Saint-Martin | Grand-Case (97127004), depuis 1994 |
| Saint-Barthélemy | Saint-Barthélemy Météo (97123001), Aéroport de Saint-Barthélemy (97123005) |

### Arrêtés de catastrophe naturelle
- Source : base GASPAR du ministère de la Transition écologique, archive
  `gaspar.zip` de Géorisques (jeu « Base nationale de Gestion Assistée des
  Procédures Administratives relatives aux Risques (GASPAR) » sur
  data.gouv.fr, Licence Ouverte 2.0), fichier
  `catnat_gaspar_AAAA-MM-JJ.csv` : CSV `;`, UTF-8, une ligne par arrêté,
  commune, type et période. La date du nom de fichier est citée.
- Le fichier « Arrêtés de catastrophe naturelle par commune » (TACCT),
  prévu au départ, a été écarté le 15 décembre 2026 : plus ancien
  (septembre 2025), types regroupés et sans date de publication au JO.
- Communes rattachées par code INSEE : 971 Guadeloupe, 972 Martinique,
  977 Saint-Barthélemy, 978 Saint-Martin (anciens codes 97123 et 97127).
- Types retenus (`num_risque_jo`) : `VCY` Vents Cycloniques, `CMV` Chocs
  Mécaniques liés à l'action des Vagues, `ICB` Inondations et/ou Coulées de
  Boue. Écartés : mouvements et glissements de terrain, séismes, remontée
  de nappe.
- Dates : `date_debut` et `date_fin` (événement), `date_signature_arrete`,
  `date_publication_jo`. L'export y ajoute une heure (01:00 ou 02:00) :
  seul le jour compte.
- Limites constatées sur le fichier du 2 novembre 2026 : ni Saint-Martin
  ni Saint-Barthélemy (pas d'arrêté d'Irma 2017), et rien avant 1990 en
  Guadeloupe et en Martinique (Hugo 1989 absent).

## Hors périmètre V1
- Dégâts, nombre de blessés et de morts des cyclones historiques (V2).
- Notifications par SMS.
- Connexion avec Apple ou Facebook.
- Plusieurs points de référence par île, ou distance au trait de côte.
  Limite connue : Cuba mesure environ 1 250 km, un cyclone peut frapper
  Santiago sans approcher La Havane.
- Historique des alertes antérieures à la mise en ligne de la V1.
- Applications mobiles natives (iOS, Android).
- Autres bassins (Pacifique, océan Indien).
- Prévisions propres à Siklon : l'app n'affiche que les données
  officielles.
- Langues autres que le français et l'anglais (créole, espagnol).
- Mode hors ligne complet.

## Choix techniques
- Authentification : Better Auth. Bibliothèque TypeScript qui gère, sans
  service externe, l'email + mot de passe (hachage, confirmation de
  l'adresse, réinitialisation), la connexion Google et la limitation des
  tentatives ; ses tables vivent dans notre Postgres.
- Envoi d'emails : Brevo, offre gratuite (300 emails/jour, sans limite
  de durée). Entreprise française, données hébergées dans l'UE. Clé
  stockée dans les secrets Vercel et GitHub sous `BREVO_API_KEY`.
- Limite connue : un cyclone peut déclencher 5 alertes (entrée dans le
  rayon, puis changements de vigilance) par utilisateur suivant une île ;
  au-delà d'environ 60 utilisateurs par île, le quota gratuit ne suffit
  plus. D'où le web push comme canal principal, et le passage au plan
  payant Brevo (Starter, environ 9 $/mois, sans limite quotidienne)
  avant d'atteindre ce seuil.
