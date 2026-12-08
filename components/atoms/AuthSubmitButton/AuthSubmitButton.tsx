"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/atoms/Button/Button";

type AuthSubmitButtonProps = {
  label: string;
  pendingLabel: string;
};

export function AuthSubmitButton({ label, pendingLabel }: AuthSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" className="w-full gap-2" disabled={pending}>
      {pending ? (
        <span
          aria-hidden="true"
          className="h-4 w-4 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin"
        />
      ) : null}
      <span role="status" aria-live="polite">
        {pending ? pendingLabel : label}
      </span>
    </Button>
  );
}
