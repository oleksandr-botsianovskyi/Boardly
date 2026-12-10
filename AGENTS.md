# Boardly Agent Handoff

This file records project context and the preferred way to work with the user.
Keep it current when major features or decisions change.

## How to work with the user

- Respond in Ukrainian unless the user asks for another language.
- Write comments, docstrings, and explanatory text inside code in English.
- Before using a library, framework, or tool API, check fresh official
  documentation for the version installed in this repository. Prefer
  versioned docs and local type definitions; do not copy stale examples or
  use deprecated APIs. Verify examples against the installed version.
- The user is learning and prefers to write implementations themselves.
- Guide one small step at a time. Give a focused example when useful, then
  wait for the user to share their work.
- Do not create or edit code on the user's behalf unless they explicitly ask
  for implementation. When asked to implement or update tests, make the
  requested changes and run the narrowest useful checks.
- When reviewing, distinguish defects from optional improvements and identify
  concrete issues.
- Avoid a large roadmap when the user asks for the next step; give one
  actionable step and why it comes next.
- Do not open links in a browser unless the user explicitly asks. The user
  opens links in their default browser.

## Project overview

Boardly is an early MVP Kanban application in a pnpm monorepo:

- `apps/api`: NestJS 12, TypeScript, Prisma 7, PostgreSQL.
- `apps/web`: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4.
- `compose.yaml`: local PostgreSQL, API, and web services.

The API supports authentication, boards, columns, and tasks. The web app has
the initial API/session scaffold; login and product UI are still in progress.

## User-approved web direction

- Use Feature-Sliced Design (FSD) without unnecessary abstractions.
- Keep `apps/web/src/app` route files thin; put reusable code in FSD layers
  such as `features`, `entities`, and `shared`.
- Do not create `src/pages` for the FSD pages layer: Next.js treats that path
  as its Pages Router.
- Use Axios for API requests. `apps/web/src/shared/api/axios-instance.ts`
  uses `NEXT_PUBLIC_API_URL` (fallback `http://localhost:3001`) and
  `withCredentials: true`.
- Authentication uses HttpOnly cookies. Never expose or store access or
  refresh tokens in browser JavaScript.
- `react-hook-form`, `zod`, and `@hookform/resolvers` are installed in the web
  package for form work.

## API authentication

Cookie authentication and refresh-token rotation are implemented:

- `POST /auth/register` creates an account.
- `POST /auth/login` sets HttpOnly `accessToken` and `refreshToken` cookies;
  token values are not returned in JSON.
- `POST /auth/refresh` verifies the refresh cookie against its JWT signature
  and database allowlist, revokes the old token, and rotates the pair in a
  transaction.
- `POST /auth/logout` revokes the refresh-cookie session and clears both
  cookies.
- `GET /auth/me` returns the authenticated user.
- `JwtAuthGuard` checks the access cookie first and retains Bearer-header
  support.
- Refresh-token hashes use SHA-256 and a unique database index. Each token has
  a unique JWT ID (`jti`). Only hashes are stored in PostgreSQL.
- `cookie-parser` is registered in `main.ts`; CORS allows credentials from
  `WEB_ORIGIN` (fallback `http://localhost:3000`).
- `JWT_REFRESH_SECRET` must be set. `JWT_REFRESH_EXPIRES_IN` is seconds and
  defaults to `604800` (7 days) when unset. A blank value is invalid.

`RefreshToken` is related to `User` with cascade delete. Its token hash is
unique and `userId` is indexed.

## API documentation

Nest Swagger/OpenAPI is installed and configured in `apps/api/src/main.ts`.
Outside production, the UI is served at `/api/docs` and the JSON document at
`/api/docs-json`. The docs include Auth, Boards, Columns, and Tasks tags,
cookie security schemes, and request DTO schemas.

## Implemented API resources

### Boards and columns

- Authenticated board CRUD under `/board`.
- Authenticated column CRUD under `/board/:boardId/columns`.
- Board and column access is checked through access services.
- Columns record their creator and are ordered by position.

### Tasks

Task endpoints are nested under
`/board/:boardId/columns/:columnId/tasks`:

- `POST` create, `GET` list, `GET :taskId`, `PATCH :taskId`, `DELETE :taskId`.
- `PATCH :taskId/move` moves/reorders a task with `targetColumnId` and
  `position` from `MoveTaskDto`.
- Move checks source and destination access, task membership, and position,
  then updates order in a Prisma transaction.

## Current web state

- `apps/web/src/app/page.tsx` renders `features/auth/ui/auth-session.tsx`.
- `entities/user/api/get-current-user.ts` calls `GET /auth/me` through the
  shared Axios client.
- The session component displays the signed-in user or handles a `401` as a
  signed-out state.
- No login or registration form exists yet. The form libraries are installed,
  but a login Zod schema and React Hook Form UI have not been added.
- Next useful web step: create the login schema under
  `src/features/auth/model/`, then use it in the login form and call
  `POST /auth/login` through Axios.

## Tests and checks

API unit tests cover the services, access checks, controllers, auth guard, and
exception handling. API E2E tests cover auth cookie lifecycle, `/auth/me`, and
task movement, plus unauthenticated requests.

Last known checks after the test audit and Swagger changes:

- API lint passed.
- API build passed.
- API unit tests: 81 passed.
- API E2E tests: 12 passed before the Swagger setup was added to `main.ts`;
  rerun them after changes that affect app bootstrap or routes.
- Web lint and `tsc --noEmit` passed after the session scaffold was added.
- There is no web test script yet.

Useful commands from the repository root:

```bash
pnpm --filter @boardly/api build
pnpm --filter @boardly/api lint
pnpm --filter @boardly/api test
pnpm --filter @boardly/api test:e2e
pnpm --filter @boardly/web build
pnpm --filter @boardly/web lint
```

## Documentation note

The root `README.md` may have stale status text about implemented API routes or
the web interface. Check source code before relying on those statements.
