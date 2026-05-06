# Atelier Digital — Plateforme de Gestion de Production et Suivi de Chantier

Application web B2B full-stack pour la gestion de production et le suivi de chantier d'une entreprise de menuiserie de luxe. Conçue pour un usage réel : suivi multi-projets, analyse des risques par IA, génération de rapports PDF/Excel, gestion des stocks et contrôle d'accès par rôle.

---

## Fonctionnalités

### Gestion des Projets et Unités

- Création et suivi de projets multi-unités (villas, appartements, espaces commerciaux)
- Dates de début prévues et échéances — déclenchent les alertes de délai IA
- Génération de rapports PDF et Excel par projet, avec envoi par email en un clic

### Suivi de Production — Tableau Kanban

Interface Kanban drag-and-drop avec 5 statuts de production :

| Statut | Avancement |
|---|---|
| Attente Plan | 0% |
| En Fabrication | 50% |
| Terminé Usine | 75% |
| Livré | 100% |
| En Pose | 100% |

- Calcul automatique de l'avancement lors du changement de statut
- Déduction automatique des stocks matériaux au démarrage de la fabrication
- Journal des changements de statut pour une traçabilité complète

### Intelligence IA et Prédictions

- **Score de risque** (0–100, note A/B/C/D) par projet selon l'écart planning et les blocages
- **Prévision de vélocité** : taux d'items/jour → date d'achèvement estimée + niveau de confiance
- **Détection des items bloqués** : alerte quand un élément dépasse le seuil de son étape
- **Prévision de rupture matériaux** : identifie les manques par rapport aux fabrications en attente
- **Prédiction de retard fournisseur** : croise les délais historiques avec les dates de pose prévues

### Stocks et Logistique

- Gestion du stock de transit (suivi des réceptions fournisseurs)
- Déduction automatique du stock lors de la réception (transaction atomique)
- Feuilles de Débit liées aux articles de production
- Taux de complétion du stock par projet et par unité

### Rapports et Communication

- Rapports PDF professionnels générés avec Puppeteer (observations internes exclues des PDFs clients)
- Rapports Excel avec détail complet des unités et articles
- Envoi par email au client en un clic via SMTP
- Observations internes et observations clients strictement séparées

### Gestion des Utilisateurs

- Authentification JWT avec contrôle d'accès par rôle (Admin / Manager / Opérateur)
- Changement de mot de passe sécurisé
- Gestion de session avec token en localStorage

### PWA

- Installable sur mobile et desktop
- File d'attente hors-ligne pour les mises à jour de statut sans connexion

---

## Stack Technique

### Backend

| Couche | Technologie |
|---|---|
| Runtime | Node.js 20 |
| Framework | Express 4 |
| Langage | TypeScript 5 |
| ORM | Prisma 5 |
| Base de données | PostgreSQL 16 |
| Génération PDF | Puppeteer |
| Génération Excel | ExcelJS |
| Email | Nodemailer (Gmail SMTP) |
| Authentification | JSON Web Tokens (JWT) |

### Frontend

| Couche | Technologie |
|---|---|
| Framework | React 18 |
| Build | Vite 5 |
| Langage | TypeScript 5 |
| Style | Tailwind CSS 3 |
| Drag & Drop | @hello-pangea/dnd |
| Client HTTP | Axios |
| PWA | Workbox (via vite-plugin-pwa) |

### Infrastructure

| Couche | Technologie |
|---|---|
| Conteneurisation | Docker |
| Orchestration | Docker Compose |
| Serveur web | Nginx (frontend production) |

---

## Démarrage Rapide

### Option 1 : Docker (Recommandé)

```bash
# Cloner le dépôt
git clone <repo-url>
cd atelier-digital

# Construire et démarrer tous les services
make build
make up

# Peupler la base de données avec des données de test
make seed
```

Application disponible sur **http://localhost**

### Option 2 : Développement Local

#### Backend

```bash
cd backend

# Installer les dépendances
npm install

# Configurer les variables d'environnement
cp .env.example .env
# Remplir .env avec vos identifiants de base de données et paramètres SMTP

# Exécuter les migrations
npx prisma migrate dev

# Peupler la base de données
npm run prisma:seed

# Démarrer le serveur de développement
npm run dev
```

Backend disponible sur **http://localhost:3001**

#### Frontend

```bash
cd frontend

# Installer les dépendances
npm install

# Démarrer le serveur de développement
npm run dev
```

