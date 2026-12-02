# Prisma 7

The API uses the standard Prisma ORM for PostgreSQL.

## Files

- `prisma/schema.prisma` — models and relations
- `prisma.config.ts` — schema and database configuration
- `src/prisma/prisma.service.ts` — NestJS lifecycle and Prisma client
- `src/generated/prisma/` — generated Prisma client

## Commands

```bash
pnpm --filter @boardly/api db:generate
pnpm --filter @boardly/api db:migrate
pnpm --filter @boardly/api db:deploy
```
