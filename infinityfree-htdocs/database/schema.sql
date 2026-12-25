-- ORIFLAME Beauty Shop — MySQL Schema (InfinityFree PHP 8.1+ / MySQL 5.7+ / MariaDB 10.3+)
SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS admin_accounts (
  id VARCHAR(80) PRIMARY KEY,
  username VARCHAR(80) NOT NULL UNIQUE,
  email VARCHAR(190) NOT NULL,
  display_name VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  must_change_password TINYINT(1) NOT NULL DEFAULT 0,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  token VARCHAR(128) PRIMARY KEY,
  role VARCHAR(20) NOT NULL,
  subject VARCHAR(120) NOT NULL,
  created_at INT UNSIGNED NOT NULL,
  expires_at INT UNSIGNED NOT NULL,
  INDEX idx_sessions_expires (expires_at),
  INDEX idx_sessions_subject (role, subject)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rate_limits (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  bucket_key VARCHAR(160) NOT NULL,
  hit_at INT UNSIGNED NOT NULL,
  INDEX idx_rate_bucket (bucket_key, hit_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(80) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(140) NOT NULL UNIQUE,
  description TEXT,
  image TEXT,
  active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subcategories (
  id VARCHAR(80) PRIMARY KEY,
  category_id VARCHAR(80) NOT NULL,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(140) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  INDEX idx_sub_cat (category_id),
  CONSTRAINT fk_sub_cat FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(80) PRIMARY KEY,
  sku VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(190) NOT NULL,
  slug VARCHAR(190) NOT NULL UNIQUE,
  category_id VARCHAR(80) NOT NULL,
  subcategory VARCHAR(120) DEFAULT '',
  image TEXT,
  gallery_json LONGTEXT,
  original_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  discounted_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  short_description TEXT,
  description LONGTEXT,
  benefits_json LONGTEXT,
  ingredients LONGTEXT,
  how_to_use LONGTEXT,
  sizes_json LONGTEXT,
  shades_json LONGTEXT,
  stock INT NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  featured TINYINT(1) NOT NULL DEFAULT 0,
  best_seller TINYINT(1) NOT NULL DEFAULT 0,
  new_arrival TINYINT(1) NOT NULL DEFAULT 0,
  trending TINYINT(1) NOT NULL DEFAULT 0,
  is_sample TINYINT(1) NOT NULL DEFAULT 0,
  image_tone VARCHAR(32) DEFAULT 'default',
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL,
  INDEX idx_prod_cat (category_id, active),
  INDEX idx_prod_active (active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customers (
  id VARCHAR(80) PRIMARY KEY,
  name VARCHAR(140) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  phone VARCHAR(40) DEFAULT '',
  city VARCHAR(100) DEFAULT '',
  password_hash VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Active',
  wishlist_json LONGTEXT,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL,
  last_login_at VARCHAR(40) DEFAULT NULL,
  INDEX idx_cust_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_profiles (
  customer_id VARCHAR(80) PRIMARY KEY,
  city VARCHAR(100) DEFAULT '',
  notes TEXT,
  updated_at VARCHAR(40) NOT NULL,
  CONSTRAINT fk_profile_cust FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_addresses (
  id VARCHAR(80) PRIMARY KEY,
  customer_id VARCHAR(80) NOT NULL,
  label VARCHAR(60) DEFAULT 'Home',
  city VARCHAR(100) NOT NULL,
  province VARCHAR(100) DEFAULT 'Punjab',
  address TEXT NOT NULL,
  landmark VARCHAR(190) DEFAULT '',
  postal_code VARCHAR(30) DEFAULT '',
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  INDEX idx_addr_cust (customer_id),
  CONSTRAINT fk_addr_cust FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_login_history (
  id VARCHAR(80) PRIMARY KEY,
  customer_id VARCHAR(80) NOT NULL,
  ip_address VARCHAR(80) DEFAULT '',
  user_agent VARCHAR(255) DEFAULT '',
  status VARCHAR(40) DEFAULT 'Success',
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_login_cust (customer_id),
  CONSTRAINT fk_login_cust FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(80) PRIMARY KEY,
  order_number VARCHAR(40) NOT NULL UNIQUE,
  tracking_id VARCHAR(80) NOT NULL UNIQUE,
  tracking_token VARCHAR(120) DEFAULT '',
  idempotency_key VARCHAR(120) DEFAULT NULL,
  customer_id VARCHAR(80) DEFAULT NULL,
  customer_name VARCHAR(140) NOT NULL,
  mobile VARCHAR(40) NOT NULL,
  whatsapp VARCHAR(40) DEFAULT '',
  email VARCHAR(190) DEFAULT '',
  city VARCHAR(100) NOT NULL,
  province VARCHAR(100) DEFAULT '',
  address TEXT NOT NULL,
  landmark VARCHAR(190) DEFAULT '',
  postal_code VARCHAR(30) DEFAULT '',
  notes TEXT,
  payment_method VARCHAR(40) NOT NULL DEFAULT 'COD',
  payment_status VARCHAR(40) NOT NULL DEFAULT 'Unpaid',
  order_status VARCHAR(40) NOT NULL DEFAULT 'Pending',
  transaction_id VARCHAR(120) DEFAULT '',
  payment_proof_file VARCHAR(190) DEFAULT '',
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
  delivery_fee DECIMAL(12,2) NOT NULL DEFAULT 0,
  discount_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  coupon_code VARCHAR(60) DEFAULT '',
  total_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  courier VARCHAR(100) DEFAULT '',
  tracking_number VARCHAR(120) DEFAULT '',
  courier_tracking_url TEXT,
  estimated_delivery_date VARCHAR(40) DEFAULT '',
  delivery_notes TEXT,
  admin_notes TEXT,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL,
  UNIQUE INDEX idx_order_idem (idempotency_key),
  INDEX idx_order_cust (customer_id),
  INDEX idx_order_status (order_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(80) NOT NULL,
  product_id VARCHAR(80) NOT NULL,
  sku VARCHAR(80) NOT NULL,
  name VARCHAR(190) NOT NULL,
  image TEXT,
  selected_shade VARCHAR(100) DEFAULT NULL,
  selected_size VARCHAR(100) DEFAULT NULL,
  unit_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  quantity INT NOT NULL DEFAULT 1,
  line_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  INDEX idx_item_order (order_id),
  CONSTRAINT fk_item_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_status_history (
  id VARCHAR(80) PRIMARY KEY,
  order_id VARCHAR(80) NOT NULL,
  status VARCHAR(40) NOT NULL,
  note TEXT,
  actor VARCHAR(120) NOT NULL,
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_hist_order (order_id),
  CONSTRAINT fk_hist_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coupons (
  id VARCHAR(80) PRIMARY KEY,
  code VARCHAR(60) NOT NULL UNIQUE,
  type VARCHAR(20) NOT NULL DEFAULT 'percentage',
  value DECIMAL(12,2) NOT NULL DEFAULT 0,
  min_order_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  usage_limit INT NOT NULL DEFAULT 100,
  used_count INT NOT NULL DEFAULT 0,
  expires_at VARCHAR(40) DEFAULT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reviews (
  id VARCHAR(80) PRIMARY KEY,
  product_id VARCHAR(80) NOT NULL,
  author_name VARCHAR(120) NOT NULL,
  rating TINYINT NOT NULL DEFAULT 5,
  comment TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  admin_reply TEXT,
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_rev_prod (product_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS banners (
  id VARCHAR(80) PRIMARY KEY,
  headline VARCHAR(190) NOT NULL,
  subline TEXT,
  cta_label VARCHAR(80) DEFAULT 'Shop Now',
  cta_target VARCHAR(190) DEFAULT 'all',
  image TEXT,
  active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS store_settings (
  setting_key VARCHAR(80) PRIMARY KEY,
  value_json LONGTEXT NOT NULL,
  updated_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS support_tickets (
  id VARCHAR(80) PRIMARY KEY,
  ticket_number VARCHAR(40) NOT NULL UNIQUE,
  access_token VARCHAR(120) NOT NULL,
  customer_id VARCHAR(80) DEFAULT NULL,
  customer_name VARCHAR(140) NOT NULL,
  email VARCHAR(190) DEFAULT '',
  phone VARCHAR(40) DEFAULT '',
  order_ref VARCHAR(80) DEFAULT '',
  subject VARCHAR(190) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'New',
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL,
  INDEX idx_ticket_cust (customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS support_messages (
  id VARCHAR(80) PRIMARY KEY,
  ticket_id VARCHAR(80) NOT NULL,
  sender_role VARCHAR(20) NOT NULL,
  sender_name VARCHAR(140) NOT NULL,
  body TEXT NOT NULL,
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_smsg_ticket (ticket_id),
  CONSTRAINT fk_smsg_ticket FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id VARCHAR(80) PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  created_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contact_messages (
  id VARCHAR(80) PRIMARY KEY,
  name VARCHAR(140) NOT NULL,
  email VARCHAR(190) DEFAULT '',
  phone VARCHAR(40) DEFAULT '',
  message TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'New',
  created_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
  id VARCHAR(80) PRIMARY KEY,
  type VARCHAR(40) NOT NULL,
  title VARCHAR(190) NOT NULL,
  message TEXT NOT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activity_logs (
  id VARCHAR(80) PRIMARY KEY,
  actor VARCHAR(120) NOT NULL,
  action VARCHAR(80) NOT NULL,
  summary TEXT NOT NULL,
  created_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inventory_transactions (
  id VARCHAR(80) PRIMARY KEY,
  product_id VARCHAR(80) NOT NULL,
  product_name VARCHAR(190) NOT NULL,
  change_qty INT NOT NULL,
  reason VARCHAR(190) NOT NULL,
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_inv_prod (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
