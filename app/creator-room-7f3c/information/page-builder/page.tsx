
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";

const COOKIE = "dimension_admin_session";
const PAGE_PATH = "/creator-room-7f3c/information/page-builder";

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

function getText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function validSlug(value: string) {
  return (
    value.length > 0 &&
    value.length <= 140 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
  );
}

async function createPage(formData: FormData) {
  "use server";

  await requireAdmin();

  const title = getText(formData.get("title"));
  const slug = getText(formData.get("slug")).toLowerCase();
  const excerpt = getText(formData.get("excerpt"));
  const content = getText(formData.get("content"));
  const status = getText(formData.get("status"));

  if (
    !title ||
    title.length > 160 ||
    !validSlug(slug) ||
    !content ||
    content.length > 50000 ||
    (status !== "draft" && status !== "published")
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (excerpt.length > 1000) {
    redirect(`${PAGE_PATH}?error=excerpt`);
  }

  try {
    await prisma.contentPage.create({
      data: {
        title,
        slug,
        excerpt: excerpt || null,
        content,
        status,
        publishedAt: status === "published" ? new Date() : null,
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=duplicate`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=created`);
}

const errors: Record<string, string> = {
  invalid: "সব তথ্য সঠিকভাবে পূরণ করুন।",
  excerpt: "Excerpt সর্বোচ্চ ১০০০ অক্ষরের হতে পারবে।",
  duplicate: "এই URL Slug আগে থেকেই ব্যবহৃত হয়েছে।",
};

export default async function PageBuilder({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requireAdmin();

  const params = await searchParams;

  const pages = await prisma.contentPage.findMany({
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      updatedAt: true,
      publishedAt: true,
    },
  });

  return (
    <AdminShell
      activeGroup="information"
      title="Page Builder"
      description="Create and organize custom website content pages."
    >
      <main className="builder">
        <section className="intro">
          <span className="eyebrow">CONTENT PAGE STUDIO</span>
          <h2>Build a New Page</h2>
          <p>
            Create custom pages for your website. Save unfinished
            work as Draft or publish it when ready.
          </p>

          <div className="stats">
            <div>
              <strong>{pages.length}</strong>
              <small>Total Pages</small>
            </div>
            <div>
              <strong>
                {pages.filter((p) => p.status === "published").length}
              </strong>
              <small>Published</small>
            </div>
            <div>
              <strong>
                {pages.filter((p) => p.status === "draft").length}
              </strong>
              <small>Drafts</small>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="notice error" role="alert">
            {errors[params.error] || "পেজ তৈরি করা যায়নি।"}
          </div>
        )}

        {params.success && (
          <div className="notice success" role="status">
            নতুন পেজ তৈরি হয়েছে।
          </div>
        )}

        <section className="panel">
          <span className="eyebrow">PAGE EDITOR</span>
          <h2>Create Content Page</h2>

          <form action={createPage}>
            <label>
              Page Title
              <input
                name="title"
                required
                maxLength={160}
                placeholder="e.g. About Us"
              />
            </label>

            <label>
              URL Slug
              <input
                name="slug"
                required
                maxLength={140}
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                placeholder="e.g. about-us"
              />
              <small>
                Only lowercase letters, numbers and hyphens.
              </small>
            </label>

            <label>
              Short Excerpt
              <textarea
                name="excerpt"
                rows={2}
                maxLength={1000}
                placeholder="A short introduction to this page..."
              />
            </label>

            <label>
              Page Content
              <textarea
                name="content"
                rows={10}
                required
                maxLength={50000}
                placeholder="Write your page content here..."
              />
              <small>
                এই সংস্করণে Content plain text হিসেবে সংরক্ষিত হবে।
                HTML বা Script execute করা হবে না।
              </small>
            </label>

            <label>
              Publishing Status
              <select name="status" defaultValue="draft">
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </label>

            <button type="submit">+ Create Page</button>
          </form>
        </section>

        <section className="panel">
          <span className="eyebrow">SAVED CONTENT</span>
          <h2>Existing Pages</h2>

          {pages.length === 0 ? (
            <div className="empty">
              এখনো কোনো Content Page তৈরি হয়নি।
            </div>
          ) : (
            <div className="page-list">
              {pages.map((page) => (
                <article className="page-card" key={page.id}>
                  <div className="page-top">
                    <div>
                      <h3>{page.title}</h3>
                      <p>/{page.slug}</p>
                    </div>

                    <span className={`status ${page.status}`}>
                      {page.status}
                    </span>
                  </div>

                  <small>
                    Updated: {page.updatedAt.toLocaleDateString("en-IN")}
                  </small>

                  {page.publishedAt && (
                    <small>
                      Published:{" "}
                      {page.publishedAt.toLocaleDateString("en-IN")}
                    </small>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <style jsx>{`
        .builder {
          max-width: 1000px;
          margin: 0 auto;
          color: #eaf4ff;
        }
        .intro,
        .panel {
          padding: 20px;
          margin-bottom: 20px;
          border: 1px solid #243951;
          border-radius: 17px;
          background: #0d1c30;
        }
        .intro {
          background: linear-gradient(125deg, #10243e, #0b182b);
        }
        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }
        h2 {
          margin: 9px 0 15px;
          font-size: 20px;
        }
        .intro p {
          color: #91a8c2;
          font-size: 13px;
          line-height: 1.7;
        }
        .stats {
          display: flex;
          gap: 9px;
          margin-top: 18px;
        }
        .stats div {
          flex: 1;
          display: grid;
          gap: 5px;
          padding: 12px;
          border: 1px solid #29445d;
          border-radius: 11px;
          background: #09182a;
        }
        .stats strong {
          color: #22d3ee;
          font-size: 21px;
        }
        .stats small {
          color: #91a8c2;
          font-size: 10px;
        }
        form {
          display: grid;
          gap: 14px;
          margin-top: 18px;
        }
        label {
          display: grid;
          gap: 7px;
          color: #b7c8dc;
          font-size: 12px;
        }
        input,
        textarea,
        select {
          box-sizing: border-box;
          width: 100%;
          padding: 13px;
          border: 1px solid #304761;
          border-radius: 10px;
          outline: none;
          background: #081629;
          color: #edf5ff;
          font: inherit;
          font-size: 13px;
        }
        input:focus,
        textarea:focus,
        select:focus {
          border-color: #22d3ee;
        }
        textarea {
          resize: vertical;
          line-height: 1.6;
        }
        label small {
          color: #8199b4;
          font-size: 10px;
          line-height: 1.6;
        }
        button {
          min-height: 46px;
          border: 0;
          border-radius: 11px;
          background: linear-gradient(110deg, #70e8dc, #75a8ff);
          color: #061526;
          font-weight: 800;
          cursor: pointer;
        }
        .notice {
          padding: 13px;
          margin-bottom: 15px;
          border-radius: 10px;
          font-size: 12px;
        }
        .error {
          color: #ffb3bd;
          background: #4b1e2a;
          border: 1px solid #8c4554;
        }
        .success {
          color: #8af0c9;
          background: #10372f;
          border: 1px solid #286b5b;
        }
        .empty {
          padding: 18px;
          border: 1px dashed #38516a;
          border-radius: 12px;
          color: #91a8c2;
          font-size: 13px;
          text-align: center;
        }
        .page-list {
          display: grid;
          gap: 12px;
          margin-top: 15px;
        }
        .page-card {
          padding: 15px;
          border: 1px solid #29445d;
          border-radius: 12px;
          background: #09182a;
        }
        .page-top {
          display: flex;
          justify-content: space-between;
          gap: 10px;
        }
        .page-card h3 {
          margin: 0 0 5px;
          font-size: 14px;
        }
        .page-card p {
          margin: 0 0 10px;
          color: #91a8c2;
          font-size: 11px;
        }
        .page-card > small {
          display: block;
          margin-top: 6px;
          color: #8199b4;
          font-size: 10px;
        }
        .status {
          height: fit-content;
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 10px;
          text-transform: uppercase;
        }
        .status.draft {
          color: #f4d58a;
          background: #493b20;
        }
        .status.published {
          color: #8af0c9;
          background: #10372f;
        }
        @media (max-width: 430px) {
          .intro,
          .panel {
            padding: 16px;
          }
          .stats {
            gap: 6px;
          }
          .stats div {
            padding: 9px;
          }
        }
      `}</style>
    </AdminShell>
  );
}
