# Boardly API

NestJS API backed by PostgreSQL and Prisma 7. For repository setup, Docker
Compose, and API examples, see the [root README](../../README.md).

## Run locally

From the repository root:

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
```

Set `DATABASE_URL` and `JWT_SECRET` in `apps/api/.env`, then start PostgreSQL,
generate Prisma Client, and apply migrations:

```bash
docker compose up -d postgres
pnpm --filter @boardly/api db:generate
pnpm --filter @boardly/api db:deploy
pnpm --filter @boardly/api dev
```

The API listens on `http://localhost:3001` by default.

## Commands

```bash
pnpm --filter @boardly/api build
pnpm --filter @boardly/api lint
pnpm --filter @boardly/api test
pnpm --filter @boardly/api test:e2e
pnpm --filter @boardly/api db:generate
pnpm --filter @boardly/api db:migrate
pnpm --filter @boardly/api db:deploy
```

## Implemented routes

- `POST /auth/register`
- `POST /auth/login`
- `GET /board`
- `POST /board`
- `GET /board/:id`
- `PATCH /board/:id`
- `DELETE /board/:id`

Board endpoints require a JWT bearer token. Task and column endpoints have not
been implemented yet.

## Prisma

- Schema: `prisma/schema.prisma`
- Prisma CLI configuration: `prisma.config.ts`
- Generated client: `src/generated/prisma/`
- Migrations: `prisma/migrations/`

After editing the schema, use `db:migrate` to create and apply a development
migration. Commit the generated migration, then use `db:deploy` to apply
checked-in migrations in other environments.
