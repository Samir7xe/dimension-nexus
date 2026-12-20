
"use client";

import {
  type CSSProperties,
  type ReactNode,
  useActionState,
  useEffect,
} from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";

export type AdminActionState = {
  status: "idle" | "success" | "error";
  destination?: string;
  errorCode?: string;
};

type AdminAction = (
  previousState: AdminActionState,
  formData: FormData
) => Promise<AdminActionState>;

type AdminActionFormProps = {
  action: AdminAction;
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

function getErrorMessage(errorCode?: string) {
  switch (errorCode) {
    case "credentials":
      return "Email/Password সঠিক নয়..! আবার চেষ্টা করুন।";
    case "otp":
      return "OTP ভুল অথবা মেয়াদ শেষ হয়েছে। আবার চেষ্টা করুন।";
    case "resend":
      return "এখন নতুন OTP পাঠানো যাচ্ছে না। কিছুক্ষণ পরে চেষ্টা করুন।";
    default:
      return "যাচাই করা যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন।";
  }
}

function SuccessAnimation() {
  return (
    <div
      className="admin-success-animation"
      role="status"
      aria-label="Verification successful"
    >
      <div className="success-aura" />
      <div className="success-ring success-ring-one" />
      <div className="success-ring success-ring-two" />
      <div className="success-ring success-ring-three" />

      <svg
        className="success-light"
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="60"
          cy="60"
          r="35"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="5 7"
        />
        <circle
          cx="60"
          cy="60"
          r="24"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="38 12"
        />
        <path
          d="M45 61L55 71L77 48"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="success-check"
        />
      </svg>
    </div>
  );
}

export default function AdminActionForm({
  action,
  children,
  submitLabel,
  pendingLabel,
  buttonStyle,
}: AdminActionFormProps) {
  const router = useRouter();

  const [state, formAction, pending] = useActionState(
    action,
    { status: "idle" } as AdminActionState
  );

  const successful = state.status === "success";
  const hasFields = Boolean(children);

  useEffect(() => {
    if (!successful || !state.destination) return;

    const delay = hasFields ? 1550 : 100;

    const timer = window.setTimeout(() => {
      router.replace(state.destination!);
      router.refresh();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [successful, state.destination, hasFields, router]);

  return (
    <>
      <form
        action={formAction}
        className={`admin-action-form ${
          successful ? "admin-form-success" : ""
        }`}
        style={{ width: "100%" }}
        aria-busy={pending || successful}
      >
        {hasFields && (
          <fieldset
            disabled={pending || successful}
            className={`admin-fields ${
              successful ? "admin-fields-success" : ""
            } ${
              state.status === "error" ? "admin-fields-error" : ""
            }`}
          >
            {children}

            {state.status === "error" && (
              <p className="admin-action-error" role="alert">
                {getErrorMessage(state.errorCode)}
              </p>
            )}
          </fieldset>
        )}

        {successful && hasFields && <SuccessAnimation />}

        {!successful && (
          <AdminSubmitButton
            submitLabel={submitLabel}
            pendingLabel={pendingLabel}
            buttonStyle={buttonStyle}
          />
        )}

        {successful && !hasFields && (
          <p className="admin-action-success" role="status">
            সম্পন্ন হয়েছে।
          </p>
        )}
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
          transition:
            opacity .48s ease,
            transform .58s cubic-bezier(.2,.8,.2,1),
            max-height .58s ease,
            margin .58s ease;
          max-height: 700px;
        }

        .admin-fields-success {
          opacity: 0;
          transform: translateX(-32px) scale(.97);
          max-height: 0;
          overflow: hidden;
          pointer-events: none;
          margin: 0;
        }

        .admin-fields-error {
          animation: admin-shake .42s cubic-bezier(.36,.07,.19,.97) both;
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

        .admin-action-error {
          color: #ff9ca9;
          font-size: 12px;
          line-height: 1.6;
          margin: 13px 0 0;
          animation: admin-error-in .25s ease both;
        }

        .admin-action-success {
          color: #80e8c1;
          text-align: center;
          font-size: 12px;
        }

        .admin-success-animation {
          position: relative;
          display: grid;
          place-items: center;
          width: 100%;
          height: 180px;
          margin: 4px auto 0;
          overflow: hidden;
          color: #80f4ee;
          animation: success-appear .5s ease both;
        }

        .success-aura {
          position: absolute;
          width: 70px;
          height: 70px;
          border-radius: 50%;
          background: #54e9ed;
          filter: blur(25px);
          opacity: .65;
          animation: aura-pulse 1.3s ease-in-out infinite alternate;
        }

        .success-ring {
          position: absolute;
          width: 65px;
          height: 65px;
          border: 1px solid rgba(112,232,220,.8);
          border-radius: 50%;
          box-shadow: 0 0 18px rgba(76,220,240,.22);
          animation: ring-expand 1.35s cubic-bezier(.15,.65,.25,1) both;
        }

        .success-ring-two {
          animation-delay: .16s;
        }

        .success-ring-three {
          animation-delay: .32s;
        }

        .success-light {
          position: relative;
          z-index: 1;
          width: 120px;
          height: 120px;
          filter: drop-shadow(0 0 12px rgba(91,238,238,.65));
          animation: light-rotate 2.2s linear infinite;
        }

        .success-check {
          stroke-dasharray: 48;
          stroke-dashoffset: 48;
          animation: check-draw .45s .3s ease forwards;
        }

        @keyframes admin-spin {
          to { transform: rotate(360deg); }
        }

        @keyframes admin-shake {
          0%, 100% { transform: translateX(0); }
          15%, 45%, 75% { transform: translateX(-7px); }
          30%, 60%, 90% { transform: translateX(7px); }
        }

        @keyframes admin-error-in {
          from { opacity: 0; transform: translateY(-5px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes success-appear {
          from { opacity: 0; transform: scale(.82); }
          to { opacity: 1; transform: scale(1); }
        }

        @keyframes aura-pulse {
          from { transform: scale(.8); opacity: .35; }
          to { transform: scale(1.55); opacity: .8; }
        }

        @keyframes ring-expand {
          0% { transform: scale(.35); opacity: 0; }
          25% { opacity: .9; }
          100% { transform: scale(2.25); opacity: 0; }
        }

        @keyframes light-rotate {
          to { transform: rotate(360deg); }
        }

        @keyframes check-draw {
          to { stroke-dashoffset: 0; }
        }

        @media (prefers-reduced-motion: reduce) {
          .admin-button-spinner {
            animation-duration: 1.8s;
          }

          .admin-fields-error {
            animation: none;
          }

          .admin-fields,
          .admin-fields-success,
          .admin-success-animation,
          .success-ring,
          .success-aura,
          .success-light,
          .success-check {
            animation: none !important;
            transition-duration: .01ms !important;
          }

          .success-check {
            stroke-dashoffset: 0;
          }
        }
      `}</style>
    </>
  );
}
</style>
