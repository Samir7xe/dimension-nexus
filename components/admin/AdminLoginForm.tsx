"use client";

import type { CSSProperties, ReactNode } from "react";
import { useFormStatus } from "react-dom";

type AdminActionFormProps = {
  action: (formData: FormData) => void | Promise<void>;
  children?: ReactNode;
  submitLabel: string;
  pendingLabel: string;
  buttonStyle: CSSProperties;
};

function AdminSubmitButton({
  submitLabel,
  pendingLabel,
  buttonStyle,
}: {
  submitLabel: string;
  pendingLabel: string;
  buttonStyle: CSSProperties;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      style={{
        ...buttonStyle,
        opacity: pending ? 0.72 : 1,
        cursor: pending ? "wait" : "pointer",
        pointerEvents: pending ? "none" : "auto",
      }}
    >
      {pending ? pendingLabel : submitLabel}
    </button>
  );
}

export default function AdminActionForm({
  action,
  children,
  submitLabel,
  pendingLabel,
  buttonStyle,
}: AdminActionFormProps) {
  return (
    <form action={action} aria-busy="false">
      {children}

      <AdminSubmitButton
        submitLabel={submitLabel}
        pendingLabel={pendingLabel}
        buttonStyle={buttonStyle}
      />
    </form>
  );
}
