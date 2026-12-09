
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";

const COOKIE_NAME = "dimension_admin_session";
const SESSION_DURATION = 60 * 60 * 8;

function sign(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("hex");
}

function createToken(secret: string) {
  const expires = Math.floor(Date.now() / 1000) + SESSION_DURATION;
  const payload = String(expires);
  return `${payload}.${sign(payload, secret)}`;
}

function validToken(token: string, secret: string) {
  const [expires, signature] = token.split(".");
  if (!expires || !signature || !/^\d+$/.test(expires) || Number(expires) <= Math.floor(Date.now() / 1000)) return false;
  const expected = sign(expires, secret);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function AdminPage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  const routeKey = (process.env.ADMIN_ROUTE_KEY || "").trim();
  const password = (process.env.ADMIN_PASSWORD || "").trim();
  const secret = (process.env.ADMIN_SESSION_SECRET || "").trim();

  if (!routeKey || key.trim() !== routeKey) {
    return <main style={{background:"#071014",color:"white",minHeight:"100vh",display:"grid",placeItems:"center"}}><h1>404 · Page Not Found</h1></main>;
  }

  if (!password || !secret) {
    return <main style={{background:"#071014",color:"white",minHeight:"100vh",padding:30}}><h1>Admin configuration incomplete</h1><p>Vercel Production Environment Variables যাচাই করে Redeploy করুন।</p></main>;
  }

  async function login(formData: FormData) {
    "use server";
    const entered = String(formData.get("password") || "");
    const correct = (process.env.ADMIN_PASSWORD || "").trim();
    const sessionSecret = (process.env.ADMIN_SESSION_SECRET || "").trim();

    if (!correct || !sessionSecret || entered !== correct) {
      redirect(`/${routeKey}?error=1`);
    }

    const cookieStore = await cookies();
    cookieStore.set(COOKIE_NAME, createToken(sessionSecret), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_DURATION,
    });

    redirect(`/${routeKey}`);
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  const authenticated = !!token && validToken(token, secret);

  if (!authenticated) {
    return (
      <main style={{minHeight:"100vh",background:"#071014",color:"#e8f3f4",display:"grid",placeItems:"center",fontFamily:"Arial"}}>
        <form action={login} style={{width:"min(360px,88vw)",background:"#0d2026",border:"1px solid #285052",borderRadius:16,padding:28}}>
          <p style={{color:"#65dfd0",letterSpacing:2,fontSize:11}}>DIMENSION NEXUS</p>
          <h1 style={{fontSize:25}}>Admin Login</h1>
          <p style={{color:"#91aeb3",fontSize:13}}>Authorized access only.</p>
          <input name="password" type="password" required autoComplete="current-password" placeholder="Admin password" style={{width:"100%",boxSizing:"border-box",padding:13,margin:"15px 0",borderRadius:8,border:"1px solid #285052",background:"#07171c",color:"white"}} />
          <button type="submit" style={{width:"100%",padding:13,border:0,borderRadius:8,background:"#65dfd0",color:"#062025",fontWeight:800}}>Secure Login</button>
          <p style={{color:"#91aeb3",fontSize:12}}>Session expires after 8 hours.</p>
        </form>
      </main>
    );
  }

  return (
    <main style={{minHeight:"100vh",background:"#071014",color:"#e8f3f4",padding:35,fontFamily:"Arial"}}>
      <h1>Dimension Nexus · Control Center</h1>
      <p>Authentication successful. Admin workspace foundation is ready.</p>
    </main>
  );
}
