const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const QRCode = require("qrcode");
const controller = require("../controllers/orderController");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

router.post("/login", async (req, res) => {
  const username = String(req.body.username || "");
  const password = String(req.body.password || "");
  const expectedUser = process.env.ADMIN_USERNAME || "admin";
  const expectedPassword = process.env.ADMIN_PASSWORD || "";

  if (!expectedPassword || username !== expectedUser) {
    return res.status(401).json({ error: "Invalid username or password." });
  }

  const valid = await bcrypt.compare(password, await bcrypt.hash(expectedPassword, 10));
  if (!valid) return res.status(401).json({ error: "Invalid username or password." });

  const token = jwt.sign({ role: "admin", username }, process.env.JWT_SECRET, { expiresIn: "8h" });
  res.json({ token, username });
});

router.get("/shop-qr", requireAdmin, async (req, res, next) => {
  try {
    const configuredBase = String(process.env.PUBLIC_BASE_URL || "").trim().replace(/\/$/, "");
    const baseUrl = configuredBase || `${req.protocol}://${req.get("host")}`;
    const targetUrl = `${baseUrl}/upload.html`;
    const dataUrl = await QRCode.toDataURL(targetUrl, { errorCorrectionLevel: "H", margin: 2, width: 640, color: { dark: "#172033", light: "#ffffff" } });
    res.json({ targetUrl, dataUrl, configured: Boolean(configuredBase) });
  } catch (error) { next(error); }
});

router.get("/orders", requireAdmin, controller.listOrders);
router.patch("/orders/:id/status", requireAdmin, controller.updatePrintStatus);

module.exports = router;
