"use client";

import Script from "next/script";
import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: Record<string, unknown>
          ) => void;
        };
      };
    };
  }
}

type FormValues = {
  applicantName: string;
  email: string;
  phone: string;
  businessName: string;
  businessType: string;
  websiteUrl: string;
  instagram: string;
  facebook: string;
  youtube: string;
  description: string;
  address: string;
  city: string;
  state: string;
  country: string;
  website: string;
};

type SignedInUser = {
  id: string;
  name?: string | null;
  email: string;
};

const initialValues: FormValues = {
  applicantName: "",
  email: "",
  phone: "",
  businessName: "",
  businessType: "",
  websiteUrl: "",
  instagram: "",
  facebook: "",
  youtube: "",
  description: "",
  address: "",
  city: "",
  state: "",
  country: "India",
  website: "",
};

export default function FashionSellerApplicationPage() {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [user, setUser] = useState<SignedInUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

  const update = (field: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  const loadCurrentUser = useCallback(async () => {
    setAuthLoading(true);
    try {
      const response = await fetch("/api/seller/me", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });

      const result = await response.json();

      if (response.ok && result.success && result.user) {
        setUser(result.user);
        setValues((current) => ({
          ...current,
          applicantName: current.applicantName || result.user.name || "",
          email: result.user.email || "",
        }));
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleGoogleCredential = useCallback(async (credential: string) => {
    if (!credential || loginLoading) return;

    setLoginLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ credential }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Google sign-in failed.");
      }

      await loadCurrentUser();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Google sign-in failed. Please try again."
      );
    } finally {
      setLoginLoading(false);
    }
  }, [loginLoading, loadCurrentUser]);

  const initializeGoogle = useCallback(() => {
    if (!clientId || !window.google) return;

    const button = document.getElementById("google-seller-signin");
    if (!button) return;

    button.innerHTML = "";

    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => {
        void handleGoogleCredential(response.credential);
      },
    });

    window.google.accounts.id.renderButton(button, {
      theme: "filled_black",
      size: "large",
      shape: "pill",
      text: "signin_with",
      width: 280,
      logo_alignment: "left",
    });
  }, [clientId, handleGoogleCredential]);

  useEffect(() => {
    void loadCurrentUser();
  }, [loadCurrentUser]);

  useEffect(() => {
    if (user || authLoading) return;
    initializeGoogle();
  }, [user, authLoading, initializeGoogle]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");

    if (!user) {
      setError("Please sign in with Google before submitting your application.");
      return;
    }

    if (values.email.trim().toLowerCase() !== user.email.toLowerCase()) {
      setError("Your application email must match your signed-in Google account.");
      return;
    }

    if (values.description.trim().length < 30) {
      setError("Business description must contain at least 30 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/seller/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          applicantName: values.applicantName,
          email: user.email,
          phone: values.phone,
          businessName: values.businessName,
          businessType: values.businessType,
          websiteUrl: values.websiteUrl,
          socialLinks: {
            instagram: values.instagram,
            facebook: values.facebook,
            youtube: values.youtube,
          },
          description: values.description,
          address: values.address,
          city: values.city,
          state: values.state,
          country: values.country,
          website: values.website,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Application could not be submitted.");
      }

      setSuccess(result.message || "Your seller application has been submitted.");
      setValues({
        ...initialValues,
        applicantName: user.name || "",
        email: user.email,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } finally {
      setUser(null);
      setValues(initialValues);
      setSuccess("");
      setError("");
      window.location.reload();
    }
  }

  return (
    <main className="seller-application-page">
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={initializeGoogle}
      />

      <header className="topbar">
        <Link href="/" className="brand">
          DIMENSION <span>NEXUS</span>
        </Link>
        <Link href="/fashion" className="back-link">
          ← Fashion
        </Link>
      </header>

      <section className="hero">
        <span className="eyebrow">DIMENSION NEXUS / FASHION MARKETPLACE</span>
        <h1>
          Sell on <span>Dimension Nexus.</span>
        </h1>
        <p>
          Introduce your fashion brand, clothing collection or fashion business
          to the Dimension Nexus marketplace. Submit your application for admin review.
        </p>
        <div className="hero-tags">
          <span>FASHION ONLY</span>
          <span>GOOGLE ACCOUNT LOGIN</span>
          <span>ADMIN REVIEW</span>
        </div>
      </section>

      <section className="form-section">
        <div className="form-heading">
          <span className="eyebrow">SELLER REGISTRATION</span>
          <h2>Fashion Seller Application</h2>
          <p>
            Sign in with Google first, then complete your business information.
            Required fields are marked with an asterisk.
          </p>
        </div>

        {error && <div className="message error" role="alert">{error}</div>}

        {success && (
          <div className="message success" role="status">
            <strong>Application submitted</strong>
            <p>{success}</p>
            <Link href="/fashion">Explore Fashion →</Link>
          </div>
        )}

        {authLoading ? (
          <div className="auth-panel">Checking your Google account...</div>
        ) : !user ? (
          <div className="auth-panel">
            <h3>Sign in to continue</h3>
            <p>
              Your seller application will be securely connected to your Google account.
            </p>

            {!clientId ? (
              <p className="config-error">
                Google Sign-In is not configured. Please try again later.
              </p>
            ) : (
              <div className="google-button-wrap">
                <div id="google-seller-signin" />
                {loginLoading && <small>Signing in...</small>}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="account-panel">
              <div>
                <strong>Google account connected</strong>
                <p>{user.name || "Seller account"}</p>
                <small>{user.email}</small>
              </div>
              <button type="button" onClick={handleLogout} className="logout-button">
                Sign out
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <h3>01 / Applicant Information</h3>
                <div className="field-grid">
                  <label>
                    Applicant Name *
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={values.applicantName}
                      onChange={(e) => update("applicantName", e.target.value)}
                      placeholder="Your full name"
                      autoComplete="name"
                    />
                  </label>

                  <label>
                    Google Email Address
                    <input value={user.email} readOnly />
                  </label>

                  <label>
                    Phone Number *
                    <input
                      required
                      type="tel"
                      minLength={7}
                      maxLength={25}
                      value={values.phone}
                      onChange={(e) => update("phone", e.target.value)}
                      placeholder="+91 00000 00000"
                      autoComplete="tel"
                    />
                  </label>
                </div>
              </div>

              <div className="form-group">
                <h3>02 / Fashion Business Details</h3>
                <div className="field-grid">
                  <label>
                    Brand / Business Name *
                    <input
                      required
                      minLength={2}
                      maxLength={150}
                      value={values.businessName}
                      onChange={(e) => update("businessName", e.target.value)}
                      placeholder="Your fashion brand"
                    />
                  </label>

                  <label>
                    Business Type
                    <select
                      value={values.businessType}
                      onChange={(e) => update("businessType", e.target.value)}
                    >
                      <option value="">Select business type</option>
                      <option value="Clothing Brand">Clothing Brand</option>
                      <option value="Fashion Store">Fashion Store</option>
                      <option value="Footwear">Footwear</option>
                      <option value="Accessories">Accessories</option>
                      <option value="Jewellery">Jewellery</option>
                      <option value="Designer">Fashion Designer</option>
                      <option value="Other">Other Fashion Business</option>
                    </select>
                  </label>

                  <label className="full-width">
                    Business Website
                    <input
                      type="url"
                      maxLength={500}
                      value={values.websiteUrl}
                      onChange={(e) => update("websiteUrl", e.target.value)}
                      placeholder="https://example.com"
                    />
                  </label>
                </div>

                <label className="description-label">
                  Business Description *
                  <textarea
                    required
                    minLength={30}
                    maxLength={4000}
                    rows={6}
                    value={values.description}
                    onChange={(e) => update("description", e.target.value)}
                    placeholder="Describe your fashion brand, products, collections and business..."
                  />
                  <small>{values.description.length}/4000 characters (minimum 30)</small>
                </label>
              </div>

              <div className="form-group">
                <h3>03 / Social Media Links</h3>
                <div className="field-grid">
                  <label>
                    Instagram
                    <input
                      type="url"
                      maxLength={500}
                      value={values.instagram}
                      onChange={(e) => update("instagram", e.target.value)}
                      placeholder="https://instagram.com/..."
                    />
                  </label>

                  <label>
                    Facebook
                    <input
                      type="url"
                      maxLength={500}
                      value={values.facebook}
                      onChange={(e) => update("facebook", e.target.value)}
                      placeholder="https://facebook.com/..."
                    />
                  </label>

                  <label className="full-width">
                    YouTube
                    <input
                      type="url"
                      maxLength={500}
                      value={values.youtube}
                      onChange={(e) => update("youtube", e.target.value)}
                      placeholder="https://youtube.com/..."
                    />
                  </label>
                </div>
              </div>

              <div className="form-group">
                <h3>04 / Business Location</h3>
                <div className="field-grid">
                  <label className="full-width">
                    Address
                    <input
                      maxLength={500}
                      value={values.address}
                      onChange={(e) => update("address", e.target.value)}
                      placeholder="Street, area or locality"
                      autoComplete="street-address"
                    />
                  </label>

                  <label>
                    City
                    <input
                      maxLength={100}
                      value={values.city}
                      onChange={(e) => update("city", e.target.value)}
                      autoComplete="address-level2"
                    />
                  </label>

                  <label>
                    State
                    <input
                      maxLength={100}
                      value={values.state}
                      onChange={(e) => update("state", e.target.value)}
                      autoComplete="address-level1"
                    />
                  </label>

                  <label className="full-width">
                    Country
                    <input
                      required
                      maxLength={100}
                      value={values.country}
                      onChange={(e) => update("country", e.target.value)}
                      autoComplete="country-name"
                    />
                  </label>
                </div>
              </div>

              <div className="honeypot" aria-hidden="true">
                <label>
                  Website
                  <input
                    tabIndex={-1}
                    autoComplete="off"
                    value={values.website}
                    onChange={(e) => update("website", e.target.value)}
                  />
                </label>
              </div>

              <div className="review-note">
                <span>ⓘ</span>
                <p>
                  Submitting this form does not automatically activate your seller
                  account. Your application must be reviewed and approved by Dimension Nexus Admin.
                </p>
              </div>

              <button type="submit" className="submit-button" disabled={loading}>
                {loading ? "Submitting Application..." : "Submit Seller Application"}
                {!loading && <span>↗</span>}
              </button>

              <p className="form-footnote">
                By submitting, you confirm that the information provided is accurate
                and relates to a fashion business.
              </p>
            </form>
          </>
        )}
      </section>

      <footer>
        <Link href="/">DIMENSION NEXUS</Link>
        <span>Fashion Marketplace</span>
      </footer>

      <style jsx>{`
        .seller-application-page {
          min-height: 100vh;
          padding: 0 18px 45px;
          color: #edf5ff;
          background: #071525;
        }
        .topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          max-width: 1050px;
          min-height: 70px;
          margin: auto;
          border-bottom: 1px solid #20384e;
        }
        .brand {
          color: #f1f8ff;
          font-size: 13px;
          font-weight: 900;
          letter-spacing: 1px;
          text-decoration: none;
        }
        .brand span { color: #54d6d8; }
        .back-link {
          color: #9bc8d0;
          font-size: 11px;
          text-decoration: none;
        }
        .hero {
          max-width: 1050px;
          margin: 42px auto 30px;
          padding: 34px;
          border: 1px solid #285267;
          border-radius: 20px;
          background:
            radial-gradient(circle at 85% 20%, #20a7b522, transparent 35%),
            linear-gradient(125deg, #112c47, #0a192b);
        }
        .eyebrow {
          color: #6bdedc;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.5px;
        }
        .hero h1 {
          margin: 15px 0 12px;
          font-size: clamp(30px, 6vw, 52px);
          line-height: 1.13;
          letter-spacing: -1.7px;
        }
        .hero h1 span { color: #62dcd9; }
        .hero > p {
          max-width: 650px;
          color: #a3b8cc;
          font-size: 12px;
          line-height: 1.9;
        }
        .hero-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 23px;
        }
        .hero-tags span {
          padding: 7px 10px;
          border: 1px solid #31596b;
          border-radius: 20px;
          color: #8ee6df;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: .7px;
        }
        .form-section {
          max-width: 850px;
          margin: 0 auto;
          padding: 28px;
          border: 1px solid #243f57;
          border-radius: 19px;
          background: #0b1b2d;
        }
        .form-heading { margin-bottom: 25px; }
        .form-heading h2 {
          margin: 9px 0;
          font-size: 23px;
        }
        .form-heading p {
          color: #91a9c0;
          font-size: 11px;
          line-height: 1.7;
        }
        .auth-panel, .account-panel {
          padding: 18px;
          border: 1px solid #315267;
          border-radius: 12px;
          background: #10283a;
        }
        .auth-panel h3 {
          margin: 0 0 8px;
          color: #eaf7ff;
          font-size: 15px;
        }
        .auth-panel p, .account-panel p {
          color: #a5bbce;
          font-size: 11px;
          line-height: 1.7;
        }
        .google-button-wrap {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 10px;
          margin-top: 18px;
        }
        .google-button-wrap small {
          color: #8fa9bd;
          font-size: 10px;
        }
        .config-error { color: #ffb9c5 !important; }
        .account-panel {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 22px;
        }
        .account-panel strong {
          color: #75e0d9;
          font-size: 12px;
        }
        .account-panel p { margin: 5px 0 2px; }
        .account-panel small {
          color: #7fa2ba;
          font-size: 10px;
        }
        .logout-button {
          padding: 9px 13px;
          border: 1px solid #426077;
          border-radius: 8px;
          background: #0b1b2d;
          color: #c9d9e8;
          font-size: 10px;
          cursor: pointer;
        }
        .form-group {
          margin-top: 25px;
          padding-top: 22px;
          border-top: 1px solid #233d54;
        }
        .form-group h3 {
          margin: 0 0 17px;
          color: #70deda;
          font-size: 12px;
          letter-spacing: .5px;
        }
        .field-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 15px;
        }
        label {
          display: grid;
          gap: 8px;
          min-width: 0;
          color: #b8cbdc;
          font-size: 10px;
          font-weight: 750;
        }
        input, select, textarea {
          width: 100%;
          min-width: 0;
          min-height: 43px;
          padding: 11px 12px;
          border: 1px solid #2c4962;
          border-radius: 9px;
          outline: none;
          background: #081627;
          color: #edf5ff;
          font: inherit;
          font-size: 11px;
        }
        input:focus, select:focus, textarea:focus {
          border-color: #58d4d5;
          box-shadow: 0 0 0 2px #58d4d51c;
        }
        input::placeholder, textarea::placeholder { color: #627c94; }
        input[readonly] {
          color: #8edbd6;
          opacity: .9;
        }
        .full-width { grid-column: 1 / -1; }
        .description-label {
          display: grid;
          gap: 8px;
          margin-top: 16px;
        }
        textarea {
          min-height: 125px;
          resize: vertical;
          line-height: 1.7;
        }
        .description-label small {
          color: #7995ad;
          font-size: 9px;
          font-weight: 500;
        }
        .review-note {
          display: flex;
          gap: 11px;
          margin-top: 25px;
          padding: 14px;
          border: 1px solid #315267;
          border-radius: 11px;
          background: #10283a;
        }
        .review-note span {
          color: #6cdbd9;
          font-size: 17px;
        }
        .review-note p {
          margin: 0;
          color: #a5bbce;
          font-size: 10px;
          line-height: 1.8;
        }
        .submit-button {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 15px;
          width: 100%;
          min-height: 49px;
          margin-top: 20px;
          border: 1px solid #399ba5;
          border-radius: 10px;
          background: linear-gradient(100deg, #146477, #147d88);
          color: #f2ffff;
          font-size: 11px;
          font-weight: 850;
          cursor: pointer;
        }
        .submit-button:disabled {
          opacity: .6;
          cursor: wait;
        }
        .form-footnote {
          color: #7892a8;
          font-size: 9px;
          line-height: 1.7;
          text-align: center;
        }
        .message {
          margin: 15px 0;
          padding: 14px;
          border-radius: 10px;
          font-size: 11px;
          line-height: 1.7;
        }
        .message p { margin: 5px 0; }
        .message a {
          color: inherit;
          font-weight: 800;
        }
        .success {
          border: 1px solid #287b69;
          background: #10382f;
          color: #a8edda;
        }
        .error {
          border: 1px solid #824653;
          background: #3c202a;
          color: #ffb9c5;
        }
        .honeypot {
          position: absolute;
          left: -10000px;
          width: 1px;
          height: 1px;
          overflow: hidden;
        }
        footer {
          display: flex;
          justify-content: space-between;
          max-width: 1050px;
          margin: 28px auto 0;
          padding-top: 17px;
          border-top: 1px solid #20384e;
          color: #7994aa;
          font-size: 9px;
        }
        footer a {
          color: #78deda;
          text-decoration: none;
          font-weight: 850;
        }
        @media (max-width: 600px) {
          .seller-application-page { padding-inline: 13px; }
          .hero {
            margin-top: 22px;
            padding: 23px 19px;
          }
          .hero h1 { font-size: 33px; }
          .form-section { padding: 20px 15px; }
          .field-grid { grid-template-columns: 1fr; }
          .full-width { grid-column: auto; }
          .account-panel { align-items: flex-start; }
          footer { gap: 12px; }
        }
      `}</style>
    </main>
  );
}
