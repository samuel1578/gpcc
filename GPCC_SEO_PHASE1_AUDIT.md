# GPCC SEO Roadmap — Phase 1 Technical Audit

**Date:** 2026-07-30  
**Status:** Read-only inspection — no files modified  
**Scope:** Search, metadata, crawling, sharing, and entity-disambiguation features

---

## Project architecture

- **Next.js version:** 16.2.4 (`package.json`)
- **Router:** App Router (`app/` directory)
- **TypeScript:** Enabled with `ignoreBuildErrors: true` in `next.config.mjs:3-5`
- **Relevant files discovered:**
  - `app/layout.tsx` — root layout and metadata
  - `app/page.tsx` — homepage
  - `app/events/[slug]/page.tsx` — dynamic event detail with `generateMetadata`
  - `app/admin/testimonies/[id]/page.tsx` — admin dynamic metadata
  - `app/admin/gallery/[id]/page.tsx` — admin dynamic metadata
  - `app/about/page.tsx`, `app/contact/page.tsx`, `app/ministries/page.tsx`, `app/events/page.tsx`, `app/media-center/page.tsx`, `app/gallery/page.tsx`, `app/about/leadership/page.tsx`, `app/about/profile-president/page.tsx` — static page metadata
  - `lib/site.ts` — site constants (name, contact, social, service times)
  - `components/layout/site-header.tsx` — client-side header
  - `components/layout/site-footer.tsx` — client-side footer with social links
  - `next.config.mjs` — Next.js config
  - `.env.local` — environment variables (no production domain variable)

---

## Audit table

| # | Checklist Item | Status | File / Location | What Currently Exists | What Is Missing / Incorrect | Recommended Action |
|---|---|---|---|---|---|---|
| 1 | Root metadata | Implemented but incomplete | `app/layout.tsx:38-57` | `title`, `description`, `keywords`, `generator`, `icons` (icon + apple pointing to `/images/hero/logo.png`) | No `metadataBase`, no `openGraph`, no `twitter`, no `canonical`, no `alternates` | Add `metadataBase`, OG defaults, Twitter defaults, canonical base, and consider removing `generator: "v0.app"` |
| 2 | Page-specific or dynamic metadata | Implemented but incomplete | `app/about/page.tsx:9-13`, `app/contact/page.tsx:7-10`, `app/ministries/page.tsx:6-9`, `app/events/page.tsx:6-9`, `app/media-center/page.tsx:7-10`, `app/gallery/page.tsx:7-10`, `app/about/leadership/page.tsx:7-10`, `app/about/profile-president/page.tsx:4-8`, `app/events/[slug]/page.tsx:16-30` | Static `metadata` exports on most pages; dynamic `generateMetadata` on event detail and admin pages | No page-level `openGraph`, `twitter`, or `canonical` overrides anywhere | Add OG and Twitter fields to each page’s metadata export |
| 3 | `metadataBase` | Missing | `app/layout.tsx` | Not present | Without `metadataBase`, Next.js cannot resolve absolute URLs for canonical, OG, Twitter, or sitemap | Set `metadataBase` in root metadata to the verified production domain |
| 4 | Canonical URLs | Missing | All route files | No `<link rel="canonical">` or `canonical` metadata field anywhere in the codebase | Search engines may treat parameterised or similar paths as duplicate content | Add `canonical` to root metadata and override per page where needed |
| 5 | Open Graph metadata | Missing | All route files | No `openGraph` object in any `metadata` export | Social previews will be minimal or absent when URLs are shared | Add `openGraph` to root metadata and enrich per page |
| 6 | Twitter/X card metadata | Missing | All route files | No `twitter` object in any `metadata` export | Twitter/X sharing cards will not render correctly | Add `twitter` to root metadata and enrich per page |
| 7 | Favicon and application icons | Implemented but incomplete | `public/favicon.ico`, `app/layout.tsx:53-56` | `favicon.ico` present; root metadata `icons.icon` and `icons.apple` point to `/images/hero/logo.png` | No `manifest` link; no icon set for Android/Windows/iOS (no `maskIcon`, `splashIcon`, etc.) | Add a web app manifest and a complete icon set |
| 8 | Web app manifest | Missing | `public/` and `app/` | No `manifest.webmanifest` or `site.webmanifest` found | PWA installability and some social link previews may be degraded | Create `public/site.webmanifest` and link it in head (or via `metadata.manifest` in Next.js 16 if supported) |
| 9 | `sitemap.xml` | Missing | `app/` | No `app/sitemap.ts` or `app/sitemap.xml` | Search engines have no programmatic discovery of URLs | Create `app/sitemap.ts` using the App Router file convention |
| 10 | `robots.txt` | Missing | `app/` | No `app/robots.ts` | Crawlers have no explicit crawl directives for this origin | Create `app/robots.ts` with appropriate rules |
| 11 | Schema.org JSON-LD | Missing | All route files | No `application/ld+json`, `schema.org`, or JSON-LD scripts found anywhere in the codebase | No rich results (e.g., organisation, breadcrumb, event) can be earned | Add JSON-LD scripts for Organisation, WebSite, and page-specific types |
| 12 | Church entity schema | Missing | `lib/site.ts`, `app/layout.tsx` | Church identity data exists in `lib/site.ts` but is not exposed as structured data | Search engines cannot disambiguate GPCC from other entities | Add `Organization` / `LocalBusiness` JSON-LD in root layout |
| 13 | Organisation identity consistency | Implemented but incomplete | `lib/site.ts`, `app/layout.tsx`, `app/contact/page.tsx:9,18`, `app/gallery/page.tsx:9`, `app/about/history/page.tsx:8` | Root and most pages use “Global Peace Christian Centre” | Several pages incorrectly reference “Christ Apostolic Church Igbalubi” | Standardise all metadata and visible copy to “Global Peace Christian Centre (GPCC)” |
| 14 | Social profile `sameAs` references | Missing | `lib/site.ts:14-18`, `components/layout/site-footer.tsx:98-107` | Social URLs exist in `lib/site.ts` and are rendered in the footer | No `sameAs` array in Organisation JSON-LD | Add `sameAs` to Organisation schema using the URLs from `lib/site.ts` |
| 15 | Custom 404 page | Missing | `app/` | No `app/not-found.tsx` | Users hitting invalid URLs see the default Next.js 404 | Create `app/not-found.tsx` with GPCC branding and navigation |
| 16 | `llms.txt` | Missing | `public/` or `app/` | No `llms.txt` or `llms-full.txt` found | LLM crawlers have no guidance for training or citation | Add `public/llms.txt` (and optionally `public/llms-full.txt`) in a later phase |
| 17 | Production-domain references | Missing | `app/layout.tsx`, `next.config.mjs` | No `NEXT_PUBLIC_SITE_URL` or equivalent env var; `next.config.mjs` has no `basePath` | Cannot verify canonical domain or configure absolute URLs | Obtain canonical domain from project owner and set `metadataBase` |
| 18 | Remaining placeholder or development URLs | Cannot verify without production information | `README.md:23` mentions `localhost:3000`; no other dev URLs found in source | Only documentation references localhost | Not a runtime issue, but no production domain is configured anywhere in code | Configure production domain and replace any hard-coded localhost references if they appear in future PRs |
| 19 | Accidental `noindex` or crawler-blocking configuration | Missing | All route files | No `noindex`, `nofollow`, `noarchive`, or `nosnippet` directives found | No evidence of accidental blocking | None required; verify after `robots.txt` and `sitemap.ts` are added |
| 20 | SEO issues caused by client-only rendering | Implemented but watch required | `components/layout/site-header.tsx:1`, `components/layout/site-footer.tsx:1`, `app/layout.tsx:81-83` | Header and footer are client components (`"use client"`); main content is server-rendered and wrapped in `Suspense` with `PageTransition` | Client-only content is limited to chrome (header/footer) and transition effects; primary content is server-rendered | No critical issue detected; avoid moving page content into client components |

