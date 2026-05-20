# BiodiverCity Label — Plateforme de gestion du label biodiversité

## 1. Vue d'ensemble

**BiodiverCity Label** est une application web full-stack en français destinée à digitaliser l'ensemble du processus de certification **BiodiverCity®** (label biodiversité international délivré par le CIBI — Conseil International Biodiversité & Immobilier).

La plateforme couvre **tout le cycle de vie d'un projet de certification** : inscription du Maître d'ouvrage, contractualisation, paiement, évaluation par les axes officiels du référentiel CIBI, audit, émission du certificat et suivi documentaire — le tout dans un espace unique partagé entre les différents intervenants du projet.

---

## 2. Utilisateurs et rôles

La plateforme distingue **5 rôles** avec des permissions différenciées :

| Rôle | Description | Accès principal |
|---|---|---|
| **Admin** | Équipe BiodiverCity (administration de la plateforme) | Tous les projets, gestion des utilisateurs, référentiels, paiements, templates email |
| **MOA** (Maître d'ouvrage) | Porteur de projet (promoteur, foncière, collectivité) | Ses projets, dépôt de documents, suivi évaluation |
| **AMO** (Assistant Maître d'Ouvrage) | Accompagnateur technique du MOA | Projets sur lesquels il est mandaté, aide à la constitution du dossier |
| **Évaluateur** | Auditeur indépendant agréé | Saisie des notes, justifications, chat avec le projet |
| **Stakeholder** | Parties prenantes consultées (architecte, écologue, riverains…) | Lecture + chat sur les projets où ils sont rattachés |

Comptes de démonstration livrés (mot de passe = rôle + `123`) : `admin@…`, `amo@…`, `evaluateur@…`, `moa@…`, etc.

---

## 3. Référentiels d'évaluation

### Référentiel Construction (officiel CIBI v1.1)

Issu directement du **Manuel technique BiodiverCity Construction v1.1**, il structure l'évaluation autour de :

- **4 axes**
  1. Engagement
  2. Le Projet
  3. Potentiel écologique du site
  4. Aménités / bénéfices pour les usagers
- **26 préoccupations** (ex. *Engagement formel pour la biodiversité*, *Parti écologique du projet*, *Bonus BBP*, *Bénéfices sensoriels*…)
- **68 objectifs**
- **85 actions** notées chacune sur **0 à 4 points** selon la grille officielle, identifiées par les codes hiérarchiques `axe.préoccupation.objectif.action` (ex. `1.1.1.1`, `2.2.3.1`, `4.5.2.1`).

### Référentiel Life (exploitation)

Référentiel d'exploitation simplifié — 14 critères notés sur 0–10. À enrichir dès que le manuel technique correspondant sera fourni.

### Scoring & grading

- **Pourcentage par axe** = Σ(score × poids) / Σ(maxPoints × poids)
- **Grade** : A ≥ 80 %, B ≥ 60 %, C ≥ 40 %, D ≥ 20 %, E < 20 %
- **Éligibilité au label** : aucun axe en D ou E + au moins un axe en A + 100 % des actions évaluées
- **Garde serveur** : toute note supérieure au max du critère est rejetée avec un message explicite en français

---

## 4. Cycle de vie d'un projet

```
   Brouillon  ──►  Soumis  ──►  Enregistré officiellement  ──►  En évaluation  ──►  Audité  ──►  Certifié
                                  (contrat + facture)              (saisie notes)    (validation)   (certificat + QR)
```

À chaque étape, la plateforme :

- Met à jour automatiquement le **statut du projet** et le **statut de paiement / contrat**
- Génère les **documents PDF** appropriés (contrat, facture, CGV, certificat)
- Déclenche les **notifications email** configurées
- Trace l'événement dans le journal du projet

---

## 5. Fonctionnalités principales

### 5.1 Inscription en deux temps
- Création initiale d'un projet "brouillon" par le MOA (ou un admin)
- **Action « Enregistrer officiellement »** : génère le **contrat** et la **facture** en PDF, et bascule le projet en attente de paiement

### 5.2 Gestion documentaire
- **Upload** multi-fichiers avec stockage objet (Replit App Storage)
- Catégorisation : *administratif*, *technique*, *justificatif d'action*, *photo*, etc.
- Métadonnées (taille, type MIME, dépositaire, date)
- Téléchargement protégé par session

### 5.3 PDF & certificat
- **Génération à la volée** avec `pdfkit` :
  - Contrat (engagement contractuel BiodiverCity)
  - Facture (montant HT/TTC, échéance)
  - CGV
  - Certificat final avec **QR code** pointant vers une URL publique de vérification `/api/verify/:certCode`
- Page publique de vérification permettant à un tiers (acquéreur, mairie, presse) de **valider l'authenticité du label**

### 5.4 Évaluation
- Vue tabulaire des **85 actions** regroupées par axe
- Saisie par l'évaluateur : note (0-4), **justification textuelle**, pièces justificatives liées
- Filtrage par axe, recherche par code
- Recalcul **temps réel** des pourcentages et grades
- **Lecture seule automatique** dès que le projet passe en *audité* ou *certifié*

### 5.5 Chat par projet
- Fil de discussion intégré à la fiche projet
- Tous les rôles rattachés au projet peuvent échanger (MOA / AMO / évaluateur / stakeholder / admin)
- Polling périodique (pas de websocket → infrastructure simple)

### 5.6 Notifications email
- SMTP configurable via `nodemailer`
- **Templates personnalisables** depuis l'interface admin avec variables (`{{projectName}}`, `{{moaName}}`, `{{certificateUrl}}`…)
- Déclencheurs : création de projet, enregistrement officiel, contrat émis, paiement reçu, changement de statut, certificat émis
- **Journal** complet (`email_log`) de tous les envois pour traçabilité

### 5.7 Paiements
- Suivi du statut : *en attente*, *payé*, *en retard*
- Marquage manuel par l'admin (ou intégration future à un PSP)
- Historique consultable

### 5.8 Exports
- **CSV** et **XLSX** (via `exceljs`) de la liste des projets avec leurs notes par axe et grade
- Boutons d'export directement sur le tableau de bord

### 5.9 Tableau de bord
- KPIs : nombre de projets par statut, taux de certification, projets en attente de paiement
- Graphiques par axe et par grade
- Filtrage par MOA / AMO / évaluateur

---

## 6. Architecture technique

### Monorepo (pnpm workspaces)

```
artifacts/
├── biodivercity/        # Frontend React + Vite (interface utilisateur)
├── api-server/          # Backend Express + TypeScript (API REST)
└── mockup-sandbox/      # Bac à sable pour prototypes UI
lib/
└── db/                  # Schéma Drizzle + types partagés
```

### Stack

- **Frontend** : React + Vite + TypeScript, routing, formulaires en français
- **Backend** : Express + TypeScript, sessions cookies httpOnly, validation Zod
- **ORM / DB** : Drizzle ORM sur **PostgreSQL** (Neon-compatible)
- **Stockage objet** : Replit App Storage (uploads documents et certificats)
- **PDF** : `pdfkit` + `qrcode`
- **Email** : `nodemailer` + table `email_templates` + `email_log`
- **Exports** : `exceljs` (XLSX) + flux CSV natif

### Schéma de base de données (principaux objets)

`users`, `projects`, `referentials`, `criteria`, `evaluations`, `documents`, `comments`, `chat_messages`, `contracts`, `invoices`, `certificates`, `payments`, `notifications`, `email_templates`, `email_log`, `generated_documents`.

### Sécurité

- Authentification par mot de passe haché + session cookie
- Rôles vérifiés sur chaque route sensible
- Garde côté serveur sur la validité des notes
- Téléchargement de fichiers conditionné à l'appartenance au projet

---

## 7. Données de démonstration

La base est pré-remplie avec :

- 9+ utilisateurs couvrant tous les rôles
- 2 référentiels (Construction officiel + Life)
- Plusieurs projets emblématiques à des stades différents du cycle :
  - **Issy Cœur de Ville** (92) — certifié, ≈ A sur les 4 axes
  - **Biotope** – Lille (59) — certifié, ≈ A
  - **Seine Musicale** – Boulogne-Billancourt (92) — certifié, ≈ A
  - **Eikenøtt** – Gland (Suisse) — certifié, ≈ A-
  - **Cap 3000** – Saint-Laurent-du-Var (06) — audité, ≈ B
  - **Hub Bolloré Logistics** – Roissy CDG — en évaluation
  - **Neo-C** – Nanterre — soumis
  - **Orée du Lac** – Bordeaux — brouillon

Les évaluations seed sont **calibrées sur l'échelle officielle 0–4** : toutes les notes restent ≤ max du critère, les pourcentages sont compris entre 40 % et 96 %.

---

## 8. Limites connues et évolutions prévues

- **85 / ~95 actions** extraites du manuel : ~10 sous-actions à compléter manuellement (le schéma de données est prêt, aucune migration nécessaire).
- **Référentiel Life** : version simplifiée en attendant le manuel technique officiel.
- **Paiements** : marquage manuel par l'admin — branchement futur possible sur Stripe ou un autre PSP.
- **Chat** en polling : passage à WebSocket envisageable si volumétrie le justifie.
- **Multilingue** : l'application est aujourd'hui 100 % francophone ; structure i18n à prévoir pour l'anglais si extension à l'international.

---

## 9. Comptes de test

| Email | Rôle | Mot de passe |
|---|---|---|
| `admin@biodivercity.fr` | Admin | `admin123` |
| `amo@biodivercity.fr` | AMO | `amo123` |
| `evaluateur@biodivercity.fr` | Évaluateur | `eval123` |

---

*Document de description fonctionnelle et technique — plateforme BiodiverCity Label.*
