# User Registry

A small API for managing users, with a React single page app.

| Path | Contents |
|---|---|
| `api/` | Rails 8.1 API, SQLite, RSpec |
| `web/` | React 19 single page app, TypeScript, Vite, Vitest |

## Run with Docker

```bash
docker compose up --build
```

| | |
|---|---|
| Web app | http://localhost:8080 |
| API | http://localhost:3000 |
| API health check | http://localhost:3000/up |

Log in with one of the [demo accounts](#log-in).

If a port is taken, choose another with `WEB_PORT=8081 API_PORT=3001 docker compose up --build`.

Data is kept in a Docker volume between runs. `docker compose down -v` removes it.

## Log in

The Docker and development setups include two demo accounts, both with the password `demo-password`:

| Email | Role |
|---|---|
| `admin@example.com` | admin |
| `viewer@example.com` | viewer |

```bash
curl -X POST http://localhost:3000/api/v1/session \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "demo-password"}'
```

The response contains an `access_token` that is valid for one hour. Send it with every other request:

```bash
curl "http://localhost:3000/api/v1/users?page=1&per_page=25" \
  -H "Authorization: Bearer <access_token>"
```

## Endpoints

| Method | Path | Who | Success |
|---|---|---|---|
| `POST` | `/api/v1/session` | Anyone | 201 |
| `GET` | `/api/v1/users` | Any account | 200 |
| `POST` | `/api/v1/users` | Admin | 201 |
| `PATCH` | `/api/v1/users/:id` | Admin | 200 |

Create a user:

```bash
curl -X POST http://localhost:3000/api/v1/users \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{"first_name": "Katherine", "last_name": "Johnson", "date_of_birth": "1918-08-26"}'
```

Change one field:

```bash
curl -X PATCH http://localhost:3000/api/v1/users/1 \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{"last_name": "King"}'
```

Errors share one shape. `fields` is only present on a 422:

```json
{
  "error": {
    "code": "validation_failed",
    "message": "Validation failed",
    "fields": { "last_name": ["can't be blank"] }
  }
}
```

## Run the API without Docker

Requires Ruby 4.0.10 (see `api/.ruby-version`).

```bash
cd api
bin/setup --skip-server
bin/rails server
```

## Run the web app without Docker

Requires Node 24. Start the API first, then:

```bash
cd web
npm install
npm run dev
```

Open http://localhost:5173 and log in with a demo account. Vite forwards `/api` to http://localhost:3000. Set `API_URL` to use another address.

## Run the tests

```bash
cd api && bin/ci          # lint, RSpec, gem audit, Brakeman
cd web && npm run check   # lint, Vitest, type check and build
```
