
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminShell } from "../../../admin-shell";
import ProductManager from "../../../product-manager";

export const dynamic = "force-dynamic";

type ProductDepartment = "FASHION" | "APPLICATION_PRODUCT";

type PageProps = {
  params: Promise<{
    department: string;
  }>;
};

const DEPARTMENTS: Record<
  ProductDepartment,
  {
    title: string;
    description: string;
    eyebrow: string;
    managerDepartment: ProductDepartment;
  }
> = {
  FASHION: {
    title: "Fashion Product List",
    description:
      "Manage your Fashion products, publishing status, product details and media.",
    eyebrow: "PRODUCT MANAGEMENT / FASHION",
    managerDepartment: "FASHION",
  },
  APPLICATION_PRODUCT: {
    title: "Application Product List",
    description:
      "Manage APK, Website, Play Store Apps, Online Tools and Digital Products in one place.",
    eyebrow: "PRODUCT MANAGEMENT / APPLICATION PRODUCTS",
    managerDepartment: "APPLICATION_PRODUCT",
  },
};

export default async function ProductDepartmentPage({
  params,
}: PageProps) {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }

  const { department: requestedDepartment } = await params;
  const department = requestedDepartment.toUpperCase() as ProductDepartment;

  if (
    department !== "FASHION" &&
    department !== "APPLICATION_PRODUCT"
  ) {
    notFound();
  }

  const config = DEPARTMENTS[department];

  return (
        <AdminShell
      activeGroup="home"
      title={config.title}
      description={config.description}
      showBrandHeader={department !== "FASHION"}
    >
            <main className="product-department-page">
        {department === "FASHION" ? (
          <ProductManager
            department="FASHION"
            showForm={false}
            hideHeader
          />
        ) : (
          <>
            <div className="department-navigation">
              <Link
                href="/creator-room-7f3c/dashboard"
                className="back-link"
              >
                <span aria-hidden="true">←</span>
                <span>Back to Control Center</span>
              </Link>

              <span className="workspace-label">
                <i />
                ADMIN WORKSPACE
              </span>
            </div>

            <section className="department-heading">
              <div className="heading-copy">
                <span className="eyebrow">{config.eyebrow}</span>
                <h2>{config.title}</h2>
                <p>{config.description}</p>
              </div>

              <div className="department-mark" aria-hidden="true">
                ▣
              </div>
            </section>

            <section className="manager-container">
              <div className="manager-topline">
                <div>
                  <span className="eyebrow">PRODUCT DIRECTORY</span>
                  <h3>Application Products</h3>
                </div>

                <span className="scope-label">
                  APPLICATION ONLY
                </span>
              </div>

              <ProductManager
                department="APPLICATION_PRODUCT"
                showForm={false}
              />
            </section>
          </>
        )}
      </main>

      <style>{`
        .product-department-page {
          width: 100%;
          max-width: 1100px;
          margin: 0 auto;
          padding-bottom: 28px;
          color: #edf5ff;
        }

        .department-navigation {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 18px;
        }

        .back-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          min-height: 35px;
          padding: 7px 11px;
          border: 1px solid #29445d;
          border-radius: 9px;
          background: #102238;
          color: #b9d9e9;
          text-decoration: none;
          font-size: 10px;
          font-weight: 750;
          transition: border-color 160ms ease, color 160ms ease;
        }

        .back-link:hover {
          border-color: #22d3ee;
          color: #22d3ee;
        }

        .back-link span:first-child {
          font-size: 16px;
        }

        .workspace-label {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: #9db8c9;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: 1px;
        }

        .workspace-label i {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #4bd6a8;
          box-shadow: 0 0 9px #4bd6a880;
        }

        .department-heading {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          min-height: 145px;
          padding: 23px;
          overflow: hidden;
          border: 1px solid #24516a;
          border-radius: 18px;
          background:
            radial-gradient(
              circle at 90% 12%,
              rgba(216, 184, 92, 0.12),
              transparent 32%
            ),
            radial-gradient(
              circle at 85% 85%,
              rgba(22, 200, 211, 0.14),
              transparent 38%
            ),
            linear-gradient(125deg, #102b45, #09192c);
        }

        .heading-copy {
          min-width: 0;
          max-width: 700px;
        }

        .eyebrow {
          display: block;
          color: #68dfe0;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.4px;
          line-height: 1.6;
        }

        .department-heading h2 {
          margin: 9px 0 7px;
          color: #edf5ff;
          font-size: clamp(22px, 4vw, 29px);
          font-weight: 850;
          letter-spacing: -0.6px;
          line-height: 1.3;
        }

        .department-heading p {
          max-width: 650px;
          margin: 0;
          color: #9db2c9;
          font-size: 11px;
          line-height: 1.8;
        }

        .department-mark {
          width: 66px;
          height: 66px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid #34728a;
          border-radius: 19px;
          background: #12364a;
          color: #77e6e0;
          font-size: 34px;
          box-shadow: 0 0 30px #22d3ee18;
        }

        .manager-container {
          min-width: 0;
          margin-top: 20px;
          padding: 19px;
          border: 1px solid #263e57;
          border-radius: 17px;
          background: #0b1729;
        }

        .manager-topline {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 17px;
          padding-bottom: 15px;
          border-bottom: 1px solid #263b55;
        }

        .manager-topline h3 {
          margin: 5px 0 0;
          color: #edf5ff;
          font-size: 17px;
          font-weight: 850;
        }

        .scope-label {
          padding: 7px 9px;
          border: 1px solid #28566a;
          border-radius: 8px;
          background: #102b3a;
          color: #9be9f2;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: 0.8px;
          white-space: nowrap;
        }

        @media (max-width: 520px) {
          .department-heading {
            min-height: 125px;
            padding: 17px;
            border-radius: 15px;
          }

          .department-mark {
            width: 48px;
            height: 48px;
            border-radius: 14px;
            font-size: 25px;
          }

          .department-heading p {
            font-size: 10px;
          }

          .manager-container {
            padding: 13px;
            border-radius: 14px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .back-link {
            transition: none;
          }
        }
      `}</style>
    </AdminShell>
  );
}