---

## Critical findings

1. **Identity mismatch** — `app/contact/page.tsx:9`, `app/gallery/page.tsx:9`, and `app/about/history/page.tsx:8` describe the church as “Christ Apostolic Church Igbalubi”, while the root, navigation, footer, and majority of pages use “Global Peace Christian Centre”. This will confuse users and search engines, and may cause incorrect entity association.

2. **Missing `metadataBase`** — `app/layout.tsx` does not define `metadataBase`. Without it, Next.js cannot construct absolute URLs for canonical tags, Open Graph, or Twitter cards, which breaks social previews and can create duplicate-content signals.

3. **No sitemap or robots.txt** — There are no `app/sitemap.ts` or `app/robots.ts` files. Search engines will still discover some content via links, but they will lack an authoritative URL list and explicit crawl directives.

4. **No structured data** — There is no `application/ld+json` anywhere in the codebase. Without Organisation / Church schema, Google cannot confidently display knowledge-panel style information, and LLM crawlers have no entity context.

5. **No Open Graph / Twitter metadata** — Sharing GPCC pages on social platforms will produce generic or absent link previews, reducing click-through rates from social channels.

---

## Required production information

The following must be confirmed by the project owner before implementation:

- **Canonical domain** — exact production hostname (e.g., `https://gpcconline.org` or `https://globalpeacechristiancentre.org`)
- **Church address** — verified full postal/physical address for schema.org
- **Coordinates** — latitude and longitude for `geo` / map embedding
- **Telephone** — primary contact number for structured data
- **Email** — primary contact email for structured data
- **Service hours** — already present in `lib/site.ts:49-74`, but confirm accuracy
- **Official social URLs** — Facebook, YouTube, WhatsApp Channel, and any others for `sameAs`
- **Logo/image paths** — confirm final paths for favicon, apple-touch-icon, and OG image defaults

---

## Proposed implementation scope

The minimum files to create or change in the next phase:

1. **Create** `app/sitemap.ts`
2. **Create** `app/robots.ts`
3. **Create** `app/not-found.tsx`
4. **Update** `app/layout.tsx` — add `metadataBase`, `canonical`, `openGraph`, `twitter`, and Organisation JSON-LD
5. **Update** page-level metadata exports in:
   - `app/page.tsx`
   - `app/about/page.tsx`
   - `app/contact/page.tsx`
   - `app/ministries/page.tsx`
   - `app/events/page.tsx`
   - `app/events/[slug]/page.tsx`
   - `app/media-center/page.tsx`
   - `app/gallery/page.tsx`
   - `app/about/leadership/page.tsx`
   - `app/about/profile-president/page.tsx`
   - `app/about/history/page.tsx`
6. **Create** `public/site.webmanifest` and link it
7. **Fix** identity inconsistencies in `app/contact/page.tsx`, `app/gallery/page.tsx`, and `app/about/history/page.tsx`
8. **Create** `public/llms.txt` (lower priority; can follow after core SEO fixes)
