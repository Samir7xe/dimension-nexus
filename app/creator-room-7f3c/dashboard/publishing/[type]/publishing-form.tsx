
"use client";

import Link from "next/link";
import ProductManager from "@/app/creator-room-7f3c/product-manager";

type PublishingProductType =
  | "FASHION"
  | "ANDROID_APK"
  | "WEBSITE"
  | "PLAY_STORE_APP"
  | "ONLINE_TOOL"
  | "DIGITAL_PRODUCT";

type ProductManagerDepartment =
  | "FASHION"
  | "ANDROID_APK"
  | "WEBSITE"
  | "PLAY_STORE_APP"
  | "OTHER_TOOLS"
  | "DIGITAL_PRODUCTS";

type PublishingFormProps = {
  title: string;
  productType: PublishingProductType;
  description: string;
};

const DEPARTMENT_BY_TYPE: Record<
  PublishingProductType,
  ProductManagerDepartment
> = {
  FASHION: "FASHION",
  ANDROID_APK: "ANDROID_APK",
  WEBSITE: "WEBSITE",
  PLAY_STORE_APP: "PLAY_STORE_APP",
  ONLINE_TOOL: "OTHER_TOOLS",
  DIGITAL_PRODUCT: "DIGITAL_PRODUCTS",
};

export default function PublishingForm({
  title,
  productType,
  description,
}: PublishingFormProps) {
  const department = DEPARTMENT_BY_TYPE[productType];

  return (
    <main className="publishing-page">
      <header className="publishing-heading">
        <div className="publishing-heading-copy">
          <span className="publishing-eyebrow">
            DIMENSION NEXUS / ADMIN / PUBLISHING
          </span>

          <h1>{title}</h1>

          <p>{description}</p>
        </div>

        <Link
          href="/creator-room-7f3c/dashboard"
          className="publishing-back"
          aria-label="Back to Admin Home"
        >
          <span aria-hidden="true">←</span>
          <span>Home</span>
        </Link>
      </header>

      <section className="publishing-form-container">
        <div className="publishing-form-intro">
          <span className="publishing-form-indicator">
            PUBLISHING WORKSPACE
          </span>

          <h2>Create {title}</h2>

          <p>
            প্রয়োজনীয় তথ্য পূরণ করে Product-টি Draft হিসেবে সংরক্ষণ
            অথবা Publish করুন। সংরক্ষিত Product পরিচালনার জন্য Home
            পেজের Product List ব্যবহার করুন।
          </p>
        </div>

        <ProductManager department={department} />
      </section>

      <style jsx>{`
        .publishing-page {
          width: 100%;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 22px;
          color: #eaf4ff;
        }

        .publishing-heading {
          width: 100%;
          min-width: 0;
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 18px;
          padding: 8px 2px 20px;
          border-bottom: 2px solid rgba(72, 181, 226, 0.3);
        }

        .publishing-heading-copy {
          min-width: 0;
        }

        .publishing-eyebrow,
        .publishing-form-indicator {
          display: inline-block;
          color: #38d8ec;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .publishing-heading h1 {
          margin: 9px 0 6px;
          color: #f2f8ff;
          font-size: clamp(24px, 4vw, 34px);
          line-height: 1.2;
          font-weight: 850;
          overflow-wrap: anywhere;
        }

        .publishing-heading p {
          margin: 0;
          color: #9bb2c9;
          font-size: 13px;
          line-height: 1.7;
        }

        .publishing-back {
          flex: 0 0 auto;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          min-height: 40px;
          padding: 0 13px;
          border: 1px solid rgba(87, 176, 220, 0.3);
          border-radius: 10px;
          color: #c8eaff;
          background: rgba(25, 67, 99, 0.3);
          text-decoration: none;
          font-size: 12px;
          font-weight: 700;
          transition:
            background 0.2s ease,
            border-color 0.2s ease,
            transform 0.2s ease;
        }

        .publishing-back:hover {
          background: rgba(30, 117, 158, 0.25);
          border-color: #36cde5;
          transform: translateY(-1px);
        }

        .publishing-back span:first-child {
          font-size: 19px;
          line-height: 1;
        }

        .publishing-form-container {
          width: 100%;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .publishing-form-intro {
          padding: 17px 18px;
          border: 1px solid rgba(87, 176, 220, 0.2);
          border-radius: 14px;
          background:
            radial-gradient(
              ellipse at top right,
              rgba(26, 158, 194, 0.1),
              transparent 55%
            ),
            rgba(10, 30, 49, 0.72);
        }

        .publishing-form-intro h2 {
          margin: 7px 0 6px;
          color: #edf7ff;
          font-size: 19px;
          font-weight: 800;
        }

        .publishing-form-intro p {
          max-width: 760px;
          margin: 0;
          color: #9bb2c9;
          font-size: 12px;
          line-height: 1.75;
        }

        @media (max-width: 560px) {
          .publishing-page {
            gap: 16px;
          }

          .publishing-heading {
            align-items: flex-start;
            flex-direction: column;
            gap: 13px;
            padding-bottom: 15px;
          }

          .publishing-back {
            min-height: 36px;
          }

          .publishing-form-intro {
            padding: 14px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .publishing-back {
            transition: none;
          }
        }
      `}</style>
    </main>
  );
}
