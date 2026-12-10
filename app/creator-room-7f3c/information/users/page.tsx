
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

const USERS_PATH = "/creator-room-7f3c/information/users";
const PAGE_SIZE = 20;

async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/creator-room-7f3c");
}

function readField(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function validEmail(email: string) {
  return (
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

async function updateUser(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = readField(formData, "id");
  const name = readField(formData, "name");
  const email = readField(formData, "email").toLowerCase();

  if (!id || name.length > 100 || !validEmail(email)) {
    redirect(`${USERS_PATH}?error=invalid`);
  }

  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) redirect(`${USERS_PATH}?error=notfound`);

  const duplicate = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (duplicate && duplicate.id !== id) {
    redirect(`${USERS_PATH}?error=duplicate`);
  }

  try {
    await prisma.user.update({
      where: { id },
      data: {
        name: name || null,
        email,
      },
    });
  } catch {
    redirect(`${USERS_PATH}?error=save`);
  }

  revalidatePath(USERS_PATH);
  redirect(`${USERS_PATH}?success=updated`);
}

async function deleteUser(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = readField(formData, "id");
  const confirmation = readField(formData, "confirmation");

  if (!id || confirmation !== "DELETE") {
    redirect(`${USERS_PATH}?error=confirmation`);
  }

  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) redirect(`${USERS_PATH}?error=notfound`);

  try {
    await prisma.user.delete({
      where: { id },
    });
  } catch {
    redirect(`${USERS_PATH}?error=delete`);
  }

  revalidatePath(USERS_PATH);
  redirect(`${USERS_PATH}?success=deleted`);
}

function cleanQuery(value: string | undefined) {
  return typeof value === "string" ? value.trim().slice(0, 100) : "";
}

function safePage(value: string | undefined) {
  const page = Number(value || "1");
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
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

const errors: Record<string, string> = {
  invalid: "নাম অথবা ইমেইলের তথ্য সঠিক নয়।",
  duplicate: "এই ইমেইল অন্য একটি অ্যাকাউন্টে ব্যবহৃত হচ্ছে।",
  notfound: "ইউজার অ্যাকাউন্টটি পাওয়া যায়নি।",
  confirmation: "অ্যাকাউন্ট মুছতে DELETE লিখে নিশ্চিত করুন।",
  save: "ইউজারের তথ্য সংরক্ষণ করা যায়নি।",
  delete: "অ্যাকাউন্ট মুছে ফেলা যায়নি।",
};

const successes: Record<string, string> = {
  updated: "ইউজারের তথ্য সফলভাবে আপডেট হয়েছে।",
  deleted: "ইউজার অ্যাকাউন্ট মুছে ফেলা হয়েছে।",
};

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    page?: string;
    error?: string;
    success?: string;
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const query = cleanQuery(params.q);
  const requestedPage = safePage(params.page);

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

  const [totalUsers, matchingUsers, recentUsers] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where }),
    prisma.user.count({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        },
      },
    }),
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(matchingUsers / PAGE_SIZE)
  );

  const currentPage = Math.min(requestedPage, totalPages);

  const users = await prisma.user.findMany({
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
    skip: (currentPage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  const startRecord =
    matchingUsers === 0
      ? 0
      : (currentPage - 1) * PAGE_SIZE + 1;

  const endRecord = Math.min(
    currentPage * PAGE_SIZE,
    matchingUsers
  );

  function pageUrl(page: number) {
    const urlParams = new URLSearchParams();

    if (query) urlParams.set("q", query);

    urlParams.set("page", String(page));

    return `${USERS_PATH}?${urlParams.toString()}`;
  }

  return (
    <AdminShell
      activeGroup="information"
      title="User Management"
      description="Manage registered platform accounts and user records."
    >
      <main className="users-page">
        <section className="hero">
          <div className="hero-heading">
            <span className="eyebrow">
              INFORMATION / USER MANAGEMENT
            </span>

            <h1>
              User <span>Management</span>
            </h1>

            <p>
              রেজিস্টার্ড ইউজারদের অ্যাকাউন্ট, যোগাযোগের তথ্য
              এবং প্ল্যাটফর্ম কার্যকলাপ পরিচালনা করুন।
            </p>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-icon">U</span>
              <div>
                <strong>{totalUsers.toLocaleString("en-IN")}</strong>
                <small>Total Users</small>
              </div>
            </div>

            <div className="stat-card">
              <span className="stat-icon">+</span>
              <div>
                <strong>{recentUsers.toLocaleString("en-IN")}</strong>
                <small>New Users · 7 Days</small>
              </div>
            </div>

            <div className="stat-card">
              <span className="stat-icon">⌕</span>
              <div>
                <strong>{matchingUsers.toLocaleString("en-IN")}</strong>
                <small>Matching Accounts</small>
              </div>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="notice error" role="alert">
            {errors[params.error] || "একটি সমস্যা হয়েছে।"}
          </div>
        )}

        {params.success && (
          <div className="notice success" role="status">
            {successes[params.success] || "পরিবর্তন সংরক্ষিত হয়েছে।"}
          </div>
        )}

        <section className="panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">ACCOUNT DIRECTORY</span>
              <h2>Find Users</h2>
              <p>নাম অথবা ইমেইল দিয়ে অ্যাকাউন্ট খুঁজুন।</p>
            </div>
            <span className="section-symbol">⌕</span>
          </div>

          <form method="GET" action={USERS_PATH} className="search-form">
            <input
              type="search"
              name="q"
              defaultValue={query}
              maxLength={100}
              placeholder="Search by name or email..."
              aria-label="Search users"
            />

            <button type="submit" className="search-button">
              Search Users
            </button>

            {query && (
              <a href={USERS_PATH} className="clear-button">
                Clear Search
              </a>
            )}
          </form>
        </section>

        <section className="directory">
          <div className="directory-heading">
            <div>
              <span className="eyebrow">DATABASE RECORDS</span>
              <h2>Registered User Directory</h2>
              <p>অ্যাকাউন্টের তথ্য এবং Management Controls।</p>
            </div>

            <div className="record-count">
              <strong>{matchingUsers.toLocaleString("en-IN")}</strong>
              <small>RECORDS</small>
            </div>
          </div>

          {users.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">U</span>
              <h3>No Users Found</h3>
              <p>
                {query
                  ? "এই নাম অথবা ইমেইলের সঙ্গে কোনো ইউজার পাওয়া যায়নি।"
                  : "এখনো কোনো ইউজার রেজিস্টার করেনি।"}
              </p>
            </div>
          ) : (
            <>
              <div className="result-range">
                Showing {startRecord.toLocaleString("en-IN")}–
                {endRecord.toLocaleString("en-IN")} of{" "}
                {matchingUsers.toLocaleString("en-IN")} accounts
              </div>

              <div className="user-list">
                {users.map((user) => (
                  <article className="user-card" key={user.id}>
                    <div className="user-header">
                      <div className="avatar">
                        {(user.name || user.email || "U")
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <div className="user-identity">
                        <h3>{user.name || "Unnamed User"}</h3>
                        <p>{user.email}</p>
                      </div>

                      <span className="account-status">
                        REGISTERED
                      </span>
                    </div>

                    <div className="activity-grid">
                      <div className="activity-card">
                        <span>DOWNLOAD EVENTS</span>
                        <strong>
                          {user._count.downloadEvents.toLocaleString("en-IN")}
                        </strong>
                      </div>

                      <div className="activity-card">
                        <span>SUPPORT MESSAGES</span>
                        <strong>
                          {user._count.supportMessages.toLocaleString("en-IN")}
                        </strong>
                      </div>
                    </div>

                    <div className="date-grid">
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
                        <input
                          type="hidden"
                          name="id"
                          value={user.id}
                        />

                        <label>
                          Full Name
                          <input
                            name="name"
                            type="text"
                            defaultValue={user.name || ""}
                            maxLength={100}
                            placeholder="User name"
                          />
                        </label>

                        <label>
                          Email Address
                          <input
                            name="email"
                            type="email"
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
                        <strong>
                          সতর্কতা: এই কাজটি ফিরিয়ে নেওয়া যাবে না।
                        </strong>

                        <p>
                          অ্যাকাউন্ট মুছে ফেলার পর Download Events এবং
                          Support Messages-এর User সম্পর্কিত সংযোগ
                          Database-এর নির্ধারিত নিয়ম অনুযায়ী আপডেট হবে।
                        </p>

                        <form action={deleteUser} className="delete-form">
                          <input
                            type="hidden"
                            name="id"
                            value={user.id}
                          />

                          <label>
                            নিশ্চিত করতে DELETE লিখুন
                            <input
                              type="text"
                              name="confirmation"
                              required
                              pattern="DELETE"
                              autoComplete="off"
                              placeholder="Type DELETE"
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

              {totalPages > 1 && (
                <nav className="pagination" aria-label="User pages">
                  <a
                    href={pageUrl(Math.max(1, currentPage - 1))}
                    aria-disabled={currentPage === 1}
                    className={currentPage === 1 ? "disabled" : ""}
                  >
                    Previous
                  </a>

                  <span>
                    Page {currentPage} of {totalPages}
                  </span>

                  <a
                    href={pageUrl(Math.min(totalPages, currentPage + 1))}
                    aria-disabled={currentPage === totalPages}
                    className={currentPage === totalPages ? "disabled" : ""}
                  >
                    Next
                  </a>
                </nav>
              )}
            </>
          )}
        </section>

        <section className="privacy-note">
          <span className="privacy-icon">盾</span>
          <div>
            <strong>Security & Privacy</strong>
            <p>
              পাসওয়ার্ড বা গোপন Authentication তথ্য এখানে দেখানো হয় না।
              শুধু প্রয়োজনীয় User Profile এবং Activity তথ্য পরিচালনা করা হয়।
            </p>
          </div>
        </section>
      </main>

      <style>{`
        .users-page{width:100%;max-width:1050px;margin:auto;color:#edf5ff}
        .hero,.panel,.directory,.privacy-note{border:1px solid #263f58;border-radius:18px;background:#0d1d31}
        .hero{padding:24px;background:radial-gradient(circle at 90% 0%,rgba(38,190,202,.13),transparent 35%),linear-gradient(125deg,#122c46,#0b192c)}
        .eyebrow{color:#68dedb;font-size:9px;font-weight:850;letter-spacing:1.5px}
        .hero h1{margin:10px 0 8px;font-size:clamp(24px,5vw,32px);font-weight:850;letter-spacing:-.7px}
        .hero h1 span{color:#68dedb}
        .hero p,.directory-heading p,.section-heading p{margin:0;color:#94aac1;font-size:12px;line-height:1.8}
        .stats-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:22px}
        .stat-card{display:flex;align-items:center;gap:11px;min-width:0;padding:14px;border:1px solid #2a465e;border-radius:13px;background:#09182a}
        .stat-icon{display:grid;place-items:center;width:39px;height:39px;flex-shrink:0;border:1px solid #286176;border-radius:12px;background:#10344a;color:#76e4df;font-size:17px;font-weight:850}
        .stat-card div{display:grid;gap:4px;min-width:0}
        .stat-card strong{color:#72e2dc;font-size:20px}
        .stat-card small{color:#91a8c0;font-size:9px}
        .notice{margin-top:15px;padding:13px 15px;border-radius:11px;font-size:12px;line-height:1.7}
        .notice.error{border:1px solid #87434c;background:#321c2a;color:#ffbdc5}
        .notice.success{border:1px solid #286b61;background:#102e30;color:#8ce8d7}
        .panel,.directory{margin-top:20px;padding:20px}
        .section-heading,.directory-heading{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:17px}
        .section-heading h2,.directory-heading h2{margin:7px 0 5px;font-size:19px;font-weight:850}
        .section-symbol{display:grid;place-items:center;width:42px;height:42px;border:1px solid #286176;border-radius:12px;background:#10344a;color:#76e4df;font-size:22px}
        .search-form{display:flex;flex-wrap:wrap;gap:9px}
        .search-form input,.edit-form input,.delete-form input{min-width:0;padding:13px;border:1px solid #304a63;border-radius:10px;outline:none;background:#081629;color:#edf5ff;font:inherit;font-size:12px}
        .search-form input{flex:1}
        .search-form input:focus,.edit-form input:focus,.delete-form input:focus{border-color:#61d9dc}
        .search-button,.save-button{min-height:43px;padding:0 17px;border:0;border-radius:10px;background:linear-gradient(110deg,#70e8dc,#75a8ff);color:#061526;font-size:11px;font-weight:850;cursor:pointer}
        .clear-button{display:grid;place-items:center;padding:0 12px;border:1px solid #31536b;border-radius:10px;color:#70dfe0;font-size:11px;font-weight:750;text-decoration:none}
        .record-count{display:grid;justify-items:center;gap:3px;padding:9px 13px;border:1px solid #2b4b62;border-radius:11px;background:#0a1b2d}
        .record-count strong{color:#70dfda;font-size:19px}
        .record-count small{color:#8ca6bd;font-size:8px;font-weight:800;letter-spacing:1px}
        .result-range{margin-bottom:12px;color:#8fa8bf;font-size:10px}
        .user-list{display:grid;gap:13px}
        .user-card{padding:16px;border:1px solid #29445d;border-radius:14px;background:linear-gradient(145deg,#0c2034,#091829)}
        .user-header{display:flex;align-items:center;gap:12px}
        .avatar{display:grid;place-items:center;width:45px;height:45px;flex-shrink:0;border:1px solid #2b7180;border-radius:14px;background:#10364a;color:#7be6df;font-size:18px;font-weight:850}
        .user-identity{flex:1;min-width:0}
        .user-identity h3{margin:0 0 5px;font-size:13px;overflow-wrap:anywhere}
        .user-identity p{margin:0;color:#91a8c0;font-size:11px;overflow-wrap:anywhere}
        .account-status{flex-shrink:0;padding:6px 8px;border:1px solid #285b5e;border-radius:7px;background:#102e35;color:#79ded6;font-size:7px;font-weight:850;letter-spacing:.7px}
        .activity-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}
        .activity-card{display:grid;gap:6px;padding:12px;border:1px solid #29445b;border-radius:10px;background:#0b1e31}
        .activity-card span,.date-grid span{color:#7294ad;font-size:8px;font-weight:850;letter-spacing:.7px}
        .activity-card strong{color:#c3d9eb;font-size:15px}
        .date-grid{display:grid;gap:10px;margin-top:13px;padding:13px 0;border-top:1px solid #263f56}
        .date-grid div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px}
        .date-grid strong{color:#b9cee0;font-size:10px;font-weight:600}
        .edit-panel,.delete-panel{margin-top:10px;overflow:hidden;border:1px solid #29465e;border-radius:10px;background:#0b2033}
        .edit-panel summary,.delete-panel summary{padding:13px;color:#a9e7e5;font-size:11px;font-weight:800;cursor:pointer;list-style:none}
        .edit-panel summary::-webkit-details-marker,.delete-panel summary::-webkit-details-marker{display:none}
        .edit-panel[open] summary,.delete-panel[open] summary{border-bottom:1px solid #29465e}
        .delete-panel summary{color:#ffb8bf}
        .edit-form,.delete-form{display:grid;gap:13px;padding:14px}
        .edit-form label,.delete-form label{display:grid;gap:7px;color:#a9bfd3;font-size:10px;font-weight:750}
        .edit-form input,.delete-form input{width:100%;box-sizing:border-box}
        .delete-warning{padding:14px}
        .delete-warning>strong{color:#ffb8bf;font-size:11px}
        .delete-warning>p{color:#a8bdcf;font-size:10px;line-height:1.8}
        .delete-button{min-height:42px;padding:0 14px;border:1px solid #a34c58;border-radius:9px;background:#542632;color:#ffe2e5;font-size:10px;font-weight:850;cursor:pointer}
        .empty-state{display:grid;justify-items:center;padding:35px 15px;border:1px dashed #38536c;border-radius:13px;text-align:center}
        .empty-icon{display:grid;place-items:center;width:48px;height:48px;border:1px solid #2c6376;border-radius:15px;background:#103247;color:#71dfdc;font-size:20px;font-weight:850}
        .empty-state h3{margin:13px 0 5px;font-size:14px}
        .empty-state p{margin:0;color:#91a8c0;font-size:11px;line-height:1.7}
        .pagination{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:18px;padding-top:15px;border-top:1px solid #294158}
        .pagination a{display:grid;place-items:center;min-height:38px;padding:0 13px;border:1px solid #31556b;border-radius:9px;background:#102a3d;color:#7ce1dd;font-size:10px;font-weight:800;text-decoration:none}
        .pagination a.disabled{opacity:.4;pointer-events:none}
        .pagination span{color:#a2b8cc;font-size:10px}
        .privacy-note{display:flex;align-items:flex-start;gap:12px;margin-top:20px;padding:17px;border-color:#2a5263;background:#0b2030}
        .privacy-icon{display:grid;place-items:center;width:31px;height:31px;flex-shrink:0;border:1px solid #326b78;border-radius:10px;color:#75e0dc;font-size:14px}
        .privacy-note strong{color:#e5f3ff;font-size:11px}
        .privacy-note p{margin:6px 0 0;color:#9bb1c6;font-size:10px;line-height:1.8}
        @media(max-width:600px){
          .hero,.panel,.directory{padding:16px}
          .stats-grid{grid-template-columns:1fr 1fr}
          .stat-card:last-child{grid-column:1/-1}
          .stat-card{padding:11px}
          .stat-card strong{font-size:18px}
          .account-status{font-size:6px}
          .pagination a{padding:0 10px}
        }
        @media(max-width:380px){
          .account-status{display:none}
          .search-button{flex:1}
          .clear-button{min-height:40px}
        }
      `}</style>
    </AdminShell>
  );
}
