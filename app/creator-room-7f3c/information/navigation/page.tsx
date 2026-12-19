
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AdminShell } from "../../admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

const PAGE_PATH = "/creator-room-7f3c/information/navigation";

async function requireAdmin() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }
}

function getText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeLocation(value: string) {
  return value.toLowerCase().replace(/\s+/g, "-");
}

function validLocation(value: string) {
  return (
    Boolean(value) &&
    value.length <= 100 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
  );
}

function validUrl(value: string) {
  if (!value) return true;

  if (
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !/[\s\\]/.test(value)
  ) {
    return true;
  }

  if (/[\s\\]/.test(value)) return false;

  try {
    const url = new URL(value);

    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      Boolean(url.hostname)
    );
  } catch {
    return false;
  }
}

function validOrder(value: string) {
  const order = Number(value || 0);

  return (
    Number.isInteger(order) &&
    order >= 0 &&
    order <= 100000
  );
}

function refreshNavigation() {
  revalidatePath(PAGE_PATH);
  revalidatePath("/");
}

async function createMenu(formData: FormData) {
  "use server";

  await requireAdmin();

  const name = getText(formData.get("name"));
  const location = normalizeLocation(
    getText(formData.get("location"))
  );

  if (
    !name ||
    name.length > 100 ||
    !validLocation(location)
  ) {
    redirect(`${PAGE_PATH}?error=menu-invalid`);
  }

  try {
    await prisma.navigationMenu.create({
      data: {
        name,
        location,
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=menu-duplicate`);
  }

  refreshNavigation();

  redirect(`${PAGE_PATH}?success=menu-created`);
}

async function updateMenu(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));
  const name = getText(formData.get("name"));
  const location = normalizeLocation(
    getText(formData.get("location"))
  );

  if (
    !id ||
    !name ||
    name.length > 100 ||
    !validLocation(location)
  ) {
    redirect(`${PAGE_PATH}?error=menu-invalid`);
  }

  try {
    await prisma.navigationMenu.update({
      where: { id },
      data: {
        name,
        location,
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=menu-duplicate`);
  }

  refreshNavigation();

  redirect(`${PAGE_PATH}?success=menu-updated`);
}

async function deleteMenu(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));

  if (!id) {
    redirect(`${PAGE_PATH}?error=menu-missing`);
  }

  try {
    await prisma.navigationMenu.delete({
      where: { id },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=menu-delete`);
  }

  refreshNavigation();

  redirect(`${PAGE_PATH}?success=menu-deleted`);
}

async function createNavigationItem(formData: FormData) {
  "use server";

  await requireAdmin();

  const menuId = getText(formData.get("menuId"));
  const label = getText(formData.get("label"));
  const url = getText(formData.get("url"));
  const target = getText(formData.get("target"));
  const orderText = getText(formData.get("displayOrder"));

  const displayOrder = Number(orderText || 0);

  if (
    !menuId ||
    !label ||
    label.length > 100 ||
    url.length > 500 ||
    !validUrl(url) ||
    !validOrder(orderText)
  ) {
    redirect(`${PAGE_PATH}?error=item-invalid`);
  }

  if (
    target &&
    target !== "_self" &&
    target !== "_blank"
  ) {
    redirect(`${PAGE_PATH}?error=item-invalid`);
  }

  const menu = await prisma.navigationMenu.findUnique({
    where: { id: menuId },
    select: { id: true },
  });

  if (!menu) {
    redirect(`${PAGE_PATH}?error=menu-missing`);
  }

  try {
    await prisma.navigationItem.create({
      data: {
        menuId,
        label,
        url: url || null,
        target: target || "_self",
        parentId: null,
        displayOrder,
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=item-save`);
  }

  refreshNavigation();

  redirect(`${PAGE_PATH}?success=item-created`);
}

async function updateNavigationItem(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));
  const menuId = getText(formData.get("menuId"));
  const label = getText(formData.get("label"));
  const url = getText(formData.get("url"));
  const target = getText(formData.get("target"));
  const parentId = getText(formData.get("parentId"));
  const orderText = getText(formData.get("displayOrder"));

  const displayOrder = Number(orderText || 0);

  if (
    !id ||
    !menuId ||
    !label ||
    label.length > 100 ||
    url.length > 500 ||
    !validUrl(url) ||
    !validOrder(orderText) ||
    (target !== "_self" && target !== "_blank")
  ) {
    redirect(`${PAGE_PATH}?error=item-invalid`);
  }

  const item = await prisma.navigationItem.findUnique({
    where: { id },
    select: {
      id: true,
      menuId: true,
      parentId: true,
    },
  });

  if (!item || item.menuId !== menuId) {
    redirect(`${PAGE_PATH}?error=item-missing`);
  }

  if (parentId) {
    if (
      parentId === id ||
      item.parentId
    ) {
      redirect(`${PAGE_PATH}?error=parent-invalid`);
    }

    const parent = await prisma.navigationItem.findFirst({
      where: {
        id: parentId,
        menuId,
        parentId: null,
      },
      select: {
        id: true,
      },
    });

    if (!parent) {
      redirect(`${PAGE_PATH}?error=parent-invalid`);
    }
  }

  try {
    await prisma.navigationItem.update({
      where: { id },
      data: {
        label,
        url: url || null,
        target,
        parentId: parentId || null,
        displayOrder,
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=item-save`);
  }

  refreshNavigation();

  redirect(`${PAGE_PATH}?success=item-updated`);
}

async function deleteNavigationItem(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));

  if (!id) {
    redirect(`${PAGE_PATH}?error=item-missing`);
  }

  try {
    await prisma.navigationItem.delete({
      where: { id },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=item-delete`);
  }

  refreshNavigation();

  redirect(`${PAGE_PATH}?success=item-deleted`);
}

async function toggleMenu(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));

  if (!id) {
    redirect(`${PAGE_PATH}?error=menu-missing`);
  }

  const menu = await prisma.navigationMenu.findUnique({
    where: { id },
    select: {
      isActive: true,
    },
  });

  if (!menu) {
    redirect(`${PAGE_PATH}?error=menu-missing`);
  }

  await prisma.navigationMenu.update({
    where: { id },
    data: {
      isActive: !menu.isActive,
    },
  });

  refreshNavigation();

  redirect(`${PAGE_PATH}?success=visibility`);
}

