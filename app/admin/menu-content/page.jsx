"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  FileText,
  Upload,
  Trash2,
  ArrowUp,
  ArrowDown,
  Loader2,
  RefreshCw,
  ExternalLink,
  ImagePlus,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";

/* ── Toast (inline, no deps) ─────────────────────────── */
function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onClose, 3200);
    return () => clearTimeout(t);
  }, [toast, onClose]);

  if (!toast) return null;

  const ok = toast.type === "success";
  return (
    <div className="fixed bottom-6 right-6 z-[100] animate-[slideUp_0.25s_ease]">
      <div
        className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-2xl ${
          ok ? "bg-emerald-600" : "bg-red-600"
        }`}
      >
        {ok ? (
          <CheckCircle2 className="h-4 w-4" />
        ) : (
          <AlertTriangle className="h-4 w-4" />
        )}
        {toast.message}
      </div>
    </div>
  );
}

export default function MenuContentPage() {
  const [loading, setLoading] = useState(true);
  const [pdfUrl, setPdfUrl] = useState("");
  const [pages, setPages] = useState([]);

  const [pdfUploading, setPdfUploading] = useState(false);
  const [pagesUploading, setPagesUploading] = useState(false);
  const [busyPageId, setBusyPageId] = useState(null);

  const [toast, setToast] = useState(null);

  const pdfInputRef = useRef(null);
  const pagesInputRef = useRef(null);

  const showToast = (message, type = "success") =>
    setToast({ message, type });

  /* ── Load ─────────────────────────────────────────── */
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/menu-content`, {
        credentials: "include",
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Failed to load");
      setPdfUrl(json.data.pdfUrl || "");
      setPages(json.data.pages || []);
    } catch (err) {
      showToast(err.message || "Failed to load menu content", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /* ── Upload PDF ───────────────────────────────────── */
  const onPdfSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // reset input so same file can be re-picked
    if (!file) return;

    if (file.type !== "application/pdf") {
      showToast("Please select a PDF file", "error");
      return;
    }

    setPdfUploading(true);
    try {
      const fd = new FormData();
      fd.append("pdf", file);

      const res = await fetch(`${API_BASE}/api/menu-content/pdf`, {
        method: "PUT",
        credentials: "include",
        body: fd,
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Upload failed");

      setPdfUrl(json.data.pdfUrl);
      showToast("Menu PDF updated");
    } catch (err) {
      showToast(err.message || "PDF upload failed", "error");
    } finally {
      setPdfUploading(false);
    }
  };

  /* ── Upload page images ───────────────────────────── */
  const onPagesSelected = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    setPagesUploading(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append("pages", f));

      const res = await fetch(`${API_BASE}/api/menu-content/pages`, {
        method: "POST",
        credentials: "include",
        body: fd,
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Upload failed");

      showToast(`${files.length} page(s) uploaded`);
      await load();
    } catch (err) {
      showToast(err.message || "Page upload failed", "error");
    } finally {
      setPagesUploading(false);
    }
  };

  /* ── Delete one page ──────────────────────────────── */
  const deletePage = async (pageId) => {
    if (!confirm("Delete this menu page?")) return;
    setBusyPageId(pageId);
    try {
      const res = await fetch(
        `${API_BASE}/api/menu-content/pages/${pageId}`,
        { method: "DELETE", credentials: "include" }
      );
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Delete failed");

      setPages((prev) => prev.filter((p) => p.id !== pageId));
      showToast("Page deleted");
    } catch (err) {
      showToast(err.message || "Delete failed", "error");
    } finally {
      setBusyPageId(null);
    }
  };

  /* ── Reorder (swap with neighbor) ─────────────────── */
  const move = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= pages.length) return;

    const next = [...pages];
    [next[index], next[target]] = [next[target], next[index]];

    // Optimistic update
    setPages(next);
    setBusyPageId("reorder");

    try {
      const res = await fetch(`${API_BASE}/api/menu-content/pages/reorder`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order: next.map((p) => p.id) }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Reorder failed");

      // Refresh tags ("Page 01", "Page 02"...) from server
      await load();
    } catch (err) {
      showToast(err.message || "Reorder failed", "error");
      await load(); // revert to server state
    } finally {
      setBusyPageId(null);
    }
  };

  /* ── Render ───────────────────────────────────────── */
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Header */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-3xl">
            Menu Content
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Manage the full-menu PDF (navbar "View Menu") and the menu page
            images shown on the site.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:border-brand-300 hover:text-brand-600"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {/* ── PDF section ─────────────────────────────────── */}
      <section className="mb-10 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <FileText className="h-4.5 w-4.5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-neutral-900">
              Full Menu PDF
            </h2>
            <p className="text-xs text-neutral-500">
              Opened by the "View Menu" link in the navbar.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex-1 rounded-xl border border-dashed border-neutral-300 bg-neutral-50 p-4">
            {pdfUrl ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <FileText className="h-5 w-5 shrink-0 text-red-500" />
                  <span className="truncate text-sm font-semibold text-neutral-800">
                    {pdfUrl.split("/").pop()}
                  </span>
                </div>
                <a
                  href={`${API_BASE}${pdfUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-neutral-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View
                </a>
              </div>
            ) : (
              <p className="text-sm text-neutral-500">
                No PDF uploaded yet.
              </p>
            )}
          </div>

          <input
            ref={pdfInputRef}
            type="file"
            accept="application/pdf"
            onChange={onPdfSelected}
            className="hidden"
          />
          <button
            type="button"
            disabled={pdfUploading}
            onClick={() => pdfInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-brand-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-brand-500/30 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pdfUploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {pdfUrl ? "Replace PDF" : "Upload PDF"}
          </button>
        </div>
      </section>

      {/* ── Pages section ───────────────────────────────── */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <ImagePlus className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-neutral-900">
                Menu Pages
              </h2>
              <p className="text-xs text-neutral-500">
                {pages.length} page{pages.length === 1 ? "" : "s"} · shown in
                the gallery carousel
              </p>
            </div>
          </div>

          <input
            ref={pagesInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={onPagesSelected}
            className="hidden"
          />
          <button
            type="button"
            disabled={pagesUploading}
            onClick={() => pagesInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-brand-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-brand-500/30 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pagesUploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            Upload Pages
          </button>
        </div>

        {pages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50 p-10 text-center">
            <ImagePlus className="mx-auto h-8 w-8 text-neutral-300" />
            <p className="mt-3 text-sm font-semibold text-neutral-600">
              No pages yet
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Upload one or more menu page images to get started.
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pages.map((page, index) => {
              const busy = busyPageId === page.id || busyPageId === "reorder";
              return (
                <li
                  key={page.id}
                  className="group relative overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50"
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-neutral-100">
                    <img
                      src={`${API_BASE}${page.src}`}
                      alt={page.alt}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute left-2 top-2 rounded-full bg-neutral-950/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
                      {page.tag}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-neutral-200 bg-white px-3 py-2.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busy || index === 0}
                        onClick={() => move(index, -1)}
                        aria-label="Move up"
                        className="grid h-8 w-8 place-items-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busy || index === pages.length - 1}
                        onClick={() => move(index, 1)}
                        aria-label="Move down"
                        className="grid h-8 w-8 place-items-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => deletePage(page.id)}
                      aria-label="Delete page"
                      className="grid h-8 w-8 place-items-center rounded-lg text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {busyPageId === page.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <style jsx>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}