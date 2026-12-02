# Boardly

Boardly is a Kanban-style project management app under active development. The
repository is a pnpm monorepo with a NestJS API, a Next.js web app, PostgreSQL,
and Prisma 7.

## Current status

- The API supports registration and login with JWT authentication.
- Authenticated users can create, list, read, update, and delete their own
  boards.
- The task API and the web interface are not implemented yet.

## Requirements

- Docker with the Compose plugin, for the one-command setup.
- Node.js 24+ and pnpm 12.21.0, for running the apps directly on your machine.

## Run the whole stack with Docker

From the repository root:

```bash
pnpm docker:up
```

This builds and starts PostgreSQL, the API, and the web app. On first startup,
the API applies the checked-in Prisma migrations.

Open:

- Web app: <http://localhost:3000>
- API: <http://localhost:3001>
- PostgreSQL: `localhost:5432`

The web app is currently a placeholder, so the API can also be exercised with
HTTP requests (see [API examples](#api-examples)).

Useful Compose commands:

```bash
pnpm docker:logs       # Follow logs from all services
pnpm docker:down       # Stop and remove containers; keep database data
pnpm docker:clean      # Remove containers and the database volume
```

`docker:clean` permanently deletes the local PostgreSQL data. The credentials
and JWT secret configured in Compose are for local development only; do not use
them for a deployed environment.

## Run the apps directly

You can run PostgreSQL in Docker and the API/web processes on your machine.

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Create the API environment file:

   ```bash
   cp apps/api/.env.example apps/api/.env
   ```

3. Edit `apps/api/.env`. For the PostgreSQL service from `compose.yaml`, set
   `DATABASE_URL` to:

   ```dotenv
   DATABASE_URL="postgresql://boardly:boardly_dev_password@localhost:5432/boardly"
   ```

   Set `JWT_SECRET` to a long, random local secret. Keep `.env` private and
   never commit it.

4. Start PostgreSQL:

   ```bash
   docker compose up -d postgres
   ```

5. Generate Prisma Client and apply the checked-in migrations:

   ```bash
   pnpm --filter @boardly/api db:generate
   pnpm --filter @boardly/api db:deploy
   ```

6. In separate terminals, start the API and web app:

   ```bash
   pnpm --filter @boardly/api dev
   ```

   ```bash
   pnpm --filter @boardly/web dev
   ```

The API listens on port `3001` by default, and the web app on port `3000`.
When running a database that is not the Compose PostgreSQL service, update
`DATABASE_URL` to match that database.

## API examples

Register a user:

```bash
curl -X POST http://localhost:3001/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"you@example.com","password":"a-long-password"}'
```

Log in and copy the returned `accessToken`:

```bash
curl -X POST http://localhost:3001/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"you@example.com","password":"a-long-password"}'
```

Use the token to create or list boards:

```bash
curl http://localhost:3001/board \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'

curl -X POST http://localhost:3001/board \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"title":"My first board"}'
```

Board routes:

| Method | Route | Description |
|---|---|---|
| `POST` | `/auth/register` | Register a user |
| `POST` | `/auth/login` | Log in and get an access token |
| `GET` | `/board` | List the signed-in user's boards |
| `POST` | `/board` | Create a board |
| `GET` | `/board/:id` | Get one of the user's boards |
| `PATCH` | `/board/:id` | Update a board title |
| `DELETE` | `/board/:id` | Delete a board |

All `/board` routes require an `Authorization: Bearer <token>` header.

## Development commands

```bash
pnpm build
pnpm lint
pnpm test
pnpm test:e2e
```

Prisma commands:

```bash
pnpm --filter @boardly/api db:generate  # Generate Prisma Client
pnpm --filter @boardly/api db:migrate   # Create/apply a development migration
pnpm --filter @boardly/api db:deploy    # Apply existing migrations
```

Edit the database schema in `apps/api/prisma/schema.prisma`. Use `db:migrate`
when developing a schema change; use `db:deploy` to apply migrations that are
already checked into the repository.

## Repository layout

```text
apps/
  api/    NestJS API, Prisma schema, and migrations
  web/    Next.js web application
compose.yaml
```

See [API README](apps/api/README.md) and [web README](apps/web/README.md) for
app-specific notes.