async function toggleItem(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));

  if (!id) {
    redirect(`${PAGE_PATH}?error=item-missing`);
  }

  const item = await prisma.navigationItem.findUnique({
    where: { id },
    select: {
      isVisible: true,
    },
  });

  if (!item) {
    redirect(`${PAGE_PATH}?error=item-missing`);
  }

  await prisma.navigationItem.update({
    where: { id },
    data: {
      isVisible: !item.isVisible,
    },
  });

  refreshNavigation();

  redirect(`${PAGE_PATH}?success=visibility`);
}

const errors: Record<string, string> = {
  "menu-invalid": "Menu-এর নাম এবং Location সঠিকভাবে দিন।",
  "menu-duplicate": "এই Menu Location আগে থেকেই ব্যবহৃত হচ্ছে।",
  "menu-missing": "নির্বাচিত Menu পাওয়া যায়নি।",
  "menu-delete": "Menu মুছে ফেলা যায়নি।",
  "item-invalid": "Navigation Item-এর তথ্য সঠিক নয়।",
  "item-missing": "Navigation Item পাওয়া যায়নি।",
  "item-save": "Navigation Item সংরক্ষণ করা যায়নি।",
  "item-delete": "Navigation Item মুছে ফেলা যায়নি।",
  "parent-invalid": "নির্বাচিত Parent Item সঠিক নয়।",
};

