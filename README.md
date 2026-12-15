# Siklon

Application web de suivi des cyclones tropicaux pour les Antilles : carte des
systèmes actifs de l'Atlantique, délai estimé avant le passage près de son
île, vigilance officielle en cours, alertes, liste de préparation et
historique des cyclones passés.

> Siklon ne remplace pas les consignes officielles. Suivez les autorités
> locales.

## État du projet

La spécification, le design et les user stories sont prêts, et le socle
technique (Next.js, tests, CI) est en place. Les fonctionnalités arrivent user
story par user story.

- [SPEC.md](SPEC.md) : périmètre de la V1, user stories et critères
  d'acceptation, constantes (rayons, îles de référence).
- [DESIGN.md](DESIGN.md) : direction visuelle, jetons de couleur clair et
  sombre, typographie, règles d'accessibilité.
- [Issues](https://github.com/eremji/siklon/issues?q=label%3Auser-story) :
  une issue par user story, avec ses critères en cases à cocher.

## Sources de données

- [National Hurricane Center](https://www.nhc.noaa.gov/) (NOAA) : systèmes
  actifs (`CurrentStorms.json`), avis et prévisions de trajectoire.
- [HURDAT2](https://www.nhc.noaa.gov/data/#hurdat) : historique des cyclones
- [Données horaires de Météo-France](https://www.data.gouv.fr/datasets/donnees-climatologiques-de-base-horaires) : vent et pression mesurés sur les îles françaises
- [Base GASPAR](https://www.data.gouv.fr/datasets/base-nationale-de-gestion-assistee-des-procedures-administratives-relatives-aux-risques-gaspar) : arrêtés de catastrophe naturelle des communes de Guadeloupe et de Martinique
  de l'Atlantique depuis 1851.
- [Météo-France](https://portail-api.meteofrance.fr/) : vigilance cyclonique
  de la Guadeloupe, de la Martinique, de Saint-Martin et de Saint-Barthélemy.

## Stack

- [Next.js](https://nextjs.org/) 16 et TypeScript
- [Tailwind CSS](https://tailwindcss.com/) 4, avec les jetons de couleur de DESIGN.md
- PostgreSQL
- [Better Auth](https://www.better-auth.com/) : connexion Google ou email et
  mot de passe
- [Brevo](https://www.brevo.com/) : envoi des emails ; web push pour les
  alertes
- [Vitest](https://vitest.dev/) et [Playwright](https://playwright.dev/) pour
  les tests
- Déploiement sur [Vercel](https://vercel.com/)

## Lancer le projet en local

Prérequis : git et Node.js 26, la version fixée par `.nvmrc`. Avec
[fnm](https://github.com/Schniz/fnm), `fnm install` puis `fnm use` dans le dossier
suffisent.

```bash
git clone https://github.com/eremji/siklon.git
cd siklon
npm install                  # installe aussi le hook de commit (husky)
npm run dev                  # http://localhost:3000
```

Vérifications, les mêmes que la CI :

```bash
npm run lint                 # ESLint
npm run typecheck            # TypeScript
npm test                     # tests unitaires et d'intégration (Vitest)
npx playwright install chromium   # une seule fois
npm run test:e2e             # tests de bout en bout et accessibilité (Playwright, axe)
npm run build                # build de production
```

### Variables d'environnement

Les secrets ne sont jamais committés : ils vont dans `.env.local` (ignoré par
git) en local, et dans les variables d'environnement Vercel en production.
`.env.example` liste toutes les variables attendues, sans leurs valeurs,
notamment :

| Variable | Usage |
|---|---|
| `DATABASE_URL` | Connexion à PostgreSQL (historique, lecture seule) |
| `DATABASE_URL_COMPTES` | Connexion à PostgreSQL pour les comptes (rôle `siklon_comptes`) |
| `BETTER_AUTH_SECRET` | Signature des sessions (32 caractères aléatoires au moins) |
| `BETTER_AUTH_URL` | URL publique du site (obligatoire en production) |
| `METEOFRANCE_API_KEY` | API Vigilance de Météo-France (clé gratuite) |
| `BREVO_API_KEY` | Envoi des emails |

### Base locale des tests e2e

Les tests e2e des comptes écrivent dans une base Postgres locale jetable,
jamais dans celle du site : `playwright.config.ts` l'impose, quel que soit le
contenu de `.env.local`. À préparer une fois :

```bash
brew install postgresql@17 && brew services start postgresql@17
createdb siklon_e2e
for f in supabase/migrations/*.sql; do psql siklon_e2e -v ON_ERROR_STOP=1 -q -f "$f"; done
```

## Contribuer

Les règles de travail sont décrites dans [CLAUDE.md](CLAUDE.md) : petites
itérations, tests écrits avant le code, aucun commit si un test échoue.

## Licence

[MIT](LICENSE)
