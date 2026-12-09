# Database schema và quan hệ

Khảo sát 05/12/2026, Asia/Ho_Chi_Minh; working tree branch `vanvi-update`.

Trạng thái: VERIFIED_CODE (source), VERIFIED_DATABASE (DB thật), VERIFIED_RUNTIME (thực thi), VERIFIED_EXTERNAL (nguồn ngoài), INFERRED (suy luận), PROPOSED (đề xuất), UNKNOWN (chưa xác định), NOT_APPLICABLE. NOT VERIFIED: chưa kiểm tra.

## Database thật — VERIFIED_DATABASE

ondemand_db/public, PostgreSQL16.4. ORM Prisma6.x; datasource schema.prisma:6, PostgreSQL provider; private config server/.env và PrismaService. Không xuất password/host/connection string. Hai read-only transaction thành công; SHOW transaction_read_only=on. Các bảng/cột information_schema thật trong object-catalog.json.tables, constraints thật trong database-evidence.json. Chỉ query catalog và metadata, không user records.

| Extension | Version |
|---|---|
| plpgsql | 1.0 |
| postgis | 3.4.3 |
| postgis_topology | 3.4.3 |
| fuzzystrmatch | 1.2 |
| postgis_tiger_geocoder | 3.4.3 |
| btree_gist | 1.7 |

Category1→NTarget1→NService; Service còn FKcategoryId và targetId nullable. ai_analyses có order/order_image references,rawResult Json,confidence optional; không phải model registry. symptoms aliases, symptom_services reviewed mapping có thật nhưng không được active scan resolver sử dụng. Không có model Prisma riêng cho object aliases, model registry/version hoặc training dataset metadata; AI01 có file/journal metadata riêng.

Đã đối chiếu existence/cột catalog-analysis-symptom và FK/PK/unique thực; Prisma đọc toàn bộ catalog thành công. NOT VERIFIED: toàn bộ migration drift/index/default của các module khác; không tuyên bố schema khớp tuyệt đối toàn database.

## ServiceCategory — VERIFIED_CODE `server/prisma/schema.prisma:123`

```prisma
model ServiceCategory {
  id                String          @id @default(uuid())
  name              String
  basePrice         Decimal         @default(100000) @db.Decimal(12, 2)
  unit              String          @default("lần")
  estimatedMinutes  Int             @default(60)
  warrantyDays      Int             @default(30)
  slug              String?         @unique
  description       String?
  icon              String?
  iconUrl           String?
  isActive          Boolean         @default(true)
  createdAt         DateTime        @default(now())
  updatedAt         DateTime        @updatedAt
  aiSuggestedOrders Order[]         @relation("AISuggestedCategoryOrders")
  orders            Order[]         @relation("CategoryOrders")
  targets           ServiceTarget[]
  services          Service[]

  @@map("service_categories")
}
```

## ServiceTarget — VERIFIED_CODE `server/prisma/schema.prisma:145`

```prisma
model ServiceTarget {
  id          String          @id @default(uuid())
  categoryId  String
  name        String
  slug        String?         @unique
  icon        String?
  description String?
  aiPrompts   String[]        @default([])
  isActive    Boolean         @default(true)
  sortOrder   Int             @default(0)
  createdAt   DateTime        @default(now())
  updatedAt   DateTime        @updatedAt
  category    ServiceCategory @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  services    Service[]
  symptoms    Symptom[]

  @@map("service_targets")
}
```

## Service — VERIFIED_CODE `server/prisma/schema.prisma:164`

```prisma
model Service {
  id                   String           @id @default(uuid())
  categoryId           String
  targetId             String?
  name                 String
  slug                 String?          @unique
  description          String?
  basePrice            Decimal          @db.Decimal(12, 2)
  maxPrice             Decimal?         @db.Decimal(12, 2)
  unit                 String?
  estimatedDurationMin Int?
  isPopular            Boolean          @default(false)
  isActive             Boolean          @default(true)
  createdAt            DateTime         @default(now())
  updatedAt            DateTime         @updatedAt
  orders               Order[]
  category             ServiceCategory  @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  target               ServiceTarget?   @relation(fields: [targetId], references: [id], onDelete: SetNull)
  workerServices       WorkerService[]
  symptomMappings      SymptomService[]

  @@unique([id, targetId], map: "services_id_target_key")
  @@map("services")
}
```

## AIAnalysis — VERIFIED_CODE `server/prisma/schema.prisma:365`

```prisma
model AIAnalysis {
  id            String      @id @default(uuid())
  orderId       String
  orderImageId  String?
  analysisType  String
  resultSummary String?
  rawResult     Json?
  confidence    Float?
  createdAt     DateTime    @default(now())
  order         Order       @relation(fields: [orderId], references: [id], onDelete: Cascade)
  orderImage    OrderImage? @relation(fields: [orderImageId], references: [id])

  @@map("ai_analyses")
}
```

