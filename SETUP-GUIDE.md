# ORIFLAME Pakistan E-Commerce — Zero-Key Local SQLite Setup Guide (Roman Urdu & English)

> **Koi API Key Ya Supabase Zaroori Nahi:** Ye website ab **100% local SQLite database (`data/oriflame.sqlite`)** aur **local image storage (`data/uploads/`)** par chalti hai. Startup par saari tables aur sample products automatically ban jate hain.

---

## 1. Local Computer (VS Code) par Start Kaise Karein?

1. Project folder ko **Visual Studio Code** mein kholein.
2. Terminal kholein aur run karein:
   ```bash
   npm install
   npm start
   ```
3. Browser mein **`http://localhost:3000`** kholein — storefront foran ready hoga.
4. Admin Panel ke liye **`http://localhost:3000/admin`** kholein.

---

## 2. Admin Login Setup (`jiaadmin`)

- Pehli dafa **`/admin`** kholne par **First-Run Admin Setup** form aayega:
  - Username: **`jiaadmin`**
  - Apna private email aur kam se kam 8 characters ka strong password dalein.
- Password securely hashed (`scrypt`) ho kar local SQLite database mein save hota hai aur sessions server-side `sessions` table mein rehte hain.
- Setup complete hote hi lock ho jata hai taake koi aur admin claim na kar sake.

---

## 3. All Features Working Without External API Keys

- **Local SQLite Database (`data/oriflame.sqlite`)**: Products, Categories, Subcategories, Orders, Customers, Reviews, Coupons, Banners, Settings, Inventory Logs, Notifications, aur Sessions.
- **Local Image Uploads**:
  - Public product & banner photos → `data/uploads/`
  - Private manual payment screenshots (Easypaisa/JazzCash/Bank) → `data/private-proofs/` (sirf signed-in Admin dekh sakta hai).
- **Real-Time New Order Alerts**: Admin Panel khula rakhne par har naya order foran alert banner aur chime ke saath show hota hai.
- **Free WhatsApp Click-to-Chat**: Har product aur order ke liye direct `wa.me` links (koi paid WhatsApp API nahi).
- **Optional Email**: Email notifications bilkul optional hain; `RESEND_API_KEY` ya koi aur email key set kiye baghair poori website chalti hai.

---

## 4. Production Deployment & Health Check

- **Backend Health Check**: Server start hone ke baad `GET /api/health` open karein — JSON mein `{ "ok": true, "database": "sqlite", ... }` return hoga.
- **Node.js Hosting Required (Not Static-Only Netlify)**: Ye website **Express + SQLite (`server.ts`)** backend use karti hai. Static-only hosts (jaise sirf `dist/` folder Netlify par upload karna) `/api/*` routes ko serve nahi kar sakte. Production ke liye koi bhi Node.js host use karein (e.g., Render, Railway, Fly.io, VPS) aur build/start commands set karein:
  ```bash
  npm install
  npm run build
  npm start
  ```
- **Database Backup**: Live database `data/oriflame.sqlite` mein hota hai aur HTTP se publicly blocked (`403`) hai. Backup hamesha server filesystem se private rakhein.

