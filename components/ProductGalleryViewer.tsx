
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

type GalleryItem = {
  id: string;
  name: string;
  altText: string | null;
  mediaType: string;
  mimeType: string | null;
  url: string | null;
};

type Props = {
  items: GalleryItem[];
  productName: string;
};

export default function ProductGalleryViewer({
  items,
  productName,
}: Props) {
  const images = items.filter(
    (item) => item.mediaType === "IMAGE" && item.url
  );

  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const touchStartRef = useRef<number | null>(null);
  const previousBodyOverflowRef = useRef<string | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const close = useCallback(() => {
    setActiveIndex(null);
  }, []);

  const previous = useCallback(() => {
    setActiveIndex((current) => {
      if (current === null || images.length < 2) return current;

      return (current - 1 + images.length) % images.length;
    });
  }, [images.length]);

  const next = useCallback(() => {
    setActiveIndex((current) => {
      if (current === null || images.length < 2) return current;

      return (current + 1) % images.length;
    });
  }, [images.length]);

  // Keep the selected image index valid if the gallery changes.
  useEffect(() => {
    setActiveIndex((current) => {
      if (current === null) return null;

      if (images.length === 0) return null;

      return Math.min(current, images.length - 1);
    });
  }, [images.length]);

  // Keyboard navigation and scroll locking while the lightbox is open.
  useEffect(() => {
    if (activeIndex === null) return;

    previousBodyOverflowRef.current = document.body.style.overflow;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    document.body.style.overflow = "hidden";

    closeButtonRef.current?.focus();

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        previous();
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        next();
      }
    }

    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("keydown", handleKey);

      document.body.style.overflow =
        previousBodyOverflowRef.current ?? "";

      previousFocusRef.current?.focus();

      previousBodyOverflowRef.current = null;
      previousFocusRef.current = null;
    };
  }, [activeIndex, close, next, previous]);

  if (images.length === 0) return null;

  const activeImage =
    activeIndex === null ? null : images[activeIndex];

  function handleTouchStart(
    event: React.TouchEvent<HTMLDivElement>
  ) {
    touchStartRef.current =
      event.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(
    event: React.TouchEvent<HTMLDivElement>
  ) {
    const start = touchStartRef.current;
    const end = event.changedTouches[0]?.clientX;

    touchStartRef.current = null;

    if (start === null || end === undefined) return;

    const difference = end - start;

    if (Math.abs(difference) < 55) return;

    if (difference > 0) {
      previous();
    } else {
      next();
    }
  }

  function handleTouchCancel() {
    touchStartRef.current = null;
  }

  return (
    <>
      <div className="gallery-viewer-grid">
        {images.map((item, index) => (
          <button
            type="button"
            className="gallery-viewer-thumb"
            key={item.id}
            onClick={() => {
              previousFocusRef.current =
                document.activeElement instanceof HTMLElement
                  ? document.activeElement
                  : null;

              setActiveIndex(index);
            }}
            aria-label={`Open image ${index + 1} of ${images.length}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.url!}
              alt={item.altText || item.name || productName}
              loading={index < 2 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "auto"}
              decoding="async"
            />

            <span>VIEW ↗</span>
          </button>
        ))}
      </div>

      {activeImage && (
        <div
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${productName} image gallery`}
          onClick={close}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchCancel}
        >
          <div className="gallery-lightbox-top">
            <span>{productName}</span>

            <span>
              {(activeIndex ?? 0) + 1} / {images.length}
            </span>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={close}
              aria-label="Close gallery"
            >
              ×
            </button>
          </div>

          <button
            type="button"
            className="gallery-lightbox-arrow gallery-previous"
            onClick={(event) => {
              event.stopPropagation();
              previous();
            }}
            aria-label="Previous image"
          >
            ‹
          </button>

          <div
            className="gallery-lightbox-image"
            onClick={(event) => event.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeImage.url!}
              alt={activeImage.altText || activeImage.name || productName}
              decoding="async"
              draggable={false}
            />
          </div>

          <button
            type="button"
            className="gallery-lightbox-arrow gallery-next"
            onClick={(event) => {
              event.stopPropagation();
              next();
            }}
            aria-label="Next image"
          >
            ›
          </button>

          <div className="gallery-lightbox-caption">
            {activeImage.altText || activeImage.name || productName}
          </div>
        </div>
      )}

      <style jsx>{`
        .gallery-viewer-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 13px;
        }

        .gallery-viewer-thumb {
          position: relative;
          min-width: 0;
          height: 190px;
          padding: 0;
          overflow: hidden;
          border: 1px solid #29465d;
          border-radius: 11px;
          background: #091a2d;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          touch-action: manipulation;
        }

        .gallery-viewer-thumb img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform .25s ease;
        }

        .gallery-viewer-thumb:hover img {
          transform: scale(1.04);
        }

        .gallery-viewer-thumb span {
          position: absolute;
          right: 9px;
          bottom: 9px;
          padding: 6px 9px;
          border: 1px solid rgba(255,255,255,.2);
          border-radius: 5px;
          background: rgba(3,15,25,.8);
          color: #c4f5f4;
          font-size: 9px;
          font-weight: 800;
        }

        .gallery-lightbox {
          position: fixed;
          z-index: 9999;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 65px 55px;
          overflow: hidden;
          background: rgba(1, 8, 15, .97);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          touch-action: pan-y;
          overscroll-behavior: contain;
        }

        .gallery-lightbox-top {
          position: absolute;
          top: 0;
          right: 0;
          left: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          min-height: 58px;
          padding: 0 20px;
          border-bottom: 1px solid rgba(169,220,220,.15);
          color: #b8d6d9;
          font-size: 11px;
        }

        .gallery-lightbox-top button {
          flex: 0 0 auto;
          width: 35px;
          height: 35px;
          border: 1px solid rgba(56,223,245,.3);
          border-radius: 50%;
          background: transparent;
          color: #e5ffff;
          font-size: 25px;
          cursor: pointer;
          touch-action: manipulation;
        }

        .gallery-lightbox-image {
          display: grid;
          width: 100%;
          height: 100%;
          min-width: 0;
          min-height: 0;
          place-items: center;
        }

        .gallery-lightbox-image img {
          display: block;
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
          border-radius: 5px;
          user-select: none;
          -webkit-user-drag: none;
        }

        .gallery-lightbox-arrow {
          position: absolute;
          z-index: 2;
          top: 50%;
          width: 42px;
          height: 52px;
          transform: translateY(-50%);
          border: 1px solid rgba(56,223,245,.3);
          border-radius: 9px;
          background: rgba(8,35,47,.8);
          color: #b4f1f1;
          font-size: 35px;
          cursor: pointer;
          touch-action: manipulation;
        }

        .gallery-previous {
          left: 12px;
        }

        .gallery-next {
          right: 12px;
        }

        .gallery-lightbox-caption {
          position: absolute;
          bottom: 15px;
          left: 0;
          width: 100%;
          padding: 0 20px;
          color: #9bb4b9;
          font-size: 10px;
          text-align: center;
          pointer-events: none;
        }

        @media (max-width: 600px) {
          .gallery-viewer-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .gallery-viewer-thumb {
            height: 155px;
          }

          .gallery-lightbox {
            padding: 65px 12px;
          }

          .gallery-lightbox-arrow {
            width: 34px;
            height: 43px;
            font-size: 28px;
          }

          .gallery-previous {
            left: 5px;
          }

          .gallery-next {
            right: 5px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .gallery-viewer-thumb img {
            transition: none;
          }
        }
      `}</style>
    </>
  );
}
