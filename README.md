# Smart Village Complaint Management & Departmental Routing Portal — Prototype

Community Service Project – Batch B12
Guide: Mr. K. Jeevan Ratnakar
Team: M. Trinadh (24BQ1A12B3) · K. Balu (24BQ1A1283) · K. Venkata Prasad (24BQ1A1293) · N. Jagadeesh (24BQ1A12C4)

## How to run
No build or server required — this prototype runs entirely in the browser.

1. Extract the folder.
2. Open `index.html` in any modern browser (Chrome/Edge recommended).
3. GPS capture requires HTTPS or `localhost` plus user permission (the browser will prompt).

## What's included

| Page | Purpose |
|---|---|
| `index.html` | Landing page – Citizen / Admin entry points |
| `citizen.html` | Complaint registration (photo upload, GPS capture) + live tracking by complaint ID |
| `admin.html` | Central dashboard: stats, department/status filters, assign officials, update status |

## Prototype features mapped to the abstract

- **Centralized mobile-responsive portal** – single UI usable on phones.
- **Photo uploading** – evidence attached and previewed before submission.
- **GPS tagging** – browser Geolocation API; coordinates linked to Google Maps.
- **Automatic departmental routing** – complaint category maps to a department (see `js/db.js → CATEGORIES`).
- **Unique complaint ID** – sequential IDs, e.g. `SVC-0007`.
- **Live tracking** – timeline of Submitted → Assigned → In Progress → Resolved.
- **Admin dashboard** – total/pending/resolved counts, filter by department & status, search, assignee dropdowns.

## Technology mapping (prototype vs. production stack)

| Prototype | Production (per abstract) |
|---|---|
| Plain HTML/CSS/JS front end | React.js responsive SPA |
| `js/db.js` data layer on localStorage | Spring Boot RESTful APIs |
| Seeded demo data in localStorage | PostgreSQL tables: users, complaints, locations, status |
| Browser Geolocation API | Same + mobile GPS |

## Known prototype limitations (future scope)

- No login/authentication (per-user roles).
- Data lives in the browser's localStorage (per-device, cleared if browser data is cleared).
- No SMS/WhatsApp notifications, regional-language support, or AI-assisted categorization (listed in the PPT as future scope).

## Spring Boot + PostgreSQL deployment

The project now includes a Spring Boot REST backend in `backend/` and a PostgreSQL setup in `docker-compose.yml`.

### Run the complete stack

```sh
docker compose up --build -d
```

- Frontend: open `index.html` through a static server (for example `python3 -m http.server 5500`).
- API: `http://localhost:8080/api/complaints`
- Health: `http://localhost:8080/actuator/health`
- PostgreSQL: `localhost:5432`, database `smart_village`, user `postgres`, password `postgres`

For deployment, set `CORS_ALLOWED_ORIGINS` to the public frontend URL and replace the database credentials with secure environment variables.

## React frontend

The React/Vite frontend is in `frontend-react/`.

```sh
cd frontend-react
npm install
npm run dev
```

Open `http://localhost:5173`. Set `VITE_API_BASE` to the Spring backend URL.

For Vercel, set the project root to `frontend-react/`, build command to `npm run build`, and output directory to `dist`.

### Backend APIs

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/complaints` | List complaints |
| `GET` | `/api/complaints/{id}` | Track one complaint |
| `POST` | `/api/complaints` | Register a complaint |
| `PATCH` | `/api/complaints/{id}` | Assign an official or update status |

## Version control and rollback

The current full-stack version is preserved on GitHub with tag `v1.0.0-full-stack-baseline`. Future updates should be made on feature branches. See [ROLLBACK.md](ROLLBACK.md) for restoring GitHub commits or promoting an earlier Vercel deployment.
