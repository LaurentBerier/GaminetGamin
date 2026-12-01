# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Artifacts

### Gaminet Gamin GG (`artifacts/gaminet-gamin`)

- **Type**: react-vite
- **Preview path**: `/`
- **Description**: Trilingual (FR/EN/ES) Québec clothing brand boutique site
- **Features**:
  - Trilingual support: French (default/québécois), English, Spanish
  - Language detection from URL path and browser settings
  - Language persistence via localStorage
  - Localized routes: `/fr/boutique`, `/en/shop`, `/es/tienda`
  - Language switcher in header with smart route translation
  - Product catalog with 15 products from `src/data/produits.json`
  - Each product has multilingual `nom`, `description`, and `artiste.bio`
  - Translation files: `src/locales/fr.json`, `src/locales/en.json`, `src/locales/es.json`
  - Pages: Home, Shop (with category filter), Product detail, About, Artists, Contact
  - Brand colors: gold (`#C8914A`) and green (`#4A7A5E`)
  - Font: Nunito (Google Fonts)

### Artist profiles

- `artifacts/gaminet-gamin/src/data/artistes.json` is the public profile registry. `nom` is the public artist name, not a child's private account name. Profiles can have an optional age, localized biography, representative image, and avatar framing.
- `designIds` links authors to stable drawing IDs in the current collection: every garment and every active colour variant inherits the drawing's artist. Keep the full collection in `ArtistEntry.collection`. The artist page shows at most four representative thumbnails, each for a different drawing, plus the total drawing count; this preview never limits attribution. Thumbnails link to the existing product/colour URL. Do not infer authorship from product titles; provisional assignments require the user's direction.
- `src/lib/artists.ts` also preserves the older product-based artist entries and uses explicit public profiles first. Missing ages and biographies are omitted until provided.
- **Temporary assignments approved by Laurent on 2026-11-29:** Mégane (9) has `BreuvageGentilGlace`, `IMG_0103`, `V3_CornetMulti`, `V3_CinamonRoll`, `V3_Lapinou`, `V3_OeufSouriant`, `V3_Broco_Bili`, `V3_pomi`, and `IMG_6739`; Clovis (10) has `IMG_6166`, `IMG_6164`, and `V3_Montru`. These are illustrative selections, not verified authorship. Replace them with the correct `designIds` in the next attribution pass. The ages and biographies are based on Laurent's supplied details.

### Planned parent accounts (not implemented)

- A parent creates and controls an account, then manages one or more child profiles and their drawing submissions.
- Collect the child's name in the parent's private space. Suggest a playful public artist name, let the parent edit or replace it, and confirm it before publication. Public profiles use the selected artist name.
- Let the parent write a description and upload a representative image (portrait, illustration, or avatar), with a preview and cropping controls. Keep profile images separate from submitted artwork.
- Keep private parent/child records separate from the public `ArtistProfile` shape. Authorize profile edits and uploads through the owning parent account; the public page receives only published profile fields.
- Attribute each drawing to a stable profile ID; garments inherit that attribution through their drawing ID. An administrator can confirm an attribution before it appears publicly.
- Add persistent accounts, ownership checks, file storage, name suggestions, and the parent interface together in the future account feature. The current static registry does not create accounts or persist parent submissions.
