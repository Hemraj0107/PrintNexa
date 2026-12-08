const express = require("express");
const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const controller = require("../controllers/orderController");
const { requireAdmin } = require("../middleware/auth");
const router = express.Router();
const uploadDir = path.join(__dirname, "..", "uploads");
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`);
  }
});
const maxMb = Number(process.env.MAX_UPLOAD_MB || 20);
const upload = multer({
  storage,
  limits: { fileSize: maxMb * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const pdf = file.mimetype === "application/pdf" && ext === ".pdf";
    const image = ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype) && [".jpg", ".jpeg", ".png", ".webp"].includes(ext);
    cb(pdf || image ? null : new Error("Upload a PDF, JPG, PNG or WebP file."), pdf || image);
  }
});
router.post("/", upload.single("artwork"), controller.createOrder);
router.get("/:id", controller.getPublicOrder);
router.get("/:id/file", requireAdmin, controller.downloadOrderFile);
module.exports = { router, upload };
