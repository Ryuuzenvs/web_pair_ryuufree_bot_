import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import cors from "cors";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4000;
const BOT_ENGINE_URL = process.env.BOT_ENGINE_URL || "http://localhost:3000";
const API_SECRET_KEY = process.env.API_SECRET_KEY || "RYUU_SECRET_KEY_12345";

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../frontend")));

const forwardToEngine = async (endpoint, method, body = null) => {
  const options = {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-API-KEY": API_SECRET_KEY,
    },
  };
  if (body) options.body = JSON.stringify(body);

  const response = await fetch(`${BOT_ENGINE_URL}${endpoint}`, options);
  return await response.json();
};

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/index.html"));
});

app.get("/login_admin", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/login.html"));
});

app.get("/dashboard", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/dashboard.html"));
});

app.post("/api/pairing", async (req, res) => {
  const phoneNumber = req.body?.phoneNumber ? String(req.body.phoneNumber).replace(/\D/g, "") : "";
  if (!phoneNumber.startsWith("62") && !phoneNumber.startsWith("60")) {
    return res.status(400).json({
      status: false,
      message: "Nomor WhatsApp wajib diawali dengan 62 atau 60.",
    });
  }

  try {
    const data = await forwardToEngine("/api/jadibot/request-code", "POST", {
      ...req.body,
      phoneNumber,
    });
    res.json(data);
  } catch (err) {
    res.status(500).json({ status: false, message: "Gagal terhubung ke Bot Engine Server." });
  }
});

app.post("/api/admin/login", async (req, res) => {
  try {
    const data = await forwardToEngine("/api/admin/login", "POST", req.body);
    res.json(data);
  } catch (err) {
    res.status(500).json({ status: false, message: "Gagal terhubung ke Server Login." });
  }
});

app.get("/api/admin/blacklist", async (req, res) => {
  try {
    const data = await forwardToEngine("/api/admin/blacklist", "GET");
    res.json(data);
  } catch (err) {
    res.status(500).json({ status: false, message: "Gagal mengambil data blacklist." });
  }
});

app.post("/api/admin/blacklist/add", async (req, res) => {
  try {
    const data = await forwardToEngine("/api/admin/blacklist/add", "POST", req.body);
    res.json(data);
  } catch (err) {
    res.status(500).json({ status: false, message: "Gagal menambahkan blacklist." });
  }
});

app.post("/api/admin/blacklist/remove", async (req, res) => {
  try {
    const data = await forwardToEngine("/api/admin/blacklist/remove", "POST", req.body);
    res.json(data);
  } catch (err) {
    res.status(500).json({ status: false, message: "Gagal menghapus blacklist." });
  }
});

app.listen(PORT, () => {
  console.log(`🌐 Web Gateway Server Running on http://localhost:${PORT}`);
});
