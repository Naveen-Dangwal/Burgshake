"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { api, resolveImageUrl } from "../lib/api";   // ← NEW

export default function MenuGallery() {
  const [menuImages, setMenuImages] = useState([]);     // ← was hardcoded
  const [loading, setLoading] = useState(true);         // ← NEW
  const [activeIndex, setActiveIndex] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);

  const scrollRef = useRef(null);
  const touchStartX = useRef(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  /* ── Fetch pages from backend ─────────────────────── */
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getMenuContent()
      .then((res) => {
        if (cancelled) return;
        const pages = (res?.data?.pages || []).map((p) => ({
          id: p.id,
          src: resolveImageUrl(p.src),
          alt: p.alt,
          tag: p.tag,
        }));
        setMenuImages(pages);
      })
      .catch(() => {
        if (!cancelled) setMenuImages([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const close = useCallback(() => setActiveIndex(null), []);
  const next = useCallback(
    () =>
      setActiveIndex((i) =>
        i === null ? i : (i + 1) % Math.max(1, menuImages.length)
      ),
    [menuImages.length]
  );
  const prev = useCallback(
    () =>
      setActiveIndex((i) =>
        i === null
          ? i
          : (i - 1 + menuImages.length) % Math.max(1, menuImages.length)
      ),
    [menuImages.length]
  );

  const handleScrollMetrics = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 6);
    setCanScrollRight(el.scrollLeft < maxScroll - 6);
    setScrollProgress(
      maxScroll > 0 ? Math.min(1, Math.max(0, el.scrollLeft / maxScroll)) : 1
    );
  }, []);

  useEffect(() => {
    handleScrollMetrics();
    window.addEventListener("resize", handleScrollMetrics);
    return () => window.removeEventListener("resize", handleScrollMetrics);
  }, [handleScrollMetrics, menuImages.length]);

  /* Lightbox: keyboard + body scroll lock */
  useEffect(() => {
    if (activeIndex === null) return;

    const onKey = (e) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };

    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [activeIndex, close, next, prev]);

  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const onTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 48) {
      dx < 0 ? next() : prev();
    }
    touchStartX.current = null;
  };

  const scrollRow = (direction) => {
    const el = scrollRef.current;
    if (!el) return;
    const card = el.querySelector(".menu-card");
    const step = card ? (card.getBoundingClientRect().width + 24) * 2 : 520;
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  return (
    <section className="menu-showcase" id="menu">
      <div className="showcase-header">
        <h2 className="mt-4 font-display text-3xl font-bold leading-[1.1] tracking-[-0.02em] text-neutral-950 sm:text-4xl lg:text-[2.6rem]">
          Crafted to Crave.{" "}
          <span className="font-serif italic font-normal text-brand-500">
            Built to Share.
          </span>
        </h2>
      </div>

      {/* ── Loading state ─────────────────────────────── */}
      {loading ? (
        <div className="carousel-container">
          <div className="carousel-track">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="menu-card menu-card--skeleton" aria-hidden="true">
                <div className="card-frame skeleton-frame" />
              </div>
            ))}
          </div>
        </div>
      ) : menuImages.length === 0 ? (
        /* ── Empty state ──────────────────────────────── */
        <div className="carousel-container">
          <div className="empty-state">
            <p>Our menu boards are being updated — check back soon.</p>
          </div>
        </div>
      ) : (
        /* ── Carousel ─────────────────────────────────── */
        <div className="carousel-container">
          <button
            type="button"
            className={`nav-btn nav-prev ${!canScrollLeft ? "is-muted" : ""}`}
            onClick={() => scrollRow(-1)}
            disabled={!canScrollLeft}
            aria-label="Scroll menu left"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>

          <div
            className="carousel-track"
            ref={scrollRef}
            onScroll={handleScrollMetrics}
          >
            {menuImages.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className="menu-card"
                onClick={() => setActiveIndex(index)}
                aria-label={`Open ${item.alt}`}
              >
                <div className="card-frame">
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading={index < 4 ? "eager" : "lazy"}
                  />
                  <div className="card-vignette" aria-hidden="true" />
                  <span className="card-tag">{item.tag}</span>
                  <div className="card-action" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      <line x1="11" y1="8" x2="11" y2="14" />
                      <line x1="8" y1="11" x2="14" y2="11" />
                    </svg>
                    <span>Expand Menu</span>
                  </div>
                </div>
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`nav-btn nav-next ${!canScrollRight ? "is-muted" : ""}`}
            onClick={() => scrollRow(1)}
            disabled={!canScrollRight}
            aria-label="Scroll menu right"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>

          <div className="progress-track" aria-hidden="true">
            <div
              className="progress-fill"
              style={{ width: `${Math.max(22, scrollProgress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Portal the lightbox to document.body */}
      {activeIndex !== null &&
        mounted &&
        menuImages[activeIndex] &&
        createPortal(
          <div
            className="lightbox-backdrop"
            onClick={close}
            role="dialog"
            aria-modal="true"
            aria-label={`${menuImages[activeIndex].alt} full view`}
          >
            <div className="lightbox-hud" onClick={(e) => e.stopPropagation()}>
              <div className="hud-pill">
                <span className="hud-current">
                  {String(activeIndex + 1).padStart(2, "0")}
                </span>
                <span className="hud-divider">/</span>
                <span className="hud-total">
                  {String(menuImages.length).padStart(2, "0")}
                </span>
              </div>

              <button
                type="button"
                className="hud-close"
                onClick={close}
                aria-label="Close full view"
              >
                <span>Close</span>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div
              className="lightbox-center"
              onClick={(e) => e.stopPropagation()}
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
            >
              <button
                type="button"
                className="stage-arrow stage-prev"
                onClick={prev}
                aria-label="Previous menu page"
              >
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>

              <div className="stage-frame">
                <button
                  type="button"
                  className="stage-close"
                  onClick={(e) => {
                    e.stopPropagation();
                    close();
                  }}
                  aria-label="Close full view"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>

                <img
                  key={activeIndex}
                  src={menuImages[activeIndex].src}
                  alt={menuImages[activeIndex].alt}
                  className="stage-image"
                  draggable={false}
                />
              </div>

              <button
                type="button"
                className="stage-arrow stage-next"
                onClick={next}
                aria-label="Next menu page"
              >
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>

            <div className="lightbox-footer" onClick={(e) => e.stopPropagation()}>
              <div className="pagination-dots">
                {menuImages.map((img, i) => (
                  <button
                    key={img.id}
                    type="button"
                    className={`page-dot ${i === activeIndex ? "is-active" : ""}`}
                    onClick={() => setActiveIndex(i)}
                    aria-label={`View ${img.alt}`}
                  />
                ))}
              </div>
              <p className="keyboard-tip">
                Arrow keys or swipe to browse · ESC to exit
              </p>
            </div>
          </div>,
          document.body
        )}

      <style jsx>{`
        /* ... all your existing styles stay identical ... */

        .menu-showcase {
          position: relative;
          background: linear-gradient(180deg, #fffaf4 0%, #fff3e4 100%);
          padding: 4rem 0 4.5rem;
          font-family: "Poppins", system-ui, -apple-system, sans-serif;
          overflow: hidden;
          isolation: isolate;
        }

        .showcase-header {
          position: relative;
          z-index: 1;
          max-width: 720px;
          margin: 0 auto 3rem;
          padding: 0 1.5rem;
          text-align: center;
        }

        .carousel-container {
          position: relative;
          z-index: 1;
          max-width: 1320px;
          margin: 0 auto;
          padding: 0 4rem;
        }

        .carousel-track {
          display: flex;
          gap: 1.5rem;
          overflow-x: auto;
          scroll-snap-type: x mandatory;
          scroll-behavior: smooth;
          padding: 0.75rem 0.25rem 1.5rem;
          scrollbar-width: none;
          -ms-overflow-style: none;
        }

        .carousel-track::-webkit-scrollbar { display: none; }

        .menu-card {
          position: relative;
          flex: 0 0 auto;
          width: 245px;
          height: 355px;
          padding: 6px;
          background: #ffffff;
          border: 1px solid rgba(43, 26, 15, 0.08);
          border-radius: 24px;
          cursor: pointer;
          scroll-snap-align: start;
          box-shadow:
            0 12px 30px -8px rgba(43, 26, 15, 0.14),
            0 4px 10px -2px rgba(43, 26, 15, 0.06);
          transition:
            transform 0.38s cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 0.38s ease,
            border-color 0.3s ease;
        }

        /* ── NEW: skeleton + empty ── */
        .menu-card--skeleton {
          cursor: default;
          pointer-events: none;
        }
        .skeleton-frame {
          position: relative;
          width: 100%;
          height: 100%;
          border-radius: 18px;
          background: linear-gradient(
            90deg,
            #f5ebe0 0%,
            #fdf4ea 50%,
            #f5ebe0 100%
          );
          background-size: 200% 100%;
          animation: shimmer 1.4s infinite;
        }
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .empty-state {
          max-width: 520px;
          margin: 0 auto;
          padding: 3rem 1rem;
          text-align: center;
          color: #6f5b4c;
          font-size: 0.95rem;
        }

        .menu-card:hover,
        .menu-card:focus-visible {
          transform: translateY(-8px);
          border-color: rgba(217, 79, 30, 0.45);
          box-shadow:
            0 24px 48px -12px rgba(43, 26, 15, 0.24),
            0 0 0 3px rgba(217, 79, 30, 0.14);
          outline: none;
        }

        .card-frame {
          position: relative;
          width: 100%;
          height: 100%;
          border-radius: 18px;
          overflow: hidden;
          background: #f5ebe0;
        }

        .card-frame img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .menu-card:hover .card-frame img { transform: scale(1.06); }

        .card-vignette {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            180deg,
            rgba(35, 20, 11, 0.18) 0%,
            transparent 35%,
            transparent 58%,
            rgba(35, 20, 11, 0.78) 100%
          );
          pointer-events: none;
        }

        .card-tag {
          position: absolute;
          top: 0.75rem;
          left: 0.75rem;
          padding: 0.28rem 0.65rem;
          border-radius: 999px;
          background: rgba(35, 20, 11, 0.65);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          color: #fffaf4;
          font-size: 0.68rem;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .card-action {
          position: absolute;
          left: 0.85rem;
          right: 0.85rem;
          bottom: 0.85rem;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.45rem;
          padding: 0.55rem 0.9rem;
          border-radius: 12px;
          background: rgba(255, 250, 244, 0.95);
          color: #23140b;
          font-size: 0.78rem;
          font-weight: 700;
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
          transition:
            background 0.25s ease,
            color 0.25s ease,
            transform 0.25s ease;
        }

        .menu-card:hover .card-action {
          background: #d94f1e;
          color: #ffffff;
          transform: translateY(-2px);
        }

        .nav-btn {
          position: absolute;
          top: calc(50% - 14px);
          transform: translateY(-50%);
          z-index: 4;
          width: 48px;
          height: 48px;
          border-radius: 50%;
          border: 1px solid rgba(43, 26, 15, 0.1);
          background: #ffffff;
          color: #23140b;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 10px 26px rgba(43, 26, 15, 0.14);
          transition:
            background 0.22s ease,
            color 0.22s ease,
            transform 0.22s ease,
            opacity 0.22s ease;
        }

        .nav-btn:hover:not(:disabled) {
          background: #d94f1e;
          color: #ffffff;
          border-color: #d94f1e;
          transform: translateY(-50%) scale(1.08);
        }

        .nav-btn.is-muted,
        .nav-btn:disabled {
          opacity: 0.32;
          cursor: not-allowed;
        }

        .nav-prev { left: 0.75rem; }
        .nav-next { right: 0.75rem; }

        .progress-track {
          max-width: 220px;
          height: 4px;
          margin: 0.75rem auto 0;
          background: rgba(43, 26, 15, 0.1);
          border-radius: 999px;
          overflow: hidden;
        }

        .progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #d94f1e, #ff9a3c);
          border-radius: 999px;
          transition: width 0.2s ease-out;
        }

        /* ============ LIGHTBOX ============ */
        .lightbox-backdrop {
          position: fixed;
          inset: 0;
          z-index: 2147483000;
          isolation: isolate;
          background: rgba(24, 13, 7, 0.86);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 1.25rem 1.5rem;
          animation: fadeIn 0.22s ease;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .lightbox-hud {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
          z-index: 2;
        }

        .hud-pill {
          display: inline-flex;
          align-items: baseline;
          gap: 0.35rem;
          padding: 0.5rem 1rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.14);
          color: #fffaf4;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
        }

        .hud-current {
          color: #ff9a3c;
          font-size: 1.05rem;
        }

        .hud-divider,
        .hud-total {
          font-size: 0.85rem;
          opacity: 0.65;
        }

        .hud-close {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          padding: 0.55rem 1rem;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.18);
          background: rgba(255, 255, 255, 0.12);
          color: #ffffff;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.2s ease, transform 0.2s ease;
        }

        .hud-close:hover {
          background: #d94f1e;
          border-color: #d94f1e;
          transform: scale(1.04);
        }

        .lightbox-center {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 1;
          min-height: 0;
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
        }

        .stage-frame {
          position: relative;
          padding: 6px;
          border-radius: 20px;
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.18);
          box-shadow: 0 32px 90px rgba(0, 0, 0, 0.6);
        }

        .stage-close {
          position: absolute;
          top: -12px;
          right: -12px;
          z-index: 5;
          width: 38px;
          height: 38px;
          border-radius: 50%;
          border: 2px solid rgba(255, 255, 255, 0.85);
          background: #d94f1e;
          color: #ffffff;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow:
            0 10px 26px rgba(0, 0, 0, 0.45),
            0 0 0 4px rgba(217, 79, 30, 0.25);
          transition:
            background 0.22s ease,
            transform 0.22s ease,
            box-shadow 0.22s ease;
        }

        .stage-close:hover {
          background: #b83812;
          transform: scale(1.1) rotate(90deg);
          box-shadow:
            0 14px 32px rgba(0, 0, 0, 0.55),
            0 0 0 4px rgba(217, 79, 30, 0.35);
        }

        .stage-image {
          display: block;
          max-width: min(86vw, 960px);
          max-height: 74vh;
          width: auto;
          height: auto;
          object-fit: contain;
          border-radius: 14px;
          animation: zoomIn 0.3s cubic-bezier(0.22, 1, 0.36, 1);
          user-select: none;
        }

        @keyframes zoomIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        .stage-arrow {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          width: 50px;
          height: 50px;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.2);
          background: rgba(255, 255, 255, 0.12);
          backdrop-filter: blur(8px);
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.2s ease, transform 0.2s ease;
        }

        .stage-arrow:hover {
          background: #d94f1e;
          border-color: #d94f1e;
          transform: translateY(-50%) scale(1.08);
        }

        .stage-prev { left: 0.5rem; }
        .stage-next { right: 0.5rem; }

        .lightbox-footer {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.65rem;
          z-index: 2;
        }

        .pagination-dots {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .page-dot {
          width: 8px;
          height: 8px;
          border-radius: 999px;
          border: none;
          padding: 0;
          background: rgba(255, 255, 255, 0.35);
          cursor: pointer;
          transition: width 0.28s ease, background 0.28s ease;
        }

        .page-dot.is-active {
          width: 28px;
          background: linear-gradient(90deg, #d94f1e, #ff9a3c);
        }

        .keyboard-tip {
          margin: 0;
          font-size: 0.7rem;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: rgba(255, 250, 244, 0.6);
        }

        @media (max-width: 900px) {
          .carousel-container { padding: 0 3rem; }
          .menu-card {
            width: 210px;
            height: 305px;
          }
        }

        @media (max-width: 560px) {
          .menu-showcase { padding: 3.5rem 0 3rem; }
          .showcase-header { margin-bottom: 2rem; }
          .carousel-container { padding: 0 1rem; }
          .carousel-track {
            gap: 0.9rem;
            padding-left: 0.25rem;
            padding-right: 0.25rem;
          }
          .menu-card {
            width: 185px;
            height: 270px;
            border-radius: 20px;
            padding: 5px;
          }
          .card-frame { border-radius: 15px; }
          .nav-btn { display: none; }
          .stage-close {
            top: -10px;
            right: -10px;
            width: 34px;
            height: 34px;
          }
          .stage-close svg { width: 15px; height: 15px; }
          .stage-arrow { width: 40px; height: 40px; }
          .stage-image { max-width: 90vw; max-height: 68vh; }
          .keyboard-tip { display: none; }
        }

        @media (prefers-reduced-motion: reduce) {
          .menu-card,
          .card-frame img,
          .stage-image {
            transition: none !important;
            animation: none !important;
          }
        }
      `}</style>
    </section>
  );
}