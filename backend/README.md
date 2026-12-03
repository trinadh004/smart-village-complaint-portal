# Smart Village backend

## Run locally

1. Start PostgreSQL with `docker compose up postgres -d`.
2. From this directory run `./mvnw spring-boot:run`.
3. API base: `http://localhost:8080/api/complaints`.

## Deploy with Docker

From the project root:

```sh
docker compose up --build -d
```

Set `CORS_ALLOWED_ORIGINS` to the deployed frontend origin before deployment.
