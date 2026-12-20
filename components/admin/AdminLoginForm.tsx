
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
    <>
      <fieldset
        disabled={pending}
        className={pending ? "admin-fields admin-fields-pending" : "admin-fields"}
      >
        {children}
      </fieldset>

      <div
        className={
          pending
            ? "admin-unlock-stage admin-unlock-visible"
            : "admin-unlock-stage"
        }
        role="status"
        aria-live="polite"
        aria-hidden={!pending}
      >
        <div className="admin-unlock-orbit">
          <span className="admin-unlock-ring" />
          <span className="admin-unlock-ring admin-unlock-ring-two" />

          <svg
            viewBox="0 0 80 80"
            width="76"
            height="76"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="17"
              y="34"
              width="46"
              height="35"
              rx="9"
              fill="#70e8dc"
              fillOpacity=".12"
              stroke="#70e8dc"
              strokeWidth="2"
            />
            <path
              className="admin-unlock-shackle"
              d="M27 35V25C27 17.82 32.82 12 40 12C47.18 12 53 17.82 53 25V35"
              stroke="#70e8dc"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle cx="40" cy="48" r="4" fill="#70e8dc" />
            <path
              d="M40 52V58"
              stroke="#70e8dc"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <span className="admin-unlock-title">
          SECURITY UNLOCK
        </span>
        <span className="admin-unlock-subtitle">
          যাচাই করা হচ্ছে...
        </span>
      </div>
    </>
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

function AdminPendingStatus() {
  const { pending } = useFormStatus();

  return (
    <span
      className="admin-form-status"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {pending ? "নিরাপদে যাচাই করা হচ্ছে..." : ""}
    </span>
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

        <AdminPendingStatus />

        <AdminSubmitButton
          submitLabel={submitLabel}
          pendingLabel={pendingLabel}
          buttonStyle={buttonStyle}
        />
      </form>

      <style jsx>{`
        .admin-fields {
          display: block;
          min-width: 0;
          border: 0;
          padding: 0;
          margin: 0;
          opacity: 1;
          transform: translateY(0) scale(1);
          transform-origin: center top;
          transition:
            opacity 0.32s ease,
            transform 0.38s cubic-bezier(.2,.8,.2,1),
            max-height 0.38s ease;
          max-height: 900px;
          overflow: hidden;
        }

        .admin-fields-pending {
          opacity: 0;
          transform: translateY(-18px) scale(.96);
          max-height: 0;
          pointer-events: none;
        }

        .admin-unlock-stage {
          display: flex;
          min-height: 0;
          max-height: 0;
          overflow: hidden;
          opacity: 0;
          transform: translateY(12px) scale(.94);
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 9px;
          transition:
            opacity .3s ease,
            transform .4s ease,
            max-height .4s ease,
            min-height .4s ease;
          pointer-events: none;
        }

        .admin-unlock-visible {
          min-height: 205px;
          max-height: 240px;
          opacity: 1;
          transform: translateY(0) scale(1);
        }

        .admin-unlock-orbit {
          position: relative;
          width: 112px;
          height: 112px;
          display: grid;
          place-items: center;
        }

        .admin-unlock-ring {
          position: absolute;
          inset: 4px;
          border: 1px solid rgba(112, 232, 220, .38);
          border-radius: 50%;
          animation: admin-orbit 2.2s linear infinite;
        }

        .admin-unlock-ring-two {
          inset: 14px;
          border-color: rgba(117, 168, 255, .32);
          animation-direction: reverse;
          animation-duration: 3s;
        }

        .admin-unlock-shackle {
          transform-origin: 40px 35px;
          animation: admin-unlock 1.1s .2s ease-in-out infinite alternate;
        }

        .admin-unlock-title {
          color: #70e8dc;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 2.5px;
        }

        .admin-unlock-subtitle {
          color: #91a9c5;
          font-size: 11px;
          letter-spacing: .4px;
        }

        .admin-form-status {
          display: block;
          min-height: 0;
          margin-top: 0;
          text-align: center;
          color: #80cfcf;
          font-size: 11px;
          font-weight: 600;
        }

        .admin-form-status:not(:empty) {
          min-height: 18px;
          margin-top: 8px;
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

        @keyframes admin-spin {
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes admin-orbit {
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes admin-unlock {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(-32deg);
          }
        }

        .admin-action-form:has([role="alert"]) .admin-fields {
          animation: admin-shake .42s cubic-bezier(.36,.07,.19,.97) both;
        }

        @keyframes admin-shake {
          0%, 100% { transform: translateX(0); }
          15%, 45%, 75% { transform: translateX(-7px); }
          30%, 60%, 90% { transform: translateX(7px); }
        }

        @media (prefers-reduced-motion: reduce) {
          .admin-button-spinner,
          .admin-unlock-ring,
          .admin-unlock-shackle {
            animation-duration: 1.8s;
          }

          .admin-fields,
          .admin-unlock-stage {
            transition-duration: .01ms;
          }

          .admin-action-form:has([role="alert"]) .admin-fields {
            animation: none;
          }
        }
      `}</style>
    </>
  );
}
