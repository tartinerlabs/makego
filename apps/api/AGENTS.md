# AGENTS.md

A [Hono](https://hono.dev) app built and served by [Nitro](https://nitro.build), with the [Workflow SDK](https://workflow-sdk.dev) set up per its [Hono guide](https://workflow-sdk.dev/docs/getting-started/hono). The Hono app is `src/index.ts` (default export); `nitro.config.ts` routes `/**` to it and loads the `workflow/nitro` module. Workflows live in `workflows/`.

## Run

The commands below are written for npm. If the project has a `pnpm-lock.yaml`, `yarn.lock`, or `bun.lock`, use that package manager instead.

- `npm install`
- `npm run dev` starts `nitro dev` through portless. It is for humans; do not start it to check your work.
- `npm run build` runs `nitro build` to `.output/` (or `.vercel/output/` on Vercel).
- `npx workflow inspect runs` or `npx workflow web` inspects local workflow runs (stored in `.workflow-data/`).

## Hono CLI

Run `npx hono --help` first, and use the CLI instead of a dev server: `npx hono routes src/index.ts`.

## Docs

Fetch https://hono.dev/llms.txt to find the page, then fetch it with the `Accept: text/markdown` header, for example `curl -H "Accept: text/markdown" https://hono.dev/docs/guides/best-practices`.
