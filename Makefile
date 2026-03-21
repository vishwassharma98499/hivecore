.PHONY: dev test lint clean

dev:
	docker compose up --build

test:
	cd backend && python -m pytest tests/ -v

lint:
	cd backend && python -m flake8 app/
	cd frontend && npx eslint src/

clean:
	docker compose down -v
	find . -type d -name __pycache__ -exec rm -rf {} +