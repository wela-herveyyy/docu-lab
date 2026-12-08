import type { ReactNode } from "react";
import { getAuthShellContent } from "./authShell.hooks";

type AuthShellProps = {
  title: string;
  description: string;
  children: ReactNode;
};

export function AuthShell({ title, description, children }: AuthShellProps) {
  const content = getAuthShellContent(title, description);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-surface px-6 py-12">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded bg-primary text-on-primary">
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M7 3.5h7l4 4V20H7z" />
            <path d="M14 3.5V8h4M10 12h5M10 15.5h5" />
          </svg>
        </div>
        <span className="text-xl font-semibold text-on-surface">DocuLab</span>
      </div>
      <main className="w-full max-w-md rounded-md border border-outline-variant bg-surface-container-lowest p-8 shadow-sm">
        <div className="mb-6">
          <h1 className="font-display text-[28px] font-semibold leading-9 text-on-surface">
            {content.title}
          </h1>
          <p className="mt-1 text-sm text-on-surface-muted">{content.description}</p>
        </div>
        {children}
      </main>
    </div>
  );
}

export function AuthShellFallback({ title }: { title: string }) {
  return (
    <AuthShell title={title} description="Loading...">
      <div />
    </AuthShell>
  );
}
