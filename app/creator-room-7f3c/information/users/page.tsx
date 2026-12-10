import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import AdminShell from "../../../admin-shell";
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

function cleanText(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim().slice(0, 100) : "";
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

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const query = cleanText(params.q);

  const where = query
    ? {
        OR: [
          {
            name: {
              contains: query,
              mode: "insensitive" as const,
            },
          },
          {
            email: {
              contains: query,
              mode: "insensitive" as const,
            },
          },
        ],
      }
    : {};

  const [totalUsers, users, matchingUsers] = await Promise.all([
    prisma.user.count(),
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 100,
    }),
    query ? prisma.user.count({ where }) : prisma.user.count(),
  ]);

  const recentUsers = users.filter(
    (user) =>
      Date.now() - user.createdAt.getTime() <=
      7 * 24 * 60 * 60 * 1000
  ).length;

  return (
    <AdminShell
      activeGroup="information"
      title="User Management"
      description="View and manage registered platform accounts."
    >
      <main className="users-page">
        <section className="hero">
          <span className="eyebrow">USER ADMINISTRATION</span>
          <h2>Registered Users</h2>
          <p>
            এখানে প্ল্যাটফর্মের রেজিস্টার্ড ইউজারদের
            অ্যাকাউন্ট সম্পর্কিত প্রাথমিক তথ্য দেখা যাবে।
          </p>

          <div className="stats">
            <div className="stat">
              <strong>{totalUsers.toLocaleString("en-IN")}</strong>
              <span>Total Users</span>
            </div>
            <div className="stat">
              <strong>{recentUsers.toLocaleString("en-IN")}</strong>
              <span>New Users · 7 days</span>
            </div>
          </div>
        </section>

        <section className="search-section">
          <div className="section-title">
            <span className="eyebrow">ACCOUNT DIRECTORY</span>
            <h2>Find Users</h2>
            <p>Name অথবা email দিয়ে ইউজার খুঁজুন।</p>
          </div>

          <form method="GET" className="search-form">
            <input
              type="search"
              name="q"
              defaultValue={query}
              maxLength={100}
              placeholder="Search name or email..."
              aria-label="Search users by name or email"
            />
            <button type="submit">Search</button>
            {query && (
              <a href="/creator-room-7f3c/information/users">
                Clear
              </a>
            )}
          </form>

          <div className="result-count">
            {query
              ? `${matchingUsers.toLocaleString("en-IN")} matching accounts`
              : `${totalUsers.toLocaleString("en-IN")} registered accounts`}
          </div>
        </section>

        <section className="directory">
          <div className="section-title">
            <span className="eyebrow">DATABASE RECORDS</span>
            <h2>User Directory</h2>
          </div>

          {users.length === 0 ? (
            <div className="empty">
              {query
                ? "এই নাম বা ইমেইলের সঙ্গে কোনো ইউজার পাওয়া যায়নি।"
                : "এখনো কোনো ইউজার রেজিস্টার করেনি।"}
            </div>
          ) : (
            <div className="user-list">
              {users.map((user, index) => (
                <article className="user-card" key={user.id}>
                  <div className="user-top">
                    <div className="avatar">
                      {(user.name || user.email || "U")
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    <div className="user-identity">
                      <h3>{user.name || "Unnamed User"}</h3>
                      <p>{user.email}</p>
                    </div>

                    <span className="user-number">
                      #{index + 1}
                    </span>
                  </div>

                  <div className="user-meta">
                    <span>ACCOUNT CREATED</span>
                    <strong>{formatDate(user.createdAt)}</strong>
                  </div>
                </article>
              ))}
            </div>
          )}

          {matchingUsers > 100 && (
            <p className="limit-note">
              নিরাপত্তা ও পারফরম্যান্সের জন্য একবারে
              সর্বোচ্চ ১০০টি রেকর্ড দেখানো হচ্ছে।
              আরও ফলাফল পেতে Search ব্যবহার করুন।
            </p>
          )}
        </section>

        <section className="privacy-note">
          <span>SECURITY & PRIVACY</span>
          <p>
            এই পেজে শুধু প্রয়োজনীয় অ্যাকাউন্ট তথ্য দেখানো হয়।
            ইউজারের পাসওয়ার্ড বা গোপন authentication তথ্য
            এখানে প্রকাশ করা হয় না। কোনো অ্যাকাউন্ট মুছে ফেলার
            সুবিধা এখনো চালু করা হয়নি।
          </p>
        </section>
      </main>

      <style jsx>{`
        .users-page {
          width: 100%;
          max-width: 1000px;
          margin: 0 auto;
          color: #eaf4ff;
        }

        .hero,
        .search-section,
        .directory,
        .privacy-note {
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
        .section-title > p {
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.7;
        }

        .stats {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-top: 20px;
        }

        .stat {
          display: grid;
          gap: 5px;
          padding: 14px;
          border: 1px solid #29445d;
          border-radius: 12px;
          background: #0b192b;
        }

        .stat strong {
          color: #22d3ee;
          font-size: 23px;
        }

        .stat span {
          color: #91a8c2;
          font-size: 10px;
        }

        .search-section,
        .directory {
          margin-top: 20px;
        }

        .section-title {
          margin-bottom: 16px;
        }

        .section-title h2 {
          margin-bottom: 5px;
        }

        .section-title > p {
          margin: 0;
        }

        .search-form {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
        }

        .search-form input {
          flex: 1;
          min-width: 150px;
          padding: 13px;
          border: 1px solid #304761;
          border-radius: 10px;
          outline: none;
          background: #081629;
          color: #edf5ff;
          font: inherit;
          font-size: 12px;
        }

        .search-form input:focus {
          border-color: #22d3ee;
        }

        .search-form button {
          padding: 0 17px;
          min-height: 43px;
          border: 0;
          border-radius: 10px;
          background: linear-gradient(110deg, #70e8dc, #75a8ff);
          color: #061526;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }

        .search-form a {
          display: flex;
          align-items: center;
          padding: 0 10px;
          color: #22d3ee;
          font-size: 12px;
          text-decoration: none;
        }

        .result-count {
          margin-top: 13px;
          color: #91a8c2;
          font-size: 11px;
        }

        .user-list {
          display: grid;
          gap: 11px;
        }

        .user-card {
          padding: 15px;
          border: 1px solid #263e57;
          border-radius: 13px;
          background: #09182a;
        }

        .user-top {
          display: flex;
          align-items: center;
          gap: 11px;
        }

        .avatar {
          display: grid;
          flex-shrink: 0;
          place-items: center;
          width: 40px;
          height: 40px;
          border: 1px solid #286078;
          border-radius: 12px;
          background: #10334a;
          color: #22d3ee;
          font-size: 17px;
          font-weight: 800;
        }

        .user-identity {
          flex: 1;
          min-width: 0;
        }

        .user-identity h3 {
          overflow-wrap: anywhere;
          margin: 0 0 5px;
          color: #eaf4ff;
          font-size: 13px;
        }

        .user-identity p {
          overflow-wrap: anywhere;
          margin: 0;
          color: #91a8c2;
          font-size: 11px;
        }

        .user-number {
          color: #6e8ba8;
          font-size: 10px;
        }

        .user-meta {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 8px;
          margin-top: 14px;
          padding-top: 12px;
          border-top: 1px solid #263c53;
        }

        .user-meta span {
          color: #6f91aa;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .user-meta strong {
          color: #b8d1e7;
          font-size: 10px;
          font-weight: 600;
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

        .limit-note {
          margin: 14px 0 0;
          color: #91a8c2;
          font-size: 11px;
          line-height: 1.7;
        }

        .privacy-note {
          margin-top: 20px;
          border-color: #285064;
          background: #0b2030;
        }

        .privacy-note > span {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.3px;
        }

        .privacy-note p {
          margin: 9px 0 0;
          color: #a4b8cd;
          font-size: 11px;
          line-height: 1.8;
        }

        @media (max-width: 430px) {
          .hero,
          .search-section,
          .directory,
          .privacy-note {
            padding: 16px;
          }
        }
      `}</style>
    </AdminShell>
  );
          }
