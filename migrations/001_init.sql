-- ─────────────────────────────────────────────────────────────────────────────
-- Restaurant QR — MySQL / MariaDB Schema
-- ─────────────────────────────────────────────────────────────────────────────

CREATE DATABASE IF NOT EXISTS restaurant_qr
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE restaurant_qr;

-- ─────────────────────────────────────────
-- USERS  (Admin + Staff only)
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id         VARCHAR(36)  NOT NULL PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(255) NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,
  role       ENUM('admin','server','kitchen') NOT NULL,
  is_active  TINYINT(1)   NOT NULL DEFAULT 1,
  created_at DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB;

-- ─────────────────────────────────────────
-- RESTAURANT TABLES
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS restaurant_tables (
  id         VARCHAR(36)  NOT NULL PRIMARY KEY,
  number     INT          NOT NULL UNIQUE,
  label      VARCHAR(50),
  capacity   INT          NOT NULL DEFAULT 4,
  qr_token   VARCHAR(64)  NOT NULL UNIQUE,
  qr_url     MEDIUMTEXT,
  is_active  TINYINT(1)   NOT NULL DEFAULT 1,
  created_at DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB;

-- ─────────────────────────────────────────
-- CATEGORIES
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categories (
  id          VARCHAR(36)  NOT NULL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  description TEXT,
  image_url   TEXT,
  sort_order  INT          NOT NULL DEFAULT 0,
  is_active   TINYINT(1)   NOT NULL DEFAULT 1,
  created_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB;

-- ─────────────────────────────────────────
-- MENU ITEMS
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS menu_items (
  id           VARCHAR(36)    NOT NULL PRIMARY KEY,
  category_id  VARCHAR(36),
  name         VARCHAR(200)   NOT NULL,
  description  TEXT,
  price        DECIMAL(10,2)  NOT NULL CHECK (price >= 0),
  image_url    TEXT,
  is_available TINYINT(1)     NOT NULL DEFAULT 1,
  is_featured  TINYINT(1)     NOT NULL DEFAULT 0,
  allergens    JSON           NOT NULL DEFAULT ('[]'),
  prep_time    INT,
  sort_order   INT            NOT NULL DEFAULT 0,
  created_at   DATETIME(3)    NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at   DATETIME(3)    NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_item_category FOREIGN KEY (category_id)
    REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ─────────────────────────────────────────
-- ORDERS
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id            VARCHAR(36)   NOT NULL PRIMARY KEY,
  table_id      VARCHAR(36),
  table_number  INT           NOT NULL,
  status        ENUM('pending','confirmed','preparing','ready','served','cancelled')
                              NOT NULL DEFAULT 'pending',
  customer_note TEXT,
  total_amount  DECIMAL(10,2) NOT NULL DEFAULT 0,
  paid_at       DATETIME(3)   NULL DEFAULT NULL,
  created_at    DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at    DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_order_table FOREIGN KEY (table_id)
    REFERENCES restaurant_tables(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ─────────────────────────────────────────
-- ORDER ITEMS  (prices/names denormalized for history)
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_items (
  id           VARCHAR(36)   NOT NULL PRIMARY KEY,
  order_id     VARCHAR(36)   NOT NULL,
  menu_item_id VARCHAR(36),
  item_name    VARCHAR(200)  NOT NULL,
  item_price   DECIMAL(10,2) NOT NULL,
  quantity     INT           NOT NULL DEFAULT 1,
  note         TEXT,
  created_at   DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_oi_order FOREIGN KEY (order_id)
    REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_oi_item FOREIGN KEY (menu_item_id)
    REFERENCES menu_items(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ─────────────────────────────────────────
-- INDEXES
-- ─────────────────────────────────────────
CREATE INDEX idx_orders_table_id   ON orders(table_id);
CREATE INDEX idx_orders_status     ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_menu_items_cat    ON menu_items(category_id);
