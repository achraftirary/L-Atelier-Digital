.PHONY: help build up down restart logs clean seed

# Couleurs pour les messages
BLUE := \033[0;34m
GREEN := \033[0;32m
NC := \033[0m # No Color

help: ## Afficher cette aide
	@echo "$(BLUE)═══════════════════════════════════════════════════════════════$(NC)"
	@echo "$(GREEN)  Menuiserie de Luxe - Gestion de Production$(NC)"
	@echo "$(BLUE)═══════════════════════════════════════════════════════════════$(NC)"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-15s$(NC) %s\n", $$1, $$2}'
	@echo ""

build: ## Construire les images Docker
	@echo "$(BLUE)🔨 Construction des images Docker...$(NC)"
	docker-compose build

up: ## Démarrer tous les services
	@echo "$(BLUE)🚀 Démarrage des services...$(NC)"
	docker-compose up -d
	@echo "$(GREEN)✅ Services démarrés !$(NC)"
	@echo ""
	@echo "📊 Frontend: http://localhost"
	@echo "🔌 Backend API: http://localhost:3001"
	@echo "💾 PostgreSQL: localhost:5432"

down: ## Arrêter tous les services
	@echo "$(BLUE)🛑 Arrêt des services...$(NC)"
	docker-compose down
	@echo "$(GREEN)✅ Services arrêtés$(NC)"

restart: down up ## Redémarrer tous les services

logs: ## Afficher les logs de tous les services
	docker-compose logs -f

logs-backend: ## Afficher les logs du backend
	docker-compose logs -f backend

logs-frontend: ## Afficher les logs du frontend
	docker-compose logs -f frontend

logs-db: ## Afficher les logs de la base de données
	docker-compose logs -f postgres

clean: ## Nettoyer les containers, volumes et images
	@echo "$(BLUE)🧹 Nettoyage...$(NC)"
	docker-compose down -v
	docker system prune -f
	@echo "$(GREEN)✅ Nettoyage terminé$(NC)"

seed: ## Insérer des données de test dans la base de données
	@echo "$(BLUE)🌱 Insertion des données de test...$(NC)"
	docker-compose exec backend npx tsx prisma/seed.ts
	@echo "$(GREEN)✅ Données insérées$(NC)"

shell-backend: ## Ouvrir un shell dans le container backend
	docker-compose exec backend sh

shell-frontend: ## Ouvrir un shell dans le container frontend
	docker-compose exec frontend sh

shell-db: ## Ouvrir un shell PostgreSQL
	docker-compose exec postgres psql -U postgres -d menuiserie_db

status: ## Afficher le statut des services
	@echo "$(BLUE)📊 Statut des services:$(NC)"
	@docker-compose ps
