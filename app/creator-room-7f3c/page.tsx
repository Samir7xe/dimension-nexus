
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import BrandLogo from "@/components/BrandLogo";
import {
  createAdminSession,
  getAdminSession,
  isAdminEmailAllowed,
  clearAdminSession,
} from "@/lib/admin-auth";

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);

  return (
    x.length === y.length &&
    require("node:crypto").timingSafeEqual(x, y)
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

  const correctPassword =
    process.env.ADMIN_PASSWORD || "";

  const secret =
    process.env.ADMIN_SESSION_SECRET || "";

  const passwordCorrect =
    correctPassword.length > 0 &&
    safeEqual(enteredPassword, correctPassword);

  if (
    !isAdminEmailAllowed(email) ||
    !passwordCorrect ||
    secret.length < 32
  ) {
    redirect("/creator-room-7f3c?error=1");
  }

  await createAdminSession(email);

  redirect("/creator-room-7f3c/dashboard");
}

async function logout() {
  "use server";

  await clearAdminSession();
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
    fontSize: 13,
    outline: "none",
    boxSizing: "border-box",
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

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const session = await getAdminSession();

  if (session) {
    redirect("/creator-room-7f3c/dashboard");
  }

  const password = process.env.ADMIN_PASSWORD || "";
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const emails = process.env.ADMIN_EMAILS || "";

  if (!password || secret.length < 32 || !emails) {
    return (
      <main style={styles.page}>
        <section style={styles.card}>
          <h1>Admin Setup Required</h1>
          <p>
            Vercel Environment Variables-এ
            ADMIN_EMAILS, ADMIN_PASSWORD এবং
            কমপক্ষে ৩২ অক্ষরের ADMIN_SESSION_SECRET
            সেট করুন।
          </p>
        </section>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <div style={styles.glow} />
      <div style={styles.glowTwo} />

      <section style={styles.card}>
        <div style={styles.logo}>
          <BrandLogo size={46} />
        </div>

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
            Unlock Admin Panel
          </button>
        </form>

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
      `}</style>
    </main>
  );
}
