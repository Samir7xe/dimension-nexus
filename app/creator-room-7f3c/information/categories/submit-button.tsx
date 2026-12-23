
"use client";

import { useFormStatus } from "react-dom";

type Props = {
  children: React.ReactNode;
  pendingText: string;
  className?: string;
  disabled?: boolean;
};

export default function SubmitButton({
  children,
  pendingText,
  className = "primary-button",
  disabled = false,
}: Props) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      className={className}
      disabled={pending || disabled}
      aria-live="polite"
      aria-busy={pending}
    >
      {pending ? (
        <>
          <span className="submit-spinner" aria-hidden="true" />
          {pendingText}
        </>
      ) : (
        children
      )}
      <style jsx>{`
        button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          transition: opacity .2s ease;
        }

        button:disabled {
          opacity: .7;
          cursor: not-allowed;
        }

        button[aria-busy="true"] {
          cursor: wait;
        }

        .submit-spinner {
          width: 14px;
          height: 14px;
          flex: 0 0 14px;
          border: 2px solid currentColor;
          border-right-color: transparent;
          border-radius: 50%;
          animation: submit-spin .7s linear infinite;
        }

        @keyframes submit-spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </button>
  );
}
