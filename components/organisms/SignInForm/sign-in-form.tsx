import { redirect } from "next/navigation";
import { signInAction } from "@/lib/domain/actions/auth.actions";
import { getSession } from "@/lib/domain/services/auth.service";
import { AuthShell } from "@/components/organisms/AuthShell/AuthShell";
import { LabelInput } from "@/components/molecules/LabelInput/LabelInput";
import { AuthSubmitButton } from "@/components/atoms/AuthSubmitButton/AuthSubmitButton";
import { getSignInFormState } from "./signInForm.hooks";

type SignInFormProps = {
  searchParams: Promise<{ error?: string; callbackURL?: string }>;
};

export async function SignInForm({ searchParams }: SignInFormProps) {
  const session = await getSession();
  const params = await searchParams;

  if (session) {
    redirect(params.callbackURL || "/");
  }

  const { callbackURL, error, fields } = getSignInFormState(params);

  return (
    <AuthShell title="Sign in" description="Use your email and password to continue.">
      {error ? (
        <p className="mb-6 rounded bg-secondary-container px-3 py-3 text-sm text-on-surface">
          {error}
        </p>
      ) : null}

      <form action={signInAction} className="space-y-5">
        <input type="hidden" name="callbackURL" value={callbackURL} />

        {fields.map((field) => (
          <LabelInput key={field.name} {...field} />
        ))}

        <AuthSubmitButton label="Sign in" pendingLabel="Signing in..." />
      </form>

      <p className="mt-6 text-center text-sm text-on-surface-muted">
        No account yet?{" "}
        <a href="/sign-up" className="font-medium text-primary underline">
          Create one
        </a>
      </p>
    </AuthShell>
  );
}
