# BiodiverCity Label — Plateforme de gestion du label biodiversité

Application web full-stack (interface en français) pour gérer la labellisation **BiodiverCity®** des projets immobiliers : dépôt des projets, évaluation selon le référentiel officiel CIBI, vérification et certification.

## Fonctionnalités principales

- **Tableau de bord** : statistiques, pipeline des projets, distribution des notes A–E
- **Gestion des projets** : cycle de vie complet (brouillon → soumis → évaluation → vérification → certifié / refusé)
- **Évaluations** : grille officielle CIBI BiodiverCity Construction v1.1 — 4 axes, 26 préoccupations, 68 objectifs, 85 actions notées de 0 à 4 (codes hiérarchiques type `1.1.1.1`)
- **Moteur de scoring** : notes A–E par axe (A ≥ 80 %, B ≥ 60 %, C ≥ 40 %, D ≥ 20 %, E < 20 %) ; éligibilité = aucun D/E et au moins un A
- **Référentiels** : Construction (officiel CIBI) et Life (exploitation simplifié)
- **Documents, commentaires, notifications**
- **Administration** : utilisateurs, référentiels, modèles d'e-mails, exports
- **Rôles (RBAC)** : `admin` (CIBI), `evaluator`, `verifier`, `owner` (porteur de projet)

## Stack technique

| Couche | Technologie |
| --- | --- |
| Frontend | React + Vite + TailwindCSS + shadcn/ui + Recharts + wouter |
| API | Express 5 (Node.js 24, TypeScript 5.9) |
| Base de données | PostgreSQL + Drizzle ORM |
| Contrat API | OpenAPI 3.1 + Orval (hooks React Query, schémas Zod) |
| Monorepo | pnpm workspaces |

## Structure du dépôt

```text
├── artifacts/
│   ├── api-server/       # API Express (auth, projets, évaluations, référentiels…)
│   ├── biodivercity/     # Frontend React (UI française)
│   └── mockup-sandbox/   # Sandbox de prévisualisation de composants
├── lib/
│   ├── api-spec/         # Spécification OpenAPI + config Orval
│   ├── api-client-react/ # Hooks React Query générés
│   ├── api-zod/          # Schémas Zod générés
│   └── db/               # Schéma Drizzle + connexion DB
└── scripts/              # Scripts utilitaires
```

## Démarrage

```bash
pnpm install
pnpm --filter @workspace/db run push          # Pousser le schéma en base
pnpm --filter @workspace/api-server run dev   # API
pnpm --filter @workspace/biodivercity run dev # Frontend
```

Autres commandes utiles :

```bash
pnpm run typecheck                            # Vérification TypeScript complète
pnpm --filter @workspace/api-spec run codegen # Régénérer client API + Zod
```

## Comptes de démonstration

| Rôle | E-mail | Mot de passe |
| --- | --- | --- |
| Admin (CIBI) | `admin@biodivercity.fr` | `admin123` |
| Évaluateur | `evaluateur@biodivercity.fr` | `eval123` |
| Porteur de projet | `porteur@biodivercity.fr` | `owner123` |

## Données de démonstration

10 projets réels labellisés BiodiverCity (Biotope Lille, Issy Cœur de Ville, Campus Evergreen, Seine Musicale…), 9+ utilisateurs et 2 référentiels complets. Les projets certifiés disposent de leurs scores d'évaluation.

## Limites connues (démo)

- Sessions en mémoire (perdues au redémarrage)
- Hachage des mots de passe en SHA-256 (à remplacer par bcrypt/argon2 en production)
- RBAC non appliqué sur toutes les routes
- Stockage de fichiers : métadonnées uniquement

## Documentation complémentaire

- `PLATEFORME.md` — description fonctionnelle et technique détaillée
- `replit.md` — notes de développement et conventions du projet
