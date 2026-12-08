# Docu Lab — Submission Manifest

This document lists everything included in the `docu-lab` repository.

## Tech Stack

- **Framework:** Next.js `16.2.4` (App Router), React `19.2.4`, TypeScript `5`
- **Styling:** Tailwind CSS `4` (`@tailwindcss/postcss`)
- **Authentication:** Better Auth `1.6.23`
- **Database:** PostgreSQL (`pg` `^8.23.1`) with Drizzle ORM `0.45.2` & Drizzle Kit `0.31.10`
- **DOCX Editor:** `@docx-editor.dev/core`, `@docx-editor.dev/fonts`, `@docx-editor.dev/react` (`^2.43.0`)
- **PWA / Push:** `web-push` `^3.6.7`, custom service worker (`public/sw.js`)
- **Runtime / Package Manager:** Bun (`bun.lock`)

---

## Included Files & Modules

### 1. Application Routes & API (`app/`)

- **Pages:**
  - `app/page.tsx` — Home / entry view
  - `app/documents/page.tsx` — Documents workspace listing
  - `app/documents/[documentId]/page.tsx` — Individual DOCX editor & activity view
  - `app/sign-in/page.tsx` — Sign-in page
  - `app/sign-up/page.tsx` — Sign-up page
  - `app/users/page.tsx` — User management page
- **API Route Handlers:**
  - `app/api/auth/[...all]/route.ts` — Better Auth handler (`GET`, `POST`)
  - `app/api/documents/[documentId]/content/route.ts` — Document binary DOCX content (`GET`, `PUT`)
  - `app/api/documents/[documentId]/activity/route.ts` — Document activity stream (`GET`)
- **App Shell & Metadata:**
  - `app/layout.tsx`, `app/globals.css`, `app/manifest.ts`, `app/favicon.ico`

### 2. Auth & Route Guard (Root)

- `auth.ts` — Better Auth server configuration
- `proxy.ts` — Route protection guard

### 3. Domain & Entities Layer (`lib/`)

- **Entities (`lib/entities/`):**
  - `auth.type.ts`
  - `documents.type.ts` (+ unit tests in `documents.type.test.ts`)
  - `storage.type.ts`
  - `users.type.ts`
- **Server Actions (`lib/domain/actions/`):**
  - `auth.actions.ts`, `documents.actions.ts`, `push.actions.ts`, `storage.actions.ts`, `users.actions.ts`
- **Services (`lib/domain/services/`):**
  - `auth.service.ts`, `documents.service.ts`, `storage.service.ts`, `users.service.ts`
- **Use Cases (`lib/domain/usecases/`):**
  - `auth/`: `get_session`, `log_action`, `sign_in`, `sign_out`, `sign_up`
  - `documents/`: `create_document`, `get_document`, `get_document_activity`, `get_document_content`, `list_documents`, `rename_document`, `revoke_share`, `save_document`, `share_document`
  - `storage/`: `check_persistent_storage`, `delete_local_record`, `get_storage_estimate`, `list_local_records`, `open_idb`, `request_persistent_storage`, `save_local_record`
  - `users/`: `delete_user`, `get_user_role`, `get_users`, `get_users_by_role`

### 4. UI Components (`components/`)

- **Atoms (`components/atoms/`):** `Button`, `Input`, `Label`, `StatusOrb`, `UserAvatar` (each with co-located `*.hooks.ts` where applicable)
- **Molecules (`components/molecules/`):** `DesktopWindowFrame`, `FuturisticBackdrop`, `LabelInput`, `UserCard`
- **Organisms (`components/organisms/`):** `AuthShell`, `DocumentEditor` (with `DocumentEditorLoader`), `DocumentsWorkspace`, `InstallLanding`, `PwaPanel`, `SignInForm`, `SignUpForm`, `StoragePanel`, `UsersTable`

### 5. Database & Migrations (`database/`, `drizzle/`)

- `database/index.ts` — `pg` connection pool + Drizzle instance (`process.env.DATABASE_URL`)
- `database/schema.ts` — PostgreSQL schema defining tables:
  - `user`, `session`, `account`, `verification`
  - `document` (with `bytea` DOCX storage & `revision` tracking)
  - `document_share`, `document_activity`
- `drizzle.config.ts` — Drizzle Kit configuration
- `drizzle/` — SQL migrations (`0000_volatile_black_cat.sql`, `0001_complex_catseye.sql`, `0002_cynical_gamora.sql`) and `meta/` snapshots
- `docker-compose.yml` — Local PostgreSQL container setup

### 6. Public & PWA Assets (`public/`)

- `public/sw.js` — Service worker for PWA & push notifications
- `public/docx-editor.css` — Stylesheet for the DOCX editor
- `public/icon.svg`, `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg`

### 7. Configuration & Documentation

- **Config:** `package.json`, `bun.lock`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `postcss.config.mjs`, `example.env`, `.gitignore`
- **Docs & Guidelines:** `README.md`, `ARCHITECTURE.md`, `DESIGN.MD`, `AGENTS.md`, `CLAUDE.md`, `.cursor/skills/rnd-nextjs-template/SKILL.md`, `.cursor/skills/rnd-nextjs-template/pitfalls.md`

---

## Excluded / Not Included

- `.env` (local secrets and `DATABASE_URL` — copy from `example.env`)
- `node_modules/`, `.next/`, and local tooling caches (`graphify-out/`)
