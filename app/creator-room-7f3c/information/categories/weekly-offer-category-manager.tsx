import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import SubmitButton from "./submit-button";

const PAGE_PATH = "/creator-room-7f3c/information/categories";

function makeSlug(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

async function createWeeklyOfferCategory(formData: FormData) {
  "use server";

  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }

  const nameValue = formData.get("name");
  const name =
    typeof nameValue === "string" ? nameValue.trim() : "";

  const slug = makeSlug(name);

  if (!name || name.length > 100 || !slug) {
    redirect(`${PAGE_PATH}?weeklyError=invalid`);
  }

  try {
    const lastCategory = await prisma.category.findFirst({
      where: { scope: "WEEKLY_OFFER" },
      orderBy: { displayOrder: "desc" },
      select: { displayOrder: true },
    });

    await prisma.category.create({
      data: {
        name,
        slug,
        scope: "WEEKLY_OFFER",
        displayOrder: (lastCategory?.displayOrder ?? -1) + 1,
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?weeklyError=duplicate`);
  }

  revalidatePath(PAGE_PATH);
  revalidatePath("/creator-room-7f3c/dashboard");

  redirect(`${PAGE_PATH}?weeklySuccess=created`);
}

export default async function WeeklyOfferCategoryManager({
  error,
  success,
}: {
  error?: string;
  success?: string;
}) {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }

  const categories = await prisma.category.findMany({
    where: { scope: "WEEKLY_OFFER" },
    orderBy: [
      { displayOrder: "asc" },
      { createdAt: "desc" },
    ],
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });

  return (
    <section className="weekly-category-panel">
      <div className="weekly-category-heading">
        <span>WEEKLY BEST DEALS</span>
        <h2>Weekly Offer Category</h2>
        <p>
          Weekly Best Deals-এর জন্য আলাদা Category তৈরি করুন।
          এখানে শুধু Category Name দিলেই হবে।
        </p>
      </div>

      {error === "invalid" && (
        <div className="weekly-category-notice error">
          সঠিক Category Name লিখুন।
        </div>
      )}

      {error === "duplicate" && (
        <div className="weekly-category-notice error">
          এই নামে Category তৈরি করা যাচ্ছে না। অন্য নাম ব্যবহার করুন।
        </div>
      )}

      {success === "created" && (
        <div className="weekly-category-notice success">
          Weekly Offer Category তৈরি হয়েছে।
        </div>
      )}

      <form
        action={createWeeklyOfferCategory}
        className="weekly-category-form"
      >
        <label htmlFor="weekly-offer-category-name">
          Category Name
        </label>

        <input
          id="weekly-offer-category-name"
          name="name"
          type="text"
          required
          maxLength={100}
          placeholder="Enter Weekly Offer Category name"
        />

        <SubmitButton pendingText="Adding Category...">
          Add Category
        </SubmitButton>
      </form>

      <div className="weekly-category-list">
        <div className="weekly-category-list-heading">
          <strong>Created Categories</strong>
          <span>{categories.length}</span>
        </div>

        {categories.length === 0 ? (
          <p className="weekly-category-empty">
            এখনো কোনো Weekly Offer Category তৈরি করা হয়নি।
          </p>
        ) : (
          categories.map((category, index) => (
            <div
              className="weekly-category-item"
              key={category.id}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{category.name}</strong>
            </div>
          ))
        )}
      </div>

      <style>{`
        .weekly-category-panel {
          padding: 21px;
          margin-bottom: 18px;
          border: 1px solid var(--border, rgba(128,160,180,.28));
          border-radius: 17px;
          background:
            radial-gradient(
              circle at 95% 0%,
              rgba(255,193,76,.10),
              transparent 38%
            ),
            var(--surface-card);
          color: var(--text);
        }

        .weekly-category-heading > span {
          color: #e5ad43;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.4px;
        }

        .weekly-category-heading h2 {
          margin: 9px 0;
          font-size: 18px;
        }

        .weekly-category-heading p {
          color: var(--muted);
          font-size: 12px;
          line-height: 1.8;
        }

        .weekly-category-form {
          display: grid;
          grid-template-columns: minmax(0,1fr) auto;
          gap: 10px;
          margin-top: 18px;
        }

        .weekly-category-form label {
          grid-column: 1/-1;
          color: var(--text);
          font-size: 11px;
          font-weight: 700;
        }

        .weekly-category-form input {
          box-sizing: border-box;
          width: 100%;
          min-width: 0;
          min-height: 44px;
          padding: 11px;
          border: 1px solid rgba(128,160,180,.38);
          border-radius: 9px;
          outline: none;
          background: var(--surface-strong);
          color: var(--text);
          font: inherit;
          font-size: 12px;
        }

        .weekly-category-form input:focus {
          border-color: #e5ad43;
          box-shadow: 0 0 0 2px rgba(229,173,67,.12);
        }

        .weekly-category-form button {
          min-height: 44px;
          padding: 9px 15px;
          border: 0;
          border-radius: 9px;
          background: linear-gradient(110deg,#f4d078,#e5ad43);
          color: #241a08;
          font-size: 10px;
          font-weight: 850;
          cursor: pointer;
        }

        .weekly-category-notice {
          padding: 11px;
          margin-top: 13px;
          border-radius: 9px;
          font-size: 11px;
          line-height: 1.7;
        }

        .weekly-category-notice.error {
          border: 1px solid #b65d6d;
          background: rgba(182,93,109,.12);
          color: #d97888;
        }

        .weekly-category-notice.success {
          border: 1px solid #329879;
          background: rgba(50,152,121,.12);
          color: #38b88f;
        }

        .weekly-category-list {
          margin-top: 22px;
        }

        .weekly-category-list-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 11px;
          color: var(--text);
          font-size: 12px;
        }

        .weekly-category-list-heading span {
          padding: 5px 9px;
          border: 1px solid rgba(229,173,67,.3);
          border-radius: 20px;
          color: #e5ad43;
          font-size: 10px;
        }

        .weekly-category-item {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 12px;
          margin-top: 8px;
          border: 1px solid rgba(128,160,180,.23);
          border-radius: 10px;
          background: var(--surface-strong);
        }

        .weekly-category-item > span {
          color: #e5ad43;
          font-size: 10px;
          font-weight: 850;
        }

        .weekly-category-item strong {
          min-width: 0;
          color: var(--text);
          font-size: 12px;
          overflow-wrap: anywhere;
        }

        .weekly-category-empty {
          padding: 15px;
          border: 1px dashed rgba(128,160,180,.35);
          border-radius: 10px;
          color: var(--muted);
          font-size: 11px;
          text-align: center;
        }

        @media(max-width:480px) {
          .weekly-category-panel {
            padding: 15px;
          }

          .weekly-category-form {
            grid-template-columns: minmax(0,1fr);
          }
        }
      `}</style>
    </section>
  );
}
