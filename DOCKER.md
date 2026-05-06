# 🐳 Déploiement Docker

Cette documentation explique comment déployer l'application complète avec Docker.

##  Prérequis

- [Docker](https://docs.docker.com/get-docker/) (version 20.10+)
- [Docker Compose](https://docs.docker.com/compose/install/) (version 2.0+)
- Make (optionnel, pour utiliser le Makefile)

##  Démarrage Rapide

### Option 1 : Avec Make (recommandé)

```bash
# Afficher l'aide
make help

# Construire les images
make build

# Démarrer l'application
make up

# Insérer des données de test
make seed
```

### Option 2 : Avec docker-compose

```bash
# Construire les images
docker-compose build

# Démarrer l'application
docker-compose up -d

# Insérer des données de test
docker-compose exec backend npx tsx prisma/seed.ts
```

## 🌐 Accès à l'Application

Une fois l'application démarrée :

- **Frontend** : http://localhost
- **Backend API** : http://localhost:3001
- **API Health Check** : http://localhost:3001/health
- **PostgreSQL** : localhost:5432

## 📦 Architecture Docker

### Services

L'application est composée de 3 services :

#### 1. **postgres** (Base de données)
- Image : `postgres:16-alpine`
- Port : `5432`
- Volume : `postgres_data` (persistance des données)
- Healthcheck : Vérifie que PostgreSQL est prêt

#### 2. **backend** (API Node.js)
- Build depuis : `./backend/Dockerfile`
- Port : `3001`
- Technologies : Node.js, Express, Prisma, Puppeteer
- Dépend de : postgres
- Migrations automatiques au démarrage

#### 3. **frontend** (Interface React)
- Build depuis : `./frontend/Dockerfile`
- Port : `80`
- Technologies : React, Vite, Tailwind CSS, Nginx
- Dépend de : backend
- Proxy API configuré dans Nginx

## 🔧 Commandes Make Disponibles

| Commande | Description |
|----------|-------------|
| `make help` | Afficher l'aide |
| `make build` | Construire les images Docker |
| `make up` | Démarrer tous les services |
| `make down` | Arrêter tous les services |
| `make restart` | Redémarrer tous les services |
| `make logs` | Afficher les logs de tous les services |
| `make logs-backend` | Logs du backend uniquement |
| `make logs-frontend` | Logs du frontend uniquement |
| `make logs-db` | Logs de PostgreSQL uniquement |
| `make clean` | Nettoyer containers, volumes et images |
| `make seed` | Insérer des données de test |
| `make shell-backend` | Ouvrir un shell dans le backend |
| `make shell-frontend` | Ouvrir un shell dans le frontend |
| `make shell-db` | Ouvrir psql dans PostgreSQL |
| `make status` | Afficher le statut des services |

## 🐛 Debugging

### Voir les logs en temps réel

```bash
# Tous les services
docker-compose logs -f

# Backend uniquement
docker-compose logs -f backend

# Frontend uniquement
docker-compose logs -f frontend

# Base de données uniquement
docker-compose logs -f postgres
```

### Accéder aux containers

```bash
# Shell backend
docker-compose exec backend sh

# Shell frontend
docker-compose exec frontend sh

# PostgreSQL
docker-compose exec postgres psql -U postgres -d menuiserie_db
```

### Vérifier l'état des services

```bash
docker-compose ps
```

## 🔄 Mise à jour de l'Application

Après avoir modifié le code :

```bash
# Reconstruire et redémarrer
make build
make restart

# Ou en une commande
docker-compose up -d --build
```

## 🗄️ Gestion de la Base de Données

### Créer une nouvelle migration

```bash
docker-compose exec backend npx prisma migrate dev --name nom_de_la_migration
```

### Appliquer les migrations

```bash
docker-compose exec backend npx prisma migrate deploy
```

### Ouvrir Prisma Studio

```bash
docker-compose exec backend npx prisma studio
```

Puis accéder à http://localhost:5555

### Backup de la base de données

```bash
docker-compose exec postgres pg_dump -U postgres menuiserie_db > backup.sql
```

### Restore de la base de données

```bash
docker-compose exec -T postgres psql -U postgres menuiserie_db < backup.sql
```

## 🧹 Nettoyage

### Arrêter et supprimer les containers

```bash
docker-compose down
```

### Supprimer également les volumes (⚠️ Supprime les données)

```bash
docker-compose down -v
```

### Nettoyage complet

```bash
make clean
```

## 🔐 Variables d'Environnement

Les variables d'environnement de production sont définies dans `docker-compose.yml`.

Pour personnaliser :

1. Créer un fichier `.env` à la racine :

```env
POSTGRES_PASSWORD=votre_nouveau_mot_de_passe
DATABASE_URL=postgresql://postgres:votre_nouveau_mot_de_passe@postgres:5432/menuiserie_db?schema=public
```

2. Redémarrer les services :

```bash
docker-compose up -d
```

## 📊 Monitoring

### Voir l'utilisation des ressources

```bash
docker stats
```

### Voir les containers en cours

```bash
docker-compose ps
```

## 🚨 Résolution de Problèmes

### Le backend ne démarre pas

```bash
# Vérifier les logs
make logs-backend

# Vérifier que PostgreSQL est prêt
docker-compose exec postgres pg_isready -U postgres
```

### Erreur de connexion à la base de données

```bash
# Vérifier la santé de PostgreSQL
docker-compose ps postgres

# Redémarrer PostgreSQL
docker-compose restart postgres
```

### Le frontend ne charge pas

```bash
# Vérifier les logs Nginx
make logs-frontend

# Vérifier que le backend est accessible
curl http://localhost:3001/health
```

### Réinitialiser complètement l'application

```bash
# Tout supprimer (⚠️ Supprime les données)
make clean

# Reconstruire et redémarrer
make build
make up
make seed
```

## 🎯 Production

Pour le déploiement en production :

1. **Modifier les mots de passe** dans `docker-compose.yml`
2. **Configurer un reverse proxy** (nginx, Traefik) pour HTTPS
3. **Activer les backups automatiques** de la base de données
4. **Configurer les logs** (volume pour persister les logs)
5. **Surveiller les ressources** (CPU, RAM, Disk)

Exemple avec Traefik pour HTTPS :

```yaml
labels:
  - "traefik.enable=true"
  - "traefik.http.routers.menuiserie.rule=Host(`votre-domaine.com`)"
  - "traefik.http.routers.menuiserie.tls.certresolver=letsencrypt"
```

## 📝 Notes

- Les données PostgreSQL sont persistées dans un volume Docker nommé `postgres_data`
- Les migrations Prisma sont exécutées automatiquement au démarrage du backend
- Le frontend utilise Nginx pour servir l'application React buildée
- Le proxy API est configuré dans `frontend/nginx.conf`
