
import { redirect } from "next/navigation";
import BrandLogo from "@/components/BrandLogo";
import AdminActionForm, {
  type AdminActionState,
} from "@/components/admin/AdminLoginForm";
import {
  getAdminSession,
  requestAdminOtp,
  verifyAdminOtp,
  resendAdminOtp,
} from "@/lib/admin-auth";

async function login(
  _previousState: AdminActionState,
  form: FormData
): Promise<AdminActionState> {
  "use server";

  const email = String(form.get("email") || "")
    .trim()
    .toLowerCase();

  const password = String(form.get("password") || "");

  try {
    const requiresOtp = await requestAdminOtp(email, password);

    return {
      status: "success",
      destination: requiresOtp
        ? "/creator-room-7f3c?step=verify&sent=1"
        : "/creator-room-7f3c/dashboard",
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "";

    console.error("[admin-login] Login request failed:", error);

    return {
      status: "error",
      errorCode:
        message === "Email or password is incorrect."
          ? "credentials"
          : "unavailable",
    };
  }
}

async function verifyOtp(
  _previousState: AdminActionState,
  form: FormData
): Promise<AdminActionState> {
  "use server";

  const code = String(form.get("code") || "").trim();

  try {
    await verifyAdminOtp(code);

    return {
      status: "success",
      destination: "/creator-room-7f3c/dashboard",
    };
  } catch (error) {
    console.error("[admin-login] OTP verification failed:", error);

    return {
      status: "error",
      errorCode: "otp",
    };
  }
}

async function resendOtp(
  _previousState: AdminActionState,
  _form: FormData
): Promise<AdminActionState> {
  "use server";

  try {
    await resendAdminOtp();

    return {
      status: "success",
      destination: "/creator-room-7f3c?step=verify&sent=1",
    };
  } catch (error) {
    console.error("[admin-login] OTP resend failed:", error);

    return {
      status: "error",
      errorCode: "resend",
    };
  }
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    position: "relative",
    overflow: "hidden",
    display: "grid",
    placeItems: "center",
    padding: "35px 18px",
    background:
      "radial-gradient(ellipse at 50% 0%, #1a3155 0%, #0a1225 42%, #050812 100%)",
    color: "#f4f7ff",
    fontFamily: "Arial, sans-serif",
  },
  glow: {
    position: "absolute",
    width: 280,
    height: 280,
    borderRadius: "50%",
    background: "#268dbb",
    filter: "blur(120px)",
    opacity: 0.2,
    top: "10%",
    left: "-100px",
    pointerEvents: "none",
  },
  glowTwo: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: "50%",
    background: "#7358c9",
    filter: "blur(120px)",
    opacity: 0.2,
    bottom: "5%",
    right: "-90px",
    pointerEvents: "none",
  },
  card: {
    position: "relative",
    zIndex: 1,
    width: "min(100%, 410px)",
    padding: "42px 27px 28px",
    borderRadius: 30,
    border: "1px solid rgba(179,205,255,.2)",
    background:
      "linear-gradient(155deg,rgba(28,42,68,.97),rgba(12,19,36,.98))",
    boxShadow:
      "0 35px 100px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.1)",
    backdropFilter: "blur(24px)",
  },
  logo: {
    width: 66,
    height: 66,
    display: "grid",
    placeItems: "center",
    borderRadius: 20,
    background: "rgba(112,232,220,.09)",
    border: "1px solid rgba(112,232,220,.2)",
    marginBottom: 24,
  },
  eyebrow: {
    color: "#86a6c8",
    fontSize: 10,
    letterSpacing: 3,
    fontWeight: 700,
    margin: "0 0 9px",
  },
  title: {
    fontSize: 34,
    letterSpacing: -1.5,
    margin: "0 0 9px",
    fontWeight: 750,
  },
  subtitle: {
    color: "#9cabc3",
    fontSize: 13,
    lineHeight: 1.7,
    margin: "0 0 24px",
  },
  badge: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    border: "1px solid #31516a",
    borderRadius: 30,
    padding: "9px 12px",
    color: "#9edbd6",
    fontSize: 9,
    letterSpacing: 1.2,
    marginBottom: 25,
    background: "#142a3b",
  },
  label: {
    display: "block",
    color: "#a9bad1",
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: 1.4,
    margin: "15px 0 9px",
  },
  input: {
    width: "100%",
    minHeight: 53,
    padding: "0 15px",
    border: "1px solid #30425f",
    borderRadius: 13,
    background: "rgba(5,12,25,.75)",
    color: "#f4f7ff",
    fontSize: 15,
    outline: "none",
    boxSizing: "border-box",
    transition: "border-color .2s ease, box-shadow .2s ease",
  },
  error: {
    color: "#ff9ca9",
    fontSize: 12,
    margin: "13px 0 0",
    lineHeight: 1.6,
  },
  success: {
    color: "#80e8c1",
    fontSize: 12,
    margin: "13px 0 0",
    lineHeight: 1.6,
  },
  button: {
    width: "100%",
    minHeight: 54,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    border: 0,
    borderRadius: 14,
    marginTop: 22,
    color: "#061526",
    fontWeight: 800,
    fontSize: 13,
    background: "linear-gradient(110deg,#70e8dc,#75a8ff)",
    boxShadow: "0 12px 28px #4e9ee733",
    cursor: "pointer",
  },
  secondaryButton: {
    width: "100%",
    minHeight: 48,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    border: "1px solid #31516a",
    borderRadius: 13,
    marginTop: 12,
    color: "#9edbd6",
    fontWeight: 700,
    fontSize: 12,
    background: "#142a3b",
    cursor: "pointer",
  },
  footer: {
    textAlign: "center",
    color: "#637894",
    fontSize: 9,
    letterSpacing: 1.4,
    marginTop: 30,
    paddingTop: 20,
    borderTop: "1px solid #ffffff13",
  },
};

