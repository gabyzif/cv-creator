# CV Upgrader

Monorepo foundation for a frontend-first CV upgrade MVP with room for future AI, PDF export, Canva-ready export, usage tracking, and billing.

## Workspace layout

- `apps/web`: Next.js App Router frontend
- `apps/api`: Fastify-ready backend placeholder
- `packages/shared`: shared types, mock data, and domain config

## Planned product boundaries

- CV content stays separate from visual template rendering
- structured JSON is the source of truth
- AI usage, billing, and export capabilities are mocked behind config/domain layers first

## Getting started

This repository is configured as a `pnpm` workspace. If `pnpm` is not installed locally yet, install or enable it first, then run:

```bash
pnpm install
pnpm dev
```

Useful commands:

```bash
pnpm dev
pnpm dev:api
pnpm build
pnpm start
```

## Environment

For real AI question and CV draft generation in `apps/api`, add:

```bash
OPENAI_API_KEY=your_openai_key_here
OPENAI_MODEL=gpt-5.4-mini
```

Without `OPENAI_API_KEY`, the app falls back to the local mock question generator and fallback draft builder.

For Module 1 auth in `apps/web`, add:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Fallback supported too:

```bash
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Enable Google in the Supabase Auth providers dashboard and add this callback URL:

```bash
http://localhost:3000/auth/callback
```
# cv-creator
