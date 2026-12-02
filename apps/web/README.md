# Boardly Web

Next.js web app for Boardly. The UI is currently a placeholder and is not yet
connected to the API.

For running the complete project with Docker or setting up the API and
database, see the [root README](../../README.md).

## Run locally

From the repository root:

```bash
pnpm install
pnpm --filter @boardly/web dev
```

Open <http://localhost:3000>.

## Commands

```bash
pnpm --filter @boardly/web build
pnpm --filter @boardly/web lint
```
