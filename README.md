# Docu Lab — Full-stack DOCX workspace

Next.js 16 + React 19 + Better Auth + Drizzle/PostgreSQL. Docu Lab lets authenticated users create, edit, rename, import, save, reopen, and share native DOCX documents through the EigenPal React editor.

For the full structural reference, see [ARCHITECTURE.md](./ARCHITECTURE.md). UI tokens and patterns: [DESIGN.MD](./DESIGN.MD).

---

## Table of contents

- [Quick start](#quick-start)
- [Document workflow](#document-workflow)
- [Sharing walkthrough](#sharing-walkthrough)
- [Testing](#testing)
- [Deployment](#deployment)
- [Dev journal](#dev-journal)
- [FAQ](#faq)
  - [Which table does a use case belong to?](#which-table-does-a-use-case-belong-to)
  - [Reads vs writes](#reads-vs-writes--where-do-i-put-the-code)
  - [Server actions vs UI hooks](#server-actions-vs-ui-hooks)
  - [What is AAA in actions?](#what-is-aaa-in-actions)
  - [Docker PostgreSQL](#docker-postgresql)
  - [PWA & landing page](#pwa--landing-page)
  - [Local storage (IndexedDB)](#local-storage-indexeddb)
  - [Do I need app route actions.ts?](#do-i-need-approuteactionsts)
  - [Do I need a controller?](#do-i-need-a-controller)
  - [Links](#links)

---

## Quick start

### Prerequisites

- **Bun** — install: `npm install -g bun`; upgrade: `bun upgrade` (this repo uses `bun.lock`)
- **Docker** (recommended for PostgreSQL), local PostgreSQL 16+, or **NeonDB** ([neon.tech](https://neon.tech)) for hosted setup without local Docker

### Setup

```bash
bun install
cp example.env .env
docker compose up -d          # PostgreSQL on host port 5433 (skip if using NeonDB or local PostgreSQL)
bun run db:migrate
bun run dev
```

Copy `example.env` to `.env` for the local Docker PostgreSQL default, `postgresql://postgres:123@127.0.0.1:5433/docu_lab` (see [Docker PostgreSQL](#docker-postgresql)). If using **NeonDB**, set `DATABASE_URL` in `.env` to your Neon connection string (`?sslmode=require`) and skip `docker compose up -d`.
Set `BETTER_AUTH_SECRET` to a long random value and keep `BETTER_AUTH_URL=http://localhost:3000` for local use.

After schema changes:

```bash
bun run db:generate
bun run db:migrate
```

New sign-ups get role `dev` (schema default). Promote yourself after sign-up:

```sql
UPDATE "user" SET role = 'admin' WHERE email = 'you@example.com';
```

## Document workflow

Open `/documents` after signing in. From the workspace you can:

- Create a blank native DOCX document.
- Import a `.docx` file up to 10 MB as a new editable document. Only `.docx` files are supported; `.txt` and `.md` files cannot be imported.
- Reopen saved documents from separate **Owned by me** and **Shared with me** sections.
- Edit with the EigenPal packaged toolbar (bold, italic, underline, headings/styles, lists, tables, and other supported OOXML features).
- Rename, explicitly save, autosave after a short debounce, and download the current DOCX bytes.
- See a live save timeline in the animated right-side **Activity** panel.
- Receive another user's save in open editor sessions and load the new DOCX automatically when the local draft is clean.

The canonical stored value is the DOCX package in PostgreSQL `bytea`, not HTML. This preserves unsupported OOXML and formatting instead of flattening the document during save/reopen.

## Sharing walkthrough

1. Sign up as User A.
2. In a private/incognito window, sign up as User B.
3. As User A, open a document and enter User B's exact account email in **Share document**.
4. User B refreshes `/documents` and sees the document under **Shared with me**.
5. Both users can edit and download. Only User A can rename, grant access, or revoke access.

Sharing requires a registered account and grants editor access. Public share links, tracked changes, comments, and keystroke-level collaboration with remote cursors are intentionally outside this version.

Live updates are full-document save synchronization: the open editor updates after another collaborator's autosave/manual save, while a locally dirty draft is protected and keeps the stale-revision warning instead of being overwritten.

## Testing

```bash
bun test
bunx eslint database/schema.ts next.config.ts lib/entities/documents.type.ts lib/domain/actions/documents.actions.ts lib/domain/services/documents.service.ts lib/domain/usecases/documents app/api/documents app/documents components/organisms/DocumentsWorkspace components/organisms/DocumentEditor
bunx tsc --noEmit
bun run build
```

The unit suite covers `.docx` validation, ZIP signature checks, owner/shared access, and stale-revision rejection.

## Deployment

The preferred deployment is Vercel with Neon/PostgreSQL:

1. Create a Neon database and a Vercel project for this repository.
2. Configure `DATABASE_URL`, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL` in Vercel.
3. Run `bun run db:migrate` with the deployment database URL.
4. Deploy with `vercel --prod`.
5. Sign in with two accounts and repeat the sharing walkthrough against the deployment URL.

Do not copy secrets from `.env` into tracked files.

---

## Dev journal

### Where new code goes

| I need to… | Put it here |
|------------|-------------|
| DB table | `database/schema.ts` |
| Types + roles + permissions | `lib/entities/<table>.type.ts` |
| One operation | `lib/domain/usecases/<table>/<action>.usecase.ts` |
| Compose use cases | `lib/domain/services/<table>.service.ts` |
| Server action (inline AAA) | `lib/domain/actions/<table>.actions.ts` |
| Push notifications (PWA demo) | `lib/domain/actions/push.actions.ts` |
| Browser storage (PWA demo) | `lib/domain/actions/storage.actions.ts` |
| `auth()` for actions | `lib/domain/services/auth.service.ts` |
| Audit log helper | `lib/domain/usecases/auth/log_action.usecase.ts` |
| UI mutation handler | `<component>.hooks.ts` next to the component |
| PWA manifest | `app/manifest.ts` |
| Service worker | `public/sw.js` |
| Install landing UI | `app/landing/page.tsx` → `InstallLanding` |
| Document page | `app/documents/` |
| Document UI/hook | `components/organisms/DocumentsWorkspace/`, `components/organisms/DocumentEditor/` |
| Document actions | `lib/domain/actions/documents.actions.ts` |

**Flow (reads and writes):**

```
page / hook  →  action (AAA)  →  service  →  usecase  →  database
```

**PWA client flow (browser-only demos):**

```
hook  →  storage.actions / push.actions  →  service  →  usecase  →  IndexedDB / Storage API
```

**AAA building blocks:**

| Step | Import from |
|------|-------------|
| Authentication | `auth()` — `@/lib/domain/services/auth.service` |
| Authorization | `hasPermission`, `USER_PERMISSION` — `@/lib/entities/users.type` |
| Accounting | `logAction` — `@/lib/domain/usecases/auth/log_action.usecase` |

**Canonical example:** `lib/domain/actions/users.actions.ts` — `getUsersAction` (read), `deleteUserAction` (write + redirect).

---

## FAQ

### Which table does a use case belong to?

If you write `from(this_table)`, the use case belongs under the slice for **`this_table`**. See [ARCHITECTURE.md](./ARCHITECTURE.md).

---

### Reads vs writes — where do I put the code?

Both go through **actions** first (inline AAA), then **service** → **usecase**.

| Type | Page / hook | Action | Service |
|------|-------------|--------|---------|
| Read | `getUsersAction()` in `app/users/page.tsx` | AAA + `getUsers()` | use case |
| Write | `deleteUserAction` via `userCard.hooks.ts` | AAA + `deleteUser()` | use case |

Pages handle `{ ok: false }` from read actions (redirect to sign-in). Mutations use `redirect()` with `?error=` query params.

**Exceptions:**

- `auth.actions.ts`, `push.actions.ts`, and `storage.actions.ts` skip AAA (pre-auth / PWA demos).
- `storage.actions.ts` is **browser-only** — import from client hooks, not Server Components.
- `proxy.ts` uses `getSessionFromHeaders()` for route-level guards only (not AAA).

---

### Server actions vs UI hooks

| Layer | Location |
|-------|----------|
| Server action | `lib/domain/actions/<table>.actions.ts` (`"use server"`) |
| PWA client action | `lib/domain/actions/push.actions.ts`, `storage.actions.ts` |
| UI hook | `<component>.hooks.ts` — calls the action |

---

### What is AAA in actions?

Every **protected** action uses the same **inline `try/catch` template**. No shared `aaa/` folder — copy the pattern from `users.actions.ts`.

| Role | List users | Delete users |
|------|------------|--------------|
| owner, admin | yes | yes |
| tech, sales, dev, qa, po, pm, finance | yes | no |

Full docs: [ARCHITECTURE.md — AAA template](./ARCHITECTURE.md#aaa-in-actions-inline-template)

---

### Docker PostgreSQL

`docker-compose.yml` runs **drizzle-postgres** on **host port 5433** (avoids conflict with a local PostgreSQL on 5432).

```bash
docker compose up -d      # start
docker compose down       # stop
bun run db:migrate        # apply schema
```

| Setting | Value |
|---------|-------|
| Container | `drizzle-postgres` |
| Host port | `5433` → container `5432` |
| Database | `docu_lab` (auto-created) |
| User / password | `postgres` / `123` (change in compose + `.env` for production) |

If the app shows `Failed to get session` or a connection error, verify `.env` uses port 5433 and PostgreSQL is accepting connections: `docker compose ps`.

---

### PWA & landing page

Installable progressive web app. Primary install UX lives at **`/landing`** (public — no sign-in required). Desktop-first layout: wide hero (`max-w-[1360px]`), `DesktopWindowFrame` preview, horizontal install steps, and side-by-side demo panels on `xl+`.

| Piece | Path |
|-------|------|
| Install landing | `app/landing/page.tsx` → `InstallLanding` |
| Desktop window preview | `components/molecules/DesktopWindowFrame/` |
| Futuristic backdrop | `components/molecules/FuturisticBackdrop/` |
| Manifest | `app/manifest.ts` |
| Service worker | `public/sw.js` |
| Push UI | `components/organisms/PwaPanel/` |
| Storage UI | `components/organisms/StoragePanel/` |
| Push actions | `lib/domain/actions/push.actions.ts` |
| Security headers | `next.config.ts` |

**Landing layout:** Nav header → hero + window preview (`xl:grid-cols-2`) → 3-step timeline (`lg:grid-cols-3`) → `PwaPanel` + `StoragePanel` (`xl:grid-cols-2`). Both panels accept `embedded` + shared hook `controls` from `InstallLanding`.

**Push setup:**

```bash
bunx web-push generate-vapid-keys
bunx next dev --experimental-https
```

Add VAPID keys to `.env`. Open [`/landing`](/landing) or home for push/storage demos.

Full docs: [ARCHITECTURE.md — PWA](./ARCHITECTURE.md#pwa-progressive-web-app)

---

### Local storage (IndexedDB)

Browser-side storage demo on `/landing` — [Storage API](https://whatpwacando.today/storage) quota + persistent mode + IndexedDB records.

| Layer | Path |
|-------|------|
| Types | `lib/entities/storage.type.ts` |
| Use cases | `lib/domain/usecases/storage/` |
| Service | `lib/domain/services/storage.service.ts` |
| Actions | `lib/domain/actions/storage.actions.ts` |
| UI | `components/organisms/StoragePanel/` |

Flow: `storagePanel.hooks.ts` → `storage.actions.ts` → `storage.service.ts` → use cases → `navigator.storage` / IndexedDB (`DocuLab_pwa` DB).

**StoragePanel layout:** Full-width header (title + `StatusOrb`) → quota card (available/used, progress bar, usage chips) → persistent storage + IndexedDB demo (stacked when `embedded` in the landing half-column; side-by-side when standalone).

---

### Do I need `app/<route>/actions.ts`?

**No.** Use `lib/domain/actions/<table>.actions.ts`.

---

### Do I need a controller?

**No.** Actions + services. HTTP route handlers may be used as thin binary transports when a framework controller does not fit, but they delegate authentication, authorization, and business rules to document actions.

---

## Links

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [DESIGN.MD](./DESIGN.MD)
- [example.env](./example.env)
- [docker-compose.yml](./docker-compose.yml)
