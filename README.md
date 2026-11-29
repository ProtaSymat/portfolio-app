# Portfolio — Mathys Girault

Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · Prisma + PostgreSQL (Neon) · Three.js · Framer Motion

## Getting started

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # prisma generate + next build
npm run lint
npm run typecheck
```

## Environment variables (`.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | Pooled Neon connection string (runtime) |
| `DIRECT_URL` | ✅ | Direct Neon connection string (migrations) |
| `JWT_SECRET` | ✅ | Long random string used to sign the admin session (`openssl rand -base64 48`) |
| `NEXT_PUBLIC_EMAILJS_SERVICE_ID` | ✅ | EmailJS service (contact form) |
| `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID` | ✅ | EmailJS template |
| `NEXT_PUBLIC_EMAILJS_USER_ID` | ✅ | EmailJS public key |
| `NEXT_PUBLIC_SITE_URL` | recommended | Canonical URL, e.g. `https://mathysgirault.dev` (defaults to the Vercel production domain) |
| `GOOGLE_SITE_VERIFICATION` | optional | Google Search Console verification token |

## Admin

- Create or reset an admin account:
  ```bash
  ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-long-password' npm run create-admin
  ```
- Log in at `/admin/login`, then manage projects from `/admin/dashboard`.
- Images: **one URL per line** (Cloudinary URLs contain commas). The first image is the cover.
- Descriptions accept plain text or simple HTML (`b`, `i`, `br`, `p`, `ul`, `li`, `a`); anything else is stripped.
- Every create / update / delete instantly refreshes the public pages and the sitemap.

## SEO

- Metadata per page (title, description, canonical, Open Graph, Twitter card)
- Generated Open Graph images: `/opengraph-image` and `/projects/[slug]/opengraph-image`
- schema.org JSON-LD: `WebSite` + `Person` + `ProfilePage` (home), `CollectionPage` + `ItemList` + `BreadcrumbList` (projects), `CreativeWork`/`SoftwareSourceCode` + `BreadcrumbList` (each project)
- `/sitemap.xml` (with image sitemap), `/robots.txt`, `/manifest.webmanifest`
- Site-wide SEO settings live in `src/lib/site.ts` (name, description, keywords, location, social profiles…)

After deploying: submit `https://<your-domain>/sitemap.xml` in Google Search Console and check pages with the [Rich Results Test](https://search.google.com/test/rich-results).
