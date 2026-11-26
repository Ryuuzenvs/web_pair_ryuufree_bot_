
# 🏛️ System Architecture - RyuuBot WaaS (WhatsApp-as-a-Service)

Dokumen ini menjelaskan struktur arsitektur sistem, aliran data (data flow), sistem autentikasi admin, serta fitur Blacklist Management untuk **RyuuBot Free Pairing Service**.

---

## 📐 High-Level Overview

Sistem dibagi menjadi 2 service utama yang terpisah untuk menjaga keamanan, efisiensi memori (RAM 6GB), dan fleksibilitas deployment:

1. **Bot Engine Service (`/botwa`)** -> Berjalan di Panel/VPS.
2. **Web Gateway & UI Service (`/webbotgratis`)** -> Berjalan di Local Homeserver/Laptop via Cloudflare Tunnel.


```

[ User / Admin ]
│
▼ (HTTPS / Cloudflare Tunnel)
┌──────────────────────────────────────────────────────────┐
│             FRONTEND (HTML5 + Bootstrap 5 CDN)           │
│                    (/webbotgratis/frontend)             │
│   - Landing & Pairing UI (`index.html`)                  │
│   - Admin Login UI (`login.html`)                        │
│   - Admin Dashboard UI (`dashboard.html`)                │
└──────────────────────────┬───────────────────────────────┘
│ (Fetch API)
▼
┌──────────────────────────────────────────────────────────┐
│                BACKEND GATEWAY (Express.js)               │
│                    (/webbotgratis/backend)              │
│   - Session Handling / Admin Token Validation            │
└──────────────────────────┬───────────────────────────────┘
│ (HTTP REST API + X-API-KEY)
▼ (Cloudflare Tunnel / Public IP)
┌──────────────────────────────────────────────────────────┐
│              BOT ENGINE + BAILEYS + API SERVER           │
│                           (/botwa)                       │
│  - Storage: `jadibot.json`, `blacklist.json`, `admin.json`│
│  - Baileys Session Manager (`./session/628xxx`)          │
└──────────────────────────┘

```

---

## 📁 File Structure & Tech Stack Breakdown

### 1. `/botwa` (Main Bot Engine & API)
* **Tech Stack:** Node.js (Vanilla), Baileys (`@whiskeysockets/baileys`), Express.js (API Layer), File-based JSON Storage.
* **Database JSON Files (`/botwa/database/`):**
  * `jadibot.json` -> Menyimpan status slot bot aktif/inaktif (Max 5 slot).
  * `blacklist.json` -> Menyimpan daftar nomor WhatsApp yang di-ban.
  * `admin.json` -> Menyimpan kredensial Admin (Username & Hashed Password / Plain Secret).
* **Structure:**
  ```text
  /botwa
  ├── config.js
  ├── database/
  │   ├── jadibot.json          # Status slot aktif
  │   ├── blacklist.json        # Array nomor ter-ban ["628xxx", "628yyy"]
  │   └── admin.json            # Credentials Admin
  ├── lib/
  │   ├── connection.js
  │   └── jadibot.js
  ├── plugins/
  │   └── jadibot.js            # Plugin command .jadibot via WA
  ├── session/                  # Folder session Baileys dinamis
  ├── api.js                    # Express.js REST API Server
  └── index.js                  # Entry point bot utama

```

---

### 2. `/webbotgratis` (Web Pairing & Admin UI)

* **Tech Stack:**
* **Frontend:** HTML5, Bootstrap 5.3 (via CDN), JS Vanilla (`fetch`).
* **Backend:** Express.js (Node.js).


* **Routes UI:**
* `GET /` -> Public Landing Page (Form Pairing Kode + Checkbox ToS).
* `GET /login_admin` -> Page Form Login Admin.
* `GET /dashboard` -> Page Dashboard Admin (Input Form Tambah/Hapus Blacklist & Monitor Slot Bot).


* **Structure:**
```text
/webbotgratis
├── backend/
│   ├── .env                  # API Key & Bot Engine Endpoint URL
│   ├── server.js             # Express Gateway & Route Handler
│   └── package.json
└── frontend/
    ├── index.html            # Public Pairing UI
    ├── login.html            # Admin Login UI
    ├── dashboard.html        # Admin Dashboard UI
    └── js/
        ├── main.js           # Client logic Pairing
        └── admin.js          # Client logic Login & Blacklist Management

```



---

## 🔄 Alur Fitur Validasi Blacklist (Banning System)

1. **User Request Pairing:** User memasukkan nomor HP (`628123456789`) di `index.html`.
2. **Blacklist Check:** Sebelum memanggil fungsi Baileys `requestPairingCode()`, sistem memeriksa nomor target di `database/blacklist.json`.
3. **Execution Decision:**
* **Jika nomor ADA di blacklist:** Bot Engine menolak request dan mengembalikan HTTP 403 Forbidden:
`{ status: false, message: "Nomor Anda telah diblokir dari layanan bot gratisan ini." }`
* **Jika nomor TIDAK ADA di blacklist:** Sistem melanjutkannya ke pengecekan kuota slot (< 5) dan pembuatan kode pairing.



---

## 🛡️ Admin Authentication & Blacklist Management Flow

### 1. Login Admin (`/login_admin`)

* Admin memasukkan Username & Password di `login.html`.
* Frontend melakukan POST ke `/api/admin/login`.
* Backend mencocokkan kredensial dengan `database/admin.json`. Jika valid, Backend mengembalikan **Admin Session Token**.

### 2. Dashboard Blacklist Control (`/dashboard`)

* Admin dapat melihat daftar nomor ter-ban.
* Admin dapat memasukkan nomor baru ke Form Blacklist -> POST `/api/admin/blacklist/add`.
* Admin dapat menghapus nomor dari daftar ban -> POST `/api/admin/blacklist/remove`.
* Data langsung diperbarui di `database/blacklist.json` secara *real-time*.

---

## 🔒 Security & Optimization Principles

1. **Bootstrap 5 via CDN:** Tanpa bundler (Webpack/Vite), tanpa CSS custom berat, *zero compile time*.
2. **JSON File Storage:** Bebas *overhead* RAM dari MySQL/Postgres. Pembacaan file bersifat *asynchronous* (`fs.promises`).
3. **Blacklist Early Intercept:** Pengecekan blacklist dilakukan di detik pertama API dipanggil untuk menghemat beban CPU & alokasi Baileys socket.

```

---

### Struktur Data `database/blacklist.json` & `database/admin.json`

**`database/blacklist.json`:**
```json
[
  {
    "phoneNumber": "6281234567890",
    "reason": "Spamming Command / Abusive",
    "bannedAt": "2026-11-03T12:00:00Z"
  }
]

```

**`database/admin.json`:**

```json
{
  "username": "ryuu_admin",
  "password": "SUPER_SECRET_PASSWORD_123"
}

