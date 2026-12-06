# Boardly Agent Handoff

This file gives a new coding assistant the project context and the preferred
way to work with the user. Keep it current when major features or decisions
change.

## How to work with the user

- Respond in Ukrainian unless the user asks for another language.
- The user is learning and prefers to write the implementation themselves.
- By default, guide one small step at a time: explain what to change, give a
  focused example when useful, then wait for the user to share their work.
- Do not create or edit code on the user's behalf unless they explicitly ask
  for implementation. When they ask to check or run something, inspect the
  relevant files and run the narrowest useful tests.
- When reviewing, distinguish actual defects from optional improvements. Do
  not invent issues or say there are minor issues without identifying them.
- Avoid overwhelming the user with a full roadmap when they ask for the next
  step. Give one actionable next step and explain why it comes next.

## Project overview

Boardly is a Kanban-style project management application in a pnpm monorepo:

- `apps/api`: NestJS 12, TypeScript, Prisma 7, PostgreSQL.
- `apps/web`: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4.
- `compose.yaml`: local PostgreSQL, API, and web services.

The project is an early MVP. The API has authentication and board, column,
and task operations. The web app is still a placeholder; a shared Axios client
has just been added.

## User-approved web direction

- Use Feature-Sliced Design (FSD) and avoid unnecessary abstractions.
- Keep Next.js `src/app` route files thin; put reusable application code in
  FSD layers such as `features`, `entities`, and `shared`.
- Do not create `src/pages` for the FSD pages layer: Next.js treats that path
  as its Pages Router.
- Use Axios for API requests. A shared client already exists at
  `apps/web/src/shared/api/axios-instance.ts`; it uses
  `NEXT_PUBLIC_API_URL` (fallback `http://localhost:3001`) and
  `withCredentials: true`.
- Authentication should use an HttpOnly cookie. The user chose this approach
  instead of exposing or storing the access token in browser JavaScript.

### Cookie authentication is not implemented yet

The current API still returns `accessToken` from `POST /auth/login`, and
`JwtAuthGuard` currently accepts only an `Authorization: Bearer ...` header.
The `cookie-parser` and `@types/cookie-parser` API dependencies are installed,
but middleware and cookie-based authentication have not been wired up.

Before the web login flow can use the chosen cookie approach, guide the user
through the API changes incrementally:

1. Register `cookie-parser` middleware in `apps/api/src/main.ts`.
2. Set an HttpOnly cookie on login; do not return the token in the response.
3. Teach `JwtAuthGuard` to read and verify the cookie while preserving bearer
   auth if backward compatibility is desired.
4. Configure credentialed CORS for the web origin.
5. Add a way to check the current session and clear the cookie on logout.
6. Add tests for cookie login, authenticated requests, and logout.

Do not silently implement these changes for the user; explain one step and let
them write it unless they explicitly request implementation.

## What is implemented

### API authentication

- `POST /auth/register`
- `POST /auth/login` (currently returns a JWT in JSON)
- JWT-protected routes use `JwtAuthGuard`.

### Boards and columns

- Authenticated board CRUD under `/board`.
- Authenticated column CRUD under `/board/:boardId/columns`.
- Board and column access is checked through the shared access services.
- Columns record their creator.

### Tasks

Task endpoints are nested under
`/board/:boardId/columns/:columnId/tasks`:

- `POST` create, `GET` list, `GET :taskId`, `PATCH :taskId`, `DELETE :taskId`.
- `PATCH :taskId/move` moves/reorders a task with `targetColumnId` and
  `position` from `MoveTaskDto`.
- Move checks access to the source and destination columns, validates task
  membership and position, and updates order in a Prisma transaction.

## Current web state

- `apps/web/src/app/page.tsx` is an empty placeholder.
- `apps/web/src/shared/api/axios-instance.ts` is the only initial FSD/API
  scaffold.
- Axios is installed in `apps/web`.
- No login, registration, boards, or task UI exists yet.

## Useful commands

Run from the repository root:

```bash
pnpm --filter @boardly/api build
pnpm --filter @boardly/api lint
pnpm --filter @boardly/api test
pnpm --filter @boardly/api test:e2e
pnpm --filter @boardly/web build
pnpm --filter @boardly/web lint
```

The last known API checks after task movement were passing: 55 unit tests,
10 E2E tests, build, and lint. Re-run checks after relevant changes; the web
build/lint have not yet been rerun after adding the Axios client.

## Documentation note

The root `README.md` has stale status text saying the task API and web
interface are not implemented. The API README may also lag behind current
routes. Do not treat those status statements as authoritative without checking
the source.
