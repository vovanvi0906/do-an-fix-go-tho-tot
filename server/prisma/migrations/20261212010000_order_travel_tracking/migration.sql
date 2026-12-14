ALTER TABLE "orders" ADD COLUMN "travelMode" TEXT NOT NULL DEFAULT 'MOTORCYCLE';
CREATE TABLE "order_travel_locations" (
 "id" TEXT NOT NULL PRIMARY KEY,
 "orderId" TEXT NOT NULL,
 "workerId" TEXT NOT NULL,
 "lat" DOUBLE PRECISION NOT NULL,
 "lng" DOUBLE PRECISION NOT NULL,
 "accuracy" DOUBLE PRECISION NOT NULL,
 "capturedAt" TIMESTAMP(3) NOT NULL,
 "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "order_travel_location_coords" CHECK ("lat" BETWEEN -90 AND 90 AND "lng" BETWEEN -180 AND 180 AND "accuracy" BETWEEN 0 AND 100),
 CONSTRAINT "order_travel_locations_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "order_travel_locations_orderId_capturedAt_key" ON "order_travel_locations"("orderId", "capturedAt");
CREATE INDEX "order_travel_locations_orderId_workerId_capturedAt_idx" ON "order_travel_locations"("orderId", "workerId", "capturedAt");
