# User Registry

A small API for managing users, with a React single page app to follow.

| Path | Contents |
|---|---|
| `api/` | Rails 8.1 API, SQLite, RSpec |

## Run with Docker

```bash
docker compose up --build
```

The API listens on http://localhost:3000. Check that it is up:

```bash
curl -i http://localhost:3000/up
```

If port 3000 is taken, choose another with `API_PORT=3001 docker compose up --build`.

Data is kept in a Docker volume between runs. `docker compose down -v` removes it.

## Run without Docker

Requires Ruby 4.0.10 (see `api/.ruby-version`).

```bash
cd api
bin/setup --skip-server
bin/rails server
```

## Run the tests

```bash
cd api
bundle exec rspec
```
