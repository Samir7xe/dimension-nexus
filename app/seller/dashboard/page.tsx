"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type SellerData = {
  user: {
    id: string;
    name: string | null;
    email: string;
  };
  sellerProfile: {
    id: string;
    sellerName: string;
    businessName: string;
    email: string;
    status: string;
    isActive: boolean;
    isVerified: boolean;
    approvedAt: string | null;
    suspendedAt: string | null;
    _count: {
      products: number;
    };
  } | null;
  application: {
    id: string;
    businessName: string;
    status: string;
    adminNote: string | null;
    submittedAt: string;
    reviewedAt: string | null;
  } | null;
};

const statusLabels: Record<string, string> = {
  PENDING: "Pending Review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
  SUSPENDED: "Suspended",
};

function getStatusColor(status: string) {
  switch (status) {
    case "APPROVED":
      return "approved";
    case "REJECTED":
    case "SUSPENDED":
      return "rejected";
    default:
      return "pending";
  }
}

export default function SellerDashboardPage() {
  const router = useRouter();

  const [data, setData] = useState<SellerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/seller/me", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });

      const result = await response.json();

      if (response.status === 401) {
        router.replace("/sell");
        return;
      }

      if (!response.ok || !result.success || !result.user) {
        throw new Error(
          result.message || "Could not load your dashboard."
        );
      }

      setData({
        user: result.user,
        sellerProfile: result.sellerProfile || null,
        application: result.application || null,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!response.ok) {
        throw new Error("Logout failed. Please try again.");
      }

      router.replace("/sell");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Logout failed."
      );
      setLoggingOut(false);
    }
  }

  if (loading) {
    return (
      <main className="dashboard-loading">
        <div className="loader" />
        <p>Loading Seller Dashboard...</p>
        <style jsx>{styles}</style>
      </main>
    );
  }

  if (error && !data) {
    return (
      <main className="dashboard-loading">
        <div className="error-panel">
          <h2>Unable to load dashboard</h2>
          <p>{error}</p>
          <button onClick={() => void loadDashboard()}>
            Try Again
          </button>
          <Link href="/sell">Back to Seller Registration</Link>
        </div>
        <style jsx>{styles}</style>
      </main>
    );
  }

  if (!data) return null;

  const profile = data.sellerProfile;
  const application = data.application;

  const status = profile?.status || application?.status || "PENDING";

  const productCount = profile?._count.products ?? 0;

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <Link href="/" className="brand">
          DIMENSION <span>NEXUS</span>
        </Link>

        <button
          className="logout-button"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? "Signing out..." : "Sign Out"}
        </button>
      </header>

      <section className="welcome-section">
        <span className="eyebrow">SELLER CONTROL CENTER</span>

        <h1>
          Welcome back, <span>{data.user.name || "Seller"}</span>
        </h1>

        <p>
          Manage your seller account and track your marketplace application.
        </p>
      </section>

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      <section className="account-card">
        <div className="account-avatar">
          {(data.user.name || data.user.email).charAt(0).toUpperCase()}
        </div>

        <div className="account-info">
          <strong>{data.user.name || "Seller Account"}</strong>
          <span>{data.user.email}</span>
          <small>Google Account Connected</small>
        </div>

        <span className="connected-badge">Connected</span>
      </section>

      <section className="stats-grid">
        <article className="stat-card">
          <span>APPLICATION STATUS</span>
          <strong className={`status-text ${getStatusColor(status)}`}>
            {statusLabels[status] || status}
          </strong>
        </article>

        <article className="stat-card">
          <span>YOUR PRODUCTS</span>
          <strong>{productCount}</strong>
        </article>

        <article className="stat-card">
          <span>SELLER VERIFICATION</span>
          <strong className={profile?.isVerified ? "approved" : "pending"}>
            {profile?.isVerified ? "Verified" : "Not Verified"}
          </strong>
        </article>
      </section>

      <section className="content-card">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ACCOUNT OVERVIEW</span>
            <h2>Seller Application</h2>
          </div>

          <span className={`status-pill ${getStatusColor(status)}`}>
            {statusLabels[status] || status}
          </span>
        </div>

        {application ? (
          <>
            <div className="detail-row">
              <span>Business Name</span>
              <strong>{application.businessName}</strong>
            </div>

            <div className="detail-row">
              <span>Submitted On</span>
              <strong>
                {new Date(application.submittedAt).toLocaleDateString()}
              </strong>
            </div>

            {application.reviewedAt && (
              <div className="detail-row">
                <span>Reviewed On</span>
                <strong>
                  {new Date(application.reviewedAt).toLocaleDateString()}
                </strong>
              </div>
            )}

            {application.adminNote && (
              <div className="admin-note">
                <strong>Admin Review Note</strong>
                <p>{application.adminNote}</p>
              </div>
            )}
          </>
        ) : profile ? (
          <>
            <div className="detail-row">
              <span>Business Name</span>
              <strong>{profile.businessName}</strong>
            </div>
            <div className="detail-row">
              <span>Seller Name</span>
              <strong>{profile.sellerName}</strong>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <h3>No application found</h3>
            <p>
              You have not submitted a seller application yet.
            </p>
            <Link href="/sell" className="primary-button">
              Apply as a Seller
            </Link>
          </div>
        )}
      </section>

      {profile && (
        <section className="content-card">
          <span className="eyebrow">SELLER PROFILE</span>
          <h2>{profile.businessName}</h2>

          <div className="detail-row">
            <span>Account Status</span>
            <strong className={profile.isActive ? "approved" : "rejected"}>
              {profile.isActive ? "Active" : "Inactive"}
            </strong>
          </div>

          <div className="detail-row">
            <span>Marketplace Access</span>
            <strong>
              {profile.status === "APPROVED" && profile.isActive
                ? "Enabled"
                : "Not Available"}
            </strong>
          </div>

          {profile.suspendedAt && (
            <div className="admin-note">
              <strong>Account Suspended</strong>
              <p>
                Your seller account is currently suspended.
                Please contact Dimension Nexus support.
              </p>
            </div>
          )}
        </section>
      )}

      <section className="content-card product-section">
        <span className="eyebrow">PRODUCT MANAGEMENT</span>
        <h2>Your Products</h2>

        <p>
          Your product management area will be available here.
          Product publishing remains subject to Admin review.
        </p>

        <div className="product-summary">
          <strong>{productCount}</strong>
          <span>Total Products</span>
        </div>

        {profile?.status === "APPROVED" && profile.isActive ? (
          <span className="availability-note">
            Your seller account is approved and active.
          </span>
        ) : (
          <span className="availability-note">
            Product management becomes available after seller approval.
          </span>
        )}
      </section>

      <footer className="dashboard-footer">
        <Link href="/">DIMENSION NEXUS</Link>
        <span>Seller Control Center</span>
      </footer>

      <style jsx>{styles}</style>
    </main>
  );
}