Frontend disponible sur **http://localhost:5173**

---

## Structure du Projet

```
.
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # Schéma de base de données + relations
│   │   ├── seed.ts                # Script de peuplement
│   │   └── migrations/            # Historique des migrations Prisma
│   ├── src/
│   │   ├── config/
│   │   │   └── database.ts        # Singleton Prisma Client
│   │   ├── controllers/           # Gestionnaires de requêtes
│   │   ├── middleware/
│   │   │   └── auth.middleware.ts # Vérification JWT + RBAC
│   │   ├── routes/                # Définitions des routes Express
│   │   ├── services/
│   │   │   ├── intelligence.service.ts  # Scoring de risque IA et prévisions
│   │   │   ├── predictive.service.ts    # Prédiction de retard fournisseur
│   │   │   ├── pdf.service.ts           # Génération PDF avec Puppeteer
│   │   │   ├── excel.service.ts         # Génération Excel avec ExcelJS
│   │   │   └── email.service.ts         # Envoi email avec Nodemailer
│   │   ├── types/
│   │   └── server.ts              # Point d'entrée du serveur Express
│   ├── .env.example               # Modèle de variables d'environnement
│   ├── Dockerfile
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/            # Composants React UI
│   │   ├── context/
│   │   │   └── AuthContext.tsx    # État d'authentification global
│   │   ├── pages/
│   │   │   └── LoginPage.tsx
│   │   ├── services/
│   │   │   ├── api.service.ts     # Client API Axios
│   │   │   └── offlineQueue.service.ts
│   │   ├── types/
│   │   │   └── index.ts           # Types TypeScript partagés
│   │   └── App.tsx                # Composant racine + routage
│   ├── nginx.conf                 # Configuration Nginx production
│   ├── Dockerfile
│   └── package.json
│
├── docker-compose.yml             # Orchestration full stack
├── Makefile                       # Raccourcis développeur
├── DOCKER.md                      # Guide de déploiement Docker
├── README.md                      # Documentation principale (anglais)
└── README.fr.md                   # Ce fichier (français)
```

---

## Variables d'Environnement

Copier `backend/.env.example` vers `backend/.env` et renseigner vos valeurs :

```env
DATABASE_URL="postgresql://user:password@localhost:5432/atelier_digital_db?schema=public"
PORT=3001
NODE_ENV=development

JWT_SECRET=votre-secret-long-et-aleatoire
JWT_EXPIRES_IN=7d

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=votre.email@gmail.com
SMTP_PASS=mot_de_passe_application_gmail
SMTP_FROM="Atelier Digital <votre.email@gmail.com>"

MANAGER_EMAIL=manager@votresociete.com
```

> **Mot de passe d'application Gmail** : générez-en un sur [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) — n'utilisez jamais le mot de passe principal du compte.

---

## Aperçu de l'API

| Ressource | Endpoints |
|---|---|
| Auth | `POST /api/auth/login`, `PUT /api/auth/change-password` |
| Projets | CRUD + `/report`, `/report-excel` |
| Unités | CRUD + `/report`, `/report-excel` |
| Items de production | CRUD + `PATCH /:id/status` |
| Observations | Par item et par unité |
| Matériaux | CRUD — gestion du stock bois |
| Feuilles de Débit | Plans de débit liés aux unités/items |
| Stock Transit | Articles en stock fournisseur |
| Besoins Projet | Besoins par unité + réception |
| Statistiques | `/api/stats/efficiency`, `/logistics`, `/predictions`, `/intelligence` |

---

## Commandes Make

```bash
make help          # Afficher toutes les commandes disponibles
make up            # Démarrer tous les services
make down          # Arrêter tous les services
make build         # Construire les images Docker
make logs          # Suivre les logs de tous les services
make restart       # Redémarrer tous les services
make seed          # Peupler la base de données
make clean         # Supprimer les conteneurs et volumes
make shell-backend # Shell dans le conteneur backend
make shell-db      # Console PostgreSQL
```

---

## Notes de Sécurité

- Les observations internes ne sont **jamais** incluses dans les PDFs ou exports Excel destinés aux clients
- Les tokens JWT sont validés sur chaque requête protégée
- Les identifiants Gmail doivent utiliser un Mot de passe d'application, jamais le mot de passe du compte
- Ne jamais committer les fichiers `.env` — utiliser `.env.example` comme modèle

---

## Licence

Propriétaire — Tous droits réservés.
