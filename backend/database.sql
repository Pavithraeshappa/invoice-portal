-- ============================================================
--  Small Business Invoice & Billing Portal — Database Schema
--  MySQL 8.x
-- ============================================================

CREATE DATABASE IF NOT EXISTS invoice_portal
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE invoice_portal;

-- ─────────────────────────────────────────
-- TABLE 1: users
-- ─────────────────────────────────────────
CREATE TABLE users (
  id            INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  business_name VARCHAR(150)    NOT NULL,
  email         VARCHAR(191)    NOT NULL,
  password_hash VARCHAR(255)    NOT NULL,
  phone         VARCHAR(30)         NULL,
  address       TEXT                NULL,
  created_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────
-- TABLE 2: clients
-- ─────────────────────────────────────────
CREATE TABLE clients (
  id            INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  user_id       INT UNSIGNED    NOT NULL,
  name          VARCHAR(150)    NOT NULL,
  email         VARCHAR(191)        NULL,
  phone         VARCHAR(30)         NULL,
  address       TEXT                NULL,
  created_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_clients_user (user_id),
  CONSTRAINT fk_clients_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────
-- TABLE 3: invoices
-- ─────────────────────────────────────────
CREATE TABLE invoices (
  id             INT UNSIGNED        NOT NULL AUTO_INCREMENT,
  user_id        INT UNSIGNED        NOT NULL,
  client_id      INT UNSIGNED        NOT NULL,
  invoice_number VARCHAR(50)         NOT NULL,
  issue_date     DATE                NOT NULL,
  due_date       DATE                NOT NULL,
  subtotal       DECIMAL(12,2)       NOT NULL DEFAULT 0.00,
  tax_rate       DECIMAL(5,2)        NOT NULL DEFAULT 0.00,
  tax_amount     DECIMAL(12,2)       NOT NULL DEFAULT 0.00,
  total_amount   DECIMAL(12,2)       NOT NULL DEFAULT 0.00,
  amount_paid    DECIMAL(12,2)       NOT NULL DEFAULT 0.00,
  status         ENUM('draft','sent','paid','overdue','partial')
                                     NOT NULL DEFAULT 'draft',
  notes          TEXT                    NULL,
  created_at     DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP
                                        ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_invoice_number (user_id, invoice_number),
  KEY idx_invoices_user   (user_id),
  KEY idx_invoices_client (client_id),
  KEY idx_invoices_status (status),
  CONSTRAINT fk_invoices_user
    FOREIGN KEY (user_id)   REFERENCES users(id)   ON DELETE CASCADE,
  CONSTRAINT fk_invoices_client
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────
-- TABLE 4: invoice_items
-- ─────────────────────────────────────────
CREATE TABLE invoice_items (
  id           INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  invoice_id   INT UNSIGNED    NOT NULL,
  description  VARCHAR(255)    NOT NULL,
  quantity     DECIMAL(10,2)   NOT NULL DEFAULT 1.00,
  unit_price   DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
  line_total   DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
  PRIMARY KEY (id),
  KEY idx_items_invoice (invoice_id),
  CONSTRAINT fk_items_invoice
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─────────────────────────────────────────
-- TABLE 5: payments
-- ─────────────────────────────────────────
CREATE TABLE payments (
  id           INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  invoice_id   INT UNSIGNED    NOT NULL,
  user_id      INT UNSIGNED    NOT NULL,
  amount       DECIMAL(12,2)   NOT NULL,
  payment_date DATE            NOT NULL,
  method       VARCHAR(50)         NULL COMMENT 'cash, bank transfer, UPI, card…',
  note         VARCHAR(255)        NULL,
  created_at   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_payments_invoice (invoice_id),
  KEY idx_payments_user    (user_id),
  CONSTRAINT fk_payments_invoice
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
  CONSTRAINT fk_payments_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