function VerificationLock() {
  return (
    <div
      className="verification-lock"
      role="img"
      aria-label="Email verification"
    >
      <svg
        width="58"
        height="58"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="12"
          y="27"
          width="40"
          height="30"
          rx="8"
          fill="#70e8dc"
          fillOpacity=".13"
          stroke="#70e8dc"
          strokeWidth="2"
        />
        <path
          className="admin-lock-shackle"
          d="M21 28V20C21 13.925 25.925 9 32 9C38.075 9 43 13.925 43 20V28"
          stroke="#70e8dc"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="32" cy="39" r="4" fill="#70e8dc" />
        <path
          d="M32 43V48"
          stroke="#70e8dc"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span>EMAIL VERIFICATION</span>
    </div>
  );
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    step?: string;
    sent?: string;
  }>;
}) {
  const session = await getAdminSession();

  if (session) {
    redirect("/creator-room-7f3c/dashboard");
  }

  const params = await searchParams;

  const password = process.env.ADMIN_PASSWORD || "";
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const emails = process.env.ADMIN_EMAILS || "";
  const resendKey = process.env.RESEND_API_KEY || "";
  const resendFrom = process.env.RESEND_FROM_EMAIL || "";

  if (
    !password ||
    secret.length < 32 ||
    !emails ||
    !resendKey ||
    !resendFrom
  ) {
    return (
      <main style={styles.page}>
        <section style={styles.card}>
          <h1>Admin Setup Required</h1>
          <p style={styles.subtitle}>
            Vercel Environment Variables-এ নিচের
            সেটিংসগুলো যোগ করুন:
          </p>
          <p style={styles.subtitle}>
            ADMIN_EMAILS
            <br />
            ADMIN_PASSWORD
            <br />
            ADMIN_SESSION_SECRET
            <br />
            RESEND_API_KEY
            <br />
            RESEND_FROM_EMAIL
          </p>
        </section>
      </main>
    );
  }

  const verifying = params.step === "verify";

  return (
    <main style={styles.page}>
      <div style={styles.glow} />
      <div style={styles.glowTwo} />

      <section style={styles.card}>
        <div style={styles.logo}>
          <BrandLogo size={46} />
        </div>

        <p style={styles.eyebrow}>DIMENSION NEXUS</p>

        {verifying ? (
          <>
            <h1 style={styles.title}>
              Verify Email
              <span style={{ color: "#70e8dc" }}>.</span>
            </h1>

            <p style={styles.subtitle}>
              আপনার Admin Gmail-এ পাঠানো ৬ সংখ্যার
              verification code লিখুন।
            </p>

            <div style={styles.badge}>
              <span style={{ color: "#62e5b5" }}>●</span>
              EMAIL OTP VERIFICATION
            </div>

            <AdminActionForm
              action={verifyOtp}
              submitLabel="Verify & Continue"
              pendingLabel="Verifying..."
              buttonStyle={styles.button}
            >
              <VerificationLock />

              <label style={styles.label} htmlFor="admin-otp">
                VERIFICATION CODE
              </label>

              <input
                id="admin-otp"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                minLength={6}
                maxLength={6}
                required
                placeholder="Enter 6-digit OTP"
                style={{
                  ...styles.input,
                  letterSpacing: 8,
                  textAlign: "center",
                  fontSize: 22,
                }}
              />

              {params.error === "otp" && (
                <p role="alert" style={styles.error}>
                  OTP ভুল অথবা মেয়াদ শেষ হয়েছে।
                  আবার চেষ্টা করুন।
                </p>
              )}

              {params.error === "resend" && (
                <p role="alert" style={styles.error}>
                  এখন নতুন OTP পাঠানো যাচ্ছে না।
                  কিছুক্ষণ পরে চেষ্টা করুন।
                </p>
              )}

              {params.sent && (
                <p style={styles.success}>
                  Verification code পাঠানো হয়েছে।
                </p>
              )}
            </AdminActionForm>

            <AdminActionForm
              action={resendOtp}
              submitLabel="Resend Verification Code"
              pendingLabel="Sending..."
              buttonStyle={styles.secondaryButton}
            />

            <p style={styles.subtitle}>
              OTP-এর মেয়াদ ১০ মিনিট। নতুন OTP পাঠানোর
              ক্ষেত্রে ৬০ সেকেন্ডের বিরতি প্রযোজ্য।
            </p>
          </>
        ) : (
          <>
            <h1 style={styles.title}>
              Welcome back
              <span style={{ color: "#70e8dc" }}>.</span>
            </h1>

            <p style={styles.subtitle}>
              Sign in to your secure control center.
            </p>

            <div style={styles.badge}>
              <span style={{ color: "#62e5b5" }}>●</span>
              ENCRYPTED ADMIN ACCESS
            </div>

            <AdminActionForm
              action={login}
              submitLabel="Continue to Admin"
              pendingLabel="Signing in..."
              buttonStyle={styles.button}
            >
              <label style={styles.label} htmlFor="admin-email">
                EMAIL ADDRESS
              </label>

              <input
                id="admin-email"
                name="email"
                type="email"
                required
                autoComplete="username"
                placeholder="Enter your Gmail address"
                style={styles.input}
              />

              <label style={styles.label} htmlFor="admin-password">
                PASSWORD
              </label>

              <input
                id="admin-password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                style={styles.input}
              />

              {params.error === "credentials" && (
                <p role="alert" style={styles.error}>
                  Email/Password সঠিক নয়..! আবার চেষ্টা করুন।
                </p>
              )}

              {params.error === "unavailable" && (
                <p role="alert" style={styles.error}>
                  লগইন যাচাই করা যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন।
                </p>
              )}
            </AdminActionForm>
          </>
        )}

        <div style={styles.footer}>
          PRIVATE ACCESS · SESSION 8 HOURS
        </div>
      </section>

      <p
        style={{
          position: "relative",
          zIndex: 1,
          color: "#637894",
          fontSize: 9,
          letterSpacing: 2,
          marginTop: 22,
        }}
      >
        DIMENSION NEXUS • ADMIN PORTAL
      </p>

      <style>{`
        input::placeholder {
          color: #64758f;
        }

        input:focus {
          border-color: #70e8dc !important;
          box-shadow: 0 0 0 3px #70e8dc18;
        }

        button {
          transition: .2s ease;
        }

        button:hover:not(:disabled) {
          transform: translateY(-2px);
          filter: brightness(1.08);
        }

        button:disabled {
          transform: none;
          filter: saturate(.85);
        }

        .verification-lock {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 8px;
          width: 100%;
          padding: 12px 0 18px;
          color: #80cfcf;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 2px;
        }

        .admin-lock-shackle {
          transform-box: view-box;
          transform-origin: 32px 28px;
          transition: transform .65s cubic-bezier(.2,.8,.2,1);
        }

        form:has(button:disabled) .admin-lock-shackle {
          transform: rotate(-38deg) translateY(-3px);
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            scroll-behavior: auto !important;
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </main>
  );
}
