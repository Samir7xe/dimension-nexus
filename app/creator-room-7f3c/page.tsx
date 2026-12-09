
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import ProductManager from "./product-manager";

const COOKIE = "dimension_admin_session";
const EMAIL_COOKIE = "dimension_admin_email";
const DURATION = 60 * 60 * 8;

function sign(value: string, secret: string) {
  return createHmac("sha256", secret)
    .update(value)
    .digest("hex");
}

function createToken(secret: string) {
  const expiry = String(
    Math.floor(Date.now() / 1000) + DURATION
  );

  return `${expiry}.${sign(expiry, secret)}`;
}

function verifyToken(token: string, secret: string) {
  const [expiry, signature] = token.split(".");

  if (!expiry || !signature || !/^\d+$/.test(expiry)) {
    return false;
  }

  if (Number(expiry) <= Math.floor(Date.now() / 1000)) {
    return false;
  }

  const expected = Buffer.from(sign(expiry, secret));
  const received = Buffer.from(signature);

  return (
    expected.length === received.length &&
    timingSafeEqual(expected, received)
  );
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);

  return (
    x.length === y.length &&
    timingSafeEqual(x, y)
  );
}

async function login(form: FormData) {
  "use server";

  const email = String(form.get("email") || "")
    .trim()
    .toLowerCase();

  const enteredPassword = String(
    form.get("password") || ""
  );

  const allowedEmails = (
    process.env.ADMIN_EMAILS || ""
  )
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  const correctPassword =
    process.env.ADMIN_PASSWORD || "";

  const secret =
    process.env.ADMIN_SESSION_SECRET || "";

  const emailAllowed = allowedEmails.includes(email);

  const passwordCorrect =
    correctPassword.length > 0 &&
    safeEqual(enteredPassword, correctPassword);

  if (!emailAllowed || !passwordCorrect || !secret) {
    redirect("/creator-room-7f3c?error=1");
  }

  const store = await cookies();

  store.set(COOKIE, createToken(secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: DURATION,
  });

  store.set(EMAIL_COOKIE, email, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: DURATION,
  });

  redirect("/creator-room-7f3c");
}

async function logout() {
  "use server";

  const store = await cookies();

  store.delete(COOKIE);
  store.delete(EMAIL_COOKIE);

  redirect("/creator-room-7f3c");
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
  },

  card: {
    position: "relative",
    zIndex: 1,
    width: "min(100%, 410px)",
    padding: "48px 27px 28px",
    borderRadius: 34,
    border: "1px solid rgba(179,205,255,.2)",
    background:
      "linear-gradient(155deg,rgba(28,42,68,.97),rgba(12,19,36,.98))",
    boxShadow:
      "0 35px 100px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.1)",
    backdropFilter: "blur(24px)",
  },

  island: {
    position: "absolute",
    top: 13,
    left: "50%",
    transform: "translateX(-50%)",
    width: 78,
    height: 20,
    borderRadius: 20,
    background: "#03050a",
  },

  logo: {
    width: 56,
    height: 56,
    display: "grid",
    placeItems: "center",
    borderRadius: 18,
    background: "linear-gradient(135deg,#70e8dc,#5d8cff)",
    color: "#071322",
    fontSize: 28,
    fontWeight: 900,
    marginBottom: 24,
    boxShadow: "0 10px 30px #4c9ee744",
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
    fontSize: 9,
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
    fontSize: 13,
    outline: "none",
  },

  error: {
    color: "#ff9ca9",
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
    gap: 12,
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

  forgot: {
    display: "block",
    textAlign: "center",
    color: "#91a6c2",
    fontSize: 11,
    marginTop: 22,
    textDecoration: "none",
  },

  footer: {
    textAlign: "center",
    color: "#637894",
    fontSize: 8,
    letterSpacing: 1.4,
    marginTop: 30,
    paddingTop: 20,
    borderTop: "1px solid #ffffff13",
  },
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  const password = process.env.ADMIN_PASSWORD || "";
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const emails = process.env.ADMIN_EMAILS || "";

  if (!password || !secret || !emails) {
    return (
      <main style={styles.page}>
        <section style={styles.card}>
          <h1>Admin Setup Required</h1>
          <p>
            ADMIN_EMAILS, ADMIN_PASSWORD এবং
            ADMIN_SESSION_SECRET Vercel Environment
            Variables-এ সেট করুন।
          </p>
        </section>
      </main>
    );
  }

  const store = await cookies();
  const token = store.get(COOKIE)?.value || "";

  const authenticated = verifyToken(token, secret);

  if (!authenticated) {
    return (
      <main style={styles.page}>
        <div style={styles.glow} />
        <div style={styles.glowTwo} />

        <section style={styles.card}>
          <div style={styles.island} />

          <div style={styles.logo}>N</div>

          <p style={styles.eyebrow}>
            DIMENSION NEXUS
          </p>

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

          <form action={login}>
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

            {params.error && (
              <p role="alert" style={styles.error}>
                Email অথবা Password সঠিক নয়।
                আবার চেষ্টা করুন।
              </p>
            )}

            <button type="submit" style={styles.button}>
              Unlock Admin Panel <span>↗</span>
            </button>
          </form>

          <a
            href="mailto:YOUR_SUPPORT_EMAIL@gmail.com?subject=Dimension%20Nexus%20Admin%20Password%20Reset"
            style={styles.forgot}
          >
            Forgot password?{" "}
            <span style={{ color: "#70e8dc" }}>
              Contact admin support
            </span>
          </a>

          <div style={styles.footer}>
            ◈ PRIVATE ACCESS · SESSION 8 HOURS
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
          input::placeholder { color: #64758f; }
          input:focus {
            border-color: #70e8dc !important;
            box-shadow: 0 0 0 3px #70e8dc18;
          }
          button { transition: .2s ease; }
          button:hover {
            transform: translateY(-2px);
            filter: brightness(1.08);
          }
          a:hover { color: #70e8dc !important; }
        `}</style>
      </main>
    );
  }

  const adminEmail =
    store.get(EMAIL_COOKIE)?.value || "Authorized administrator";

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#070d1a",
        color: "#eef5ff",
        padding: 28,
        fontFamily: "Arial, sans-serif",
      }}
    >
      <section
        style={{
          maxWidth: 900,
          margin: "8vh auto",
          padding: 30,
          borderRadius: 24,
          border: "1px solid #263653",
          background: "#101a2c",
        }}
      >
        <p
          style={{
            color: "#70e8dc",
            letterSpacing: 3,
            fontSize: 11,
          }}
        >
          DIMENSION NEXUS / ADMIN
        </p>

        <h1 style={{ fontSize: 32 }}>
          Control Center
        </h1>

        <p style={{ color: "#9eacc4" }}>
          Signed in as {adminEmail}
        </p>

        <p style={{ color: "#9eacc4" }}>
          Authentication successful.
          Admin workspace is ready.
        </p>

        <ProductManager />

        <form action={logout}>
          <button type="submit" style={styles.button}>
            Secure Logout
          </button>
        </form>
      </section>
    </main>
  );
}
