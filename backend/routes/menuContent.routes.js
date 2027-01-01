import { Router } from "express";
import {
  uploadMenuPdfMiddleware,
  uploadMenuPagesMiddleware,
} from "../middlewares/upload.middleware.js"; // ← your existing file
import {
  getMenuContent,
  uploadMenuPdf,
  uploadMenuPages,
  deleteMenuPage,
  reorderMenuPages,
} from "../controllers/menuContent.controller.js";
// import { protect, adminOnly } from "../middleware/auth.js"; // ← your auth

const router = Router();

/* Public */
router.get("/", getMenuContent);

/* Admin */
router.put(
  "/pdf",
  // protect, adminOnly,
  uploadMenuPdfMiddleware,
  uploadMenuPdf
);

router.post(
  "/pages",
  // protect, adminOnly,
  uploadMenuPagesMiddleware,
  uploadMenuPages
);

router.delete(
  "/pages/:pageId",
  // protect, adminOnly,
  deleteMenuPage
);

router.put(
  "/pages/reorder",
  // protect, adminOnly,
  reorderMenuPages
);

export default router;