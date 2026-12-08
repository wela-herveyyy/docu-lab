import Link from "next/link";
import { Suspense } from "react";
import { PwaPanel } from "@/components/organisms/PwaPanel/PwaPanel";
import { signOutAction } from "@/lib/domain/actions/auth.actions";
import { getSession } from "@/lib/domain/services/auth.service";

function HomeFallback() {
  return (
    <div className="flex min-h-screen flex-1 flex-col items-center justify-center bg-surface font-(family-name:--font-inter)">
      <main className="flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-16 py-32 text-center">
        <h1 className="font-display mb-6 text-5xl font-semibold tracking-tight text-on-surface">
Docu-lab
        </h1>
        <p className="text-lg text-on-surface-muted">Loading...</p>
      </main>
    </div>
  );
}

async function HomeContent() {
  const session = await getSession();
  const primaryLinkClass =
    "rounded bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-sm transition hover:bg-primary-container";
  const secondaryLinkClass =
    "rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 text-sm font-semibold text-on-surface transition hover:bg-surface-container-low";

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="border-b border-outline-variant bg-surface-container-lowest">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <div className="flex h-7 w-7 items-center justify-center rounded bg-primary text-xs text-on-primary">
              D
            </div>
            DocuLab
          </Link>
          <nav className="flex items-center gap-6 text-sm text-on-surface-muted">
            <Link href="/documents" className="hover:text-on-surface">
              Documents
            </Link>
            <Link href="/landing" className="hover:text-on-surface">
              Install app
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-12 px-6 py-16 lg:grid-cols-2">
        <div>
          <span className="inline-flex rounded-full bg-surface-container-high px-2.5 py-1 text-xs font-medium text-on-surface-muted">
            Internal team workspace
          </span>
          <h1 className="mt-5 max-w-xl font-display text-[40px] font-semibold leading-[48px] tracking-[-0.5px] text-on-surface">
            Shared team docs, without the clutter.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-on-surface-muted">
            DocuLab gives your team a calm native DOCX writing sheet,
            persistent formatting, and clear owner or editor permissions.
          </p>
          {session ? (
            <p className="mt-4 text-sm text-on-surface-muted">
              Signed in as{" "}
              <span className="font-medium text-on-surface">
                {session.user.name}
              </span>
            </p>
          ) : null}
          <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/documents" className={primaryLinkClass}>
            Open documents
          </Link>
          <Link href="/landing" className={secondaryLinkClass}>
            Install app
          </Link>
          {session ? (
            <form action={signOutAction}>
              <button
                type="submit"
                className="rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 text-sm font-semibold text-on-surface"
              >
                Sign out
              </button>
            </form>
          ) : null}
          </div>
        </div>

        <div className="rounded-md bg-surface-container-low p-4">
          <div className="overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest shadow-sm">
            <div className="flex items-center justify-between border-b border-outline-variant px-4 py-3">
              <span className="text-sm font-semibold">Q4 launch brief</span>
              <span className="font-mono text-xs text-secondary">Saved</span>
            </div>
            <div className="flex gap-3 border-b border-outline-variant bg-surface-container-low px-4 py-2 text-xs text-on-surface-muted">
              <span>Heading 1</span>
              <span>B</span>
              <span>I</span>
              <span>U</span>
              <span>List</span>
            </div>
            <div className="min-h-64 space-y-4 p-8">
              <h2 className="font-display text-[28px] font-semibold leading-9">
                Launch architecture
              </h2>
              <p className="text-sm leading-6 text-on-surface-muted">
                A focused writing surface with native DOCX persistence and
                explicit team permissions.
              </p>
              <div className="border-t border-outline-variant pt-4 font-mono text-xs text-on-surface-muted">
                Owner · Shared with 2 teammates
              </div>
            </div>
          </div>
        </div>
      </main>

      <section className="border-t border-outline-variant bg-surface-container-lowest px-6 py-6">
        <div className="mx-auto max-w-3xl">
          <PwaPanel />
        </div>
      </section>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<HomeFallback />}>
      <HomeContent />
    </Suspense>
  );
}
