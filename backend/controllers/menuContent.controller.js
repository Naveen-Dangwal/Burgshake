import fs from "fs";
import path from "path";
import MenuContent from "../models/MenuContent.js";

const UPLOAD_DIR = "uploads";

/* Helper: delete a file from disk (ignore if missing) */
const removeFile = (filename) => {
  if (!filename) return;
  const filePath = path.join(UPLOAD_DIR, filename);
  fs.promises.unlink(filePath).catch(() => {}); // fire-and-forget
};

/* ────────────────────────────────────────────────────────────
   GET /api/menu-content  (public)
   ──────────────────────────────────────────────────────────── */
export const getMenuContent = async (req, res) => {
  try {
    const doc = await MenuContent.getOrCreate();

    const pages = [...doc.pages]
      .sort((a, b) => a.order - b.order)
      .map((p, i) => ({
        id: p._id,
        src: p.imageUrl,
        alt: p.alt || `Burgshake Menu Page ${i + 1}`,
        tag: p.tag || `Page ${String(i + 1).padStart(2, "0")}`,
      }));

    res.json({
      success: true,
      data: {
        pdfUrl: doc.pdfUrl || "",
        pages,
      },
    });
  } catch (error) {
    console.error("getMenuContent error:", error);
    res.status(500).json({ success: false, message: "Failed to load menu content" });
  }
};

/* ────────────────────────────────────────────────────────────
   PUT /api/menu-content/pdf  (admin)
   multipart/form-data: field "pdf"
   ──────────────────────────────────────────────────────────── */
export const uploadMenuPdf = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No PDF file provided" });
    }

    const doc = await MenuContent.getOrCreate();

    // Delete old PDF from disk
    if (doc.pdfFilename) removeFile(doc.pdfFilename);

    doc.pdfUrl = `/uploads/${req.file.filename}`;
    doc.pdfFilename = req.file.filename;
    await doc.save();

    res.json({
      success: true,
      message: "Menu PDF uploaded",
      data: { pdfUrl: doc.pdfUrl },
    });
  } catch (error) {
    console.error("uploadMenuPdf error:", error);
    res.status(500).json({ success: false, message: "Failed to upload PDF" });
  }
};

/* ────────────────────────────────────────────────────────────
   POST /api/menu-content/pages  (admin)
   multipart/form-data: field "pages" (array)
   ──────────────────────────────────────────────────────────── */
export const uploadMenuPages = async (req, res) => {
  try {
    const files = req.files || [];
    if (!files.length) {
      return res.status(400).json({ success: false, message: "No images provided" });
    }

    const doc = await MenuContent.getOrCreate();

    const maxOrder = doc.pages.reduce((max, p) => Math.max(max, p.order ?? 0), -1);

    files.forEach((file, i) => {
      const nextOrder = maxOrder + 1 + i;
      doc.pages.push({
        imageUrl: `/uploads/${file.filename}`,
        filename: file.filename,
        alt: `Burgshake Menu Page ${nextOrder + 1}`,
        tag: `Page ${String(nextOrder + 1).padStart(2, "0")}`,
        order: nextOrder,
      });
    });

    await doc.save();

    res.json({
      success: true,
      message: `${files.length} page(s) uploaded`,
      data: { count: files.length },
    });
  } catch (error) {
    console.error("uploadMenuPages error:", error);
    res.status(500).json({ success: false, message: "Failed to upload pages" });
  }
};

/* ────────────────────────────────────────────────────────────
   DELETE /api/menu-content/pages/:pageId  (admin)
   ──────────────────────────────────────────────────────────── */
export const deleteMenuPage = async (req, res) => {
  try {
    const { pageId } = req.params;
    const doc = await MenuContent.getOrCreate();

    const page = doc.pages.id(pageId);
    if (!page) {
      return res.status(404).json({ success: false, message: "Page not found" });
    }

    removeFile(page.filename);
    page.deleteOne();
    await doc.save();

    res.json({ success: true, message: "Page deleted" });
  } catch (error) {
    console.error("deleteMenuPage error:", error);
    res.status(500).json({ success: false, message: "Failed to delete page" });
  }
};

/* ────────────────────────────────────────────────────────────
   PUT /api/menu-content/pages/reorder  (admin)
   body: { order: [pageId1, pageId2, ...] }
   ──────────────────────────────────────────────────────────── */
export const reorderMenuPages = async (req, res) => {
  try {
    const { order } = req.body;
    if (!Array.isArray(order)) {
      return res.status(400).json({ success: false, message: "order must be an array of page IDs" });
    }

    const doc = await MenuContent.getOrCreate();

    order.forEach((id, index) => {
      const page = doc.pages.id(id);
      if (page) {
        page.order = index;
        page.tag = `Page ${String(index + 1).padStart(2, "0")}`;
      }
    });

    await doc.save();
    res.json({ success: true, message: "Pages reordered" });
  } catch (error) {
    console.error("reorderMenuPages error:", error);
    res.status(500).json({ success: false, message: "Failed to reorder pages" });
  }
};