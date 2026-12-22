
"use client";

import { useEffect, useState } from "react";

export type CategoryOrderItem = {
  id: string;
  name: string;
  displayOrder: number;
  subcategories: {
    id: string;
    name: string;
    displayOrder: number;
  }[];
};

type Props = {
  scope: "FASHION" | "APPLICATION_PRODUCT";
  categories: CategoryOrderItem[];
  saveOrderAction: (formData: FormData) => void | Promise<void>;
};

export default function CategoryOrderManager({
  scope,
  categories: initialCategories,
  saveOrderAction,
}: Props) {
  const [categories, setCategories] = useState(initialCategories);
  const [draggedCategory, setDraggedCategory] = useState<string | null>(null);
  const [draggedSubcategory, setDraggedSubcategory] = useState<{
    categoryId: string;
    subcategoryId: string;
  } | null>(null);
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    setCategories(initialCategories);
    setChanged(false);
    setDraggedCategory(null);
    setDraggedSubcategory(null);
  }, [initialCategories, scope]);

  function moveCategory(targetId: string) {
    if (!draggedCategory || draggedCategory === targetId) return;

    const from = categories.findIndex(
      (item) => item.id === draggedCategory
    );
    const to = categories.findIndex((item) => item.id === targetId);

    if (from < 0 || to < 0) return;

    setCategories((current) => {
      const next = [...current];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });

    setDraggedCategory(null);
    setChanged(true);
  }

  function moveSubcategory(categoryId: string, targetId: string) {
    if (
      !draggedSubcategory ||
      draggedSubcategory.categoryId !== categoryId ||
      draggedSubcategory.subcategoryId === targetId
    ) {
      return;
    }

    const category = categories.find(
      (item) => item.id === categoryId
    );

    if (!category) return;

    const from = category.subcategories.findIndex(
      (item) => item.id === draggedSubcategory.subcategoryId
    );
    const to = category.subcategories.findIndex(
      (item) => item.id === targetId
    );

    if (from < 0 || to < 0) return;

    setCategories((current) =>
      current.map((item) => {
        if (item.id !== categoryId) return item;

        const next = [...item.subcategories];
        const [subcategory] = next.splice(from, 1);
        next.splice(to, 0, subcategory);

        return { ...item, subcategories: next };
      })
    );

    setDraggedSubcategory(null);
    setChanged(true);
  }

  function moveCategoryByButton(index: number, direction: -1 | 1) {
    const target = index + direction;

    if (target < 0 || target >= categories.length) return;

    setCategories((current) => {
      if (!current[index] || !current[target]) return current;

      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

    setChanged(true);
  }

  function moveSubcategoryByButton(
    categoryId: string,
    index: number,
    direction: -1 | 1
  ) {
    const category = categories.find(
      (item) => item.id === categoryId
    );

    if (!category) return;

    const target = index + direction;

    if (
      index < 0 ||
      target < 0 ||
      target >= category.subcategories.length
    ) {
      return;
    }

    setCategories((current) =>
      current.map((item) => {
        if (item.id !== categoryId) return item;

        const next = [...item.subcategories];

        if (!next[index] || !next[target]) return item;

        [next[index], next[target]] = [next[target], next[index]];

        return { ...item, subcategories: next };
      })
    );

    setChanged(true);
  }

  const orderPayload = JSON.stringify({
    categoryIds: categories.map((item) => item.id),
    subcategories: categories.map((category) => ({
      categoryId: category.id,
      ids: category.subcategories.map((item) => item.id),
    })),
  });

  return (
    <section className="order-manager">
      <div className="order-heading">
        <div>
          <span className="order-eyebrow">DISPLAY ORDER</span>
          <h3>Arrange Categories</h3>
          <p>
            Drag করে Category ও Subcategory-এর অবস্থান পরিবর্তন করুন।
            মোবাইলে উপরে-নিচের বোতামও ব্যবহার করতে পারবেন।
          </p>
        </div>

        <span className="order-count">
          {categories.length} Categories
        </span>
      </div>

      {categories.length === 0 ? (
        <div className="order-empty">
          এই বিভাগে এখনো কোনো Category নেই।
        </div>
      ) : (
        <div className="order-list">
          {categories.map((category, index) => (
            <article
              key={category.id}
              className={`order-category ${
                draggedCategory === category.id ? "is-dragging" : ""
              }`}
              draggable
              onDragStart={() => setDraggedCategory(category.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => moveCategory(category.id)}
              onDragEnd={() => setDraggedCategory(null)}
            >
              <div className="order-category-row">
                <span className="drag-handle" aria-label="Drag category">
                  ⠿
                </span>

                <div className="order-name">
                  <strong>{category.name}</strong>
                  <small>Category {index + 1}</small>
                </div>

                <div className="order-buttons">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveCategoryByButton(index, -1)}
                    aria-label={`Move ${category.name} up`}
                  >
                    ↑
                  </button>

                  <button
                    type="button"
                    disabled={index === categories.length - 1}
                    onClick={() => moveCategoryByButton(index, 1)}
                    aria-label={`Move ${category.name} down`}
                  >
                    ↓
                  </button>
                </div>
              </div>

              {category.subcategories.length > 0 && (
                <div className="order-subcategories">
                  <div className="sub-heading">
                    Subcategories
                    <span>{category.subcategories.length}</span>
                  </div>

                  {category.subcategories.map((subcategory, subIndex) => (
                    <div
                      key={subcategory.id}
                      className={`order-subcategory ${
                        draggedSubcategory?.subcategoryId === subcategory.id
                          ? "is-dragging"
                          : ""
                      }`}
                      draggable
                      onDragStart={() =>
                        setDraggedSubcategory({
                          categoryId: category.id,
                          subcategoryId: subcategory.id,
                        })
                      }
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={() =>
                        moveSubcategory(category.id, subcategory.id)
                      }
                      onDragEnd={() => setDraggedSubcategory(null)}
                    >
                      <span className="sub-drag-handle">⠿</span>

                      <span className="sub-name">
                        {subcategory.name}
                      </span>

                      <div className="order-buttons">
                        <button
                          type="button"
                          disabled={subIndex === 0}
                          onClick={() =>
                            moveSubcategoryByButton(
                              category.id,
                              subIndex,
                              -1
                            )
                          }
                          aria-label={`Move ${subcategory.name} up`}
                        >
                          ↑
                        </button>

                        <button
                          type="button"
                          disabled={
                            subIndex === category.subcategories.length - 1
                          }
                          onClick={() =>
                            moveSubcategoryByButton(
                              category.id,
                              subIndex,
                              1
                            )
                          }
                          aria-label={`Move ${subcategory.name} down`}
                        >
                          ↓
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <form action={saveOrderAction} className="order-save-form">
        <input type="hidden" name="scope" value={scope} />
        <input type="hidden" name="orderPayload" value={orderPayload} />

        <button
          type="submit"
          className="save-order-button"
          disabled={!changed}
        >
          {changed ? "Save Display Order" : "Order Saved"}
        </button>

        <span className="order-hint">
          {changed
            ? "পরিবর্তনগুলো সংরক্ষণ করতে Save চাপুন।"
            : "বর্তমান সাজানোর ক্রম সংরক্ষিত আছে।"}
        </span>
      </form>

      <style jsx>{`
        .order-manager {
          padding: 18px;
          border: 1px solid var(--border, rgba(128,160,180,.25));
          border-radius: 15px;
          background: var(--surface-card);
          color: var(--text);
        }

        .order-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 16px;
        }

        .order-eyebrow {
          color: var(--cyan);
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.2px;
        }

        .order-heading h3 {
          margin: 7px 0;
          font-size: 17px;
        }

        .order-heading p {
          margin: 0;
          color: var(--muted);
          font-size: 11px;
          line-height: 1.7;
        }

        .order-count {
          flex-shrink: 0;
          padding: 7px 9px;
          border: 1px solid var(--border);
          border-radius: 20px;
          color: var(--cyan);
          font-size: 9px;
        }

        .order-list {
          display: grid;
          gap: 10px;
        }

        .order-category {
          min-width: 0;
          padding: 12px;
          border: 1px solid var(--border, rgba(128,160,180,.25));
          border-radius: 11px;
          background: var(--surface-strong);
          cursor: grab;
        }

        .order-category.is-dragging,
        .order-subcategory.is-dragging {
          opacity: .45;
          border-color: var(--cyan);
        }

        .order-category-row,
        .order-subcategory {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }

        .drag-handle,
        .sub-drag-handle {
          color: var(--cyan);
          font-size: 23px;
          line-height: 1;
          cursor: grab;
          user-select: none;
        }

        .order-name {
          flex: 1;
          min-width: 0;
          display: grid;
          gap: 4px;
        }

        .order-name strong {
          font-size: 12px;
          overflow-wrap: anywhere;
        }

        .order-name small {
          color: var(--muted);
          font-size: 9px;
        }

        .order-buttons {
          display: flex;
          gap: 5px;
          flex-shrink: 0;
        }

        .order-buttons button {
          width: 32px;
          height: 32px;
          border: 1px solid var(--border, rgba(128,160,180,.3));
          border-radius: 8px;
          background: var(--surface);
          color: var(--text);
          font-size: 16px;
          cursor: pointer;
        }

        .order-buttons button:disabled {
          opacity: .3;
          cursor: not-allowed;
        }

        .order-subcategories {
          display: grid;
          gap: 7px;
          margin: 12px 0 0 28px;
          padding: 11px;
          border-left: 2px solid var(--cyan);
          border-radius: 0 9px 9px 0;
          background: var(--surface);
        }

        .sub-heading {
          display: flex;
          justify-content: space-between;
          color: var(--muted);
          font-size: 9px;
          font-weight: 800;
          margin-bottom: 3px;
        }

        .sub-heading span {
          color: var(--cyan);
        }

        .order-subcategory {
          padding: 7px 8px;
          border: 1px solid var(--border, rgba(128,160,180,.2));
          border-radius: 8px;
          background: var(--surface-strong);
          cursor: grab;
        }

        .sub-drag-handle {
          font-size: 18px;
        }

        .sub-name {
          flex: 1;
          min-width: 0;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .order-save-form {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 17px;
        }

        .save-order-button {
          min-height: 42px;
          padding: 10px 15px;
          border: 0;
          border-radius: 9px;
          background: linear-gradient(110deg,#70e8dc,#75a8ff);
          color: #061526;
          font-size: 10px;
          font-weight: 850;
          cursor: pointer;
        }

        .save-order-button:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .order-hint {
          color: var(--muted);
          font-size: 10px;
          line-height: 1.6;
        }

        .order-empty {
          padding: 17px;
          border: 1px dashed var(--border);
          border-radius: 10px;
          color: var(--muted);
          font-size: 11px;
          text-align: center;
        }

        @media(max-width:480px) {
          .order-manager {
            padding: 13px;
          }

          .order-heading {
            flex-direction: column;
          }

          .order-subcategories {
            margin-left: 12px;
          }
        }
      `}</style>
    </section>
  );
}
