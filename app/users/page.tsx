import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getUsersAction } from "@/lib/domain/actions/users.actions";
import { UsersTable } from "@/components/organisms/UsersTable/UsersTable";

type UsersPageProps = {
  searchParams: Promise<{ error?: string }>;
};

function UsersFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface text-on-surface-muted">
      Loading users...
    </main>
  );
}

async function UsersContent({ searchParams }: UsersPageProps) {
  const params = await searchParams;
  const result = await getUsersAction();

  if (!result.ok) {
    redirect(`/sign-in?callbackURL=/users&error=${encodeURIComponent(result.error)}`);
  }

  return (
    <main className="max-w-4xl mx-auto py-12 px-6">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold">Users</h1>
      </div>
      <UsersTable users={result.data} redirectTo="/users" error={params.error} />
    </main>
  );
}

export default function UsersPage({ searchParams }: UsersPageProps) {
  return (
    <Suspense fallback={<UsersFallback />}>
      <UsersContent searchParams={searchParams} />
    </Suspense>
  );
}
