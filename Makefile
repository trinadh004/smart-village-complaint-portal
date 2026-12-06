.PHONY: start stop restart logs test build

start:
	./run.sh

stop:
	docker compose down

restart:
	docker compose down && ./run.sh

logs:
	docker compose logs -f

build:
	cd backend && ./mvnw -q -DskipTests package
	cd frontend-react && npm run build

test:
	cd backend && ./mvnw test
	cd frontend-react && npm run lint
