
"use client";

import {
  type CSSProperties,
  type ReactNode,
} from "react";
import { useFormStatus } from "react-dom";

type AdminActionFormProps = {
  action: (formData: FormData) => void | Promise<void>;
  children?: ReactNode;
  submitLabel: string;
  pendingLabel: string;
  buttonStyle: CSSProperties;
};

function AdminFormContent({
  children,
}: {
  children?: ReactNode;
}) {
  const { pending } = useFormStatus();

  return (
    <fieldset
      disabled={pending}
      className="admin-fields"
    >
      {children}
    </fieldset>
  );
}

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
        opacity: pending ? 0.88 : 1,
        cursor: pending ? "wait" : "pointer",
        transition:
          "background .25s ease, box-shadow .25s ease, opacity .2s ease",
      }}
    >
      {pending && (
        <span
          className="admin-button-spinner"
          aria-hidden="true"
        />
      )}

      <span>{pending ? pendingLabel : submitLabel}</span>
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
    <>
      <form
        action={action}
        className="admin-action-form"
        style={{ width: "100%" }}
      >
        <AdminFormContent>{children}</AdminFormContent>

        <AdminSubmitButton
          submitLabel={submitLabel}
          pendingLabel={pendingLabel}
          buttonStyle={buttonStyle}
        />
      </form>

      <style jsx>{`
        .admin-fields {
          display: block;
          width: 100%;
          min-width: 0;
          border: 0;
          padding: 0;
          margin: 0;
          opacity: 1;
          transform: translateX(0);
          overflow: visible;
        }

        .admin-button-spinner {
          display: inline-block;
          width: 16px;
          height: 16px;
          flex: 0 0 auto;
          border: 2px solid rgba(6, 21, 38, .25);
          border-top-color: #061526;
          border-radius: 50%;
          animation: admin-spin .65s linear infinite;
        }

        .admin-action-form:has([role="alert"]) .admin-fields {
          animation: admin-shake .42s cubic-bezier(.36,.07,.19,.97) both;
        }

        @keyframes admin-spin {
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes admin-shake {
          0%, 100% {
            transform: translateX(0);
          }
          15%, 45%, 75% {
            transform: translateX(-7px);
          }
          30%, 60%, 90% {
            transform: translateX(7px);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .admin-button-spinner {
            animation-duration: 1.8s;
          }

          .admin-action-form:has([role="alert"]) .admin-fields {
            animation: none;
          }
        }
      `}</style>
    </>
  );
}
