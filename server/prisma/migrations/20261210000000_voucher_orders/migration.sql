ALTER TABLE orders ADD COLUMN "voucherCode" TEXT, ADD COLUMN "voucherDiscount" DECIMAL(12,2) NOT NULL DEFAULT 0;
ALTER TABLE orders ADD CONSTRAINT orders_voucher_discount_nonnegative CHECK ("voucherDiscount" >= 0);
ALTER TABLE vouchers ADD COLUMN "perUserLimit" INTEGER NOT NULL DEFAULT 1, ADD COLUMN "categoryId" TEXT, ADD COLUMN "firstOrderOnly" BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE voucher_redemptions (
 id TEXT PRIMARY KEY, "voucherId" TEXT NOT NULL REFERENCES vouchers(id),
 "orderId" TEXT NOT NULL UNIQUE REFERENCES orders(id), "customerId" TEXT NOT NULL,
 "discountAmount" DECIMAL(12,2) NOT NULL CHECK ("discountAmount" > 0),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "releasedAt" TIMESTAMP(3)
);
CREATE INDEX "voucher_redemptions_voucherId_customerId_releasedAt_idx" ON voucher_redemptions("voucherId", "customerId", "releasedAt");
