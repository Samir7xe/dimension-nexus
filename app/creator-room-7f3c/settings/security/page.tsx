import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";

const COOKIE = "dimension_admin_session";

function verifyToken(token: string, secret: string) {
  const [expiry, signature] = token.split(".");

  if (
    !expiry ||
    !signature ||
    !/^\d+$/.test(expiry) ||
    Number(expiry) <= Math.floor(Date.now() / 1000)
  ) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(expiry)
    .digest("hex");

  const received = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  return (
    received.length === expectedBuffer.length &&
    timingSafeEqual(received, expectedBuffer)
  );
}

async function requireAdmin() {
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const token = (await cookies()).get(COOKIE)?.value || "";

  if (!secret || !verifyToken(token, secret)) {
    redirect("/creator-room-7f3c");
  }
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default async function SecurityCenterPage() {
  await requireAdmin();

  const sevenDaysAgo = new Date(
    Date.now() - 7 * 24 * 60 * 60 * 1000
  );

  const [totalEvents, failedEvents, successfulEvents, events] =
    await Promise.all([
      prisma.securityEvent.count(),
      prisma.securityEvent.count({
        where: {
          success: false,
          createdAt: { gte: sevenDaysAgo },
        },
      }),
      prisma.securityEvent.count({
        where: {
          success: true,
          createdAt: { gte: sevenDaysAgo },
        },
      }),
      prisma.securityEvent.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          eventType: true,
          description: true,
          success: true,
          createdAt: true,
        },
      }),
    ]);

  const secretConfigured =
    (process.env.ADMIN_SESSION_SECRET || "").length >= 32;

  const adminEmailsConfigured =
    Boolean(process.env.ADMIN_EMAILS?.trim());

  const passwordConfigured =
    Boolean(process.env.ADMIN_PASSWORD?.trim());

  const checks = [
    {
      name: "Admin Session Secret",
      description: "Session signing secret configuration",
      ready: secretConfigured,
    },
    {
      name: "Admin Email Allowlist",
      description: "Allowed administrator email configuration",
      ready: adminEmailsConfigured,
    },
    {
      name: "Admin Password",
      description: "Admin password environment configuration",
      ready: passwordConfigured,
    },
    {
      name: "HTTPS Cookie Protection",
      description: "Secure cookie flag is enabled in production",
      ready: process.env.NODE_ENV === "production",
    },
  ];

  const configuredCount = checks.filter(
    (item) => item.ready
  ).length;

  return (
    <AdminShell
      activeGroup="settings"
      title="Security Center"
      description="Review security events and essential configuration checks."
    >
      <main className="security-page">
        <section className="hero">
          <span className="eyebrow">PLATFORM SECURITY</span>
          <h2>Security Overview</h2>
          <p>
            Admin configuration এবং database-এ সংরক্ষিত
            security events এখানে পর্যবেক্ষণ করা যাবে।
          </p>

          <div className="overview">
            <div>
              <strong>{configuredCount}/{checks.length}</strong>
              <span>Configuration Checks Passed</span>
            </div>
            <div>
              <strong>{totalEvents.toLocaleString("en-IN")}</strong>
              <span>Total Recorded Events</span>
            </div>
          </div>
        </section>

        <section className="checks-section">
          <div className="section-heading">
            <span className="eyebrow">CONFIGURATION</span>
            <h2>Security Checks</h2>
            <p>
              Environment variables-এর উপস্থিতি যাচাই করা হচ্ছে।
              কোনো Secret value এখানে দেখানো হয় না।
            </p>
          </div>

          <div className="check-list">
            {checks.map((check) => (
              <article className="check-card" key={check.name}>
                <div className="check-info">
                  <strong>{check.name}</strong>
                  <span>{check.description}</span>
                </div>

                <span
                  className={`status ${check.ready ? "passed" : "missing"}`}
                >
                  {check.ready ? "Configured" : "Check Required"}
                </span>
              </article>
            ))}
          </div>
        </section>

        <section className="stats-section">
          <div className="section-heading">
            <span className="eyebrow">LAST 7 DAYS</span>
            <h2>Security Activity</h2>
          </div>

          <div className="stats-grid">
            <article className="stat-card">
              <strong>{successfulEvents.toLocaleString("en-IN")}</strong>
              <span>Successful Events</span>
            </article>

            <article className="stat-card warning">
              <strong>{failedEvents.toLocaleString("en-IN")}</strong>
              <span>Failed Events</span>
            </article>
          </div>
        </section>

        <section className="events-section">
          <div className="section-heading">
            <span className="eyebrow">SECURITY AUDIT</span>
            <h2>Recent Security Events</h2>
            <p>সর্বশেষ ৫০টি রেকর্ড দেখানো হচ্ছে।</p>
          </div>

          {events.length === 0 ? (
            <div className="empty">
              এখনো কোনো Security Event database-এ
              রেকর্ড করা হয়নি।
            </div>
          ) : (
            <div className="event-list">
              {events.map((event) => (
                <article className="event-card" key={event.id}>
                  <div className="event-heading">
                    <strong>{event.eventType}</strong>

                    <span
                      className={`status ${
                        event.success ? "passed" : "missing"
                      }`}
                    >
                      {event.success ? "Success" : "Failed"}
                    </span>
                  </div>

                  <p>
                    {event.description || "No additional description."}
                  </p>

                  <time>{formatDate(event.createdAt)}</time>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="notice">
          <span>IMPORTANT SECURITY NOTE</span>
          <p>
            এই পেজ বর্তমানে Security Event এবং Environment
            Configuration পর্যবেক্ষণ করে। এটি নিজে থেকে
            vulnerability scan, attack detection, rate limiting,
            role management বা automatic threat blocking চালু করে না।
            এগুলোর জন্য পৃথক নিরাপত্তা ব্যবস্থা বাস্তবায়ন প্রয়োজন।
          </p>
        </section>
      </main>

      <style jsx>{`
        .security-page {
          width: 100%;
          max-width: 1000px;
          margin: 0 auto;
          color: #eaf4ff;
        }

        .hero,
        .checks-section,
        .stats-section,
        .events-section,
        .notice {
          padding: 20px;
          border: 1px solid #243951;
          border-radius: 17px;
          background: #0d1c30;
        }

        .hero {
          background: linear-gradient(125deg, #10243e, #0b182b);
          border-color: #24445d;
        }

        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        h2 {
          margin: 9px 0;
          font-size: 20px;
        }

        .hero > p,
        .section-heading p {
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.7;
        }

        .overview {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-top: 20px;
        }

        .overview > div {
          display: grid;
          gap: 6px;
          padding: 14px;
          border: 1px solid #29445d;
          border-radius: 12px;
          background: #0b192b;
        }

        .overview strong {
          color: #22d3ee;
          font-size: 23px;
        }

        .overview span {
          color: #91a8c2;
          font-size: 10px;
        }

        .checks-section,
        .stats-section,
        .events-section {
          margin-top: 20px;
        }

        .section-heading {
          margin-bottom: 16px;
        }

        .section-heading h2 {
          margin-bottom: 5px;
        }

        .section-heading p {
          margin: 0;
        }

        .check-list,
        .event-list {
          display: grid;
          gap: 10px;
        }

        .check-card {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 13px;
          border: 1px solid #263e57;
          border-radius: 11px;
          background: #09182a;
        }

        .check-info {
          display: grid;
          gap: 5px;
        }

        .check-info strong {
          font-size: 12px;
        }

        .check-info span {
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.5;
        }

        .status {
          flex-shrink: 0;
          padding: 6px 8px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 800;
        }

        .passed {
          border: 1px solid #286b5b;
          background: #10372f;
          color: #8af0c9;
        }

        .missing {
          border: 1px solid #8c4554;
          background: #4b1e2a;
          color: #ffb3bd;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .stat-card {
          display: grid;
          gap: 7px;
          padding: 16px;
          border: 1px solid #286b5b;
          border-radius: 12px;
          background: #10372f;
        }

        .stat-card strong {
          color: #8af0c9;
          font-size: 24px;
        }

        .stat-card span {
          color: #a7cdbf;
          font-size: 10px;
        }

        .stat-card.warning {
          border-color: #8c4554;
          background: #351c2a;
        }

        .stat-card.warning strong {
          color: #ffb3bd;
        }

        .stat-card.warning span {
          color: #d9aab4;
        }

        .event-card {
          padding: 14px;
          border: 1px solid #263e57;
          border-radius: 11px;
          background: #09182a;
        }

        .event-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
        }

        .event-heading strong {
          overflow-wrap: anywhere;
          color: #dceafa;
          font-size: 12px;
        }

        .event-card p {
          margin: 11px 0;
          color: #a4b8cd;
          font-size: 11px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .event-card time {
          color: #6f91aa;
          font-size: 10px;
        }

        .empty {
          padding: 22px 14px;
          border: 1px dashed #38516a;
          border-radius: 12px;
          color: #91a8c2;
          font-size: 12px;
          text-align: center;
          line-height: 1.7;
        }

        .notice {
          margin-top: 20px;
          border-color: #6b5230;
          background: #292317;
        }

        .notice > span {
          color: #f5c875;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.2px;
        }

        .notice p {
          margin: 9px 0 0;
          color: #d2c2a5;
          font-size: 11px;
          line-height: 1.8;
        }

        @media (max-width: 430px) {
          .hero,
          .checks-section,
          .stats-section,
          .events-section,
          .notice {
            padding: 16px;
          }

          .check-card {
            align-items: flex-start;
            flex-direction: column;
          }
        }
      `}</style>
    </AdminShell>
  );
                  }
        
