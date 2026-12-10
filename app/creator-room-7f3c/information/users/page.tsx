
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

const USERS_PATH = "/creator-room-7f3c/information/users";

async function requireAdmin() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }
}

function readField(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function updateUser(formData: FormData) {
  await requireAdmin();

  const id = readField(formData, "id");
  const name = readField(formData, "name");
  const email = readField(formData, "email").toLowerCase();

  if (!id || !email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    redirect(`${USERS_PATH}?error=invalid`);
  }

  if (name.length > 100) {
    redirect(`${USERS_PATH}?error=invalid`);
  }

  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    redirect(`${USERS_PATH}?error=notfound`);
  }

  const duplicate = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (duplicate && duplicate.id !== id) {
    redirect(`${USERS_PATH}?error=duplicate`);
  }

  await prisma.user.update({
    where: { id },
    data: {
      name: name || null,
      email,
    },
  });

  revalidatePath(USERS_PATH);
  redirect(`${USERS_PATH}?success=updated`);
}

export async function deleteUser(formData: FormData) {
  await requireAdmin();

  const id = readField(formData, "id");
  const confirmation = readField(formData, "confirmation");

  if (!id || confirmation !== "DELETE") {
    redirect(`${USERS_PATH}?error=confirmation`);
  }

  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!user) {
    redirect(`${USERS_PATH}?error=notfound`);
  }

  await prisma.user.delete({
    where: { id },
  });

  revalidatePath(USERS_PATH);
  redirect(`${USERS_PATH}?success=deleted`);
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
  searchParams: Promise<{
    q?: string;
    error?: string;
    success?: string;
  }>;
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

  const [totalUsers, users, matchingUsers, recentUsers] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              downloadEvents: true,
              supportMessages: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 100,
      }),
      prisma.user.count({ where }),
      prisma.user.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      }),
    ]);

  const errorMessages: Record<string, string> = {
    invalid: "নাম বা ইমেইল সঠিকভাবে পূরণ করুন।",
    duplicate: "এই ইমেইল দিয়ে অন্য একটি অ্যাকাউন্ট রয়েছে।",
    notfound: "অ্যাকাউন্টটি পাওয়া যায়নি।",
    confirmation: "অ্যাকাউন্ট মুছে ফেলার নিশ্চিতকরণ সঠিক নয়।",
  };

  const successMessages: Record<string, string> = {
    updated: "ইউজারের তথ্য সফলভাবে আপডেট হয়েছে।",
    deleted: "ইউজার অ্যাকাউন্ট মুছে ফেলা হয়েছে।",
  };

  return (
    <AdminShell
      activeGroup="information"
      title="User Management"
      description="Manage registered platform accounts and user records."
    >
      <main className="users-page">
        <section className="hero">
          <span className="eyebrow">USER ADMINISTRATION</span>
          <h2>Registered Users</h2>
          <p>
            রেজিস্টার্ড ইউজারদের অ্যাকাউন্ট তথ্য দেখুন,
            সম্পাদনা করুন এবং প্রয়োজন হলে অ্যাকাউন্ট মুছে ফেলুন।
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
            <div className="stat">
              <strong>{matchingUsers.toLocaleString("en-IN")}</strong>
              <span>Matching Accounts</span>
            </div>
          </div>
        </section>

        {params.error && errorMessages[params.error] && (
          <div className="notice error" role="alert">
            {errorMessages[params.error]}
          </div>
        )}

        {params.success && successMessages[params.success] && (
          <div className="notice success" role="status">
            {successMessages[params.success]}
          </div>
        )}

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
            <button type="submit">Search Users</button>
            {query && (
              <a href={USERS_PATH} className="clear-link">
                Clear Search
              </a>
            )}
          </form>
        </section>

        <section className="directory">
          <div className="section-title">
            <span className="eyebrow">DATABASE RECORDS</span>
            <h2>User Directory</h2>
            <p>প্রতিটি অ্যাকাউন্টের বিস্তারিত ও ম্যানেজমেন্ট কন্ট্রোল।</p>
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

                  <div className="user-stats">
                    <div>
                      <span>DOWNLOAD EVENTS</span>
                      <strong>
                        {user._count.downloadEvents.toLocaleString("en-IN")}
                      </strong>
                    </div>
                    <div>
                      <span>SUPPORT MESSAGES</span>
                      <strong>
                        {user._count.supportMessages.toLocaleString("en-IN")}
                      </strong>
                    </div>
                  </div>

                  <div className="user-meta">
                    <div>
                      <span>ACCOUNT CREATED</span>
                      <strong>{formatDate(user.createdAt)}</strong>
                    </div>
                    <div>
                      <span>LAST UPDATED</span>
                      <strong>{formatDate(user.updatedAt)}</strong>
                    </div>
                  </div>

                  <details className="edit-panel">
                    <summary>Edit User Profile</summary>

                    <form action={updateUser} className="edit-form">
                      <input type="hidden" name="id" value={user.id} />

                      <label>
                        Full Name
                        <input
                          type="text"
                          name="name"
                          defaultValue={user.name || ""}
                          maxLength={100}
                          placeholder="User name"
                        />
                      </label>

                      <label>
                        Email Address
                        <input
                          type="email"
                          name="email"
                          defaultValue={user.email}
                          maxLength={254}
                          required
                        />
                      </label>

                      <button type="submit" className="save-button">
                        Save User Changes
                      </button>
                    </form>
                  </details>

                  <details className="delete-panel">
                    <summary>Delete User Account</summary>

                    <div className="delete-warning">
                      <strong>সতর্কতা: এই কাজটি ফিরিয়ে নেওয়া যাবে না।</strong>
                      <p>
                        অ্যাকাউন্টটি মুছে যাবে। তবে সংশ্লিষ্ট Download
                        Analytics ও Support Message রেকর্ড সংরক্ষিত থাকবে।
                      </p>

                      <form action={deleteUser} className="delete-form">
                        <input type="hidden" name="id" value={user.id} />
                        <label>
                          নিশ্চিত করতে DELETE লিখুন
                          <input
                            type="text"
                            name="confirmation"
                            required
                            pattern="DELETE"
                            autoComplete="off"
                            placeholder="DELETE"
                          />
                        </label>
                        <button type="submit" className="delete-button">
                          Permanently Delete Account
                        </button>
                      </form>
                    </div>
                  </details>
                </article>
              ))}
            </div>
          )}

          {matchingUsers > 100 && (
            <p className="limit-note">
              একবারে সর্বোচ্চ ১০০টি রেকর্ড দেখানো হচ্ছে।
              নির্দিষ্ট ইউজার খুঁজতে Search ব্যবহার করুন।
            </p>
          )}
        </section>

        <section className="privacy-note">
          <span>SECURITY & PRIVACY</span>
          <p>
            পাসওয়ার্ড বা গোপন Authentication তথ্য এই প্যানেলে দেখানো
            হয় না। অ্যাকাউন্ট মুছে ফেললে Download Event ও Support
            Message-এর সঙ্গে ইউজারের সম্পর্ক বিচ্ছিন্ন হবে, কিন্তু
            ঐতিহাসিক রেকর্ড সংরক্ষিত থাকবে।
          </p>
        </section>
      </main>

      <style>{`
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
          grid-template-columns: repeat(3, 1fr);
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

        .search-form input:focus,
        .edit-form input:focus,
        .delete-form input:focus {
          border-color: #22d3ee;
        }

        .search-form button,
        .save-button {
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

        .clear-link {
          display: flex;
          align-items: center;
          padding: 0 10px;
          color: #22d3ee;
          font-size: 12px;
          text-decoration: none;
        }

        .notice {
          margin-top: 16px;
          padding: 13px 15px;
          border-radius: 11px;
          font-size: 12px;
          line-height: 1.6;
        }

        .notice.error {
          border: 1px solid #87434c;
          background: #321c2a;
          color: #ffb9c2;
        }

        .notice.success {
          border: 1px solid #286b61;
          background: #102e30;
          color: #8ce8d7;
        }

        .user-list {
          display: grid;
          gap: 13px;
        }

        .user-card {
          padding: 16px;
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
          width: 42px;
          height: 42px;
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

        .user-stats {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-top: 15px;
        }

        .user-stats > div {
          display: grid;
          gap: 5px;
          padding: 11px;
          border: 1px solid #243b53;
          border-radius: 10px;
          background: #0c2033;
        }

        .user-stats span,
        .user-meta span {
          color: #6f91aa;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .8px;
        }

        .user-stats strong {
          color: #b8d1e7;
          font-size: 14px;
        }

        .user-meta {
          display: grid;
          gap: 10px;
          margin-top: 13px;
          padding: 12px 0;
          border-top: 1px solid #263c53;
        }

        .user-meta > div {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 8px;
        }

        .user-meta strong {
          color: #b8d1e7;
          font-size: 10px;
          font-weight: 600;
        }

        .edit-panel,
        .delete-panel {
          margin-top: 10px;
          border: 1px solid #29445d;
          border-radius: 10px;
          background: #0c2033;
          overflow: hidden;
        }

        .edit-panel summary,
        .delete-panel summary {
          padding: 13px;
          color: #8ce8ed;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }

        .edit-panel[open] summary,
        .delete-panel[open] summary {
          border-bottom: 1px solid #29445d;
        }

        .edit-form,
        .delete-form {
          display: grid;
          gap: 13px;
          padding: 14px;
        }

        .edit-form label,
        .delete-form label {
          display: grid;
          gap: 7px;
          color: #a9bfd3;
          font-size: 11px;
          font-weight: 700;
        }

        .edit-form input,
        .delete-form input {
          width: 100%;
          min-width: 0;
          padding: 12px;
          border: 1px solid #304761;
          border-radius: 9px;
          outline: none;
          background: #081629;
          color: #edf5ff;
          font: inherit;
          font-size: 12px;
        }

        .save-button {
          min-height: 42px;
        }

        .delete-warning {
          padding: 14px;
        }

        .delete-warning > strong {
          color: #ffb6bd;
          font-size: 12px;
        }

        .delete-warning > p {
          color: #a9bfd3;
          font-size: 11px;
          line-height: 1.7;
        }

        .delete-button {
          min-height: 42px;
          padding: 0 14px;
          border: 1px solid #a34c58;
          border-radius: 9px;
          background: #542632;
          color: #ffe2e5;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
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

        @media (max-width: 560px) {
          .stats {
            grid-template-columns: 1fr 1fr;
          }

          .stat:last-child {
            grid-column: 1 / -1;
          }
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
