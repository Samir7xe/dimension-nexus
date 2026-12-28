"use client";

import { useState } from "react";

export default function ShareGetupButton() {
  const [message, setMessage] = useState("");

  async function handleShare() {
    const shareData = {
      title: "Dimension Nexus - Complete Getup",
      text: "Explore this complete getup on Dimension Nexus.",
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareData.url);
        setMessage("Link copied!");
        window.setTimeout(() => setMessage(""), 2000);
      } else {
        setMessage("Sharing unavailable");
        window.setTimeout(() => setMessage(""), 2000);
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        setMessage("Unable to share");
        window.setTimeout(() => setMessage(""), 2000);
      }
    }
  }

  return (
    <div className="getup-share-wrap">
      <button
        type="button"
        className="getup-share-button"
        onClick={handleShare}
        aria-label="Share this Getup"
        title="Share this Getup"
      >
        <svg
          viewBox="0 0 24 24"
          width="21"
          height="21"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m8.6 13.5 6.8 4" />
          <path d="m15.4 6.5-6.8 4" />
        </svg>
      </button>

      {message && (
        <span className="getup-share-message" role="status">
          {message}
        </span>
      )}

      <style jsx>{`
        .getup-share-wrap {
          position: relative;
          flex-shrink: 0;
        }

        .getup-share-button {
          display: grid;
          width: 42px;
          height: 42px;
          place-items: center;
          border: 1px solid var(--line);
          border-radius: 9px;
          background: var(--surface-card);
          color: var(--cyan);
          cursor: pointer;
          transition:
            background .2s ease,
            border-color .2s ease,
            transform .2s ease,
            box-shadow .2s ease;
          -webkit-tap-highlight-color: transparent;
        }

        .getup-share-button:hover {
          border-color: var(--cyan);
          background: rgba(56, 223, 245, .1);
          box-shadow: 0 0 13px rgba(56, 223, 245, .16);
          transform: translateY(-2px);
        }

        .getup-share-button:active {
          transform: scale(.94);
        }

        .getup-share-button:focus-visible {
          outline: 2px solid var(--cyan);
          outline-offset: 3px;
        }

        .getup-share-message {
          position: absolute;
          top: calc(100% + 7px);
          right: 0;
          z-index: 5;
          white-space: nowrap;
          border: 1px solid var(--line);
          border-radius: 6px;
          background: var(--surface-card);
          color: var(--text);
          padding: 6px 9px;
          font-size: 10px;
        }

        @media (prefers-reduced-motion: reduce) {
          .getup-share-button {
            transition: none;
          }
        }
      `}</style>
    </div>
  );
}
