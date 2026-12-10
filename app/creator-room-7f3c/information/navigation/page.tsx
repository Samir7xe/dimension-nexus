
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";

const COOKIE = "dimension_admin_session";
const PAGE_PATH = "/creator-room-7f3c/information/navigation";

function verifyToken(token: string, secret: string) {
  const [expiry, signature] = token.split(".");
  if (
    !expiry ||
    !signature ||
    !/^\d+$/.test(expiry) ||
    Number(expiry) <= Math.floor(Date.now() / 1000)
  ) return false;

  const expected = createHmac("sha256", secret)
    .update(expiry)
    .digest("hex");

  const received = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  return received.length === expectedBuffer.length &&
    timingSafeEqual(received, expectedBuffer);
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

function validUrl(value: string) {
  if (!value) return true;

  if (value.startsWith("/") && !value.startsWith("//")) {
    return true;
  }

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

async function createMenu(formData: FormData) {
  "use server";

  await requireAdmin();

  const name = getText(formData.get("name"));
  const location = getText(formData.get("location"))
    .toLowerCase()
    .replace(/\s+/g, "-");

  if (
    !name ||
    name.length > 100 ||
    !location ||
    location.length > 100 ||
    !/^[a-z0-9-]+$/.test(location)
  ) {
    redirect(`${PAGE_PATH}?error=menu-invalid`);
  }

  try {
    await prisma.navigationMenu.create({
      data: { name, location },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=menu-duplicate`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=menu`);
}

async function createNavigationItem(formData: FormData) {
  "use server";

  await requireAdmin();

  const menuId = getText(formData.get("menuId"));
  const label = getText(formData.get("label"));
  const url = getText(formData.get("url"));
  const target = getText(formData.get("target"));
  const parentId = getText(formData.get("parentId"));
  const orderText = getText(formData.get("displayOrder"));

  const displayOrder = orderText ? Number(orderText) : 0;

  if (
    !menuId ||
    !label ||
    label.length > 100 ||
    url.length > 500 ||
    !validUrl(url) ||
    !Number.isInteger(displayOrder) ||
    displayOrder < 0 ||
    displayOrder > 100000
  ) {
    redirect(`${PAGE_PATH}?error=item-invalid`);
  }

  if (target && target !== "_self" && target !== "_blank") {
    redirect(`${PAGE_PATH}?error=item-invalid`);
  }

  const menu = await prisma.navigationMenu.findUnique({
    where: { id: menuId },
    select: { id: true },
  });

  if (!menu) {
    redirect(`${PAGE_PATH}?error=menu-missing`);
  }

  if (parentId) {
    const parent = await prisma.navigationItem.findFirst({
      where: { id: parentId, menuId },
      select: { id: true },
    });

    if (!parent) {
      redirect(`${PAGE_PATH}?error=parent-invalid`);
    }
  }

  await prisma.navigationItem.create({
    data: {
      menuId,
      label,
      url: url || null,
      target: target || "_self",
      parentId: parentId || null,
      displayOrder,
    },
  });

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=item`);
}

async function toggleMenu(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));
  const menu = await prisma.navigationMenu.findUnique({
    where: { id },
    select: { isActive: true },
  });

  if (!menu) redirect(`${PAGE_PATH}?error=menu-missing`);

  await prisma.navigationMenu.update({
    where: { id },
    data: { isActive: !menu.isActive },
  });

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=updated`);
}

async function toggleItem(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));
  const item = await prisma.navigationItem.findUnique({
    where: { id },
    select: { isVisible: true },
  });

  if (!item) redirect(`${PAGE_PATH}?error=item-missing`);

  await prisma.navigationItem.update({
    where: { id },
    data: { isVisible: !item.isVisible },
  });

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=updated`);
}

const errors: Record<string, string> = {
  "menu-invalid": "Menu-এর নাম এবং Location সঠিকভাবে দিন।",
  "menu-duplicate": "এই Menu Location আগে থেকেই আছে।",
  "item-invalid": "Navigation Item-এর তথ্য সঠিক নয়।",
  "menu-missing": "নির্বাচিত Menu পাওয়া যায়নি।",
  "parent-invalid": "নির্বাচিত Parent Item সঠিক নয়।",
  "item-missing": "Navigation Item পাওয়া যায়নি।",
};

export default async function NavigationManagement({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;

  const menus = await prisma.navigationMenu.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      items: {
        orderBy: [
          { displayOrder: "asc" },
          { createdAt: "asc" },
        ],
        include: {
          children: {
            orderBy: [
              { displayOrder: "asc" },
              { createdAt: "asc" },
            ],
          },
        },
      },
    },
  });

  const totalItems = menus.reduce(
    (total, menu) => total + menu.items.length,
    0
  );

  const successMessages: Record<string, string> = {
    menu: "নতুন Navigation Menu তৈরি হয়েছে।",
    item: "নতুন Navigation Item যোগ হয়েছে।",
    updated: "Navigation Settings আপডেট হয়েছে।",
  };

  return (
    <AdminShell
      activeGroup="information"
      title="Navigation Management"
      description="Create menus, organize links and manage submenu visibility."
    >
      <main className="navigation">
        <section className="hero">
          <span className="eyebrow">NAVIGATION CONTROL CENTER</span>
          <h2>Website Navigation</h2>
          <p>
            Website-এর বিভিন্ন Navigation Menu, Link এবং
            Submenu এখান থেকে পরিচালনা করুন।
          </p>

          <div className="stats">
            <div>
              <strong>{menus.length}</strong>
              <small>Total Menus</small>
            </div>
            <div>
              <strong>{totalItems}</strong>
              <small>Top-level Items</small>
            </div>
            <div>
              <strong>{menus.filter(m => m.isActive).length}</strong>
              <small>Active Menus</small>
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
            {successMessages[params.success] || "পরিবর্তন সংরক্ষিত হয়েছে।"}
          </div>
        )}

        <section className="panel">
          <span className="eyebrow">01 — MENU CREATOR</span>
          <h2>Create Navigation Menu</h2>

          <form action={createMenu}>
            <label>
              Menu Name
              <input
                name="name"
                required
                maxLength={100}
                placeholder="e.g. Main Navigation"
              />
            </label>

            <label>
              Menu Location / Unique Key
              <input
                name="location"
                required
                maxLength={100}
                pattern="[a-zA-Z0-9-]+"
                placeholder="e.g. main-header"
              />
              <small>এটি প্রতিটি Menu-এর জন্য আলাদা হতে হবে।</small>
            </label>

            <button type="submit">+ Create Menu</button>
          </form>
        </section>

        <section className="panel">
          <span className="eyebrow">02 — NAVIGATION ITEM</span>
          <h2>Add Menu Link</h2>

          {menus.length === 0 ? (
            <div className="empty">
              প্রথমে একটি Navigation Menu তৈরি করুন।
            </div>
          ) : (
            <form action={createNavigationItem}>
              <label>
                Select Menu
                <select name="menuId" required defaultValue="">
                  <option value="" disabled>Select a Menu</option>
                  {menus.map(menu => (
                    <option key={menu.id} value={menu.id}>
                      {menu.name} ({menu.location})
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Link Label
                <input
                  name="label"
                  required
                  maxLength={100}
                  placeholder="e.g. Home"
                />
              </label>

              <label>
                Link URL
                <input
                  name="url"
                  maxLength={500}
                  placeholder="/ or https://example.com"
                />
              </label>

              <label>
                Parent Item (Optional)
                <select name="parentId" defaultValue="">
                  <option value="">None — Main Menu Item</option>
                  {menus.flatMap(menu =>
                    menu.items.map(item => (
                      <option key={item.id} value={item.id}>
                        {menu.name} — {item.label}
                      </option>
                    ))
                  )}
                </select>
                <small>
                  Parent নির্বাচন করলে এটি Submenu হিসেবে যুক্ত হবে।
                </small>
              </label>

              <label>
                Open Link In
                <select name="target" defaultValue="_self">
                  <option value="_self">Same Tab</option>
                  <option value="_blank">New Tab</option>
                </select>
              </label>

              <label>
                Display Order
                <input
                  name="displayOrder"
                  type="number"
                  min="0"
                  max="100000"
                  defaultValue="0"
                />
              </label>

              <button type="submit">+ Add Navigation Item</button>
            </form>
          )}
        </section>

        <section className="panel">
          <span className="eyebrow">03 — SAVED NAVIGATION</span>
          <h2>Existing Menus</h2>

          {menus.length === 0 ? (
            <div className="empty">
              এখনো কোনো Navigation Menu তৈরি হয়নি।
            </div>
          ) : (
            <div className="menu-list">
              {menus.map(menu => (
                <article className="menu-card" key={menu.id}>
                  <div className="menu-heading">
                    <div>
                      <h3>{menu.name}</h3>
                      <p>Location: {menu.location}</p>
                    </div>
                    <span className={`status ${menu.isActive ? "active" : "inactive"}`}>
                      {menu.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <form action={toggleMenu}>
                    <input type="hidden" name="id" value={menu.id} />
                    <button className="small-button" type="submit">
                      {menu.isActive ? "Deactivate Menu" : "Activate Menu"}
                    </button>
                  </form>

                  <div className="item-list">
                    {menu.items.length === 0 ? (
                      <p className="empty-text">এই Menu-তে কোনো Item নেই।</p>
                    ) : (
                      menu.items.map(item => (
                        <div className="item" key={item.id}>
                          <div className="item-info">
                            <strong>{item.label}</strong>
                            <small>{item.url || "No URL assigned"}</small>
                            <small>Order: {item.displayOrder}</small>
                          </div>

                          <div className="item-actions">
                            <span className={`visibility ${item.isVisible ? "shown" : "hidden"}`}>
                              {item.isVisible ? "Visible" : "Hidden"}
                            </span>
                            <form action={toggleItem}>
                              <input type="hidden" name="id" value={item.id} />
                              <button className="small-button" type="submit">
                                {item.isVisible ? "Hide" : "Show"}
                              </button>
                            </form>
                          </div>

                          {item.children.length > 0 && (
                            <div className="children">
                              {item.children.map(child => (
                                <div className="child-item" key={child.id}>
                                  <span>↳ {child.label}</span>
                                  <small>{child.url || "No URL assigned"}</small>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <p className="footnote">
          এই মডিউল Menu ও Navigation Item Database-এ সংরক্ষণ করে।
          Public Website-এর Header, Footer বা অন্য Navigation-এ
          এগুলো কার্যকর করতে Frontend Integration প্রয়োজন।
        </p>
      </main>

      <style jsx>{`
        .navigation {
          max-width: 1000px;
          margin: 0 auto;
          color: #eaf4ff;
        }
        .hero, .panel {
          padding: 20px;
          margin-bottom: 18px;
          border: 1px solid #243951;
          border-radius: 17px;
          background: #0d1c30;
        }
        .hero {
          background: linear-gradient(125deg,#10243e,#0b182b);
        }
        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.4px;
        }
        h2 {
          margin: 9px 0 15px;
          font-size: 19px;
        }
        .hero p {
          color: #91a8c2;
          font-size: 12px;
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
          gap: 13px;
          margin-top: 16px;
        }
        label {
          display: grid;
          gap: 7px;
          color: #b7c8dc;
          font-size: 12px;
        }
        input, textarea, select {
          box-sizing: border-box;
          width: 100%;
          min-height: 43px;
          padding: 12px;
          border: 1px solid #304761;
          border-radius: 10px;
          outline: none;
          background: #081629;
          color: #edf5ff;
          font: inherit;
          font-size: 13px;
        }
        input:focus, select:focus {
          border-color: #22d3ee;
        }
        label small {
          color: #8199b4;
          font-size: 10px;
          line-height: 1.6;
        }
        button {
          min-height: 44px;
          border: 0;
          border-radius: 10px;
          background: linear-gradient(110deg,#70e8dc,#75a8ff);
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
          padding: 17px;
          border: 1px dashed #38516a;
          border-radius: 12px;
          color: #91a8c2;
          font-size: 12px;
          text-align: center;
        }
        .menu-list {
          display: grid;
          gap: 14px;
          margin-top: 15px;
        }
        .menu-card {
          padding: 15px;
          border: 1px solid #29445d;
          border-radius: 13px;
          background: #09182a;
        }
        .menu-heading {
          display: flex;
          justify-content: space-between;
          gap: 10px;
        }
        .menu-heading h3 {
          margin: 0 0 6px;
          font-size: 15px;
        }
        .menu-heading p {
          margin: 0;
          color: #91a8c2;
          font-size: 11px;
          overflow-wrap: anywhere;
        }
        .status, .visibility {
          height: fit-content;
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 10px;
        }
        .active, .shown {
          color: #8af0c9;
          background: #10372f;
        }
        .inactive, .hidden {
          color: #f4d58a;
          background: #493b20;
        }
        .small-button {
          min-height: 32px;
          padding: 0 11px;
          border: 1px solid #35516d;
          border-radius: 8px;
          background: #132b44;
          color: #b9d6ef;
          font-size: 10px;
          font-weight: 700;
        }
        .item-list {
          display: grid;
          gap: 10px;
          margin-top: 15px;
        }
        .item {
          display: grid;
          grid-template-columns: minmax(0,1fr) auto;
          gap: 10px;
          padding: 12px;
          border: 1px solid #29445d;
          border-radius: 10px;
          background: #0d2036;
        }
        .item-info {
          display: grid;
          gap: 5px;
          min-width: 0;
        }
        .item-info strong {
          font-size: 12px;
          overflow-wrap: anywhere;
        }
        .item-info small {
          color: #91a8c2;
          font-size: 10px;
          overflow-wrap: anywhere;
        }
        .item-actions {
          display: grid;
          justify-items: end;
          align-content: start;
          gap: 8px;
        }
        .children {
          grid-column: 1 / -1;
          display: grid;
          gap: 7px;
          padding: 10px;
          border-left: 2px solid #22d3ee;
          background: #09182a;
        }
        .child-item {
          display: grid;
          gap: 4px;
          color: #c7d8e9;
          font-size: 11px;
        }
        .child-item small {
          color: #8199b4;
          overflow-wrap: anywhere;
        }
        .empty-text {
          grid-column: 1 / -1;
          color: #8199b4;
          font-size: 11px;
        }
        .footnote {
          padding: 12px 4px;
          color: #8199b4;
          font-size: 10px;
          line-height: 1.7;
        }
        @media(max-width:430px) {
          .hero, .panel { padding: 16px; }
          .stats { gap: 6px; }
          .stats div { padding: 9px; }
          .item { grid-template-columns: minmax(0,1fr); }
          .item-actions {
            justify-items: start;
            grid-template-columns: auto 1fr;
            align-items: center;
          }
        }
      `}</style>
    </AdminShell>
  );
}