const successMessages: Record<string, string> = {
  "menu-created": "নতুন Navigation Menu তৈরি হয়েছে।",
  "menu-updated": "Menu-এর তথ্য আপডেট হয়েছে।",
  "menu-deleted": "Menu এবং তার অন্তর্ভুক্ত Items মুছে ফেলা হয়েছে।",
  "item-created": "নতুন Navigation Item যোগ হয়েছে।",
  "item-updated": "Navigation Item আপডেট হয়েছে।",
  "item-deleted": "Navigation Item মুছে ফেলা হয়েছে।",
  visibility: "Visibility Settings আপডেট হয়েছে।",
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

  const [params, menus] = await Promise.all([
    searchParams,

    prisma.navigationMenu.findMany({
      orderBy: {
        createdAt: "desc",
      },
      include: {
        items: {
          where: {
            parentId: null,
          },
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
    }),
  ]);

  const totalItems = menus.reduce(
    (total, menu) =>
      total +
      menu.items.reduce(
        (count, item) =>
          count + 1 + item.children.length,
        0
      ),
    0
  );

  const activeMenus = menus.filter(
    (menu) => menu.isActive
  ).length;

  const visibleItems = menus.reduce(
    (count, menu) =>
      count +
      menu.items.reduce(
        (sum, item) =>
          sum +
          (item.isVisible ? 1 : 0) +
          item.children.filter(
            (child) => child.isVisible
          ).length,
        0
      ),
    0
  );

  return (
    <AdminShell
      activeGroup="information"
      title="Navigation Management"
      description="Create and manage website navigation menus and links."
    >
      <main className="navigation">
        <section className="hero">
          <span className="eyebrow">
            INFORMATION / NAVIGATION
          </span>

          <h1>Navigation Management</h1>

          <p>
            Website-এর Menu, Link এবং Submenu তৈরি,
            সাজানো ও পরিচালনা করুন।
          </p>

          <div className="stats">
            <div>
              <strong>{menus.length}</strong>
              <small>Total Menus</small>
            </div>

            <div>
              <strong>{totalItems}</strong>
              <small>Total Items</small>
            </div>

            <div>
              <strong>{activeMenus}</strong>
              <small>Active Menus</small>
            </div>

            <div>
              <strong>{visibleItems}</strong>
              <small>Visible Items</small>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="notice error" role="alert">
            {errors[params.error] ||
              "একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।"}
          </div>
        )}

        {params.success && (
          <div className="notice success" role="status">
            {successMessages[params.success] ||
              "পরিবর্তন সংরক্ষিত হয়েছে।"}
          </div>
        )}

        <section className="panel">
          <span className="eyebrow">MENU CREATOR</span>

          <h2>Create Navigation Menu</h2>

          <form action={createMenu} className="form-grid">
            <label>
              Menu Name

              <input
                name="name"
                required
                maxLength={100}
                placeholder="Main Navigation"
              />
            </label>

            <label>
              Menu Location

              <input
                name="location"
                required
                maxLength={100}
                pattern="[a-zA-Z0-9-]+"
                placeholder="main-header"
              />

              <small>
                প্রতিটি Menu-এর Location আলাদা হতে হবে।
              </small>
            </label>

            <button
              className="primary-button"
              type="submit"
            >
              Create Menu
            </button>
          </form>
        </section>

        <section className="panel">
          <span className="eyebrow">
            ADD NAVIGATION ITEM
          </span>

          <h2>Add Menu Link</h2>

          {menus.length === 0 ? (
            <div className="empty">
              প্রথমে একটি Navigation Menu তৈরি করুন।
            </div>
          ) : (
            <form
              action={createNavigationItem}
              className="form-grid"
            >
              <label>
                Select Menu

                <select
                  name="menuId"
                  required
                  defaultValue=""
                >
                  <option value="" disabled>
                    Select a Menu
                  </option>

                  {menus.map((menu) => (
                    <option
                      key={menu.id}
                      value={menu.id}
                    >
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
                  placeholder="Home"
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
                Open Link In

                <select
                  name="target"
                  defaultValue="_self"
                >
                  <option value="_self">
                    Same Tab
                  </option>

                  <option value="_blank">
                    New Tab
                  </option>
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

              <p className="form-help">
                প্রথমে Main Menu Item তৈরি করুন।
                এরপর Edit Navigation Item থেকে
                Parent Item নির্বাচন করে Submenu তৈরি
                করতে পারবেন।
              </p>

              <button
                className="primary-button"
                type="submit"
              >
                Add Navigation Item
              </button>
            </form>
          )}
        </section>

        <section className="panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                SAVED NAVIGATION
              </span>

              <h2>Manage Existing Menus</h2>
            </div>

            <span className="total-count">
              {menus.length} Menus
            </span>
          </div>

          {menus.length === 0 ? (
            <div className="empty">
              এখনো কোনো Navigation Menu তৈরি হয়নি।
            </div>
          ) : (
            <div className="menu-list">
              {menus.map((menu) => (
                <article
                  className="menu-card"
                  key={menu.id}
                >
                  <div className="menu-heading">
                    <div>
                      <h3>{menu.name}</h3>

                      <p>
                        Location: {menu.location}
                      </p>
                    </div>

                    <span
                      className={`status ${
                        menu.isActive
                          ? "active"
                          : "inactive"
                      }`}
                    >
                      {menu.isActive
                        ? "Active"
                        : "Inactive"}
                    </span>
                  </div>

                  <div className="menu-actions">
                    <form action={toggleMenu}>
                      <input
                        type="hidden"
                        name="id"
                        value={menu.id}
                      />

                      <button
                        className="secondary-button"
                        type="submit"
                      >
                        {menu.isActive
                          ? "Deactivate Menu"
                          : "Activate Menu"}
                      </button>
                    </form>

                    <details className="edit-details">
                      <summary>Edit Menu</summary>

                      <form
                        action={updateMenu}
                        className="edit-form"
                      >
                        <input
                          type="hidden"
                          name="id"
                          value={menu.id}
                        />

                        <label>
                          Menu Name

                          <input
                            name="name"
                            required
                            maxLength={100}
                            defaultValue={menu.name}
                          />
                        </label>

                        <label>
                          Menu Location

                          <input
                            name="location"
                            required
                            maxLength={100}
                            pattern="[a-zA-Z0-9-]+"
                            defaultValue={menu.location}
                          />
                        </label>

                        <button
                          className="primary-button"
                          type="submit"
                        >
                          Save Menu Changes
                        </button>
                      </form>
                    </details>

                    <details className="danger-details">
                      <summary>Delete Menu</summary>

                      <p>
                        এই Menu মুছলে এর সব Navigation
                        Item এবং Submenu-ও মুছে যাবে।
                      </p>

                      <form action={deleteMenu}>
                        <input
                          type="hidden"
                          name="id"
                          value={menu.id}
                        />

                        <button
                          className="danger-button"
                          type="submit"
                        >
                          Confirm Delete Menu
                        </button>
                      </form>
                    </details>
                  </div>

                  <div className="item-list">
                    {menu.items.length === 0 ? (
                      <p className="empty-text">
                        এই Menu-তে কোনো Item নেই।
                      </p>
                    ) : (
                      menu.items.map((item) => (
                        <div
                          className="item"
                          key={item.id}
                        >
                          <div className="item-info">
                            <strong>{item.label}</strong>

                            <small>
                              {item.url || "No URL assigned"}
                            </small>

                            <small>
                              Display Order: {item.displayOrder}
                            </small>
                          </div>

                          <div className="item-actions">
                            <span
                              className={`visibility ${
                                item.isVisible
                                  ? "shown"
                                  : "hidden"
                              }`}
                            >
                              {item.isVisible
                                ? "Visible"
                                : "Hidden"}
                            </span>

                            <form action={toggleItem}>
                              <input
                                type="hidden"
                                name="id"
                                value={item.id}
                              />

                              <button
                                className="secondary-button"
                                type="submit"
                              >
                                {item.isVisible
                                  ? "Hide"
                                  : "Show"}
                              </button>
                            </form>
                          </div>

                          <details className="edit-details wide">
                            <summary>
                              Edit Navigation Item
                            </summary>

                            <form
                              action={updateNavigationItem}
                              className="edit-form"
                            >
                              <input
                                type="hidden"
                                name="id"
                                value={item.id}
                              />

                              <input
                                type="hidden"
                                name="menuId"
                                value={menu.id}
                              />

                              <label>
                                Link Label

                                <input
                                  name="label"
                                  required
                                  maxLength={100}
                                  defaultValue={item.label}
                                />
                              </label>

                              <label>
                                Link URL

                                <input
                                  name="url"
                                  maxLength={500}
                                  defaultValue={item.url || ""}
                                />
                              </label>

                              <label>
                                Parent Item

                                <select
                                  name="parentId"
                                  defaultValue={item.parentId || ""}
                                >
                                  <option value="">
                                    None — Main Menu Item
                                  </option>

                                  {menu.items
                                    .filter(
                                      (parent) =>
                                        parent.id !== item.id
                                    )
                                    .map((parent) => (
                                      <option
                                        key={parent.id}
                                        value={parent.id}
                                      >
                                        {parent.label}
                                      </option>
                                    ))}
                                </select>
                              </label>

                              <label>
                                Open Link In

                                <select
                                  name="target"
                                  defaultValue={
                                    item.target || "_self"
                                  }
                                >
                                  <option value="_self">
                                    Same Tab
                                  </option>

                                  <option value="_blank">
                                    New Tab
                                  </option>
                                </select>
                              </label>

                              <label>
                                Display Order

                                <input
                                  name="displayOrder"
                                  type="number"
                                  min="0"
                                  max="100000"
                                  defaultValue={item.displayOrder}
                                />
                              </label>

                              <button
                                className="primary-button"
                                type="submit"
                              >
                                Save Item Changes
                              </button>
                            </form>
                          </details>

                          <details className="danger-details wide">
                            <summary>Delete Item</summary>

                            <p>
                              এই Item মুছলে এর অধীনে থাকা
                              Submenu-ও মুছে যাবে।
                            </p>

                            <form action={deleteNavigationItem}>
                              <input
                                type="hidden"
                                name="id"
                                value={item.id}
                              />

                              <button
                                className="danger-button"
                                type="submit"
                              >
                                Confirm Delete Item
                              </button>
                            </form>
                          </details>

                          {item.children.length > 0 && (
                            <div className="children">
                              <strong>
                                Submenu Items ({item.children.length})
                              </strong>

                              {item.children.map((child) => (
                                <div
                                  className="child-card"
                                  key={child.id}
                                >
                                  <div className="item-info">
                                    <strong>{child.label}</strong>

                                    <small>
                                      {child.url || "No URL assigned"}
                                    </small>

                                    <small>
                                      Display Order: {child.displayOrder}
                                    </small>
                                  </div>

                                  <div className="item-actions">
                                    <span
                                      className={`visibility ${
                                        child.isVisible
                                          ? "shown"
                                          : "hidden"
                                      }`}
                                    >
                                      {child.isVisible
                                        ? "Visible"
                                        : "Hidden"}
                                    </span>

                                    <form action={toggleItem}>
                                      <input
                                        type="hidden"
                                        name="id"
                                        value={child.id}
                                      />

                                      <button
                                        className="secondary-button"
                                        type="submit"
                                      >
                                        {child.isVisible
                                          ? "Hide"
                                          : "Show"}
                                      </button>
                                    </form>
                                  </div>

                                  <details className="edit-details wide">
                                    <summary>Edit Submenu</summary>

                                    <form
                                      action={updateNavigationItem}
                                      className="edit-form"
                                    >
                                      <input
                                        type="hidden"
                                        name="id"
                                        value={child.id}
                                      />

                                      <input
                                        type="hidden"
                                        name="menuId"
                                        value={menu.id}
                                      />

                                      <label>
                                        Submenu Label

                                        <input
                                          name="label"
                                          required
                                          maxLength={100}
                                          defaultValue={child.label}
                                        />
                                      </label>

                                      <label>
                                        Submenu URL

                                        <input
                                          name="url"
                                          maxLength={500}
                                          defaultValue={child.url || ""}
                                        />
                                      </label>

                                      <label>
                                        Parent Item

                                        <select
                                          name="parentId"
                                          defaultValue={item.id}
                                        >
                                          <option value={item.id}>
                                            {item.label}
                                          </option>
                                        </select>
                                      </label>

                                      <label>
                                        Open Link In

                                        <select
                                          name="target"
                                          defaultValue={
                                            child.target || "_self"
                                          }
                                        >
                                          <option value="_self">
                                            Same Tab
                                          </option>

                                          <option value="_blank">
                                            New Tab
                                          </option>
                                        </select>
                                      </label>

                                      <label>
                                        Display Order

                                        <input
                                          name="displayOrder"
                                          type="number"
                                          min="0"
                                          max="100000"
                                          defaultValue={child.displayOrder}
                                        />
                                      </label>

                                      <button
                                        className="primary-button"
                                        type="submit"
                                      >
                                        Save Submenu Changes
                                      </button>
                                    </form>
                                  </details>

                                  <details className="danger-details wide">
                                    <summary>Delete Submenu</summary>

                                    <form action={deleteNavigationItem}>
                                      <input
                                        type="hidden"
                                        name="id"
                                        value={child.id}
                                      />

                                      <button
                                        className="danger-button"
                                        type="submit"
                                      >
                                        Confirm Delete Submenu
                                      </button>
                                    </form>
                                  </details>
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
          Navigation Menu এবং Item Database-এ সংরক্ষিত হয়।
          Public Website-এর Header ও Footer-এ
          Database Navigation ব্যবহার করার জন্য
          সংশ্লিষ্ট Frontend Integration প্রয়োজন।
        </p>
      </main>

      <style>{`
        .navigation {
          max-width: 1000px;
          margin: auto;
          padding-bottom: 25px;
          color: #eaf4ff;
        }

        .hero,
        .panel {
          padding: 20px;
          margin-bottom: 18px;
          border: 1px solid #243951;
          border-radius: 17px;
          background: #0d1c30;
        }

        .hero {
          background: linear-gradient(
            125deg,
            #102943,
            #0b182b
          );
        }

        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.4px;
        }

        h1 {
          margin: 9px 0;
          font-size: 25px;
        }

        h2 {
          margin: 9px 0 14px;
          font-size: 19px;
        }

        .hero p {
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.7;
        }

        .stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 9px;
          margin-top: 18px;
        }

        .stats div {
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

        .form-grid,
        .edit-form {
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

        input,
        select {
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

        input:focus,
        select:focus {
          border-color: #22d3ee;
        }

        label small {
          color: #8199b4;
          font-size: 10px;
        }

        .form-help {
          margin: 0;
          color: #91a8c2;
          font-size: 11px;
          line-height: 1.7;
        }

        button {
          min-height: 40px;
          padding: 0 13px;
          border-radius: 9px;
          font: inherit;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .primary-button {
          min-height: 45px;
          border: 0;
          background: linear-gradient(
            110deg,
            #70e8dc,
            #75a8ff
          );
          color: #061526;
        }

        .secondary-button {
          border: 1px solid #35516d;
          background: #132b44;
          color: #b9d6ef;
        }

        .notice {
          padding: 13px;
          margin-bottom: 15px;
          border-radius: 10px;
          font-size: 12px;
          line-height: 1.6;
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

        .section-heading,
        .menu-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .total-count {
          padding: 7px 10px;
          border-radius: 20px;
          background: #123448;
          color: #8be7f4;
          font-size: 10px;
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

        .status,
        .visibility {
          height: fit-content;
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 10px;
          white-space: nowrap;
        }

        .active,
        .shown {
          color: #8af0c9;
          background: #10372f;
        }

        .inactive,
        .hidden {
          color: #f4d58a;
          background: #493b20;
        }

        .menu-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: flex-start;
          gap: 9px;
          margin-top: 13px;
        }

        .menu-actions form {
          margin: 0;
        }

        .edit-details,
        .danger-details {
          border: 1px solid #29445d;
          border-radius: 9px;
          background: #0d2035;
        }

        .edit-details summary,
        .danger-details summary {
          padding: 10px 12px;
          color: #8be7f4;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .edit-form {
          padding: 0 12px 13px;
        }

        .danger-details {
          border-color: #74404c;
          background: #281b29;
        }

        .danger-details summary {
          color: #ffabb8;
        }

        .danger-details p {
          padding: 0 12px;
          color: #c99ba5;
          font-size: 10px;
          line-height: 1.6;
        }

        .danger-details form {
          padding: 0 12px 12px;
          margin: 0;
        }

        .danger-button {
          width: 100%;
          border: 1px solid #8c4554;
          background: #4b1e2a;
          color: #ffb3bd;
        }

        .item-list {
          display: grid;
          gap: 11px;
          margin-top: 15px;
        }

        .item,
        .child-card {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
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
          color: #eaf4ff;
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

        .wide {
          grid-column: 1 / -1;
        }

        .children {
          grid-column: 1 / -1;
          display: grid;
          gap: 9px;
          padding: 12px;
          border-left: 2px solid #22d3ee;
          border-radius: 0 10px 10px 0;
          background: #09182a;
        }

        .children > strong {
          color: #22d3ee;
          font-size: 10px;
        }

        .child-card {
          background: #0d2036;
        }

        .footnote {
          padding: 12px 4px;
          color: #8199b4;
          font-size: 10px;
          line-height: 1.7;
        }

        @media (max-width: 600px) {
          .stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .hero,
          .panel {
            padding: 15px;
          }

          .item,
          .child-card {
            grid-template-columns: minmax(0, 1fr);
          }

          .item-actions {
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
        }
      `}</style>
    </AdminShell>
  );
}
