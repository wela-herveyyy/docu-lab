import { redirect } from "next/navigation";
import { signUpAction } from "@/lib/domain/actions/auth.actions";
import { getSession } from "@/lib/domain/services/auth.service";
import { AuthShell } from "@/components/organisms/AuthShell/AuthShell";
import { LabelInput } from "@/components/molecules/LabelInput/LabelInput";
import { AuthSubmitButton } from "@/components/atoms/AuthSubmitButton/AuthSubmitButton";
import { getSignUpFormState } from "./signUpForm.hooks";

type SignUpFormProps = {
  searchParams: Promise<{ error?: string; callbackURL?: string }>;
};

export async function SignUpForm({ searchParams }: SignUpFormProps) {
  const session = await getSession();
  const params = await searchParams;

  if (session) {
    redirect(params.callbackURL || "/");
  }

  const { callbackURL, error, fields } = getSignUpFormState(params);

  return (
    <AuthShell title="Create account" description="Sign up with email and password.">
      {error ? (
        <p className="mb-6 rounded bg-secondary-container px-3 py-3 text-sm text-on-surface">
          {error}
        </p>
      ) : null}

      <form action={signUpAction} className="space-y-5">
        <input type="hidden" name="callbackURL" value={callbackURL} />

        {fields.map((field) => (
          <LabelInput key={field.name} {...field} />
        ))}

        <AuthSubmitButton label="Sign up" pendingLabel="Creating account..." />
      </form>

      <p className="mt-6 text-center text-sm text-on-surface-muted">
        Already have an account?{" "}
        <a href="/sign-in" className="font-medium text-primary underline">
          Sign in
        </a>
      </p>
    </AuthShell>
  );
}
