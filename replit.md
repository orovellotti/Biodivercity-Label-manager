# BiodiverCity Label Management Platform

## Overview

French-language full-stack web application for managing biodiversity certification (label BiodiverCity) in real estate projects. Built as a pnpm workspace monorepo using TypeScript.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui + Recharts + wouter
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle for API), Vite (frontend)

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (auth, projects, evaluations, referentials, users, documents, comments, notifications, dashboard)
│   ├── biodivercity/       # React+Vite frontend (French UI)
│   └── mockup-sandbox/     # Component preview sandbox
├── lib/
│   ├── api-spec/           # OpenAPI 3.1 spec (~30 endpoints) + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Database Schema

Tables: `users`, `projects`, `referentials`, `criteria`, `evaluations`, `documents`, `comments`, `notifications`

Key relationships:
- Projects have owner/evaluator/verifier (all FK to users)
- Projects reference a referential
- Criteria belong to referentials (4 axes)
- Evaluations link projects to criteria with scores
- Documents and comments belong to projects

## Authentication

Session-based auth using in-memory Map + HTTP-only cookie named "session". No JWT.
- `POST /api/auth/login` — authenticate with email/password
- `GET /api/auth/me` — get current user
- `POST /api/auth/logout` — clear session
- Password hashing: SHA-256 (demo only)

### Demo Credentials
- Admin: `admin@biodivercity.fr` / `admin123`
- Evaluator: `evaluateur@biodivercity.fr` / `eval123`
- Project Owner: `porteur@biodivercity.fr` / `owner123`

## API Routes (all under `/api`)

- `/auth/*` — login, me, logout
- `/projects` — CRUD + lifecycle transitions (submit, assign evaluator/verifier, certify, refuse)
- `/projects/:id/evaluations` — read/write criterion evaluations
- `/projects/:id/scoring` — A-E scoring engine (simulation/official)
- `/projects/:id/documents` — document management
- `/projects/:id/comments` — project comments
- `/referentials` — referential framework CRUD
- `/referentials/:id/criteria` — criteria management
- `/users` — user CRUD
- `/notifications` — user notifications
- `/dashboard/*` — stats, pipeline, grade distribution

## Scoring Engine

Grade thresholds: A≥80%, B≥60%, C≥40%, D≥20%, E<20%
Eligibility rule: no D or E grade on any axis AND at least one A grade

## Frontend Pages

- `/login` — login form with demo credentials hint
- `/` — dashboard with stats cards, pipeline bar chart, grade distribution
- `/projects` — project list with filters
- `/projects/:id` — project detail with tabs
- `/referentials` — referential frameworks list
- `/referentials/:id` — referential detail with criteria
- `/users` — user management

## Roles (RBAC)

4 roles: `admin` (CIBI), `evaluator`, `verifier`, `owner` (project owner)

## Development

- `pnpm --filter @workspace/api-server run dev` — API server
- `pnpm --filter @workspace/biodivercity run dev` — Frontend
- `pnpm --filter @workspace/api-spec run codegen` — Regenerate API client/zod
- `pnpm --filter @workspace/db run push` — Push schema to DB

## Known Limitations (Demo)

- In-memory sessions (lost on restart)
- SHA-256 password hashing (should be bcrypt/argon2 for production)
- RBAC middleware not enforced on all routes (admin-only routes accessible to any authenticated user)
- No file upload storage (document metadata only)

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` with `composite: true`. Root `tsconfig.json` lists all packages as project references. Always typecheck from root: `pnpm run typecheck`.

## Seeded Data

5 demo projects, 6 users, 2 referentials (construction + life) with 14 criteria each across 4 axes.
