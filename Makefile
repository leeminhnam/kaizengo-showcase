COMPOSE := docker compose -f server/compose.yaml --env-file server/.env
ADMIN_USER ?= admin

.PHONY: help init storage-init admin up up-prod deploy deploy-local stop status logs

help:
	@echo "KaizenGo Showcase - Lenh trien khai:"
	@echo "  make init          Khoi tao lan dau (build, postgres/minio, migrate, bucket + user/policy MinIO)"
	@echo "  make admin         Tao tai khoan Admin dau tien (ADMIN_USER=admin)"
	@echo "  make up-prod       Bat ung dung kem Cloudflare Tunnel (production)"
	@echo "  make deploy        Build lai api/frontend va khoi dong lai kem Cloudflare Tunnel"
	@echo "  make up            Bat ung dung local (khong tunnel)"
	@echo "  make deploy-local  Build lai api/frontend va khoi dong lai local (khong tunnel)"
	@echo "  make storage-init  Cap nhat lai bucket, user va policy MinIO"
	@echo "  make status        Xem trang thai container"
	@echo "  make logs          Xem logs api va frontend"
	@echo "  make stop          Dung toan bo service (giu nguyen du lieu)"

init:
	$(COMPOSE) build api frontend
	$(COMPOSE) up -d postgres minio
	$(COMPOSE) run --rm api migrate
	$(COMPOSE) --profile setup run --rm storage-init

storage-init:
	$(COMPOSE) --profile setup run --rm storage-init

admin:
	$(COMPOSE) run --rm api create-admin --username $(ADMIN_USER)

up:
	$(COMPOSE) up -d postgres minio api frontend

up-prod:
	$(COMPOSE) --profile tunnel up -d postgres minio api frontend cloudflared

deploy:
	$(COMPOSE) build api frontend
	$(COMPOSE) --profile tunnel up -d postgres minio api frontend cloudflared

deploy-local:
	$(COMPOSE) build api frontend
	$(COMPOSE) up -d postgres minio api frontend

status:
	$(COMPOSE) --profile tunnel ps

logs:
	$(COMPOSE) logs --tail=100 -f api frontend

stop:
	$(COMPOSE) --profile tunnel stop
