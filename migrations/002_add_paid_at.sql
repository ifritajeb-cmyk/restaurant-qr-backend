-- Add paid_at column to track when caissier marks an order as paid
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at DATETIME(3) NULL DEFAULT NULL AFTER total_amount;
CREATE INDEX IF NOT EXISTS idx_orders_paid_at ON orders(paid_at);
