"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "../../../admin-shell";

type Seller = {
  id: string;
  sellerName: string;
  businessName: string;
  email: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
  isActive: boolean;
  isVerified: boolean;
  autoPublishFashionProducts: boolean;
};

export default function SellerAutoPublishPage() {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSellers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/admin/sellers?page=1&limit=100&status=APPROVED",
        {
          cache: "no-store",
          credentials: "same-origin",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not load sellers.");
      }

      setSellers(Array.isArray(result.sellers) ? result.sellers : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load sellers."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSellers();
  }, [loadSellers]);

  async function updateAutoPublish(seller: Seller) {
    if (savingId) return;

    const enabled = !seller.autoPublishFashionProducts;

    if (
      enabled &&
      (!seller.isVerified || !seller.isActive || seller.status !== "APPROVED")
    ) {
      setError("Only active, approved and verified sellers can use Auto-Publish.");
      return;
    }

    const confirmed = window.confirm(
      enabled
        ? `Enable Fashion Auto-Publish for ${seller.businessName}?`
        : `Disable Fashion Auto-Publish for ${seller.businessName}?`
    );

    if (!confirmed) return;

    setSavingId(seller.id);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/sellers", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          sellerId: seller.id,
          action: "SET_AUTO_PUBLISH",
          enabled,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not update Auto-Publish.");
      }

      setNotice(result.message || "Auto-Publish setting updated.");
      await loadSellers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not update Auto-Publish."
      );
    } finally {
      setSavingId("");
    }
  }

  return (
    <AdminShell
      activeGroup="information"
      title="Seller Auto-Publish"
      description="Control automatic Fashion product publishing for verified sellers."
    >
      <main className="auto-page">
        <section className="hero">
          <span className="eyebrow">DIMENSION NEXUS / SELLER MANAGEMENT</span>
          <h2>Fashion <span>Auto-Publish Control</span></h2>
          <p>
            Admin-controlled publishing permission for approved and verified
            Fashion sellers. Sellers cannot enable this permission themselves.
          </p>
        </section>

        <section className="policy">
          <strong>Publishing policy</strong>
          <p>
            Auto-Publish can only be enabled for an active, approved and
            verified seller. Disabling verification or suspending an account
            also disables Auto-Publish.
          </p>
        </section>

        {notice && <div className="notice">{notice}</div>}
        {error && <div className="error">{error}</div>}

        <section className="panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">APPROVED SELLERS</span>
              <h3>Publishing Permissions</h3>
            </div>

            <button
              type="button"
              onClick={() => void loadSellers()}
              disabled={loading || Boolean(savingId)}
            >
              ↻ Refresh
            </button>
          </div>

          {loading ? (
            <div className="empty">Loading seller accounts...</div>
          ) : sellers.length === 0 ? (
            <div className="empty">No approved sellers found.</div>
          ) : (
            <div className="seller-list">
              {sellers.map((seller) => {
                const eligible =
                  seller.status === "APPROVED" &&
                  seller.isActive &&
                  seller.isVerified;

                return (
                  <article className="seller-card" key={seller.id}>
                    <div className="seller-info">
                      <strong>{seller.businessName}</strong>
                      <span>{seller.sellerName}</span>
                      <small>{seller.email}</small>

                      <div className="seller-badges">
                        <span className="badge approved">Approved</span>
                        <span className={`badge ${seller.isVerified ? "verified" : "unverified"}`}>
                          {seller.isVerified ? "Verified" : "Not verified"}
                        </span>
                        <span className={`badge ${seller.isActive ? "active" : "inactive"}`}>
                          {seller.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>

                    <div className="permission">
                      <span className="permission-label">
                        Fashion Auto-Publish
                      </span>

                      <strong className={seller.autoPublishFashionProducts ? "enabled" : "disabled"}>
                        {seller.autoPublishFashionProducts ? "Enabled" : "Disabled"}
                      </strong>

                      <button
                        type="button"
                        className={seller.autoPublishFashionProducts ? "turn-off" : "turn-on"}
                        disabled={
                          Boolean(savingId) ||
                          (!eligible && !seller.autoPublishFashionProducts)
                        }
                        onClick={() => void updateAutoPublish(seller)}
                      >
                        {savingId === seller.id
                          ? "Saving..."
                          : seller.autoPublishFashionProducts
                            ? "Disable Auto-Publish"
                            : "Enable Auto-Publish"}
                      </button>

                      {!eligible && !seller.autoPublishFashionProducts && (
                        <small className="restriction">
                          Verification and active approval are required.
                        </small>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <style jsx>{`
        .auto-page {
          max-width: 1050px;
          margin: 0 auto;
          padding-bottom: 35px;
          color: #edf5ff;
        }

        .hero {
          padding: 25px;
          border: 1px solid #24485e;
          border-radius: 18px;
          background:
            radial-gradient(circle at 90% 20%, #1a9caa22, transparent 35%),
            linear-gradient(125deg, #112c47, #0b192d);
        }

        .eyebrow {
          color: #68dedb;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.3px;
        }

        h2 {
          margin: 12px 0 9px;
          font-size: clamp(23px, 5vw, 32px);
        }

        h2 span { color: #6ce1dc; }

        .hero p,
        .policy p {
          margin: 0;
          color: #a3b8cc;
          font-size: 11px;
          line-height: 1.8;
        }

        .policy {
          margin: 15px 0;
          padding: 15px;
          border: 1px solid #31546b;
          border-radius: 12px;
          background: #10283a;
        }

        .policy strong {
          display: block;
          margin-bottom: 6px;
          color: #77e1dc;
          font-size: 12px;
        }

        .panel {
          padding: 18px;
          border: 1px solid #263e57;
          border-radius: 16px;
          background: #0b192b;
        }

        .panel-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 17px;
        }

        .panel-heading h3 {
          margin: 7px 0 0;
          font-size: 18px;
        }

        button {
          min-height: 36px;
          padding: 8px 12px;
          border: 1px solid #31566d;
          border-radius: 9px;
          background: #102b40;
          color: #a8e8e7;
          font-size: 10px;
          font-weight: 800;
          cursor: pointer;
        }

        button:disabled {
          opacity: .45;
          cursor: not-allowed;
        }

        .seller-list {
          display: grid;
          gap: 11px;
        }

        .seller-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          padding: 15px;
          border: 1px solid #263e57;
          border-radius: 12px;
          background: #102238;
        }

        .seller-info {
          display: grid;
          gap: 5px;
          min-width: 0;
        }

        .seller-info strong {
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .seller-info > span,
        .seller-info small {
          color: #9bb1c8;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .seller-badges {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 6px;
        }

        .badge {
          padding: 5px 8px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 800;
        }

        .approved, .active {
          background: #123d36;
          color: #72e4bd;
        }

        .verified {
          background: #123d48;
          color: #75e4e4;
        }

        .unverified, .inactive {
          background: #493a1c;
          color: #f4d27c;
        }

        .permission {
          display: grid;
          justify-items: end;
          gap: 7px;
          flex-shrink: 0;
        }

        .permission-label {
          color: #9bb1c8;
          font-size: 9px;
        }

        .permission strong {
          font-size: 12px;
        }

        .enabled { color: #72e4bd; }
        .disabled { color: #f4d27c; }

        .turn-on {
          border-color: #287568;
          background: #12433d;
          color: #8ce8cf;
        }

        .turn-off {
          border-color: #87404b;
          background: #49232e;
          color: #ffadb5;
        }

        .restriction {
          max-width: 180px;
          color: #d9bd79;
          font-size: 9px;
          text-align: right;
          line-height: 1.5;
        }

        .empty {
          padding: 35px 12px;
          color: #9bb1c8;
          text-align: center;
          font-size: 11px;
        }

        .notice, .error {
          margin: 12px 0;
          padding: 11px;
          border-radius: 9px;
          font-size: 11px;
        }

        .notice {
          border: 1px solid #286b59;
          background: #10352f;
          color: #8ce8c5;
        }

        .error {
          border: 1px solid #78404b;
          background: #3b202b;
          color: #ffabb5;
        }

        @media (max-width: 650px) {
          .hero { padding: 19px; }
          .panel { padding: 13px; }

          .seller-card {
            align-items: stretch;
            flex-direction: column;
          }

          .permission {
            justify-items: stretch;
            padding-top: 12px;
            border-top: 1px solid #263e57;
          }

          .restriction {
            max-width: none;
            text-align: left;
          }
        }
      `}</style>
    </AdminShell>
  );
      }
