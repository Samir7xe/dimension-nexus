
import Link from "next/link";
import AdminShell from "../admin-shell";

export const dynamic = "force-dynamic";

type DashboardCardProps = {
  title: string;
  subtitle: string;
  href: string;
  icon: string;
  className?: string;
};

function DashboardCard({
  title,
  subtitle,
  href,
  icon,
  className = "",
}: DashboardCardProps) {
  return (
    <Link
      href={href}
      className={`dashboard-card ${className}`}
    >
      <span className="card-icon" aria-hidden="true">
        {icon}
      </span>

      <span className="card-copy">
        <strong>{title}</strong>
        <small>{subtitle}</small>
      </span>
    </Link>
  );
}

function SectionHeading({
  number,
  eyebrow,
  title,
}: {
  number: string;
  eyebrow: string;
  title: string;
}) {
  return (
    <>
      <div className="section-divider" aria-hidden="true" />

      <div className="section-heading">
        <span className="section-number">{number}</span>

        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
        </div>
      </div>
    </>
  );
}

export default function AdminDashboardPage() {
  return (
    <AdminShell
      activeGroup="home"
      title="Home"
      description="Dimension Nexus Admin Control Center."
    >
      <main className="dashboard">
        {/* Welcome Section - Preserved */}
        <section className="welcome">
          <div className="welcome-copy">
            <span className="eyebrow">
              ADMIN CONTROL CENTER
            </span>

            <h2>
              Welcome to your
              <span> Control Room.</span>
            </h2>

            <p>
              আপনার Website, Products এবং Administration
              এক জায়গা থেকে পরিচালনা করুন।
            </p>

            <span className="session">
              <i />
              PRIVATE ADMIN WORKSPACE
            </span>
          </div>

          <div className="brand-mark" aria-hidden="true">
            <span>N</span>
          </div>
        </section>

        {/* 01. Publishing - Preserved */}
        <section className="dashboard-section publishing-section">
          <SectionHeading
            number="01"
            eyebrow="CONTENT MANAGEMENT"
            title="Publishing"
          />

          <div className="publishing-layout">
            <DashboardCard
              title="Fashion"
              subtitle="Publish fashion products"
              href="/creator-room-7f3c/dashboard/publishing/fashion"
              icon="◇"
              className="fashion-card"
            />

            <div className="publishing-grid">
              <DashboardCard
                title="APK Application"
                subtitle="Publish APK applications"
                href="/creator-room-7f3c/dashboard/publishing/apk-application"
                icon="↓"
              />

              <DashboardCard
                title="Website"
                subtitle="Publish websites"
                href="/creator-room-7f3c/dashboard/publishing/website"
                icon="◎"
              />

              <DashboardCard
                title="Play Store App"
                subtitle="Publish Play Store apps"
                href="/creator-room-7f3c/dashboard/publishing/play-store-app"
                icon="▣"
              />

              <DashboardCard
                title="Online Tools"
                subtitle="Publish online tools"
                href="/creator-room-7f3c/dashboard/publishing/online-tools"
                icon="⌘"
              />

              <DashboardCard
                title="Digital Products"
                subtitle="Publish digital products"
                href="/creator-room-7f3c/dashboard/publishing/digital-products"
                icon="▤"
              />

              <div
                className="publishing-empty"
                aria-hidden="true"
              />
            </div>
          </div>
        </section>

        {/* 02. Product List */}
        <section className="dashboard-section">
          <SectionHeading
            number="02"
            eyebrow="PRODUCT MANAGEMENT"
            title="Product List"
          />

          <div className="single-card-column">
            <DashboardCard
              title="Fashion"
              subtitle="Manage fashion products"
              href="/creator-room-7f3c/dashboard/products/fashion"
              icon="◇"
            />

            <DashboardCard
              title="Application Product"
              subtitle="Manage all application products"
              href="/creator-room-7f3c/dashboard/products/application_product"
              icon="▣"
            />

            <DashboardCard
              title="Fashion Full Getup"
              subtitle="Manage complete fashion getups"
              href="/creator-room-7f3c/dashboard/fashion-getups"
              icon="✦"
            />

            <DashboardCard
              title="Weekly Offer"
              subtitle="Manage Weekly Best Deals products"
              href="/creator-room-7f3c/dashboard/weekly-offers"
              icon="★"
              className="weekly-offer-dashboard-card"
            />
          </div>
        </section>

        {/* 03. Category */}
        <section className="dashboard-section">
          <SectionHeading
            number="03"
            eyebrow="CATEGORY MANAGEMENT"
            title="Category"
          />

          <div className="single-card-column">
            <DashboardCard
              title="Fashion"
              subtitle="Manage fashion categories"
              href="/creator-room-7f3c/information/categories?scope=fashion"
              icon="◇"
            />

            <DashboardCard
              title="Application Product"
              subtitle="Manage application categories"
              href="/creator-room-7f3c/information/categories?scope=application"
              icon="▤"
            />
          </div>
        </section>

        {/* 04. Announcement Centre */}
        <section className="dashboard-section">
          <SectionHeading
            number="04"
            eyebrow="ANNOUNCEMENT MANAGEMENT"
            title="Announcement Centre"
          />

          <div className="single-card-column">
            <DashboardCard
              title="New Announcement"
              subtitle="Create a new announcement"
              href="/creator-room-7f3c/settings/announcements?view=new"
              icon="+"
            />

            <DashboardCard
              title="All Announcement"
              subtitle="Manage existing announcements"
              href="/creator-room-7f3c/settings/announcements"
              icon="▤"
            />
          </div>
        </section>

        {/* 05. Footer - Preserved */}
        <footer className="dashboard-footer">
          <div className="section-divider" />

          <div className="footer-brand">
            <span className="footer-mark">N</span>

            <div>
              <strong>DIMENSION NEXUS</strong>
              <small>ADMIN CONTROL CENTER</small>
            </div>
          </div>

          <p>
            Innovating Beyond Dimensions.
          </p>

          <span className="footer-copyright">
            © {new Date().getFullYear()} Dimension Nexus
          </span>
        </footer>
      </main>

      <style>{`
        .dashboard {
          width: 100%;
          max-width: 1120px;
          min-width: 0;
          margin: 0 auto;
          padding-bottom: 28px;
          color: #edf5ff;
        }

        /* Welcome section */
        .welcome {
          width: 100%;
          min-width: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          padding: clamp(20px, 4vw, 32px);
          border: 1px solid #24516a;
          border-radius: 19px;
          background:
            radial-gradient(circle at 90% 20%, #d8b85c20, transparent 30%),
            radial-gradient(circle at 85% 75%, #16c8d329, transparent 35%),
            linear-gradient(125deg, #102b45, #09192c);
        }

        .welcome-copy {
          min-width: 0;
          max-width: 650px;
        }

        .eyebrow {
          color: #68dfe0;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.4px;
        }

        .welcome h2 {
          margin: 12px 0 8px;
          font-size: clamp(23px, 4vw, 34px);
          line-height: 1.25;
          font-weight: 850;
        }

        .welcome h2 span {
          color: #72e5df;
        }

        .welcome p {
          margin: 0;
          color: #9db2c9;
          font-size: 12px;
          line-height: 1.8;
        }

        .session {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-top: 18px;
          color: #a8bfd1;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .session i {
          width: 7px;
          height: 7px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #57d9ad;
          box-shadow: 0 0 10px #57d9ad70;
        }

        .brand-mark {
          width: 105px;
          height: 105px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid #4dcfd477;
          border-radius: 30px;
          background: linear-gradient(145deg, #16415a, #0a243c);
          box-shadow: 0 0 38px #21b9c31c;
        }

        .brand-mark span {
          color: #7be9df;
          font-size: 55px;
          font-weight: 900;
        }

        /* Sections */
        .dashboard-section {
          width: 100%;
          min-width: 0;
          margin-top: 30px;
        }

        .section-divider {
          width: 100%;
          height: 4px;
          margin: 30px 0 20px;
          border-radius: 5px;
          background: linear-gradient(
            90deg,
            #16c8d3,
            #17618d 55%,
            #d8b85c
          );
          box-shadow: 0 0 15px #16c8d31c;
        }

        .section-heading {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 17px;
        }

        .section-number {
          width: 34px;
          height: 34px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid #286277;
          border-radius: 10px;
          background: #123448;
          color: #76e5e0;
          font-size: 11px;
          font-weight: 850;
        }

        .section-heading h2 {
          margin: 5px 0 0;
          color: #edf5ff;
          font-size: 19px;
          font-weight: 850;
        }

        /* Publishing */
        .publishing-section .section-number {
          display: none;
        }

        .publishing-section .section-heading {
          justify-content: flex-start;
          gap: 0;
          text-align: left;
        }

        .publishing-layout {
          width: 100%;
          max-width: 350px;
          min-width: 0;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          align-items: stretch;
          gap: 12px;
        }

        .fashion-card {
          width: 100%;
          height: 230px;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: flex-start;
          gap: 0;
          padding: 20px;
          text-align: left;
        }

        .fashion-card .card-copy {
          align-items: flex-start;
          padding: 0;
          gap: 6px;
        }

        .fashion-card .card-copy strong {
          font-size: 20px;
        }

        .publishing-grid {
          width: 100%;
          min-width: 0;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }

        .publishing-grid .dashboard-card {
          width: 100%;
          max-width: none;
          height: 100px;
          min-height: 100px;
          padding: 14px;
          gap: 0;
          align-items: flex-start;
          justify-content: flex-start;
        }

        .publishing-grid .card-copy {
          padding: 0;
          gap: 5px;
        }

        .publishing-grid .card-copy strong {
          font-size: 12px;
        }

        .publishing-grid .card-copy small {
          font-size: 9px;
        }

        .publishing-layout .card-icon {
          display: none !important;
        }

        .publishing-empty {
          min-height: 100px;
          visibility: hidden;
          pointer-events: none;
        }

        /* Product List, Category and Announcements */
        .single-card-column {
          width: 100%;
          max-width: 350px;
          min-width: 0;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          align-items: stretch;
          gap: 10px;
        }

        .single-card-column .dashboard-card {
          width: 100%;
          max-width: none;
          height: 100px;
          min-height: 100px;
          text-align: left;
        }

        /* Weekly Offer card */
        .weekly-offer-dashboard-card {
          border-color: #a77d32;
          background:
            radial-gradient(circle at 100% 0%, #e5ad4330, transparent 48%),
            linear-gradient(135deg, #302817, #172438);
        }

        .weekly-offer-dashboard-card .card-icon {
          border-color: #b58a3e;
          background: #49391d;
          color: #f5cc70;
        }

        .weekly-offer-dashboard-card:hover {
          border-color: #f0c35d;
          background:
            radial-gradient(circle at 100% 0%, #e5ad4340, transparent 48%),
            linear-gradient(135deg, #3b301c, #1b2b3e);
        }

        /* Standard cards */
        .dashboard-card {
          position: relative;
          width: 100%;
          max-width: 350px;
          height: 100px;
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 14px;
          overflow: hidden;
          border: 1px solid #294b63;
          border-radius: 15px;
          background:
            radial-gradient(circle at 100% 0%, #17aeb31a, transparent 42%),
            linear-gradient(135deg, #10283d, #0b1b2e);
          color: inherit;
          text-decoration: none;
          text-align: left;
          transition:
            border-color .2s ease,
            background .2s ease,
            transform .2s ease,
            box-shadow .2s ease;
        }

        .card-icon {
          width: 43px;
          height: 43px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid #286277;
          border-radius: 13px;
          background: #123448;
          color: #76e5e0;
          font-size: 23px;
          font-weight: 800;
        }

        .card-copy {
          min-width: 0;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 6px;
          padding-right: 0;
          text-align: left;
        }

        .card-copy strong {
          color: #eaf5ff;
          font-size: 12px;
          font-weight: 850;
          line-height: 1.35;
          overflow-wrap: anywhere;
        }

        .card-copy small {
          color: #8fa9bf;
          font-size: 9px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .dashboard-card:hover {
          transform: translateY(-2px);
          border-color: #52cbd1;
          background:
            radial-gradient(circle at 100% 0%, #17aeb32b, transparent 42%),
            linear-gradient(135deg, #14334b, #0d2439);
          box-shadow: 0 8px 25px #00000020;
        }

        .dashboard-card:focus-visible {
          outline: 2px solid #55ded7;
          outline-offset: 3px;
        }

        /* Footer */
        .dashboard-footer {
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          padding: 0 12px 10px;
          text-align: center;
        }

        .dashboard-footer .section-divider {
          margin: 30px 0 20px;
        }

        .footer-brand {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .footer-mark {
          width: 37px;
          height: 37px;
          display: grid;
          place-items: center;
          border: 1px solid #286277;
          border-radius: 11px;
          background: #123448;
          color: #76e5e0;
          font-size: 22px;
          font-weight: 900;
        }

        .footer-brand div {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 3px;
        }

        .footer-brand strong {
          color: #e7f4ff;
          font-size: 11px;
          letter-spacing: 1.2px;
        }

        .footer-brand small {
          color: #6dd9d9;
          font-size: 7px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .dashboard-footer p {
          margin: 4px 0;
          color: #9db2c9;
          font-size: 10px;
        }

        .footer-copyright {
          color: #6e879d;
          font-size: 9px;
        }

        /* Light theme */
        html[data-theme="light"] .dashboard {
          color: #173647;
        }

        html[data-theme="light"] .welcome {
          border-color: #b9d4dc;
          background:
            radial-gradient(circle at 90% 20%, #e8c86b35, transparent 30%),
            radial-gradient(circle at 85% 75%, #16aebd20, transparent 35%),
            linear-gradient(125deg, #e5f1f3, #f3f7f8);
        }

        html[data-theme="light"] .welcome h2 {
          color: #173647;
        }

        html[data-theme="light"] .welcome p,
        html[data-theme="light"] .session {
          color: #526e7b;
        }

        html[data-theme="light"] .brand-mark {
          border-color: #9acbd0;
          background: linear-gradient(145deg, #d6edf0, #eaf4f5);
          box-shadow: 0 0 28px #21b9c31a;
        }

        html[data-theme="light"] .brand-mark span {
          color: #078c9c;
        }

        html[data-theme="light"] .section-heading h2 {
          color: #173647;
        }

        html[data-theme="light"] .section-number {
          border-color: #b7d5dc;
          background: #e5f3f5;
          color: #087f91;
        }

        html[data-theme="light"] .dashboard-card {
          border-color: #c8dce1;
          background:
            radial-gradient(circle at 100% 0%, #17aeb315, transparent 42%),
            linear-gradient(135deg, #ffffff, #f0f7f8);
        }

        html[data-theme="light"] .card-icon {
          border-color: #b7d9df;
          background: #e4f3f5;
          color: #078c9c;
        }

        html[data-theme="light"] .card-copy strong {
          color: #173647;
        }

        html[data-theme="light"] .card-copy small {
          color: #617b87;
        }

        html[data-theme="light"] .dashboard-card:hover {
          border-color: #079db8;
          background: #eaf6f7;
        }

        html[data-theme="light"] .weekly-offer-dashboard-card {
          border-color: #d8b86b;
          background:
            radial-gradient(circle at 100% 0%, #e5ad4325, transparent 48%),
            linear-gradient(135deg, #fffaf0, #f0f7f8);
        }

        html[data-theme="light"] .weekly-offer-dashboard-card .card-icon {
          border-color: #e2c47e;
          background: #fff1cf;
          color: #9a6b12;
        }

        html[data-theme="light"] .weekly-offer-dashboard-card:hover {
          border-color: #c28b25;
          background: #fff5df;
        }

        html[data-theme="light"] .footer-brand strong {
          color: #173647;
        }

        html[data-theme="light"] .footer-brand small {
          color: #087f91;
        }

        html[data-theme="light"] .dashboard-footer p {
          color: #526e7b;
        }

        html[data-theme="light"] .footer-copyright {
          color: #718894;
        }

        /* Responsive */
        @media (max-width: 600px) {
          .dashboard-section {
            margin-top: 25px;
          }

          .section-divider {
            margin: 25px 0 17px;
          }

          .publishing-layout,
          .single-card-column {
            max-width: 350px;
          }

          .publishing-grid {
            gap: 9px;
          }

          .single-card-column .dashboard-card {
            padding: 10px;
            gap: 9px;
          }
        }

        @media (max-width: 430px) {
          .welcome {
            padding: 18px 14px;
          }

          .brand-mark {
            width: 66px;
            height: 66px;
            border-radius: 20px;
          }

          .brand-mark span {
            font-size: 36px;
          }

          .welcome h2 {
            font-size: 22px;
          }

          .welcome p {
            font-size: 10px;
          }

          .section-heading h2 {
            font-size: 16px;
          }

          .publishing-layout,
          .single-card-column {
            width: 100%;
            max-width: 350px;
          }

          .publishing-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 350px) {
          .welcome {
            gap: 9px;
          }

          .brand-mark {
            width: 54px;
            height: 54px;
          }

          .brand-mark span {
            font-size: 30px;
          }

          .welcome h2 {
            font-size: 19px;
          }

          .publishing-grid .dashboard-card {
            padding: 7px;
            gap: 6px;
          }

          .publishing-grid .card-copy strong {
            font-size: 9px;
          }

          .publishing-grid .card-copy small {
            font-size: 7px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .dashboard-card {
            transition: none;
          }

          .dashboard-card:hover {
            transform: none;
          }
        }
      `}</style>
    </AdminShell>
  );
}