const styles = `
  .dashboard-page {
    min-height: 100vh;
    padding: 0 18px 45px;
    color: #f0fbfa;
    background:
      radial-gradient(ellipse at 85% 10%, rgba(20,160,170,.12), transparent 35%),
      #04131b;
  }

  .dashboard-header {
    max-width: 1100px;
    min-height: 72px;
    margin: auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid rgba(169,220,220,.14);
  }

  .brand {
    font-size: 13px;
    font-weight: 900;
    letter-spacing: 1px;
  }

  .brand span { color: #38dff5; }

  .logout-button {
    border: 1px solid rgba(56,223,245,.3);
    border-radius: 25px;
    padding: 10px 17px;
    color: #8ce9f1;
    background: rgba(56,223,245,.06);
    font-size: 12px;
  }

  .logout-button:disabled { opacity: .5; }

  .welcome-section {
    max-width: 1100px;
    margin: 48px auto 28px;
  }

  .eyebrow {
    color: #53dbe5;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 1.8px;
  }

  .welcome-section h1 {
    margin: 13px 0 9px;
    font-size: clamp(26px,5vw,42px);
    font-weight: 800;
  }

  .welcome-section h1 span { color: #38dff5; }

  .welcome-section p,
  .product-section > p {
    color: #9bb4b9;
    font-size: 13px;
    line-height: 1.8;
  }

  .account-card,
  .content-card,
  .stat-card {
    border: 1px solid rgba(169,220,220,.14);
    border-radius: 16px;
    background: linear-gradient(145deg,#0a2631,#071d27);
  }

  .account-card {
    max-width: 1100px;
    margin: 0 auto 18px;
    padding: 20px;
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .account-avatar {
    width: 46px;
    height: 46px;
    flex-shrink: 0;
    display: grid;
    place-items: center;
    border-radius: 50%;
    color: #04131b;
    background: linear-gradient(135deg,#38dff5,#4ce3a0);
    font-size: 19px;
    font-weight: 900;
  }

  .account-info {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .account-info strong { font-size: 14px; }
  .account-info span {
    color: #a6c4c8;
    font-size: 12px;
    overflow-wrap: anywhere;
  }
  .account-info small {
    color: #4ce3a0;
    font-size: 10px;
  }

  .connected-badge {
    margin-left: auto;
    color: #4ce3a0;
    font-size: 10px;
    white-space: nowrap;
  }

  .stats-grid {
    max-width: 1100px;
    margin: 0 auto 18px;
    display: grid;
    grid-template-columns: repeat(3,minmax(0,1fr));
    gap: 14px;
  }

  .stat-card {
    min-width: 0;
    padding: 19px;
  }

  .stat-card > span {
    display: block;
    margin-bottom: 12px;
    color: #91afb5;
    font-size: 9px;
    letter-spacing: 1px;
  }

  .stat-card > strong {
    font-size: clamp(14px,2vw,19px);
    overflow-wrap: anywhere;
  }

  .approved { color: #4ce3a0 !important; }
  .pending { color: #f5c66a !important; }
  .rejected { color: #ff8585 !important; }

  .content-card {
    max-width: 1100px;
    margin: 0 auto 18px;
    padding: 24px;
  }

  .section-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 22px;
  }

  .content-card h2 {
    margin: 9px 0 18px;
    font-size: 21px;
  }

  .section-heading h2 { margin-bottom: 0; }

  .status-pill {
    padding: 7px 11px;
    border-radius: 30px;
    font-size: 10px;
    white-space: nowrap;
    background: rgba(255,255,255,.06);
  }

  .status-pill.approved {
    background: rgba(76,227,160,.1);
  }

  .status-pill.pending {
    background: rgba(245,198,106,.1);
  }

  .status-pill.rejected {
    background: rgba(255,133,133,.1);
  }

  .detail-row {
    min-height: 48px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 15px;
    border-bottom: 1px solid rgba(169,220,220,.09);
    font-size: 12px;
  }

  .detail-row > span { color: #91afb5; }
  .detail-row strong {
    text-align: right;
    overflow-wrap: anywhere;
  }

  .admin-note {
    margin-top: 19px;
    padding: 15px;
    border-left: 3px solid #38dff5;
    border-radius: 8px;
    background: rgba(56,223,245,.06);
  }

  .admin-note strong { font-size: 12px; }
  .admin-note p {
    margin-bottom: 0;
    color: #b6ced1;
    font-size: 12px;
    line-height: 1.7;
    overflow-wrap: anywhere;
  }

  .empty-state {
    padding: 20px 0 5px;
    text-align: center;
  }

  .empty-state p,
  .empty-state h3 {
    color: #a6c4c8;
    font-size: 13px;
  }

  .primary-button {
    display: inline-block;
    margin-top: 12px;
    padding: 12px 18px;
    border-radius: 25px;
    color: #04131b;
    background: #38dff5;
    font-size: 12px;
    font-weight: 800;
  }

  .product-summary {
    display: flex;
    align-items: baseline;
    gap: 10px;
    margin: 20px 0 12px;
  }

  .product-summary strong {
    color: #38dff5;
    font-size: 34px;
  }

  .product-summary span {
    color: #9bb4b9;
    font-size: 12px;
  }

  .availability-note {
    display: block;
    color: #a6c4c8;
    font-size: 11px;
    line-height: 1.7;
  }

  .dashboard-footer {
    max-width: 1100px;
    margin: 35px auto 0;
    padding-top: 20px;
    display: flex;
    justify-content: space-between;
    border-top: 1px solid rgba(169,220,220,.12);
    color: #77969d;
    font-size: 10px;
  }

  .dashboard-footer a { color: #53dbe5; }

  .error-message,
  .error-panel {
    max-width: 1100px;
    margin: 15px auto;
    padding: 16px;
    border: 1px solid rgba(255,133,133,.3);
    border-radius: 10px;
    color: #ffaaaa;
    background: rgba(255,80,80,.07);
    font-size: 12px;
  }

  .dashboard-loading {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 15px;
    padding: 20px;
    color: #a6c4c8;
    background: #04131b;
    text-align: center;
  }

  .loader {
    width: 34px;
    height: 34px;
    border: 3px solid rgba(56,223,245,.15);
    border-top-color: #38dff5;
    border-radius: 50%;
    animation: spin .8s linear infinite;
  }

  .error-panel button {
    display: block;
    margin: 15px auto;
    padding: 10px 17px;
    border: 0;
    border-radius: 20px;
    color: #04131b;
    background: #38dff5;
  }

  .error-panel a {
    display: block;
    margin-top: 12px;
    font-size: 12px;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  @media (max-width: 650px) {
    .stats-grid { grid-template-columns: 1fr; }
    .stat-card { padding: 16px; }
    .content-card { padding: 19px; }
    .account-card { padding: 15px; }
    .connected-badge { font-size: 9px; }
    .detail-row { align-items: flex-start; padding: 12px 0; }
    .dashboard-footer { gap: 12px; }
  }
`;
  
