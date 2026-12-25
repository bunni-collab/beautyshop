# ORIFLAME Beauty Shop — InfinityFree Setup Guide (Roman Urdu)

Is project mein **2 ready-to-use versions** hain:
1. **Original Node.js + Express + SQLite Version** (main project folder — local computer, Render, Railway, VPS ke liye)
2. **InfinityFree PHP 8.1+ & MySQL Version** (`infinityfree-htdocs/` folder — free InfinityFree hosting ke liye; server par Node.js ya npm ki zaroorat nahi!)

---

## Step 1: InfinityFree Account aur Website Banayein
1. `https://www.infinityfree.com` par free account banayein aur login karein.
2. **Create Account** par click karein aur apni free subdomain chunein (e.g. `myshop.epizy.com`).
3. Account **Active** hone ka intezaar karein (1–2 minutes).

---

## Step 2: MySQL Database Banayein
1. InfinityFree Control Panel (**VistaPanel**) kholein.
2. **MySQL Databases** par click karein.
3. Database ka naam likhein (maslan `oriflame`) aur **Create Database** dabayein.
4. Ye 4 details kahin note kar lein (abhi step 4 mein kaam aayengi):
   - **MySQL Hostname** (maslan `sqlXXX.infinityfree.com`)
   - **Database Name** (maslan `if0_XXXXXXXX_oriflame`)
   - **MySQL Username** (maslan `if0_XXXXXXXX`)
   - **MySQL Password** (aapka InfinityFree account password)

---

## Step 3: `infinityfree-htdocs` Files Upload Karein
1. VistaPanel mein **Online File Manager** (ya FileZilla FTP) kholein.
2. **`htdocs`** folder ke andar jayein aur default `index2.html` file delete kar dein.
3. Is ZIP ke andar mojood **`infinityfree-htdocs/`** folder ki **SAARI files aur folders** (`.htaccess`, `index.html`, `install.php`, `api/`, `assets/`, `config/`, `database/`, `src/`, `uploads/`, `private-proofs/`) seedha **`htdocs/`** ke andar upload karein.
   - Zaroori: `.htaccess` file zaroor upload ho (hidden files show on rakhein).

---

## Step 4: One-Time Installer Chalayein (`install.php`)
1. Browser mein kholein: `https://aapki-site.epizy.com/install.php`
2. Form mein Step 2 wali 4 MySQL details bharein.
3. Admin details set karein:
   - Username: **`jiaadmin`**
   - Email: apna email address
   - Password: kam az kam 8 characters ka strong password
4. **Install Database & Create Admin** button dabayein.
   - Saari MySQL tables (`schema.sql`), 12 categories, 26 subcategories, **30 products**, 4 banners, 2 coupons, aur store settings (WhatsApp: `03068439298`) automatically create ho jayenge.

---

## Step 5: Security Ke Liye `install.php` Delete Karein
1. Installation complete hote hi File Manager mein jayein.
2. **`htdocs/install.php`** ko **delete** kar dein. (`config/install.lock` file automatically lock laga deti hai.)

---

## Step 6: Website Check Karein
- Storefront: `https://aapki-site.epizy.com/`
- Admin Login: `https://aapki-site.epizy.com/admin` (`jiaadmin` + apna password)
- Order Tracking: `https://aapki-site.epizy.com/track-order.html`
- Health Check (JSON): `https://aapki-site.epizy.com/api/health` → `{ "ok": true, "database": "mysql", ... }`

---

## Ahem Notes / Troubleshooting
- **Blank white page?** Check karein ke `assets/` aur `src/assets/images/` folders sahi upload hue hain.
- **API 404 error?** Check karein ke `htdocs/.htaccess` upload hua hai aur `api/index.php` mojood hai.
- **Database connection failed?** `htdocs/config/database.php` mein Hostname, Database Name, Username aur Password dobara verify karein (InfinityFree par `localhost` nahi, `sqlXXX.infinityfree.com` likhna hota hai).
- **WhatsApp Number badalna ho to:** Admin Panel → Website Settings mein ja kar **WhatsApp Order & Support Number** update karein (default: `923068439298` / `03068439298`).
