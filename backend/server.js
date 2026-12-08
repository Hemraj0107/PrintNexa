require("dotenv").config();
const express = require("express");
const http = require("http");
const path = require("path");
const fs = require("fs");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { Server } = require("socket.io");
const { initializeDatabase } = require("./config/database");
const { router: orderRoutes } = require("./routes/orderRoutes");
const adminRoutes = require("./routes/adminRoutes");

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
  console.error("Set a JWT_SECRET of at least 24 characters in your .env file.");
  process.exit(1);
}

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const uploadDir = path.join(__dirname, "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/api", rateLimit({ windowMs: 60 * 1000, limit: 120 }));
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", app: "printNexa", database: "ready" });
});

app.use(express.static(path.join(__dirname, "..", "frontend")));

app.use((err, req, res, next) => {
  console.error(err.message);
  if (err.code === "LIMIT_FILE_SIZE") return res.status(413).json({ error: "File is too large." });
  return res.status(400).json({ error: err.message || "Request failed." });
});

async function start() {
  await initializeDatabase();
  const port = Number(process.env.PORT || 5000);
  server.listen(port, () => {
    console.log(`printNexa running at http://localhost:${port}`);
    console.log(`Demo payments: ${process.env.DEMO_PAYMENTS === "true" ? "ON (no money collected)" : "OFF"}`);
  });
}

start().catch(error => {
  console.error("Startup failed:", error);
  process.exit(1);
});
