# User Registry

[![CI](https://github.com/kanchd/user-registry/actions/workflows/ci.yml/badge.svg)](https://github.com/kanchd/user-registry/actions/workflows/ci.yml)

A small Rails API for managing users, protected by JWT authentication and roles, with a React app that uses it.

| Path | Contents |
|---|---|
| `api/` | Rails 8.1 API, SQLite, RSpec |
| `web/` | React 19 single page app, TypeScript, Vite, Vitest |

## Quick start

You only need Docker.

```bash
docker compose up --build
```

| | |
|---|---|
| Web app | http://localhost:8080 |
| API | http://localhost:3000 |
| API health check | http://localhost:3000/up |

Two demo accounts are created, both with the password `demo-password`:

| Email | Can |
|---|---|
| `admin@example.com` | List, create and update users |
| `viewer@example.com` | List users |

If a port is taken, choose others with `WEB_PORT=8081 API_PORT=3001 docker compose up --build`. Data is kept between runs. `docker compose down -v` removes it.

## Using the API

Log in, and keep the `access_token` from the response. It is valid for one hour.

```bash
curl -X POST http://localhost:3000/api/v1/session \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "demo-password"}'

TOKEN=<access_token>
```

List users:

```bash
curl "http://localhost:3000/api/v1/users?page=1&per_page=25" \
  -H "Authorization: Bearer $TOKEN"
```

Create a user:

```bash
curl -X POST http://localhost:3000/api/v1/users \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"first_name": "Katherine", "last_name": "Johnson", "date_of_birth": "1918-08-26"}'
```

Update a user, sending only the fields that change:

```bash
curl -X PATCH http://localhost:3000/api/v1/users/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"last_name": "King"}'
```

### Endpoints

| Method | Path | Who | Success | Errors |
|---|---|---|---|---|
| `POST` | `/api/v1/session` | Anyone | 201 | 400, 401, 429 |
| `GET` | `/api/v1/users` | Any account | 200 | 400, 401 |
| `POST` | `/api/v1/users` | Admin | 201 | 400, 401, 403, 422 |
| `PATCH` | `/api/v1/users/:id` | Admin | 200 | 400, 401, 403, 404, 422 |

`page` starts at 1. `per_page` defaults to 25 and can be up to 100.

Application errors share one format. `fields` is only present on a 422:

```json
{
  "error": {
    "code": "validation_failed",
    "message": "Validation failed",
    "fields": { "last_name": ["can't be blank"] }
  }
}
```

## Design decisions

**Accounts are separate from users.** The brief's `User` has a name and a date of birth, but no credentials. I treated users as the records being managed, and added an `Account` for the people who log in.

**Every endpoint is protected unless it opts out.** Authentication runs in the base controller, and only login skips it. A spec goes through every API route and expects a 401 without a token, so a new endpoint can't be left open by accident. Within the users controller, every action except the list requires an admin.

**The token identifies the account and nothing more.** The role is read from the database on each request, so a demotion or a deleted account takes effect immediately. The cost is one indexed query per request. Tokens are signed with HS256, because the same service issues and verifies them, and the algorithm, issuer, audience and expiry are all checked.

**The web app keeps its token in memory.** Nothing is left in browser storage for an injected script to find. The cost is logging in again after a refresh.

**nginx serves the web app and forwards `/api`.** Both share one origin, so the API needs no CORS setup.

**SQLite is enough here.** It needs no extra container, and the brief is not about storage. Required fields and unique emails are enforced by the database as well as the models.

**Only `PATCH` is routed for updates.** Rails would normally send `PUT` to the same action, but `PUT` means replacing the whole record, and this is a partial update.

## Known limitations

- A single token can't be revoked before it expires, though deleting its account blocks it.
- Login attempts are limited to 10 per 3 minutes per IP address. The count is held in memory, so it resets on restart and isn't shared between processes.
- Port 3000 is published on localhost for convenience. A client that calls it directly can fake its IP address and avoid the login limit. nginx prevents this on port 8080, and a real deployment would only expose nginx.
- If two admins change the same field at once, the last save wins.
- Docker Compose uses a demo `SECRET_KEY_BASE`, demo accounts and plain HTTP. It is for local use only.

## With more time

1. Short-lived access tokens with refresh tokens in an `HttpOnly` cookie, so a refresh doesn't log people out and sessions can be revoked.
2. Optimistic locking, returning a 409 when a record changed after it was loaded.
3. An audit log of who changed which user, since this is personal data.
4. Postgres, and a shared store for rate limits, before running more than one API process.
5. Browser tests of the whole flow, and an OpenAPI description of the endpoints.

## Development

### API

Requires Ruby 4.0.10.

```bash
cd api
bin/setup --skip-server
bin/rails server
```

### Web app

Requires Node 24, with the API running on port 3000.

```bash
cd web
npm ci
npm run dev
```

Open the address Vite prints. Set `API_URL` to use an API at another address.

### Checks

```bash
(cd api && bin/ci)          # lint, RSpec, gem audit, Brakeman
(cd web && npm run check)   # lint, Vitest, type check and build
```

GitHub Actions runs both, then starts the Docker setup and logs in through it.
