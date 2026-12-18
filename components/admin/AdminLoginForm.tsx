
"use client";

import {
  useEffect,
  useRef,
  type CSSProperties,
  type FormEvent,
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

function AdminPendingStatus() {
  const { pending } = useFormStatus();

  return (
    <span
      className="admin-form-status"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {pending ? (
        <>
          <span className="admin-form-spinner" aria-hidden="true" />
          <span>অনুগ্রহ করে অপেক্ষা করুন...</span>
        </>
      ) : null}
    </span>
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
        opacity: pending ? 0.72 : 1,
        cursor: pending ? "wait" : "pointer",
        pointerEvents: pending ? "none" : "auto",
        transition: "opacity .2s ease, filter .2s ease",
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
  const submissionLock = useRef(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (submissionLock.current) {
      event.preventDefault();
      return;
    }

    submissionLock.current = true;
  };

  useEffect(() => {
    // Release the lock when the server action finishes.
    // This also allows another attempt after a failed action.
    const form = document.querySelector(
      ".admin-action-form"
    );

    if (form && !form.querySelector("button:disabled")) {
      submissionLock.current = false;
    }
  });

  return (
    <>
      <form
        action={action}
        onSubmit={handleSubmit}
        className="admin-action-form"
        style={{ width: "100%" }}
      >
        <fieldset
          disabled={false}
          style={{
            border: 0,
            padding: 0,
            margin: 0,
            minWidth: 0,
          }}
        >
          {children}
        </fieldset>

        <AdminPendingStatus />

        <AdminSubmitButton
          submitLabel={submitLabel}
          pendingLabel={pendingLabel}
          buttonStyle={buttonStyle}
        />
      </form>

      <style jsx>{`
        .admin-form-status {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          min-height: 0;
          margin-top: 0;
          color: #80cfcf;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.3px;
        }

        .admin-form-status:has(.admin-form-spinner) {
          min-height: 28px;
          margin-top: 12px;
        }

        .admin-form-spinner,
        .admin-button-spinner {
          display: inline-block;
          width: 15px;
          height: 15px;
          flex: 0 0 auto;
          border: 2px solid rgba(112, 232, 220, 0.25);
          border-top-color: #70e8dc;
          border-radius: 50%;
          animation: admin-spin 0.75s linear infinite;
        }

        .admin-button-spinner {
          width: 14px;
          height: 14px;
          border-color: rgba(6, 21, 38, 0.25);
          border-top-color: #061526;
        }

        @keyframes admin-spin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .admin-form-spinner,
          .admin-button-spinner {
            animation-duration: 1.8s;
          }
        }
      `}</style>
    </>
  );
}
