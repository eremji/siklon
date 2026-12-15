# Fixtures e2e

`hurdat2-1851-2005-010126.txt` est un fichier **synthétique** au format HURDAT2 (tempêtes et
valeurs inventées, pas des données NHC). La CI l'importe dans un Postgres de test avant les tests
Playwright. Le nom suit le format NHC (`hurdat2-AAAA-AAAA-MMJJAA.txt`) exigé par l'import.

Près de la Guadeloupe (à moins de `RADIUS_IMPACT_KM`) : BRAVO 2005 (catégorie 5), ALPHA 1990,
CHARLIE 1989 et une tempête sans nom de 1899. DELTA 1950 reste loin de toutes les îles.

`mesures/` contient deux fichiers **synthétiques** au format des données horaires de Météo-France
(colonnes utiles seulement, valeurs inventées), importés après HURDAT2 par `npm run import:mesures --
e2e/fixtures/mesures`. BRAVO 2005 : en Guadeloupe, Le Raizet cesse de mesurer le vent au plus fort ; en
Martinique, relevés complets. CHARLIE 1989 : relevés toutes les 3 h, sans rafale. ALPHA 1990 : aucun relevé.

`catnat/catnat_gaspar_2006-01-15.csv` est un fichier **synthétique** au format de la base GASPAR (arrêtés et
identifiants inventés), importé par `npm run import:catnat -- e2e/fixtures/catnat/catnat_gaspar_2006-01-15.csv`.
BRAVO 2005 : deux arrêtés en Guadeloupe (vents cycloniques et vagues, puis inondations), un en Martinique.
ALPHA 1990 : aucun arrêté (le seul de 1990, en juin, ne recoupe pas son passage). CHARLIE 1989 : avant le
premier arrêté du fichier. Une ligne de type non retenu et une commune de métropole sont écartées à l'import.

`tuile-vectorielle.ts` encode à la main une tuile vectorielle **synthétique** (bandes verticales
d'eau et une frontière, schéma OpenMapTiles) et le TileJSON qui la référence. `fond-carte.spec.ts`
les sert à la place d'OpenFreeMap pour vérifier que le worker MapLibre décode et dessine les tuiles.
