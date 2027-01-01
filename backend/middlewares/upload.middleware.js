import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { ApiError } from "../utils/ApiError.js";

const UPLOAD_DIR = "uploads";
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    const name = crypto.randomBytes(16).toString("hex");
    cb(null, `${Date.now()}-${name}${ext}`);
  },
});

/* ───────────── existing image filter (unchanged) ───────────── */
const ALLOWED_IMAGES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

const fileFilter = (req, file, cb) => {
  if (ALLOWED_IMAGES.includes(file.mimetype)) cb(null, true);
  else cb(new ApiError(400, "Only image files allowed (jpg, png, webp, gif)"));
};

/* ───────────── NEW: PDF filter ───────────── */
const pdfFilter = (req, file, cb) => {
  if (file.mimetype === "application/pdf") cb(null, true);
  else cb(new ApiError(400, "Only PDF files are allowed"));
};

const limits = { fileSize: 5 * 1024 * 1024 }; // 5MB

/* ───────────── existing exports (unchanged) ───────────── */
export const uploadSingleMiddleware = multer({
  storage,
  fileFilter,
  limits,
}).single("file");

export const uploadMultipleMiddleware = multer({
  storage,
  fileFilter,
  limits,
}).array("files", 10);

/* ───────────── NEW exports for menu content ───────────── */

/**
 * Single menu PDF → multipart field name: "pdf"
 * 15 MB limit (menu PDFs can be large)
 */
export const uploadMenuPdfMiddleware = multer({
  storage,
  fileFilter: pdfFilter,
  limits: { fileSize: 15 * 1024 * 1024 },
}).single("pdf");

/**
 * Multiple menu page images → multipart field name: "pages"
 * Up to 20 files, 5 MB each
 */
export const uploadMenuPagesMiddleware = multer({
  storage,
  fileFilter,
  limits,
}).array("pages", 20);