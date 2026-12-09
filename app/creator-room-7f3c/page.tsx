import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";

const COOKIE = "dimension_admin_session";
const DURATION = 60 * 60 * 8;

function sign(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("hex");
}

function makeToken(secret: string) {
  const expiry = String(Math.floor(Date.now() / 1000) + DURATION);
  return expiry + "." + sign(expiry, secret);
}

function verifyToken(token: string, secret: string) {
  const [expiry, signature] = token.split(".");
  if (!expiry || !signature || !/^\d+$/.test(expiry)) return false;
  if (Number(expiry) <= Math.floor(Date.now() / 1000)) return false;

  const a = Buffer.from(signature);
  const b = Buffer.from(sign(expiry, secret));
  return a.length === b.length && timingSafeEqual(a, b);
}

async function login(form: FormData) {
  "use server";

  const password = process.env.ADMIN_PASSWORD || "";
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const entered = String(form.get("password") || "");

  if (!password || !secret || entered !== password) {
    redirect("/creator-room-7f3c?error=1");
  }

  const store = await cookies();
  store.set(COOKIE, makeToken(secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURATION,
  });

  redirect("/creator-room-7f3c");
}

async function logout() {
  "use server";
  const store = await cookies();
  store.delete(COOKIE);
  redirect("/creator-room-7f3c");
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const password = process.env.ADMIN_PASSWORD || "";
  const secret = process.env.ADMIN_SESSION_SECRET || "";

  if (!password || !secret) {
    return <main><h1>Admin configuration incomplete</h1></main>;
  }

  const store = await cookies();
  const token = store.get(COOKIE)?.value || "";
  const authenticated = verifyToken(token, secret);

  if (!authenticated) {
    return (
      <main style={{
        minHeight: "100vh",
        background: "#071014",
        color: "#e8f3f4",
        display: "grid",
        placeItems: "center",
        fontFamily: "Arial"
      }}>
        <form action={login} style={{
          width: "min(360px, 88vw)",
          background: "#0d2026",
          border: "1px solid #285052",
          borderRadius: 16,
          padding: 28
        }}>
          <p style={{color:"#65dfd0",letterSpacing:2}}>
            DIMENSION NEXUS
          </p>
          <h1>Admin Login</h1>
          <p>Authorized access only.</p>
          {params.error && <p>Incorrect password.</p>}
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="Admin password"
            style={{
              width:"100%",
              boxSizing:"border-box",
              padding:13,
              margin:"15px 0",
              background:"#07171c",
              color:"white",
              border:"1px solid #285052",
              borderRadius:8
            }}
          />
          <button type="submit" style={{
            width:"100%",
            padding:13,
            background:"#65dfd0",
            border:0,
            borderRadius:8,
            fontWeight:800
          }}>
            Secure Login
          </button>
          <p>Session expires after 8 hours.</p>
        </form>
      </main>
    );
  }

  return (
    <main style={{
      minHeight:"100vh",
      background:"#071014",
      color:"#e8f3f4",
      padding:35,
      fontFamily:"Arial"
    }}>
      <h1>Dimension Nexus · Control Center</h1>
      <p>Authentication successful.</p>
      <form action={logout}>
        <button type="submit">Logout</button>
      </form>
    </main>
  );
}