## Symptom — VERIFIED_CODE `server/prisma/schema.prisma:752`

```prisma
model Symptom {
  id           String              @id @default(uuid())
  targetId     String
  code         String
  name         String
  description  String?
  aliases      String[]            @default([])
  kind         SymptomKind         @default(USER_REPORTED)
  reviewStatus CatalogReviewStatus @default(NEEDS_REVIEW)
  isActive     Boolean             @default(false)
  sortOrder    Int                 @default(0)
  createdBy    String
  updatedBy    String
  createdAt    DateTime            @default(now())
  updatedAt    DateTime            @updatedAt
  target       ServiceTarget       @relation(fields: [targetId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  mappings     SymptomService[]

  @@unique([targetId, code])
  @@unique([id, targetId], map: "symptoms_id_target_key")
  @@index([targetId, isActive, sortOrder])
  @@map("symptoms")
}
```

## SymptomService — VERIFIED_CODE `server/prisma/schema.prisma:776`

```prisma
model SymptomService {
  symptomId    String
  serviceId    String
  targetId     String
  priority     Int                 @default(0)
  reason       String?
  reviewStatus CatalogReviewStatus @default(NEEDS_REVIEW)
  isActive     Boolean             @default(false)
  createdBy    String
  updatedBy    String
  createdAt    DateTime            @default(now())
  updatedAt    DateTime            @updatedAt
  symptom      Symptom             @relation(fields: [symptomId, targetId], references: [id, targetId], onDelete: Restrict, onUpdate: Restrict)
  service      Service             @relation(fields: [serviceId, targetId], references: [id, targetId], onDelete: Restrict, onUpdate: Restrict)

  @@id([symptomId, serviceId])
  @@index([targetId, isActive, priority])
  @@map("symptom_services")
}
```

## SymptomCatalogAudit — VERIFIED_CODE `server/prisma/schema.prisma:796`

```prisma
model SymptomCatalogAudit {
  id        String   @id @default(uuid())
  actorId   String
  action    String
  entityId  String
  changes   Json
  createdAt DateTime @default(now())

  @@index([entityId, createdAt])
  @@map("symptom_catalog_audits")
}
```

## Constraints thật — VERIFIED_DATABASE

| Table | Constraint | Type | Definition |
|---|---|---|---|
| ai_analyses | ai_analyses_orderId_fkey | f | FOREIGN KEY ("orderId") REFERENCES orders(id) ON UPDATE CASCADE ON DELETE CASCADE |
| ai_analyses | ai_analyses_orderImageId_fkey | f | FOREIGN KEY ("orderImageId") REFERENCES order_images(id) ON UPDATE CASCADE ON DELETE SET NULL |
| ai_analyses | ai_analyses_pkey | p | PRIMARY KEY (id) |
| service_categories | service_categories_pkey | p | PRIMARY KEY (id) |
| service_targets | service_targets_categoryId_fkey | f | FOREIGN KEY ("categoryId") REFERENCES service_categories(id) ON UPDATE CASCADE ON DELETE CASCADE |
| service_targets | service_targets_pkey | p | PRIMARY KEY (id) |
| services | services_categoryId_fkey | f | FOREIGN KEY ("categoryId") REFERENCES service_categories(id) ON UPDATE CASCADE ON DELETE CASCADE |
| services | services_pkey | p | PRIMARY KEY (id) |
| services | services_targetId_fkey | f | FOREIGN KEY ("targetId") REFERENCES service_targets(id) ON UPDATE CASCADE ON DELETE SET NULL |
| symptom_services | symptom_services_pkey | p | PRIMARY KEY ("symptomId", "serviceId") |
| symptom_services | symptom_services_priority_check | c | CHECK (((priority >= 0) AND (priority <= 100000))) |
| symptom_services | symptom_services_review_active_check | c | CHECK (((NOT "isActive") OR ("reviewStatus" = 'APPROVED'::"CatalogReviewStatus"))) |
| symptom_services | symptom_services_serviceId_targetId_fkey | f | FOREIGN KEY ("serviceId", "targetId") REFERENCES services(id, "targetId") ON UPDATE RESTRICT ON DELETE RESTRICT |
| symptom_services | symptom_services_symptomId_targetId_fkey | f | FOREIGN KEY ("symptomId", "targetId") REFERENCES symptoms(id, "targetId") ON UPDATE RESTRICT ON DELETE RESTRICT |
| symptoms | symptoms_pkey | p | PRIMARY KEY (id) |
| symptoms | symptoms_review_active_check | c | CHECK (((NOT "isActive") OR ("reviewStatus" = 'APPROVED'::"CatalogReviewStatus"))) |
| symptoms | symptoms_sort_order_check | c | CHECK ((("sortOrder" >= 0) AND ("sortOrder" <= 100000))) |
| symptoms | symptoms_targetId_fkey | f | FOREIGN KEY ("targetId") REFERENCES service_targets(id) ON UPDATE RESTRICT ON DELETE RESTRICT |

