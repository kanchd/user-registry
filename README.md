# User Registry

A small API for managing users, with a React single page app to follow.

| Path | Contents |
|---|---|
| `api/` | Rails 8.1 API, SQLite, RSpec |

## Run the API locally

Requires Ruby 4.0.10 (see `api/.ruby-version`).

```bash
cd api
bin/setup --skip-server
bin/rails server
```

Check that it is up: `curl -i http://localhost:3000/up`

## Run the tests

```bash
cd api
bundle exec rspec
```
