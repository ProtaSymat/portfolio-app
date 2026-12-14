# Portfolio — Mathys Girault

Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · Prisma 7 + PostgreSQL (Neon) · Three.js · Framer Motion

## Getting started

```bash
npm install
npx prisma migrate deploy   # apply pending database migrations
npm run dev                 # http://localhost:3000
npm run build               # prisma generate + next build
npm run lint
npm run typecheck
npm run test:e2e            # Playwright (after `npm run build`)
```

Copy `.env.example` to `.env` and fill it in. 

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | Pooled Neon connection string (runtime) |
| `DIRECT_URL` | ✅ | Direct Neon connection string (migrations) |
| `JWT_SECRET` | ✅ | Long random string used to sign the admin session (`openssl rand -base64 48`) |
| `RESEND_API_KEY` | ✅ | [Resend](https://resend.com) API key (contact form) |
| `CONTACT_TO_EMAIL` | ✅ | Where contact messages are delivered (your Resend account email until a domain is verified) |
| `RESEND_FROM` | optional | Sender on a verified domain, e.g. `Portfolio <contact@your-domain.com>` (default `onboarding@resend.dev`) |
| `RESEND_AUTOREPLY` | optional | `true` to send a confirmation email to the visitor (needs `RESEND_FROM`) |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | ✅ | Image upload from the admin (the secret stays server side) |
| `CLOUDINARY_FOLDER` | optional | Upload folder (default `portfolio`) |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | optional | Rate limiting shared by every server instance (in-memory fallback otherwise). The Vercel Upstash integration's `KV_REST_API_*` names also work |
| `NEXT_PUBLIC_SENTRY_DSN` | optional | Sentry error monitoring (disabled when empty) |
| `SENTRY_ORG` / `SENTRY_PROJECT` / `SENTRY_AUTH_TOKEN` | optional | Upload source maps to Sentry (readable stack traces) |
| `NEXT_PUBLIC_SITE_URL` | recommended | Canonical URL (defaults to the Vercel production domain) |
| `GOOGLE_SITE_VERIFICATION` | optional | Google Search Console verification token |

## Languages (EN / FR)

- English keeps the historical URLs (`/`, `/projects/vlad`), French lives under `/fr` (`/fr/projects/vlad`). `/en/...` redirects to the un-prefixed URL. Routing is done by `src/proxy.ts`.
- UI texts: `src/i18n/dictionaries.ts`. Project titles/descriptions: French fields in the admin (falls back to English when empty).
- Every page has `hreflang` alternates, the sitemap lists both languages.

## Admin

- Create or reset an admin account:
  ```bash
  ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-long-password' npm run create-admin
  ```
- Log in at `/admin/login`, then manage projects from `/admin/dashboard`:
  - **drag & drop the cards** to set the order of the site (saved automatically);
  - **draft / published** status (drafts are never visible on the site);
  - rich-text descriptions in English and French;
  - images uploaded straight to Cloudinary, reordered by dragging (the first one is the cover), each with its **alt text**;
  - images removed from a project (or of a deleted project) are deleted from Cloudinary — only the ones uploaded from the admin (`portfolio/` folder) and not used by another project.
- Every change instantly refreshes the public pages and the sitemap.

## Tests

Playwright end-to-end tests live in `e2e/` (desktop + mobile). Run `npm run build` first, then `npm run test:e2e`.

Tests that **write data** (create / publish / delete a project) only run with `E2E_ALLOW_WRITES=true` and `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD`: use a **test database** (`DATABASE_URL`), never production.

## Monitoring & security

- Vercel Analytics + Speed Insights (real Core Web Vitals), enabled automatically on Vercel.
- Sentry: client, server and edge errors; events go through `/monitoring` (not blocked by ad blockers).
- Content Security Policy and security headers in `next.config.ts`.
- Rate limits: admin login (5 failures / 15 min) and contact form (3 messages / 10 min) per IP.

## SEO

- Metadata per page and per language (title, description, canonical, hreflang, Open Graph, Twitter card)
- Generated Open Graph images per language: `/opengraph-image`, `/fr/opengraph-image`, `/projects/[slug]/opengraph-image`…
- schema.org JSON-LD: `WebSite` + `Person` + `ProfilePage` (home), `CollectionPage` + `ItemList` + `BreadcrumbList` (projects), `CreativeWork`/`SoftwareSourceCode` + `ImageObject` + `BreadcrumbList` (each project)
- `/sitemap.xml` (both languages + images), `/robots.txt`, `/manifest.webmanifest`
- Site-wide SEO settings live in `src/lib/site.ts`

After deploying: submit `https://<your-domain>/sitemap.xml` in Google Search Console and check pages with the [Rich Results Test](https://search.google.com/test/rich-results).
