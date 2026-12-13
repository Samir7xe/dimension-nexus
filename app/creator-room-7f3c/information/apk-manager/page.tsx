import { AdminShell } from "../../admin-shell";
import AdminApkManager from "@/components/AdminApkManager";

export const dynamic = "force-dynamic";

export default function ApkManagerPage() {
  return (
    <AdminShell
      activeGroup="information"
      title="APK Version Manager"
      description="Upload Android APK releases, manage version history and control update settings."
    >
      <main className="apk-manager-page">
        <section className="apk-intro">
          <span className="eyebrow">ANDROID APPLICATION CONTROL</span>
          <h2>APK Release Center</h2>
          <p>
            Manage APK files, version codes, release notes, publishing
            status and update requirements from one workspace.
          </p>

          <div className="apk-info">
            <span className="info-icon">✦</span>
            <div>
              <strong>Version Management</strong>
              <small>
                Select the latest release and configure update requirements.
              </small>
            </div>
          </div>
        </section>

        <section className="apk-manager-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">APK DATABASE</span>
              <h3>Manage Android Releases</h3>
              <p>
                Select an Android APK product to upload or manage its releases.
              </p>
            </div>
            <span className="admin-label">ADMIN ONLY</span>
          </div>

          <AdminApkManager />
        </section>
      </main>

      <style>{`
        .apk-manager-page {
          width: 100%;
          max-width: 1100px;
          margin: 0 auto;
          display: grid;
          gap: 22px;
          color: #eaf4ff;
        }

        .apk-intro {
          padding: 24px;
          border: 1px solid #24445d;
          border-radius: 19px;
          background:
            radial-gradient(
              circle at 90% 10%,
              rgba(34, 211, 238, 0.13),
              transparent 38%
            ),
            linear-gradient(125deg, #10243e, #0b182b);
        }

        .eyebrow {
          display: block;
          color: #22d3ee;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.5px;
        }

        .apk-intro h2 {
          margin: 11px 0 9px;
          font-size: clamp(21px, 4vw, 28px);
          letter-spacing: -0.5px;
        }

        .apk-intro > p {
          max-width: 680px;
          margin: 0;
          color: #9db2c9;
          font-size: 12px;
          line-height: 1.9;
        }

        .apk-info {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 21px;
          padding-top: 17px;
          border-top: 1px solid #263c53;
        }

        .info-icon {
          width: 41px;
          height: 41px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid #236077;
          border-radius: 12px;
          background: #12364a;
          color: #22d3ee;
          font-size: 20px;
        }

        .apk-info div {
          display: grid;
          gap: 5px;
        }

        .apk-info strong {
          font-size: 12px;
        }

        .apk-info small {
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.6;
        }

        .apk-manager-section {
          min-width: 0;
          padding: 19px;
          border: 1px solid #263e57;
          border-radius: 18px;
          background: #0b1729;
        }

        .section-heading {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 18px;
          padding-bottom: 17px;
          border-bottom: 1px solid #263b55;
        }

        .section-heading h3 {
          margin: 6px 0 0;
          font-size: 18px;
        }

        .section-heading p {
          margin: 7px 0 0;
          color: #91a8c2;
          font-size: 11px;
          line-height: 1.7;
        }

        .admin-label {
          padding: 8px 10px;
          border: 1px solid #28566a;
          border-radius: 8px;
          background: #102b3a;
          color: #9be9f2;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: 0.8px;
          white-space: nowrap;
        }

        @media (max-width: 480px) {
          .apk-intro {
            padding: 18px;
            border-radius: 16px;
          }

          .apk-manager-section {
            padding: 13px;
            border-radius: 15px;
          }

          .section-heading h3 {
            font-size: 16px;
          }
        }
      `}</style>
    </AdminShell>
  );
}
