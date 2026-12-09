# MASTER DISCOVERY REPORT — AI FixGo

Ngày05/12/2026 Asia/Ho_Chi_Minh. Tài liệu độc lập, tổng hợp toàn bộ16báo cáo con bên dưới; chứa full70objects/693services,model inventory/contracts/architecture/data/environment/testing/gaps/evidence. Không chỉ gồm liên kết. UNKNOWN/PROPOSED giữ nguyên; không triển khai hệ thống.



<!-- Source: 00-executive-summary.md -->

# Tóm tắt khảo sát AI FixGo

Khảo sát 05/12/2026, Asia/Ho_Chi_Minh; working tree branch `vanvi-update`.

Trạng thái: VERIFIED_CODE (source), VERIFIED_DATABASE (DB thật), VERIFIED_RUNTIME (thực thi), VERIFIED_EXTERNAL (nguồn ngoài), INFERRED (suy luận), PROPOSED (đề xuất), UNKNOWN (chưa xác định), NOT_APPLICABLE. NOT VERIFIED: chưa kiểm tra.

## Kết quả chính

- **VERIFIED_DATABASE:** PostgreSQL16.4, database `ondemand_db`, schema `public`;6danh mục,70đối tượng (70active),693dịch vụ (693active). Transaction đặt READ ONLY và kiểm `transaction_read_only=on`. Evidence: object-catalog.json / database-evidence.json.
- **VERIFIED_RUNTIME/CODE:** FastAPI service online8000, NestJS3000; CLIP ViT-B/32 global cosine nhận diện candidate; YOLOv8n-cls FixGo chỉ phân loại category hỗ trợ. Catalog runtime source=backend,70target/66visual-eligible. Không bbox/object detection trong scan hiện tại. Evidence: runtime-evidence.json, main.lifespan, recommendation.router.recognize.
- **VERIFIED_CODE:** CLIP open-vocabulary, không70learned object classes.66candidate cấu hình/4excluded; số đối tượng đạt accuracy độc lập UNKNOWN. YOLO classifier6classes: dien_lanh,lam_vuon,other_unclear,sua_dien,sua_nuoc,thiet_bi; thiếu giup_viec.
- **VERIFIED_CODE:** dịch vụ lấy từ DB sau khi khách xác nhận target, chỉ active/đúng target-category, khách chọn service. Không tự chẩn đoán nguyên nhân hoặc rank service từ symptom/description. Evidence: diagnosis-resolver.js.
- **PROPOSED:** 59/70target có thể xem xét detection sau khi định nghĩa/tách class;7nhóm không gian nên scene/region hoặc tách vật thể;4nhóm hệ thống/tác vụ không phù hợp detection một vật thể. Chưa xác nhận target nào đủ dữ liệu để train.
- **VERIFIED_RUNTIME:** Ubuntu26.04.1, Intel i5-13420H,12logicalCPU,~14.67GiB RAM/~4.24GiB available,4GiBswap; IntelUHD, torch CUDA/XPU unavailable; project disk còn~16GiB. **INFERRED:** training model nhỏ CPU có thể xem xét; chưa benchmark, không cam kết thời gian/quy mô.
- **VERIFIED_RUNTIME:** local classification dataset1200ảnh/654unique SHA256/210hashgroups trùng xuyên split. **VERIFIED_CODE:** train.py chặn dữ liệu leak và bảo vệ deployed weights.
- **VERIFIED_EXTERNAL:** official Roboflow CLI hiện có Universe search và version download. SDK local absent, không thấy key trong process và2env đã kiểm. Shell Universe403/API base200; web tool đọc được metadata. Download/auth/quota UNKNOWN.
- **VERIFIED_RUNTIME:**15/15selected unit tests PASS, không training, không chạy full suite/device E2E.

## Giới hạn và ưu tiên

Chỉ tạo tài liệu; không sửa logic/DB, không migration/dependency install/download/train/commit/push. Workspace có nhiều thay đổi sẵn được giữ nguyên; workspace-status.txt ghi snapshot. Model .pt chỉ inspect ZIP/pickle opcodes, không unpickle/load weights. Audit cũ chỉ dẫn đường, không thay bằng chứng hiện tại.

**PROPOSED:** chốt detector ontology và many-to-one class→business target; clean/review dữ liệu và nguồn/quyền; dedup trước split theo group; independent test; train output/version riêng; detector adapter giữ object-first contract; kiểm trên Customer App thiết bị thật. Tái dùng catalog, active relationship validation, manual service selection, UI và toolkit AI01. Chưa kết luận cần migration.


<!-- Source: 01-project-structure-and-stack.md -->

# Project structure và stack

Khảo sát 05/12/2026, Asia/Ho_Chi_Minh; working tree branch `vanvi-update`.

Trạng thái: VERIFIED_CODE (source), VERIFIED_DATABASE (DB thật), VERIFIED_RUNTIME (thực thi), VERIFIED_EXTERNAL (nguồn ngoài), INFERRED (suy luận), PROPOSED (đề xuất), UNKNOWN (chưa xác định), NOT_APPLICABLE. NOT VERIFIED: chưa kiểm tra.

## Workspace — VERIFIED_CODE/RUNTIME

FixGo / FixGo Pro theo README và FastAPI; package names backend/admin-web/customer-app/worker-app. Root `/home/vanvi/Work/do-an-fix-go-tho-tot`; branch vanvi-update. Không có root package.json; không AGENTS.md áp dụng ngoài dependency node_modules.

```text
.
├── server/               NestJS JavaScript/Babel + Prisma/PostgreSQL
│   ├── prisma/schema.prisma
│   └── src/{modules/{orders/diagnosis,services,ai,ai01-review},infrastructure/external/ai}
├── customer-app/         Expo React Native; user home/scan/booking
│   ├── app/(user)/
│   └── src/{features/home,components/diagnosis,services/api}
├── worker-app/           Expo; FaceID tách biệt object scan
├── client/               React/Vite Admin và legacy mobile web
├── ai-service/           Python FastAPI process độc lập
│   ├── main.py,clip_classifier.py,target_catalog.py
│   ├── recommendation/   scan,prompts,matching,catalog
│   ├── weights/,runs/,dataset/,training/,eval/
│   └── .venv/
├── scripts/ai-data-02/    studio,labels,source profiles,train/eval trials
├── server/scripts/ai01/  preparation/training tooling
├── build-run/,scripts/start-usb-ai.cjs
└── docs/
```

## Technology versions

Ranges khác installed/lock; bảng sau đọc manifest, installed package.json và lock. AI versions được hỏi từ .venv thực tế.

| App | Dependency | Manifest | Installed (VERIFIED_RUNTIME) | Lock (VERIFIED_CODE) |
|---|---|---|---|---|
| server | @nestjs/core | ^11.0.1 | 11.1.28 | 11.1.28 |
| server | prisma | ^6.19.3 | 6.19.3 | 6.19.3 |
| server | @prisma/client | ^6.19.3 | 6.19.3 | 6.19.3 |
| client | react | ^18.3.1 | 18.3.1 | 18.3.1 |
| client | vite | ^5.4.2 | 5.4.21 | 5.4.21 |
| client | tailwindcss | ^4.3.3 | 4.3.3 | 4.3.3 |
| customer-app | expo | ~52.0.0 | 52.0.49 | 52.0.49 |
| customer-app | react-native | 0.76.9 | 0.76.9 | 0.76.9 |
| customer-app | expo-router | ~4.0.0 | 4.0.22 | 4.0.22 |
| customer-app | zustand | ^5.0.15 | 5.0.15 | 5.0.15 |
| customer-app | @tanstack/react-query | ^5.102.8 | 5.102.8 | 5.102.8 |
| worker-app | expo | ~52.0.0 | 52.0.49 | 52.0.49 |
| worker-app | react-native | 0.76.9 | 0.76.9 | 0.76.9 |

| AI package installed | Version |
|---|---|
| torch | 2.14.1 |
| torchvision | 0.29.1 |
| ultralytics | 8.4.188 |
| transformers | 5.20.2 |
| opencv-python-headless | 5.0.0.93 |
| opencv-python | 5.0.0.93 |
| Pillow | 13.0.0 |
| onnxruntime | UNKNOWN |
| roboflow | UNKNOWN |
| fastapi | 0.162.0 |
| pip | 26.2.2 |
| httpx | 0.28.1 |

PostgreSQL16.4 xác minh DB; PostGIS extension xem02. Python3.14.4; CV decode OpenCV/Pillow, runtime PyTorch/transformers CLIP và Ultralytics. Scan không dùng external generative LLM API. AI process launcher scripts/start-usb-ai.cjs dùng .venv uvicorn8000.

## Thay đổi chưa commit

workspace-status.txt chứa đầy đủ các path modified/deleted/untracked. AI changes ở main/CLIP/recommendation/training, backend diagnosis/services, Customer scan/types/API và admin object recognition. Một số legacy symptom helpers đã deleted sẵn. Báo cáo khảo sát working tree, không lấy comments cũ confidence<.6 làm thuật toán hiện tại.


<!-- Source: 02-database-schema.md -->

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



<!-- Source: 03-object-catalog.md -->

# Catalog đầy đủ và khả năng huấn luyện

Khảo sát 05/12/2026, Asia/Ho_Chi_Minh; working tree branch `vanvi-update`.

Trạng thái: VERIFIED_CODE (source), VERIFIED_DATABASE (DB thật), VERIFIED_RUNTIME (thực thi), VERIFIED_EXTERNAL (nguồn ngoài), INFERRED (suy luận), PROPOSED (đề xuất), UNKNOWN (chưa xác định), NOT_APPLICABLE. NOT VERIFIED: chưa kiểm tra.

## Thống kê — VERIFIED_DATABASE

| Category ID | Name | Objects total/active | Services total/active |
|---|---|---|---|
| 0666ad90-ac9d-4d34-b04a-8925e7d1605d | Thiết bị gia dụng | 15/15 | 130/130 |
| 2a367f64-e8b2-4b94-8227-f5058c842af8 | Sửa nước | 7/7 | 70/70 |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 29/29 | 289/289 |
| 76c09b08-3231-4abd-be79-c2da76e06495 | Giúp việc | 7/7 | 62/62 |
| 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | Điện lạnh | 7/7 | 92/92 |
| ef9682ad-e5dc-494e-a22f-45df72b68f9e | Làm vườn | 5/5 | 50/50 |

Tổng70objects/70active;693services/693active;services targetId null=0.

## Toàn bộ70objects và related services

| Category ID | Category Name | Object ID | Object Name | Status | Service count | Related Services ID:Name |
|---|---|---|---|---|---|---|
| 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | Điện lạnh | 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Máy nước uống nóng lạnh | True | 8 | 216e281d-3254-4b65-a1c2-5f753a1e262f: Sửa máy không làm lạnh; 4d234ba0-3d60-4b2c-b849-1c7617c34422: Sửa vòi lấy nước; 5ee5180e-7ab4-4ebf-8939-cc859e812fdb: Sửa bộ điều nhiệt; 7da35063-9d71-47ec-b1a9-00506bda543b: Sửa máy không lên nguồn; c5f7f547-d8a1-4758-becf-96ee14962f36: Lắp đặt / di dời máy; c7add428-6358-4dae-977f-6841eac9821a: Sửa máy không làm nóng; ead7dbb0-6c6c-41c0-91fa-e2e0ca821e9e: Vệ sinh khử cặn và bảo dưỡng; f0191689-b717-45e0-9f22-79a81711afe2: Sửa máy rò nước |
| ef9682ad-e5dc-494e-a22f-45df72b68f9e | Làm vườn | 059da690-c6be-46a8-83d5-d96e250cbe4f | Hàng rào cây / Bồn hoa / Vườn rau | True | 10 | 266e601a-f32f-4e8c-b715-2495f2ceb1e1: Làm luống trồng rau; 565d9f8c-e2a7-4bc0-80dd-820acb256fdb: Thu gom lá / cành; 70b8a415-fb62-4d6e-92fe-9de192f1a5de: Tạo hình cây hàng rào; 9a6ad845-040f-4d61-b77e-54caea1454f9: Trồng hoa theo mùa; 9b744942-de8a-45d8-a142-0d76184af1dd: Thay đất / bổ sung giá thể; a7109339-acfd-45d6-b3b5-04bbad722856: Nhổ cỏ và dọn bồn hoa; aa75530f-a4f2-4590-9c8e-0223f7aa6536: Cắt tỉa hàng rào cây; d4175c80-d0db-4f06-83d4-930292057d45: Kiểm tra sâu bệnh; eb7d24c5-1dcd-4d75-a2fb-7cdda995f283: Bón phân và chăm sóc; f61e029b-8e53-4a8d-a619-92ab58ffaf0c: Trồng rau / cây gia vị |
| 76c09b08-3231-4abd-be79-c2da76e06495 | Giúp việc | 07174301-9fd2-4a3e-b3da-2b43303663e6 | Khu vực bếp / Thiết bị bếp bên ngoài | True | 8 | 028ccaac-9cc3-4a66-aff9-654ec731f425: Vệ sinh bên ngoài tủ lạnh / lò / máy hút mùi; 173cf3f1-d617-45ef-9bc2-3bb8f493b404: Làm sạch dầu mỡ khu vực bếp; 31bb6380-ed6a-487d-9074-3b2266c1fd58: Vệ sinh sàn bếp; 6d78726c-6267-464d-9de9-a8bdd88c7476: Vệ sinh tủ bếp; b6b31b52-419b-432e-a9e4-56e90bc8acac: Vệ sinh bồn rửa và mặt đá; bdb541b8-07b8-4184-aadf-b13ee4165d12: Vệ sinh mặt bếp; c403d74d-a5a9-425d-bffc-de24816bf746: Làm sạch tường / gạch ốp bếp; f4e03a3d-1d45-4af1-a193-9be79fe34857: Tổng vệ sinh bếp sau sử dụng |
| 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | Điện lạnh | 1746c918-2fb7-41ac-a111-5c3e807616bf | Máy sấy quần áo | True | 11 | 0bc77866-2219-49c7-8d2c-4e91e924ab2a: Bảo dưỡng máy sấy; 29088e59-3a7b-4e32-af4a-fc4fba4dbf97: Sửa cửa / công tắc cửa; 3a5f14fa-c059-4819-ae5b-a907c5158d3f: Kiểm tra dây đai / con lăn; 3ef99885-8979-410b-85c6-fdb5d98a5e84: Sửa máy sấy không nóng; 75c06ae8-58e9-4126-9de8-02104327b388: Lắp đặt / di dời máy sấy; 7abe4c00-a5a1-411d-b2a3-1a46b842de56: Sửa máy sấy báo lỗi; 87138ef1-4a89-4b6b-a618-56cb5d7a99bf: Sửa máy sấy kêu to; a1e36e47-6d1f-4c52-9f63-32e6e4179c8d: Sửa máy sấy sấy lâu / không khô; c837c2a3-5fe1-4514-9261-0fe3a8551407: Sửa máy sấy không quay; dcc074b3-3a7f-42e9-a13c-bf504cfc833d: Sửa máy sấy không lên nguồn; eed47ab5-d557-4a82-a539-0dc73287ecae: Vệ sinh lọc xơ vải / đường thoát khí |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 199c79fa-7e5d-424f-bb45-f2fd9242024f | Nguồn điện / Adapter / Bộ nguồn | True | 9 | 2227d4d9-d3e5-479b-889c-93bd720b5d74: Lắp bộ nguồn đúng thông số; 7bde7f24-2090-4f6b-8d0b-361b49cd1246: Kiểm tra adapter không ra điện; 9636569a-745d-4adb-a191-87303526815d: Kiểm tra dây / đầu cắm nguồn; 9d2946fe-fe63-40af-a2ca-69956ed08e00: Sửa bộ nguồn không cấp điện; a1203b94-9176-4197-a17d-f55eb02f92bd: Thay adapter hỏng; b099f902-bf95-452a-a44c-eb8f58d17fbc: Kiểm tra bộ nguồn DC; b1fb07d6-d6be-48d2-9fee-5e3c402fca73: Thay bộ chuyển đổi điện áp; b71ec9b3-8b2e-475b-9718-cb8aad4cc393: Thay nguồn LED; ffe23ef5-8e7c-43d5-9133-12d673c1455e: Kiểm tra nguồn phát nóng |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Công tắc thông minh / Relay | True | 10 | 211e7981-8298-42ec-bc83-1cecc859a3e6: Lắp công tắc thông minh Wi-Fi; 5be747c9-6c52-4622-ba81-05eba50e1894: Cài lịch tự động; 7905df33-3df5-469b-b610-c13b4b85ac23: Nâng cấp công tắc cơ; 93f8eb87-a886-4c55-af02-f2ed48fb1ca3: Sửa công tắc thông minh không hoạt động; ad329a75-5f4d-4a5d-b50b-99b0188c1820: Kiểm tra tương thích tải / dây trung tính; bc0bf2c3-4da1-48f1-a487-f7e2808d2789: Kết nối ứng dụng; d3de58b4-91da-4238-8a6a-ea21fe893a39: Lắp công tắc thông minh Zigbee; d7a58400-d1df-42a9-87a7-9033827e25e4: Lắp relay điều khiển; d7e5f8d3-65c7-4809-8abb-967a35dc7322: Sửa công tắc mất kết nối; fae3ff66-6777-4df9-a44b-73ba26999c25: Sửa relay không đóng / ngắt |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Ổ cắm thông minh / Hẹn giờ | True | 8 | 1555a030-574b-40ce-98cd-6f73b707dcdb: Lắp ổ cắm hẹn giờ; 1596f7dc-d6de-4e7f-9ae2-b73d63b87cef: Sửa ổ cắm mất kết nối; 292731f3-9895-48eb-87fd-db4683c64c01: Cấu hình lịch bật / tắt; 6202ee51-b6df-4994-8648-a1bbd95d3965: Sửa ổ cắm thông minh mất điện; 6a8ec183-d41d-427b-90d0-be2f6883b5d6: Lắp ổ cắm thông minh; a574b5a9-6330-4cbc-b231-01bde90c15d4: Sửa bộ hẹn giờ điện; b2c5d0dc-9001-439b-86c1-07e9502e3685: Thay ổ cắm thông minh; f6120d5a-528d-42bf-bb37-c4bef4e4bf31: Kiểm tra quá tải ổ cắm |
| 76c09b08-3231-4abd-be79-c2da76e06495 | Giúp việc | 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Sofa / Nệm / Thảm / Rèm | True | 10 | 0a624e1c-1fe9-4bbc-815f-8f981a84917b: Khử mùi sofa / nệm / thảm; 186f55db-db39-4f5f-9fee-481682bd3220: Giặt sofa vải; 46bbe328-8ada-4c8a-92dc-ad26d65d645a: Giặt thảm trải sàn; 62eeb182-dea3-43a4-aaca-377334dfa299: Vệ sinh định kỳ đồ nội thất vải; 6fa177d7-0c20-4d85-b8fa-a622b21488f0: Hút bụi nệm chuyên sâu; 710a464d-997a-4ed6-84d3-322923088951: Xử lý vết bẩn theo chất liệu; 915707d0-c0bd-4094-8b5e-23a449034f3f: Giặt nệm / đệm; c224ef3f-0511-41ec-b758-e001aeb1bc44: Vệ sinh sofa da đúng chất liệu; d059b4a8-9028-464a-a675-8d91e0d2ab16: Vệ sinh ghế nệm; e9881edd-fe0e-47b3-a541-9af3503911b9: Giặt rèm cửa |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 2f246a0e-3617-4083-83da-2713460741cb | Đèn ngoài trời / Sân vườn | True | 10 | 3f6beab4-563a-4411-a84c-18b2b2699390: Lắp đèn chống nước; 46bc102a-748b-40ed-a528-02d752ca43ce: Sửa đèn chập chờn; 93e6e943-f177-49fd-8f73-b6c19afe8f10: Kiểm tra dây cấp điện ngoài trời; 95011ad2-f677-4979-93d8-8e40b763e48a: Lắp đèn sân vườn; 9c0e175b-0e9f-4363-a2df-1e333313eabe: Thay driver / bộ nguồn; a0f3b8a6-fc7a-4c50-95d3-12c5c64ba271: Lắp đèn cổng; a907b14d-ab0a-4e22-b938-39ec408a3366: Lắp đèn pha LED; aafff347-72fc-4250-bdab-1aa570335c1d: Lắp đèn cảm biến ánh sáng; ed2f1d4d-7e69-4591-82ee-46f7ce41e65a: Sửa đèn ngoài trời không sáng; f3cd8b92-c315-464c-a025-8099fe9b1b9e: Lắp đèn cảm biến chuyển động |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Điện cửa cuốn / Cổng tự động | True | 9 | 3129b695-aefc-4577-8476-ef73d32e321f: Kiểm tra cảm biến an toàn; 4e2ebf2a-13ed-4f38-a843-973333b0a67b: Kiểm tra cửa cuốn mất nguồn; 5f900e92-169d-4ce1-ad57-3434891da4ca: Sửa bộ nhận điều khiển; 61102935-648e-4568-9f54-1a12b9ead59a: Thay bộ nguồn điều khiển; a94c8087-bf4d-4371-b66e-e76f5d6bd109: Kiểm tra cổng không đóng / mở; b02d6729-0ed6-40fd-a9b0-4719381c5bbe: Sửa công tắc hành trình; e0dbff62-dafe-48b2-827c-cf4d38a3651a: Bảo trì phần điện cửa cuốn; e4ad678f-b765-42be-9b36-557fc2297fee: Kiểm tra motor cửa cuốn; e976b1a4-749a-40f6-8d6f-b7d05118a5e2: Sửa nút nhấn cửa cuốn |
| 0666ad90-ac9d-4d34-b04a-8925e7d1605d | Thiết bị gia dụng | 31a46f93-b19d-46e0-89ec-de97705944e4 | Máy lọc không khí / Máy hút ẩm | True | 8 | 29effb60-c3fa-4d30-b614-2f4b210889eb: Vệ sinh và bảo dưỡng; 306c9acd-ba0d-45a0-8c9d-2aaf37002bea: Thay lọc phù hợp; 3e373171-0db6-48f9-95a6-a1ec671103fb: Sửa máy hút ẩm không thu nước; 82e59186-ffff-4048-b5c8-660d5ce3099f: Sửa máy báo lỗi; a487e4be-cf0e-4644-87f3-d94ce8801dc7: Sửa bình chứa / phao báo đầy; b58273de-8f5f-4bbd-b1ff-28a6c565c29a: Sửa máy không lên nguồn; b6628836-9381-4a02-9c1a-40a39be9715c: Sửa máy không chạy quạt; f3bc6c21-12ab-4749-bb06-83b0bdd59635: Sửa cảm biến bụi / độ ẩm |
| ef9682ad-e5dc-494e-a22f-45df72b68f9e | Làm vườn | 32acffd8-6255-49b1-8035-eb34a5dff180 | Thảm cỏ / Bãi cỏ | True | 9 | 12842817-1645-47df-bb4c-7ad640f864e6: Thu gom cỏ sau cắt; 1da87ebe-2778-46f3-a664-e86263a0d0cf: Trồng mới thảm cỏ; 2e2257b1-d789-4d91-8286-24beddedff6c: Tưới và chăm sóc thảm cỏ; 4f667a88-e6e4-40ce-b248-a5beeb0f1e6e: Nhổ / dọn cỏ dại; b38e7a73-0256-479e-ab8d-417b17978102: Bón phân / cải tạo đất thảm cỏ; c09dba0e-acf8-4caf-80fc-1206054e3320: Dặm cỏ bị trống; ce98a712-094e-44f4-b1a5-760b7f610d6d: Cắt cỏ mọc cao; d98a5506-1cd3-451f-a163-af80055ccb3b: Cắt cỏ định kỳ; e14866f1-08b8-4cb0-8ea5-e6332f1422e2: Xử lý sâu bệnh thảm cỏ |
| 76c09b08-3231-4abd-be79-c2da76e06495 | Giúp việc | 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Văn phòng / Cửa hàng | True | 9 | 149cc0d7-1d6a-44a4-929a-8f326d59ac5a: Vệ sinh khu vực pantry; 2aa208dc-c348-4524-ab5f-c8fe447c5a74: Vệ sinh khu vực lễ tân; 3638ab19-9c73-46fe-ae39-c43edc3b8f4a: Tổng vệ sinh cửa hàng trước khai trương; 601d4fb0-2942-4ed6-b16d-588f1605fc4f: Hút bụi / lau sàn văn phòng; 7ddc6714-c06e-4be7-94d8-e6c435d01f94: Vệ sinh phòng họp; 8d436442-ecd8-481c-94b7-948edc9d977f: Thu gom rác và thay túi rác; a4288b4a-f4f9-4719-bf45-4818955cda7f: Lau kính nội thất; b334fa16-a1b6-4747-a694-792ff707eee7: Vệ sinh bàn làm việc; f3b22584-5fd9-46ea-a066-80fe44becc7a: Vệ sinh văn phòng theo giờ |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 34f7d2f7-e63f-4081-b968-2b8275cab527 | Bộ sạc xe điện / Ổ cắm sạc | True | 9 | 1549a196-222f-42e0-be3e-e7b1683767a8: Kiểm tra ổ sạc phát nóng; 6176c32c-4756-4b9c-9a3c-1400a285e778: Lắp bộ sạc tại nhà; 66cd27c0-35aa-4638-a280-55b399096b34: Lắp mạch cấp điện riêng; 68e090de-3d4e-4477-87b6-0b3bd8e40bcd: Kiểm tra thiết bị bảo vệ nhánh sạc; b9758450-dcf7-4749-9ac6-de15b13c65f1: Kiểm tra tiếp địa sạc; c85d6bc0-c45a-4763-8000-61976d4df7bb: Bảo trì cấp điện bộ sạc; d64b3bf4-6f02-43bc-b3f4-88f6bef09635: Kiểm tra sạc báo lỗi; f2be9d66-c2ff-418c-bad8-cf36d5613fda: Kiểm tra sạc không cấp điện; fd553dfa-0afc-4126-8a79-71a823eff038: Khảo sát vị trí lắp sạc |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Dây điện / Cáp điện | True | 13 | 003d2d41-f59b-4592-972a-57915bd42935: Thay dây cũ / xuống cấp; 033c328a-47f5-46dd-8926-941dae227468: Xử lý dây điện chập; 4e76cedc-2498-4f6a-a439-29bcf95d681c: Đánh giá tiết diện dây theo tải; 4ef1745e-3a36-4af3-b774-48982897ae39: Đi dây điện nổi; 69ac89b3-9bdb-4922-b801-284c448ab90f: Thay cáp nguồn; 6af3ccd0-ec3e-47ac-8603-ffca0d5f5172: Kiểm tra dây điện đứt; 7820d04f-c0ce-4b1b-b6b2-b9c822bf7f32: Thay dây hở lõi; a2b31ebb-5f16-4952-a9a7-30099ce519c8: Sửa mối nối lỏng; a3b74a07-5e80-4de8-88a3-c87fad215617: Thay dây điện cháy; a48b7fc9-a63c-4de1-b176-d899c57b8d92: Đi dây trong máng cáp; b808d866-4bd1-4a34-9c4b-53f451fe65ca: Luồn dây trong ống; df4ce796-5b2c-4ee9-9bb1-1ed894086ee6: Đi dây điện âm tường; fb71ae4f-db5f-4364-8365-0b5f6c5a80d2: Bổ sung đường dây cấp điện |
| 2a367f64-e8b2-4b94-8227-f5058c842af8 | Sửa nước | 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Phễu thoát sàn / Khu vực phòng tắm | True | 9 | 1bc6be66-6bdc-4f79-be83-749c9d525917: Xử lý mùi hôi từ phễu thoát; 1ce7ac47-5acc-43b2-a33e-88ecaaf7f5ba: Lắp van ngăn mùi / ngăn trào; 326dd83f-f690-4f85-9229-96c52d543e37: Thông tắc phễu thoát sàn; 365b57c0-d7f4-4bf6-b42a-2b9cda531cf1: Xử lý thoát nước sàn chậm; 36ae174e-1143-4370-b51e-cadcf8350332: Sửa rò nước đường xả sàn; 54ba4bee-0628-4601-bf7e-725e63468841: Thay phụ kiện thoát nước; 5e0791d6-f148-494e-9fd7-3033c5b0da20: Thay phễu thoát sàn; 913794e1-1698-494c-a60d-a35ac13391a1: Kiểm tra đọng nước khu vực tắm; f9ebd71d-a320-4e18-bba0-18b2b5474a53: Sửa đường cấp nước vòi sen |
| 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | Điện lạnh | 3d946ff9-d116-4d07-9f38-c175669f74ed | Máy lạnh / Điều hòa | True | 17 | 1998fead-5655-4770-b92f-b3492dce2546: Lắp đặt máy lạnh; 265289b1-fac0-4db2-b6e8-12ca45d2108a: Bảo dưỡng máy lạnh định kỳ; 533b4798-55b7-499c-aa75-53b3157a536e: Sửa bo mạch hoặc cảm biến máy lạnh; 538c4c37-07b7-4faa-beea-2b63dc30dfd6: Vệ sinh máy lạnh âm trần; 6a79ff0d-3fe6-4ec4-87a2-849022e3e958: Sửa máy lạnh kêu to hoặc rung; 6bb773ef-8672-4477-b128-ac8041c1109d: Sửa máy lạnh có mùi bất thường; 7949d419-60a9-4cb3-8a04-cfab8539188e: Tháo dỡ / di dời máy lạnh; 85f1b3f6-cf91-4af0-86c8-6d216f15b0d9: Sửa đường thoát nước ngưng máy lạnh; 905dd984-98b9-4436-ac72-5a9616002ae5: Sửa quạt dàn nóng hoặc dàn lạnh; 94831775-264b-4af8-a21e-10f523f9f5fc: Kiểm tra và nạp môi chất lạnh đúng kỹ thuật; b19b0bb7-4507-47a9-80a5-50f4d42d5138: Kiểm tra máy lạnh báo mã lỗi; baaab7a2-cf7e-40b6-bd25-73d84d27b0bf: Sửa máy lạnh không lên nguồn; dc0091a4-0af0-429a-8add-90fca698425a: Kiểm tra máy lạnh không lạnh hoặc lạnh yếu; e60a5f50-10a0-482e-8f68-cb52e89b9555: Sửa máy lạnh chảy nước; e9caade5-0f99-4aa2-8c48-e288ecc39bfb: Kiểm tra và xử lý rò rỉ môi chất lạnh; ec3baa05-0022-4ee2-a0c5-aff4b4bfc95c: Vệ sinh máy lạnh treo tường; fca64789-2dd3-433f-a8bc-a53784cabf0b: Sửa máy lạnh đóng tuyết |
| 0666ad90-ac9d-4d34-b04a-8925e7d1605d | Thiết bị gia dụng | 42c03e7a-0da1-446a-ae1e-db7783716016 | Máy hút mùi | True | 8 | 561e3146-8f35-4f00-8848-e9d21d040d27: Sửa bảng điều khiển; 6f477db2-3236-4d11-9244-7544476a6f22: Sửa đèn máy hút mùi; 75243fe6-f2e7-40a4-bf6c-09526a0eaabf: Sửa quạt / động cơ; 77ec0dcc-025e-4350-bbdb-b72d1af5d60a: Thay lưới lọc / lọc than; 8d9bbd62-5db7-4f31-bc83-d14732db1504: Sửa máy không lên nguồn; a4ce8ec6-145d-4e0a-a24a-8cd94431c20b: Lắp đặt / di dời máy; d1794193-eabe-4a9f-a8e5-cb936ebb99b5: Sửa máy không hút / hút yếu; e4d43f4c-ac01-42e6-a35c-3ce03118d1ec: Vệ sinh dầu mỡ và đường hút |
| 0666ad90-ac9d-4d34-b04a-8925e7d1605d | Thiết bị gia dụng | 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Máy rửa chén / Máy rửa bát | True | 9 | 05ce7278-30a7-44ea-b9b5-fa0c2e0100b6: Vệ sinh bộ lọc / tay phun; 231257e0-117f-4cdd-b2a5-7dfac1b12948: Sửa máy rò nước; 278b7653-fa6a-4dbc-8a91-96bb95f5f051: Sửa máy rửa không sạch; 29f45efd-2f2b-4ebb-ae78-f82f2512e1cc: Sửa máy không sấy khô; 6dc5df4d-684b-4817-a37e-260f88777e1c: Sửa máy không cấp nước; 86dafb7d-2e27-410a-a94a-06a8363b7b10: Sửa máy báo lỗi; 8e2e9c0f-9651-4e80-8ea2-b8719dd15058: Lắp đặt / di dời máy; 9a399375-645a-4ff3-8839-acda5c8a3644: Sửa máy không lên nguồn; ac74ad84-1793-414d-a1de-292e63989d47: Sửa máy không xả nước |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 470acb27-41b1-4d36-9ee3-84b9bbc857de | Tủ điện / Bảng điện | True | 11 | 0001de42-77b3-48b1-9d05-901ab61c8314: Lắp tủ điện dân dụng; 098ffa5e-bc48-4236-a951-5c23eed8df33: Sắp xếp / đánh nhãn các nhánh; 2dd6c689-fe98-49c1-bd00-f73d8423d7f3: Thay vỏ tủ điện; 3c6e0cd1-d127-4b54-aadb-950ec771d40a: Sửa tủ điện mất nguồn; 3f8a3563-ea71-4611-bc0f-65ae335dea67: Bảo trì tủ điện; 490ac1eb-d246-48dd-82d9-859e31a4eee2: Xử lý điểm tiếp xúc phát nóng; 7985f365-8ce3-4a30-ae62-f3dc2251c7c6: Thay dây điện trong tủ; a151a47f-0bc6-4802-985f-a6cd454641fd: Nâng cấp tủ điện; a732319c-5c9c-4642-a2d2-6b31b1b7a57e: Sửa bảng điện hỏng; ddc3717d-8142-463f-b789-35d69213c20e: Thay terminal / thanh đấu nối; e61e99c4-ec47-48b7-8d5e-4a487af18990: Lắp bảng điện |
| 2a367f64-e8b2-4b94-8227-f5058c842af8 | Sửa nước | 47c02e77-5604-49ae-8ca7-a38f619acd0d | Bồn nước / Máy bơm / Phao nước | True | 12 | 03ab8e84-6bdf-42f9-ac3a-3029f4f39e3d: Sửa bơm không chạy; 4c06dc7b-593e-4065-baec-22e0ebdd2005: Sửa / thay phao điện; 5212f502-3924-4f2a-bfe7-b16a03f03509: Thay phao cơ; 5293dc6a-f3f6-4dba-a638-50df9529bc33: Bảo trì hệ thống cấp nước; 56c08970-3fdc-4cd4-9fa0-e584361a805f: Vệ sinh bồn chứa nước; 7cea57a6-662a-429f-8b4d-346d793b128e: Sửa bồn nước rò rỉ; 88cecc91-aff6-40e3-bb89-80c15e87da35: Lắp đặt / thay máy bơm; 9166c47c-a209-4208-a762-707d5b4509b2: Lắp đặt / di dời bồn nước; bf0ffc7a-1ea8-482a-9e67-7b393c3db8eb: Sửa bơm kêu to; bf214603-45cc-49b4-ab82-1e6e24431fe0: Sửa bơm không lên nước; e973c25b-0936-47d4-b778-605c16bd5f73: Sửa bơm chạy liên tục; f27e61e6-c1d2-4fd7-969b-4aab457dd22a: Sửa rơ le áp suất / bộ điều khiển |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 481e60aa-a20b-466e-8ae0-c581284e67ee | Hệ thống điện toàn nhà | True | 13 | 1d5551e0-eb43-4eae-a64d-e724f3ec68a2: Kiểm tra sụt áp; 3833ed30-b243-406a-acad-a96af1aba746: Kiểm tra mất điện toàn nhà; 523a6c10-b1df-4906-8ea4-f555cb571cbb: Kiểm tra rò điện; 533203a3-eeef-4eaf-a53d-d7b7c3905a37: Kiểm tra đường cấp nguồn chính; 748f9c96-d961-4d5c-8864-fbf5034b4af1: Nghiệm thu an toàn điện; 7b89ca1b-3953-4de3-84fc-70f951df4c61: Kiểm tra điện áp bất thường; 8a422a6d-baca-4289-badc-bb7704f3ac44: Kiểm tra điện chập chờn; 909e15ff-528b-42ac-bc12-c917afb150df: Bảo trì hệ thống điện; a28bf440-476f-4302-98f2-a9716fbbcb54: Cải tạo điện nhà cũ; bb7765b6-8005-44fa-a82b-f5680c95fc07: Khoanh vùng sự cố chập điện; c03a6bd5-3c2e-4efb-837b-05e32c514a15: Kiểm tra nhánh điện; cbf97e48-963f-489c-af4e-13642d24c9ec: Lắp đặt điện nhà mới; f802e2ea-f3b9-493c-9d7c-d1f5289e9c83: Kiểm tra quá tải |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Aptomat / CB / MCB | True | 10 | 207f32d8-5c6a-4ffd-817f-8ef79f0223eb: Đánh giá tải để chọn CB đúng thông số; 34c44e97-0197-42d4-b85a-2e8db7d25dbc: Thay CB nhánh; 402a81a2-dbe2-43c6-943e-601c5b20ca8f: Thay aptomat hỏng; 5270d6fb-9206-4a60-8cef-ac51cf51ec83: Kiểm tra CB phát nóng; 5d7e5523-1762-4c3e-8354-cd5e69f50468: Thay CB tổng; 66e3095d-4bd0-4251-b6c4-7bc631a7bbf3: Lắp aptomat mới; 6f655f8f-32a3-4c18-8ef7-d22b4a5a38b8: Kiểm tra lỗi quá tải / ngắn mạch; 9a0da019-510c-45d5-a470-2a6cf89345c2: Kiểm tra mất điện do CB; b7b43b45-9471-4593-9107-90fac27eea00: Kiểm tra CB không đóng được; e02de01e-6e9a-4d10-8dc4-a0626e195cde: Kiểm tra CB nhảy liên tục |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Quạt trần / Quạt treo tường | True | 11 | 0e7a4d39-310f-479a-b12e-015f2dd99494: Tháo / di dời quạt trần; 19c89bcc-8add-4925-ba80-70c7e1bad342: Thay tụ quạt; 3a497c8b-c132-4194-8936-ab3df946d0d5: Sửa quạt rung / kêu; 3e740414-6221-4ca3-95aa-c00035c32ace: Lắp quạt treo tường; 615ae02c-c728-410f-bb0a-63eea379adee: Thay công tắc quạt; 6cd63dc0-9b8e-45e7-9a23-cfdaa8062cb4: Bảo dưỡng quạt; 86ccb7fd-d202-4d41-a26a-792720a69b7a: Sửa bộ điều tốc; 9c73a69c-6643-47a9-92a3-cfad2ba93fb3: Sửa điều khiển quạt; a9a04fc1-d402-4fd9-a550-2c0267471c1a: Sửa quạt không quay; d30648d0-a1a8-4775-8557-9b70a130db83: Lắp quạt trần; db11acf9-cd10-4e2f-acb0-2f8e76da17f2: Sửa quạt quay chậm |
| 2a367f64-e8b2-4b94-8227-f5058c842af8 | Sửa nước | 4f2dd034-f575-49b6-a913-cea3a620b618 | Lavabo / Chậu rửa / Bồn rửa | True | 9 | 37f63a53-a794-4125-a411-264924a97138: Sửa thoát nước chậm; 3ef41baf-8915-43bd-b6f1-7ec87c22e1b9: Lắp đặt / thay chậu rửa; 51a54874-9c2b-414d-abe9-ddd138837263: Sửa rò nước dưới chậu; 5498428a-8524-410e-a8af-d802b1290896: Thay ống mềm cấp nước; 9c40ffaa-2cfb-4269-9bb6-c34d94a4596f: Thay xi phông / bộ xả; b5b9f17f-8040-4249-b1ca-38a5d71f87a5: Sửa vòi chậu rửa; e3dfe74b-78b9-40f8-8ef3-502f999df5ed: Thông tắc lavabo / chậu rửa; e7a2ca7f-6b70-415b-b4f8-78f3b8c949cf: Trám kín mép chậu; f584643a-0fa1-4342-8d42-ec3eb97e5077: Xử lý mùi hôi đường thoát |
| 2a367f64-e8b2-4b94-8227-f5058c842af8 | Sửa nước | 520cae18-9d24-4109-850f-1752f26f05ee | Vòi nước / Vòi sen | True | 10 | 07b8b03f-73cd-4a91-bb88-3408b662d940: Lắp đặt vòi mới; 135d6be0-63c2-49f0-b569-de78bdd2656e: Thay lõi trộn / gioăng; 1a00a573-29c0-4b5d-a5ee-c378e854edcc: Thay vòi lavabo; 2db74bea-ae10-4061-8108-9d5151a6af8b: Sửa vòi chảy yếu; 3d3c5f11-34b7-4ef9-9963-d35ebd33e840: Sửa vòi rò nước; 5511a10d-602a-4fcb-b834-fcde0209d2b2: Sửa vòi bị kẹt / khó khóa; 9d16552c-9f6f-47a7-9089-c5da06aaefd6: Sửa / thay van khóa nước; a54ee8d6-f832-4ad7-b171-cfa2905e4b9d: Kiểm tra rò nước tại chân vòi; d11cc0c3-c727-4ce4-bccc-9151f5e7fe1a: Thay vòi sen / dây sen / bát sen; d5e0e8a3-af63-440e-9526-d427b11bb2f3: Thay vòi rửa chén |
| 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | Điện lạnh | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Tủ lạnh / Tủ lạnh side-by-side | True | 16 | 0f850fda-9dd7-4a6b-8900-7290bb153e7a: Lắp đặt / di dời tủ lạnh; 1cf9dc93-c6a8-4be1-aa39-fba94f522249: Sửa quạt tủ lạnh; 298a3484-650f-4b33-803d-3a9da290f05f: Kiểm tra hệ thống làm lạnh / rò môi chất; 3bb8c888-befe-485a-a8e6-85347e21154b: Sửa bản lề / tay nắm cửa; 3c5e4b9c-cf09-40ee-96a8-c74f99b61c45: Sửa tủ lạnh không lên nguồn; 3f40bafd-04ab-467b-9827-74d1cd275fc5: Sửa tủ lạnh rò nước; 44b91ac9-098f-4b74-b9d7-6d88d9da20be: Sửa bảng điều khiển hoặc mã lỗi; 51926d37-2b77-40a8-90b6-c6a50153cdb5: Sửa ngăn đá không đông; 57c61d72-76bd-4f3f-a5a9-4eeb1e4ee416: Vệ sinh và bảo dưỡng tủ lạnh; 64cbc5b0-7aa0-4a12-a710-67f453fb7331: Sửa ngăn mát đóng tuyết; 6b06cd28-62ab-43c1-a7ca-76a1a8df0c07: Sửa cảm biến nhiệt độ; 97d3ba3e-1b95-4d8d-b908-a44f163c7078: Thay gioăng cửa; a1ef621b-e16e-4083-9d66-4a04879ff133: Sửa tủ lạnh không lạnh; a919b199-b77c-4c4f-a463-36e8d39216f0: Sửa tủ lạnh kêu to; bdb1c984-6618-4cac-bf66-58a6539f2302: Sửa đèn tủ lạnh; e0106684-e385-4b61-bdc4-5768e82a7949: Sửa bộ xả đá |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 53a59ef2-9ffe-4206-940f-bc364951b917 | Kiểm tra / Khảo sát sự cố điện | True | 10 | 2667977e-e8e1-446c-bc91-a58ddefa3ed5: Kiểm tra an toàn trước sử dụng; 3c5bb2bf-37d1-4c7a-ad43-593e37a22469: Lập phương án sửa chữa; 7bb1553d-2f31-4303-8316-74b69c906379: Khảo sát sửa điện tại nhà; 7ddbc045-1506-4e15-9680-5c592149a4dd: Kiểm tra điểm phát nóng; 80d469f3-57be-4372-9fa0-c27ac48de326: Đánh giá phụ tải; 9be5db29-7326-4fe9-b1da-f4d3278c8a5a: Kiểm tra sự cố chưa xác định; ca2caed2-6dbb-4086-8f8c-3c2c8ecb9d91: Nghiệm thu sau sửa chữa; cd8039d7-cf74-4f8e-bbed-96deb6ea44b6: Khảo sát nâng cấp điện; d23ed354-e360-474d-970a-93b70d777703: Đo điện áp / dòng tải; d75190b9-c79f-4ac6-9c96-d29d7a2f808d: Kiểm tra tình trạng cách điện |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 56725529-2a0c-4bdf-a437-4f18d98b5939 | Cảm biến / Thiết bị tự động | True | 10 | 60c4c460-472e-4274-a9d1-5bd296548b9f: Sửa cảm biến ánh sáng; 6504a2d9-e53e-4896-aeb9-fb157eda3425: Lắp cảm biến hiện diện; 6f77a03c-504a-4395-a400-d74574019324: Sửa bộ điều khiển tự động; 7c96aa2f-c090-4f28-b7f8-58416689bf53: Lắp cảm biến chuyển động; 7f5793cb-2420-49c7-8fc8-189df675caa2: Lắp bộ điều khiển đèn tự động; 9849354e-c048-4a87-9535-c4adad0c2c3b: Sửa công tắc hẹn giờ; 9b00c65b-352b-41db-803c-4198cf572c3f: Lắp công tắc hẹn giờ; a05c73d2-ebf7-4dab-ade7-b27b37bfd800: Lắp cảm biến ánh sáng; d7ec427a-26bc-4b1d-b2ff-c7a33264afeb: Cấu hình điều khiển thông minh; e25233f4-d763-4e27-9d53-535c3dd4ae0c: Sửa cảm biến chuyển động |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Hộp nối điện / Hộp kỹ thuật | True | 10 | 01536e6d-8fc7-4090-bfbf-1761af6f983f: Xử lý nước xâm nhập hộp điện; 1bb2ec04-09e2-4a21-b36d-14c3d64bf501: Thay hộp nối; 448acc9e-87ae-4bab-b1f2-9cc30c59c64b: Sửa hộp nối bị chập; 4edfd6f5-f7c2-44bf-87a5-3bd4a71761fc: Thay đầu nối; 74cf8ce1-0260-45a8-bca6-f12f5aca81db: Thay nắp hộp nối; 7fa48c20-0e16-4504-a949-64cad8b65263: Sắp xếp dây trong hộp nối; 88f4f66b-24b3-4c20-b9a2-ffad8434a6f2: Kiểm tra mối nối phát nóng; cd4b5119-6984-4cd0-85c1-1b22b5eab84f: Sửa mối nối lỏng; e8731d90-3919-4091-8815-45116393c75f: Lắp hộp nối mới; ec6bf364-e610-4867-bbc3-376329a25f6a: Lắp hộp kỹ thuật |
| 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | Điện lạnh | 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Tủ đông / Tủ mát | True | 12 | 07aa4ef6-426c-496d-a6ce-e36a85470b96: Sửa cảm biến / bộ điều nhiệt; 13d67ca1-a9d8-434d-b1b9-f6772416b39c: Sửa tủ lạnh yếu; 1ae10db2-b114-4593-8d3d-8b28132b8bd9: Sửa quạt và hệ thống xả đá; 1b648eab-4c01-42da-9362-c5100ae0ce61: Sửa tủ đóng tuyết bất thường; 1e0a2d1d-537e-403d-b22b-96b42ed89cdb: Sửa tủ chạy liên tục; 4568d4fb-429a-407c-9830-9a811fcd0606: Lắp đặt / di dời tủ; 6e99f0fb-22cd-4d01-8be6-f79b5ad1a662: Kiểm tra hệ thống lạnh; 8f0f7752-4ad8-41f0-a238-60175d698e82: Sửa tủ kêu to; 97881aea-9b28-4e47-ace7-84d699ff7f3f: Vệ sinh và bảo dưỡng tủ; bc8d23c4-d763-49d8-aa06-94d95f10be40: Sửa tủ không lạnh; d3088dd4-64ed-488b-b127-3a4e67e31756: Sửa cửa / gioăng tủ; eb593767-9275-46aa-9fec-f078d75146a1: Sửa tủ rò nước |
| 76c09b08-3231-4abd-be79-c2da76e06495 | Giúp việc | 5ef7b978-d4dc-4287-b119-19926b473bac | Nhà vệ sinh / Phòng tắm | True | 8 | 5c0e416c-5ad4-41e6-a03a-a69fdce5fb0b: Khử mùi phòng tắm; 7da01b28-46d7-42a3-8512-e6d5551284df: Vệ sinh gạch / ron gạch; bd189569-d868-4668-bbc8-5c79e43d9acc: Tổng vệ sinh phòng tắm; cc337195-5343-404e-96b9-d12789b0e44a: Cọ rửa bồn cầu; d3ba360a-9565-4d5d-8d24-0f51690f1cf3: Tẩy cặn bám trên bề mặt phù hợp; f89a21ac-02ea-4d43-97b7-3182830a28b7: Vệ sinh lavabo và vòi nước; f91a6e66-4859-4f24-a572-6551e430e25c: Lau sàn và vách tắm; fed55f47-c5e3-4afc-a36b-05911f4a8a6c: Làm sạch kính phòng tắm |
| 0666ad90-ac9d-4d34-b04a-8925e7d1605d | Thiết bị gia dụng | 65f531cd-165d-4feb-b69f-922398fde6db | Nồi cơm điện / Nồi áp suất điện | True | 9 | 22905203-5b12-4c5f-9587-46169862a8a1: Sửa nồi không lên nguồn; 27f3a9d1-0ee5-47aa-b22f-1fd5fbe8e4bc: Vệ sinh và bảo dưỡng nồi; 45b0a88b-e130-471f-adaa-882db836028a: Sửa nồi báo lỗi; a34504e0-6ba6-4310-9a37-c7cde41ae50e: Sửa bộ cảm biến / bộ điều nhiệt; b34f376a-e675-4b72-ab18-17c0cb7f952b: Thay gioăng / van nồi áp suất; be33d08f-2841-46a0-bb13-49437b49b2ea: Sửa nút bấm / bảng điều khiển; d3ad892a-e482-47e3-a74f-66c063aeb926: Thay dây nguồn; f1b3f2bb-13f9-4d3c-b827-68e77511d2bf: Sửa nồi nấu cơm sống / khê; fd737f92-d459-47e5-b680-19317c06e0d2: Sửa nồi không nóng |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 667cd41a-d6ab-42fa-808c-08898ba947dc | Đèn trang trí / Đèn chùm | True | 11 | 01fa941f-a076-447d-85b3-8f3c319ddf6f: Thay bóng / đui đèn chùm; 26888c6e-c6b5-4178-9c2b-3b3f56e09d6b: Lắp đặt đèn chùm; 36d0c403-3760-4104-a6b9-2dafcc4b58d7: Lắp đèn thả trần; 6d8ed0e3-9794-4f96-93bb-c5b10bf67844: Tháo / di dời đèn chùm; 7020dbae-713b-4c74-89c0-c9a06063997e: Sửa bộ điều khiển đèn RGB; 79383797-0aa4-4c70-969e-e0d53598026a: Sửa đèn chùm không sáng; 9518eb48-f975-4e34-8283-5d3a6ae5daf1: Vệ sinh / bảo dưỡng đèn trang trí; 98890515-bf19-49c0-8133-128b9fa23655: Sửa đèn LED dây; c52d697e-3463-493b-84f5-79caa8066590: Lắp đèn LED dây; d3214c67-1a39-4392-bec6-3eacdf599a21: Lắp đèn hắt trần; dc2e46c8-f588-4fab-8f30-b4a31664971e: Thay driver đèn trang trí |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 72afafec-8d91-4ed9-b153-238d314ddfdf | Điện mặt trời / Inverter | True | 9 | 228e8c74-dd60-4981-bf45-0bfcdfb3a881: Kiểm tra tiếp địa; 235c2f5a-d7de-4fc5-997f-4ac5841f2e57: Bảo dưỡng phần điện; 30c0e314-1276-4f3c-a856-a35ad4a77d55: Kiểm tra inverter không phát điện; 6ffffab4-0886-470c-b731-ff8ed8517ab0: Kiểm tra giám sát mất kết nối; a862b5bc-8de3-406c-874e-f294f0f6579e: Kiểm tra inverter báo lỗi; b839573e-cab7-4485-b0be-b6f155c669b4: Kiểm tra bảo vệ phía DC; bf19d10d-fc52-4b26-8116-20559b70b0e0: Kiểm tra tủ điện mặt trời; e04c5c78-5579-4de8-b4f0-4f47f9c65a92: Kiểm tra dây / đầu nối; e1df905e-f0c4-4853-828d-92fbf473bfc2: Kiểm tra đóng cắt phía AC |
| 2a367f64-e8b2-4b94-8227-f5058c842af8 | Sửa nước | 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Bồn cầu / Két nước | True | 10 | 05830f44-0177-4720-bfc8-1791c41f48c5: Xử lý mùi hôi quanh bồn cầu; 08fd29c6-7dbb-4084-b3fd-9a8c68392605: Sửa bồn cầu xả yếu; 190fbbb6-fa64-46e1-a030-4339c18a791c: Sửa bồn cầu rò nước; 1feda8d1-645f-467a-8399-9238834bfccf: Xử lý rò nước tại chân bồn cầu; 30e7e7a6-09da-4cda-afb7-911d2c2f8ca7: Thay bộ xả / nút nhấn; 473b567d-9a48-4f5d-a767-2ee46ce30d5b: Lắp đặt / thay bồn cầu; 788f48ee-cafc-418a-a195-9503be0ba03b: Sửa bồn cầu không xả; 92afd929-508c-4f95-ad77-5c4da3ebc86b: Thay nắp / bệ ngồi; d1039f21-88c9-4cb1-9787-9a8e24a556da: Thay phao / van cấp; ffc8c9d2-30f6-4201-9536-a86a685eae76: Thông tắc bồn cầu |
| 0666ad90-ac9d-4d34-b04a-8925e7d1605d | Thiết bị gia dụng | 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Bếp từ / Bếp hồng ngoại | True | 10 | 0c7f12c9-b08e-4595-ac1f-3e814b7a9519: Sửa quạt tản nhiệt; 56f6d17d-bfae-4ab1-8696-27a3b2782d3e: Sửa bếp không nóng / nóng yếu; 62960ee6-e1e9-40b8-b783-616797232a3d: Thay mặt kính bếp nứt vỡ; 74b5cabb-802c-411b-834e-ea7a8405e6b6: Bảo dưỡng và vệ sinh bếp; 927fb3b6-1a05-45c4-a9df-6f5d80663ef4: Sửa bếp báo mã lỗi; c282b2af-277f-4cb9-93bb-bb4f92c388e5: Sửa bếp không nhận nồi; e1eca76e-3a7e-4adb-93ec-e93051a93737: Sửa bảng điều khiển cảm ứng; ebd934de-567f-4afe-91c8-74ec08ad10be: Lắp đặt bếp âm; f24f02c8-4aee-40d6-a423-dbc802e1847c: Sửa bếp không lên nguồn; f3cc7b75-da0d-48a0-a3a6-9fce8eba9b65: Sửa mạch công suất |
| 0666ad90-ac9d-4d34-b04a-8925e7d1605d | Thiết bị gia dụng | 812864e5-2682-4d13-bbd4-5c22aba656cd | Máy xay / Máy ép / Máy đánh trứng | True | 8 | 54f6cba4-fbdd-4c65-b5f7-91b32362536f: Sửa công tắc / nút bấm; 6112ef98-333f-4a6d-937f-e7056e922ed0: Thay bộ dao / khớp truyền động; 794ad2e7-1c4e-4fb2-9572-c34f1e69a7f1: Sửa thiết bị quay yếu; 86a75e8f-100e-45b0-b3ad-c0fadafda60a: Sửa thiết bị không quay; a070412e-1c25-4b60-9f5d-2457b4a52224: Sửa máy rò nước từ cối; c21817b2-56c0-48cd-9569-92d90abd3dfb: Sửa thiết bị không lên nguồn; c6abaa9c-1921-4b3e-858f-3e734bb9db1b: Sửa động cơ; d6126d81-94a5-4cd5-8e61-bff82b69cb91: Vệ sinh và bảo dưỡng |
| 0666ad90-ac9d-4d34-b04a-8925e7d1605d | Thiết bị gia dụng | 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Máy lọc nước RO / Nano | True | 10 | 04146c0a-8f3b-4d16-9c16-c261fad9d577: Sửa máy rò nước; 0435deb7-25dc-4992-af0d-b73f0ce42816: Kiểm tra chất lượng nước đầu ra; 081c04d0-7031-4e10-a18b-bc96c6434175: Sửa van điện từ; 1ae2e300-8800-48d3-86a8-397aa69f6f64: Sửa máy không ngắt; 24239933-0f36-4f59-8b58-e9eb83c6bd75: Vệ sinh / khử khuẩn hệ thống; 49da4529-0ee8-41ae-b7f6-23690315222d: Sửa máy không ra nước; 9dff741b-a0c4-4f60-ab05-6272933f65a9: Sửa bơm tăng áp; a85a3f67-41e2-481c-9ea1-ec8433cca60e: Lắp đặt / di dời máy lọc nước; b1923127-b4bc-45b2-a975-2673eb4760be: Thay lõi lọc định kỳ; e18f52cf-0a5f-42ef-9cac-852543cadd9a: Sửa máy ra nước yếu |
| 0666ad90-ac9d-4d34-b04a-8925e7d1605d | Thiết bị gia dụng | 863b2a1d-05f2-4792-beaa-4073e6197141 | Bếp gas / Bếp gas âm | True | 9 | 66a0c614-840e-4c00-a5af-b9c73da23672: Sửa bếp đánh lửa liên tục; 75c79e7e-812d-43d5-b605-4792a304f83f: Thay dây / van điều áp phù hợp; 87f6112d-ba24-45c8-9e2f-97f2729129ff: Lắp đặt / thay bếp gas; b7b604cd-cf86-4ae6-94d0-5af9c1d42c1d: Sửa bếp không đánh lửa; b90930e9-f7c5-4d9e-ab79-13ab180c67ec: Kiểm tra và xử lý rò rỉ gas bởi kỹ thuật viên đủ điều kiện; ea36c98e-1a76-48db-9c5a-840437dc30d8: Sửa bếp lửa yếu hoặc không đều; f33d1900-297f-4a58-9d0b-6d6b2c4087de: Bảo dưỡng bếp gas; f7b57752-3a6a-4e30-838e-fa67984fff45: Vệ sinh đầu đốt / kiềng bếp; faa4ec87-3f9a-4d1e-8806-8ef588efd816: Thay núm vặn |
| 0666ad90-ac9d-4d34-b04a-8925e7d1605d | Thiết bị gia dụng | 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Bình nóng lạnh điện | True | 9 | 05e6a200-1cb8-4233-8024-907f2d5cd10c: Lắp đặt / tháo dỡ bình; 252cc823-cbc1-41d3-ba90-b8d29a0437c8: Sửa bình rò nước; 27fb76ed-8102-41d7-adb2-49e85440a24b: Sửa bình nóng yếu; 342677f8-22f5-4c8f-80fe-3215112842ea: Vệ sinh khử cặn; 5f7b159e-a9ab-47ce-943f-76325744f424: Thay thanh đốt / thanh magie theo loại bình; 9e75b9d1-6956-4641-82f8-6f95246ff39d: Sửa bình không nóng; a3e271f7-9c70-4575-acd2-020db254137f: Kiểm tra an toàn điện và tiếp địa; a449dbb5-556d-4b74-ae4c-b6e4f06d4f7d: Sửa bộ điều nhiệt; cea4f870-b48c-4630-95cf-70e05e956f3c: Kiểm tra bình nhảy thiết bị chống rò |
| 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | Điện lạnh | 8e1a07e4-134d-4214-8841-ad2969a584fa | Máy làm mát / Quạt điều hòa | True | 9 | 1baccd41-a2e2-4def-b01e-27c274e4d21b: Sửa quạt không quay; 241f5020-c18c-4ef3-aafa-70b4503c7d47: Sửa máy không lên nguồn; 623a293e-5131-4b02-b9f5-737db5e02052: Sửa máy không làm mát; 9be149d7-57bf-4e68-b72f-032b0b64275c: Bảo dưỡng máy làm mát; a8b97798-dbcb-4472-ba53-050e06a105da: Sửa bơm nước không hoạt động; c24c2cf8-0c3f-41a4-b2d9-5cee08b8e78a: Sửa máy rò nước; df16d7f5-daf5-4e45-b2f3-7897451b2809: Vệ sinh bình chứa / tấm làm mát; e93e8b8f-aec2-40a8-9692-39bf144e8a5d: Sửa bảng điều khiển; f52677e7-dd62-420d-9715-d08a550e9630: Thay tấm làm mát |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Đèn sự cố / Đèn thoát hiểm | True | 8 | 12ac5acb-fc19-442b-9a5b-2912ebd2405f: Sửa đèn sự cố không sáng; 5dac515e-3299-4baf-8135-71989fd1a094: Sửa đèn không sạc; 821f476f-750e-41fc-ad84-4a0d45122525: Lắp đèn sự cố; 8df20feb-9fa3-4aa5-a659-ad40fd8455de: Thay nguồn đèn EXIT; 8e91269d-0c9a-44e1-aebc-d2a998740be5: Kiểm tra chiếu sáng dự phòng; 941d723e-212e-4d2f-9d7e-e3535ec0c734: Thay pin đèn sự cố; 9e267349-173e-4b84-a7b0-741500b7d05a: Lắp đèn EXIT; c7c32ec6-ccbf-407c-84b7-cb1526c5a055: Bảo trì đèn sự cố |
| 76c09b08-3231-4abd-be79-c2da76e06495 | Giúp việc | 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Cửa kính / Cửa sổ / Ban công | True | 8 | 1639fc9d-add0-493c-9e09-b76295e7797e: Vệ sinh cửa ra vào; 1b8b4da1-287f-44f6-a526-947ae44395fb: Vệ sinh lan can; 25048ed3-8dcc-4bca-8438-c56502b088b9: Vệ sinh khung cửa và ray trượt; 544cd861-f88b-4592-9c9b-d0d06aaed0fa: Lau kính trong nhà; 7a95dce3-b5a9-4c81-b680-7ef78b97163b: Làm sạch bụi bẩn bề mặt ngoài trong phạm vi an toàn; a0967047-d9cb-42c1-a96d-21e2108ef902: Vệ sinh cửa kính; a44c3260-0d2e-41a8-820a-c136bc5e145b: Lau cửa sổ; d8cf18be-6d61-4625-b9f5-957269df3f5f: Vệ sinh ban công |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 93797cd8-e539-456e-a38f-f76316e84107 | Thiết bị đo điện / Công tơ điện | True | 9 | 089a863b-f579-4dc5-8725-3676f278d223: Kiểm tra dây cấp cho công tơ phụ; 4d905937-dd5e-44f7-911a-7354bf2a307a: Kiểm tra công tơ mất hiển thị; 52da88db-1e2a-4e3b-8bdf-82cdbc394bfa: Lắp bộ giám sát tiêu thụ điện; 60e144f9-2d9f-4e00-aaf3-815befa31db2: Chuyển yêu cầu liên quan công tơ niêm phong cho đơn vị điện lực; 79945a6c-3a26-4237-8c64-d86fb01197db: Kiểm tra kết nối công tơ phụ; 8f37d9c1-11c6-4717-b258-9e5d2f2f0229: Kiểm tra bộ đo điện năng thông minh; 9b819ab3-67c3-4cc1-8216-ba976fadf703: Lắp công tơ phụ nội bộ; a1c9bf76-d658-44a6-8fce-0030cfa7d401: Thay công tơ phụ hỏng; ef5d7829-a0db-491e-aff5-0dbf47fb0186: Kiểm tra sai lệch đo đếm sơ bộ |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Thiết bị chống rò / Chống giật | True | 8 | 08520d7b-b565-4088-a276-d37fc3ce523f: Kiểm tra thiết bị chống rò không đóng được; 1c17f055-3778-4715-8e62-cac84cf8ca06: Lắp thiết bị chống rò; 35723267-320f-43cf-8f1b-82582948240d: Kiểm tra đấu nối trung tính / tiếp địa; 5b81cc07-b32a-4e10-b332-b49c573db867: Khoanh vùng nhánh điện rò; c94710d8-0f06-4b2a-bffc-8c483bd25755: Thay RCCB / RCBO hỏng; d0aaa77b-02e2-4952-9bad-c48af1708c5c: Kiểm tra RCCB / RCBO nhảy liên tục; d13241ea-c31d-4900-996e-ac1b179bdf5a: Kiểm tra dòng rò; ec54b308-ad22-4fac-aaf1-3b911f6174f5: Kiểm tra nút TEST |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Quạt thông gió / Quạt hút | True | 10 | 1911090f-770e-48a2-8b16-457b20bc442e: Lắp quạt hút nhà vệ sinh; 1b2cacfe-2cd3-4df4-b9c1-5732265cf84f: Thay quạt hút; 2932870e-1782-4557-9794-3c5066222807: Sửa quạt không chạy; 2c9b8d41-ed96-4164-a84e-f31fb40b3ec1: Thay công tắc; 4ea63891-2697-4a09-bbb4-e627f156c881: Sửa quạt hút yếu; 70507947-fcc1-4647-bff0-ec32b323ee68: Lắp quạt thông gió; 803df96c-ed63-4e9b-8d16-b3e3340591ec: Thay động cơ / tụ; b961e3f3-093d-476f-adcc-6e75baaf188e: Sửa quạt rung / kêu; c6d4c547-e7bb-48a5-8794-56b4fb0ae832: Vệ sinh quạt; ede5a69b-06a4-4837-8971-3ce8453d5286: Lắp quạt hút gắn tường / trần |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Nguồn cấp cho thiết bị cố định | True | 9 | 1fad2bc9-39ad-47f5-9e66-b9ba60f4abde: Lắp nguồn riêng cho bếp điện; 1fdecb7e-ee41-48ac-8c83-3940c96eba56: Kiểm tra CB nhánh thiết bị; 2eca7baf-5339-4bf4-b094-0fea5c7ecf3a: Lắp công tắc cách ly thiết bị; 5e946c41-6d58-4515-8cd3-74b5226c0443: Đo điện áp cấp cho thiết bị; 7332139e-05d5-4f2c-9753-1230b8aed7d0: Lắp nguồn riêng cho bình nóng lạnh; 7c277d2a-4fa5-4522-867f-5c4348f072b7: Lắp nguồn riêng cho máy giặt; 8ba5f4cf-10ea-4caa-b9cc-c19431ff4ffa: Lắp nguồn riêng cho máy lạnh; aec0b69b-88d3-45bc-b84e-b7ea17d3d3ab: Thay dây cấp nguồn cố định; f30e6e86-28f6-4b91-be80-65c575b47cef: Kiểm tra tiếp điểm phát nóng |
| 0666ad90-ac9d-4d34-b04a-8925e7d1605d | Thiết bị gia dụng | a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 | Bàn ủi / Bàn là hơi nước | True | 7 | 516ec689-302a-4197-9971-48ab85e50608: Sửa bàn ủi không ra hơi; 59a8c425-e92b-4dfa-be64-88edc90d0ed1: Sửa bộ điều nhiệt; 75fb64f2-6956-4e56-ba67-36c8e7563d4a: Sửa bàn ủi rò nước; 7700114b-7917-4fe9-8d49-a46dc3883034: Sửa bàn ủi không nóng; 7f4eff70-a5bf-4a57-9e5a-0540829fd0a0: Khử cặn đường hơi; d401b239-111f-4122-81b5-e3ec226aa0f4: Sửa dây nguồn; fe3d85ed-c1f1-4355-849f-fa4e114d331f: Vệ sinh mặt đế / bảo dưỡng |
| 0666ad90-ac9d-4d34-b04a-8925e7d1605d | Thiết bị gia dụng | a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Lò nướng / Nồi chiên không dầu | True | 8 | 22079aa2-6632-4b19-8a93-5cfbcc38a26d: Sửa thiết bị không nóng; 32d8ab97-736b-4466-af4b-2dd116aae636: Sửa cửa / tay cầm / khay; 40563375-8937-43ef-b1e6-4854b3b836ad: Sửa thiết bị nóng không đều; 738ae4be-753a-4647-b1b6-ee41550667f0: Vệ sinh và bảo dưỡng; b1168177-1822-41b5-b484-c7dff0490c27: Sửa bộ hẹn giờ; d6636b39-a02e-4572-ba39-0d814babe50f: Sửa thiết bị không lên nguồn; e9f9a799-89dd-4924-bf64-45c03bfb6849: Sửa quạt đối lưu; edb5e8ce-b7fc-49af-a1fe-369ee4032559: Sửa bảng điều khiển |
| 0666ad90-ac9d-4d34-b04a-8925e7d1605d | Thiết bị gia dụng | a9f91e3c-16d5-484d-92bf-68c526ac9606 | Quạt điện / Quạt đứng / Quạt bàn | True | 9 | 021db225-7361-4333-be45-f9aad171cec4: Sửa quạt không quay; 2a2e19fb-449a-4c8e-b5f5-bba76dd2d552: Sửa quạt không đảo gió; 2fcbc650-c060-44b5-b341-264ef7927624: Sửa quạt quay chậm; 460e348c-f29d-4caa-857a-b654cb2f3353: Vệ sinh / bảo dưỡng; 60e563cd-cedb-42bd-8050-3342ec25e530: Sửa bộ điều khiển tốc độ; a8173334-1456-4a0a-a24e-390a8d2c0f51: Sửa dây nguồn / công tắc; afed313b-0e2e-45b5-af41-f852821e6573: Thay cánh / lồng quạt; c4be7cce-dea4-42f9-8d10-721500c5509b: Thay tụ quạt; f8da8c0e-41bd-40da-82ab-c3b740bf9750: Sửa quạt kêu to / rung |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Tiếp địa / Chống sét | True | 10 | 0a66e531-dd93-46a9-9613-240c13cc2745: Bảo trì chống sét; 1c87edda-1635-499c-b6be-dbd0e234b8ce: Sửa mối nối tiếp địa; 3c5b3172-2839-4bed-9a93-4255616ce714: Kiểm tra SPD; 50a7ebe7-5e85-419e-816b-bdf37e6132ca: Lắp hệ thống tiếp địa; 678cafaa-d1b6-4fa5-9bd0-cea7312ea256: Đo điện trở tiếp địa; 6924f9c2-0de5-4b78-867a-265a79358968: Thay SPD hỏng; 6b906da0-9b2a-4110-abbc-3c5e36ce36f0: Bổ sung tiếp địa ổ cắm; 9a399eff-86ff-4f39-a9c3-a6cc055f393a: Kiểm tra dây tiếp địa đứt; f454ceed-7d2e-4350-adf6-11d58ec7934f: Kiểm tra hệ thống tiếp địa; f800e940-7eb6-4d83-b0ba-61f0089d843b: Kiểm tra liên kết đẳng thế |
| 0666ad90-ac9d-4d34-b04a-8925e7d1605d | Thiết bị gia dụng | ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Máy hút bụi / Robot hút bụi | True | 10 | 1906cd3f-392f-487d-b69c-b94541620877: Sửa máy không sạc; 3192c1be-0d16-42e1-be09-ba75f069e0dc: Sửa máy không lên nguồn; 472ee81a-136b-4152-82f9-ea7f345bfc52: Sửa máy hút yếu / không hút; 51acae74-7365-4562-a2aa-3430a336ce3d: Sửa robot mất kết nối; 553c30ad-c04b-428c-982a-f4e9a3dff7f8: Vệ sinh / bảo dưỡng; 5d96b6d8-313c-47be-845f-805f9928b4a5: Thay pin / bộ sạc tương thích; a1dda50d-a606-49e5-b412-c31bc3216bdf: Sửa hộp bụi / đường hút; b90b7315-ee0a-4e31-8746-068f53575390: Sửa cảm biến va chạm / chống rơi; df56d013-ad44-489c-a09b-e18aac7b17a0: Sửa robot báo lỗi; ebdf07f7-0125-406f-98e9-e46676508543: Sửa chổi / bánh xe |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | b45c19d2-93d2-43ac-8330-87d223d941b4 | Bóng đèn / Đèn LED | True | 11 | 2e8ef751-b27b-46cf-8413-8856befb87de: Sửa đèn không sáng; 3e805c10-b94d-4898-81d8-1d8adfe642fb: Sửa đèn nhấp nháy; 3ed94135-8eb1-4ccf-abef-f09d177a1a34: Kiểm tra đèn phát nóng bất thường; 4aa5d59e-37f2-45cb-9da2-3f0c7e516e16: Lắp đèn ốp trần; 722ffdee-395f-478d-aeba-7564e81a1ca9: Thay đui đèn; 79330001-34f0-400a-87c7-49e693204f90: Thay bóng LED; 7ec9770e-f6d2-4c07-8344-6cbbb5d9b6a2: Lắp đèn gắn tường; 7edaf521-a33f-424b-9893-5ebcc62949a6: Thay bóng tuýp; 800c7c6b-7a45-4d6e-a92e-fdf32386b129: Lắp đèn âm trần; 93381b09-7b08-4572-9d82-2e7a7cb26bea: Sửa đèn sáng yếu; f3555302-43c5-4b95-94a2-e2f3f08287af: Thay driver / nguồn LED |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Chuông cửa / Nút nhấn | True | 10 | 3da064b8-c33c-45d0-84b1-45ebec994373: Lắp chuông thông minh; 63035f7f-aaa2-43ce-bbf7-184144666422: Lắp chuông màn hình; 8423fa27-93b9-4c92-a330-e79bfc53ef12: Kiểm tra mất kết nối chuông; 8868cad7-b8bc-40ab-be35-1bcb1d77d918: Lắp chuông có dây; 954b2f37-314a-420f-b3e1-bb5d355b7282: Thay bộ chuông; a1b3f647-ad84-42a9-b8a8-ace0f4e7236c: Sửa chuông kêu liên tục; cb79c923-d66f-4c9b-a8ff-d325498e4b07: Lắp chuông không dây; d882f2b2-a52f-4c77-8426-d4b0ed2d25ae: Sửa bộ cấp nguồn chuông; f2e2cbc1-d024-43fc-a6be-244f96c9a089: Sửa chuông không kêu; f82dc8ee-47da-46e0-8701-8747939a2091: Thay nút nhấn |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Máy bơm nước – Phần điện | True | 9 | 18f17266-6a0f-4d37-b6a1-5dd7f27a56e6: Kiểm tra động cơ quá nhiệt; 192e977f-2e65-4430-8f2d-14e0eb6e4fcc: Sửa bơm không khởi động; 461d7dda-3438-4f6d-8e69-ff7f608979de: Sửa phao điện; 62df43c5-be78-41c9-90c3-441d78265604: Thay tụ khởi động; 656b0f2e-e6a9-4888-8025-95c1c690acfc: Sửa bơm không lên nguồn; 681c2439-0460-46f8-8ed1-68cfbec4710e: Lắp bảo vệ máy bơm; 6bed7b71-fc16-413f-92af-fd3c5ba724d6: Kiểm tra đường cấp điện máy bơm; ceac3d5f-6d9d-4a0b-af52-03c2e9fad516: Sửa điều khiển bơm tự động; e80e5848-e2ec-4151-ac18-08a84dc6e4ed: Sửa công tắc áp suất |
| 0666ad90-ac9d-4d34-b04a-8925e7d1605d | Thiết bị gia dụng | c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Lò vi sóng | True | 8 | 23df946c-d21e-44ea-83e0-8c7bc4826b59: Sửa lò không quay đĩa; 380bddb8-eb00-45ea-b24a-123856399b71: Sửa đèn lò vi sóng; 4aa99291-633d-43b0-aef9-75f6e699e022: Sửa lò phát tia lửa; 9fd03350-5b26-48bd-bd77-fe7ccaabdf1c: Vệ sinh và bảo dưỡng lò; a6bdceae-33eb-4808-b1fc-2ffd653cec7b: Sửa lò không nóng; a7d4298f-9979-4a13-8ff0-65ad42b8fa24: Sửa cửa / khóa liên động; c9379559-054a-4a89-9091-a188bf0f455e: Sửa bảng điều khiển; e74be059-895b-4c35-a5c6-5c91c3683c4f: Sửa lò không lên nguồn |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | ca1e389e-6302-4a19-a086-5c815a836473 | Ổ cắm điện | True | 11 | 02695ade-1d71-4518-a4a3-4112f0f99055: Sửa ổ cắm lỏng / tiếp xúc kém; 20399951-fdf7-477b-ad0d-b03945e42e21: Sửa ổ cắm chập chờn; 222dcb57-598c-49d5-b25d-49c3accd6bbe: Di dời ổ cắm; 51bc6727-635d-4e9e-a979-090a972ea48a: Thay ổ cắm cháy / hỏng; 660c93a4-0bc0-4b90-8175-6b6b331de93c: Sửa ổ cắm không có điện; 8476aab0-c6df-474f-9b85-2a92fbd83ca6: Lắp đặt ổ cắm mới; c0a035df-1c69-46c0-85a7-3268df1887e6: Lắp ổ cắm USB / USB-C; d0ddcbd3-5c6e-4a2b-a3bf-ea42821acf6c: Kiểm tra ổ cắm phát nóng hoặc có mùi khét; d1eddfb8-da4c-42d7-b37e-37452af4d8ef: Thay ổ cắm nổi; d4d49da5-26d1-4d18-9a85-0e7a8570f87b: Lắp ổ cắm chống nước; ef6468e6-5b5d-4ed8-a7d5-eef4eefac7c8: Thay ổ cắm âm tường |
| ef9682ad-e5dc-494e-a22f-45df72b68f9e | Làm vườn | cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Hệ thống tưới / Sân vườn tổng thể | True | 12 | 1358e895-1765-44a5-80dc-767d1ab34ca1: Cài đặt lịch tưới; 1f7e6cd1-ad48-4fb1-bab3-a175877f8b5d: Lắp hệ thống tưới tự động; 22c7cb5f-fe7d-4181-ae4c-37fba94e03c8: Cải tạo / bố trí cây xanh; 36e2af46-5c18-48ba-ba3b-683817f7df9f: Khảo sát thiết kế cảnh quan nhỏ; 5be2a0aa-6e0b-4434-b36f-5732fd105513: Kiểm tra áp lực hệ thống tưới; 662f4c3f-e873-4bbb-9b8b-d01880e93d51: Sửa đầu tưới bị nghẹt; 6d072a17-616e-4e07-9697-20ab792cde27: Sửa ống tưới rò nước; 6f756585-093a-459c-86b5-dea013292d4b: Thu gom lá / rác hữu cơ; 8ef4de46-960a-4bfa-8c6b-056380e6acc0: Chăm sóc sân vườn định kỳ; b559e3a1-85bd-4b71-83ae-7c7c933e8eb0: Sửa bộ hẹn giờ tưới; e995f4a2-4ec5-45a1-b2f3-e1ad9eb86d7a: Thay van / đầu phun tưới; ff34b9ec-ea7b-4ae9-abb3-87cfff05f2c3: Dọn vệ sinh sân vườn |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | cc357a32-647e-4598-9c0c-86c6d62f2427 | Hệ thống điện phòng | True | 11 | 0d5ec79b-8b79-498d-9752-93bd48da2c9c: Kiểm tra mất điện phòng khách; 32b089de-bae4-404e-867a-d61bbb33b7de: Lắp thêm ổ cắm / công tắc; 6d5dd79f-b14b-490d-9cea-7111b6164173: Kiểm tra mất điện phòng ngủ; 78f58fdb-df7a-489a-8bf9-a9039ed6f214: Kiểm tra mất điện nhà bếp; 7cf9ce13-e85a-47ae-9049-7a93eb3ffd45: Bổ sung mạch điện khu vực; 8485abf0-ec09-4a91-a79c-2b317a12aa21: Kiểm tra điện chập chờn một phòng; 8ccf6fee-7c10-4738-b212-383afa7467c4: Nâng cấp điện một phòng; bd958318-a6c6-464a-afde-2411bc1c7e18: Kiểm tra mất điện phòng tắm; cb1f303c-cdef-46e4-b2a2-dde5ff28f2ba: Kiểm tra mất điện ban công; d4c6b65d-86f3-4c40-b68a-bfde82bfa519: Kiểm tra mất điện sân vườn; de2cbbc2-cb66-420b-9a86-43645dfaba53: Kiểm tra quá tải khu vực |
| 76c09b08-3231-4abd-be79-c2da76e06495 | Giúp việc | cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Nhà ở / Căn hộ | True | 10 | 162b8294-f2a2-4b69-8c8c-0ec71d299d1f: Lau bụi nội thất; 33030944-b49c-4375-96a8-27305ed18d6a: Thu gom rác sinh hoạt; 72b665c1-ed21-41ac-aca5-59c68199e354: Tổng vệ sinh nhà ở; 7bd1bd93-7d3d-4e67-b1e3-c6a9f7a5a16f: Dọn dẹp trước / sau chuyển nhà; 953df968-7d50-43c8-b9bf-32a916808a25: Dọn dẹp nhà theo giờ; bf67fae6-d9ab-4d48-ae09-6b7ae27c211c: Quét / hút bụi / lau sàn; c0a094cc-4d05-40c9-8c13-15e2266a5e49: Vệ sinh các khu vực sinh hoạt; e452ba6d-3287-4142-81ef-0a9e4dba308f: Dọn dẹp nhà định kỳ; f15560ed-ee2d-4bce-953c-ac07333636e3: Vệ sinh nhà sau xây dựng; ffcb3883-aec7-4520-85da-79ae6136d127: Sắp xếp đồ dùng theo yêu cầu |
| 2a367f64-e8b2-4b94-8227-f5058c842af8 | Sửa nước | d9924692-19d1-4185-9e35-b381953c42a3 | Bể tự hoại / Hố ga / Cống thoát | True | 8 | 4304177e-a7b7-4533-93f4-e50bd8a7f13d: Xử lý mùi hôi hố ga; 55779c50-88ea-490f-862c-c94c0fbbb598: Kiểm tra / sửa nắp hố ga; 657277c9-255a-447c-afae-34a2e9bdd195: Kiểm tra cống thoát bị trào ngược; 824ceac4-511d-426e-b47c-df1bc0a46a3b: Thông tắc đường cống; ac26e771-1a48-4ecd-80db-61277b73845f: Hút bể tự hoại qua đơn vị chuyên trách; b26d4038-fc06-4cb2-9ec3-3cf36c6665f4: Thông tắc hố ga; f8915252-8c92-4746-b23f-998a10433dd3: Nạo vét hố ga; f98f3686-880f-4a34-a435-1fe3e64f11b5: Sửa đoạn ống thoát ngoài nhà |
| ef9682ad-e5dc-494e-a22f-45df72b68f9e | Làm vườn | e6e9a725-4058-4af4-83b7-a35fc91af354 | Cây bóng mát / Cây lớn | True | 9 | 07e9e7f4-28de-41d4-9181-b8fb1fd4a9a1: Thu gom cành sau cắt; 1ca8ca7a-de79-4167-bd58-d58ffda951c2: Dọn cành khô / gãy; 32691430-ce75-4078-b34b-1c499f05d3ad: Cắt tỉa cành cây; 433eeeac-cb74-4fcc-9c63-f04969d044bd: Bón phân / cải tạo gốc; 78d53f1b-9cbc-4d2f-b64e-dcefd25b3ca8: Tạo tán cây; b0bfbff3-296f-4b16-b2d1-cccb9189182d: Kiểm tra cây nghiêng / nguy cơ đổ; b8a3b67f-d181-45d8-bc72-8fed59cc96c4: Khảo sát xử lý cây nguy hiểm bởi đội chuyên môn; c227d4e7-3936-494b-94d1-bc806a36fa43: Chăm sóc cây bóng mát; cb4006fb-2ecc-453f-863a-6d7843944923: Trồng / thay cây bóng mát |
| 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | Điện lạnh | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Máy giặt / Máy giặt sấy | True | 19 | 249acb3c-1e2a-4f6c-9f32-267abb790a9f: Sửa cửa / khóa cửa máy giặt; 2f89aec2-8460-4ed3-a4c5-5a9d5c690584: Sửa máy giặt không quay lồng; 493a632b-7047-468c-b836-dbbe3051327d: Sửa chức năng sấy của máy giặt sấy; 4c0a9108-53d1-4867-b103-74ea9b9826ee: Sửa bơm xả; 5d0c416f-ef63-4d3d-bd89-aacc6315ca4e: Vệ sinh lồng giặt cửa trên; 66edd4d7-5f36-4e4f-b4fd-4f6a26b27ef6: Sửa máy giặt rò nước; 71cf0b05-5caf-468d-9c84-c8f6c7811068: Lắp đặt / di dời máy giặt; 733ec47b-5d49-449a-87eb-17c335853ce9: Sửa máy giặt không lên nguồn; 73af86e3-ca59-4c61-a0d9-80bee5634af8: Sửa máy giặt không vắt; 78318797-f596-42ce-ae25-cf6ecf9240c0: Sửa van cấp nước; 831ddae7-ba82-40c2-b121-74d751c4f20e: Khử mùi máy giặt; 8c3aaa1c-0be1-4b9a-ad34-f00728444420: Bảo dưỡng máy giặt; d08ac3e6-1c95-4ee7-ba99-f42912da3043: Vệ sinh lồng giặt cửa ngang; dec74387-53c0-4de0-b7c1-e0ca187e6c88: Sửa máy giặt không cấp nước; e2439802-889c-4c78-a36f-958b2b97d2d8: Sửa bảng điều khiển / bo mạch; e71c8a8a-7301-44ba-a7f2-69419f2222b2: Sửa máy giặt rung lắc hoặc kêu to; eccedb1e-5c58-49e2-be69-db457d2d45a6: Sửa máy giặt không xả nước; f32b429b-d191-48d9-bdbd-64e14a5462bf: Sửa dây curoa / bộ truyền động; f8017e3d-6473-4fb7-b8cd-94fdae7fbfbc: Kiểm tra máy giặt báo mã lỗi |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | ec503642-d273-4742-bf35-e8b3d509e7e5 | Ổn áp / UPS / Bộ lưu điện | True | 10 | 0217d7d2-76cd-4490-9b0c-2452e212936b: Kiểm tra ổn áp đầu ra bất thường; 17f5ec57-e32a-484a-a4a3-bae8f1ae2d6e: Lắp UPS; 4675f253-341a-4c94-b93f-2d0ac9ec883e: Lắp ổn áp; 4e8bc58d-93dc-456d-b3b1-0d8bd620540c: Bảo dưỡng UPS / ổn áp; 637ee308-00de-4116-bb07-7347929c01f9: Kiểm tra ổn áp không hoạt động; 7157a1b5-666d-4afa-a7a7-1ed6c06f001b: Kiểm tra UPS báo lỗi; 8d5d6444-e9df-4820-ad93-1bbb1f659a98: Thay ắc quy UPS; 961d1e53-6a5a-445b-99f9-9b9a2bb22540: Kiểm tra UPS không sạc; 986d3d13-08f4-4020-a7ac-cac9c8df75cc: Kiểm tra UPS không cấp điện; b7d58e64-d073-46f8-9c42-4b743d3495d4: Kiểm tra cấp điện dự phòng |
| 76c09b08-3231-4abd-be79-c2da76e06495 | Giúp việc | ee850727-ccde-4173-8b16-41e7be8065ca | Sàn nhà / Tường / Trần / Nội thất | True | 9 | 00266281-fe1f-4ba4-8343-7432e856db80: Vệ sinh chân tường và len tường; 0e2a53cf-4204-4316-815b-4c16d9dbff90: Làm sạch vết bẩn sàn; 1b7489ca-5d5d-4f78-b12b-de3bb72716f9: Lau sàn gỗ theo vật liệu; 250cb1c7-1f3e-455d-8c38-f9734707ed88: Lau sàn gạch; 4c85103d-041c-49f9-b26b-62f3899a9487: Hút bụi góc khuất; 4eb3e7ba-7eea-4a5f-8e8e-6a6122829b7c: Lau tủ / kệ / bàn ghế; 72b644a2-beb4-4997-b060-a4014f02aab0: Làm sạch bề mặt nội thất; 77cd2aa7-fe2d-4700-a736-624486e25094: Vệ sinh sàn đá; 89778bb1-6ec3-470a-ab1a-8cff9c826437: Phủi bụi tường / trần tại vị trí an toàn |
| 2a367f64-e8b2-4b94-8227-f5058c842af8 | Sửa nước | f27226de-570a-4c1e-84b5-dc419fe9c32e | Đường ống cấp / thoát nước | True | 12 | 1d65af27-42a9-4049-86f0-757a95ffc298: Sửa mối nối / co / tê; 67d739f0-012e-42f0-bceb-b8e19ca44883: Thông tắc ống thoát nước; 952392a4-147d-4621-80cc-dc1c5226bf5d: Kiểm tra áp lực nước; 99955b07-551f-4e87-8b63-46ee82d6f925: Lắp van khóa / van một chiều; a3bb76bd-09c2-4ab6-bc0c-b467c99de011: Cải tạo đường ống cấp thoát; be17d0af-feaf-4097-b1a9-4ef1ba2130ab: Thay đoạn ống nứt / vỡ; c3316f8e-d92a-44df-a70b-edd2c8f96758: Xử lý thoát nước chậm; c642c18a-34ee-4381-b7ac-786c8962dac1: Sửa đường ống âm tường; ceec2081-0a50-4ca9-91fe-3822552c7f61: Dò tìm vị trí rò nước; e00f50aa-9ec2-4dbb-bd42-180bd2dd3f29: Sửa ống cấp nước rò rỉ; eade3f4a-ff6f-49a7-97be-8375cd337685: Lắp đặt đường ống nước mới; eb69000c-319c-4a70-a816-716aba9bdac5: Xử lý mùi hôi đường thoát |
| 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | Sửa điện | f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Công tắc điện | True | 10 | 00a5f8a1-29f9-4179-adc1-556cb7bad482: Sửa công tắc không hoạt động; 02e898fb-5380-45a4-adc1-f8f7b5e66aae: Lắp công tắc cảm ứng; 1d295113-19d3-4538-9377-0d5f54229c20: Lắp công tắc âm tường / nổi; 2fa06fc6-773d-451d-9262-96764e95c083: Sửa công tắc kẹt; 6a35ba37-1f7d-4a10-a0f7-0eb20f96da47: Thay công tắc hỏng; c42aff62-2f4a-4ded-98d8-b9e1070ed6da: Sửa công tắc chập chờn; cb1af911-52a9-4e98-b622-ede6d8eb4b1a: Sửa công tắc điều chỉnh độ sáng; cba7ec6a-5994-499e-8360-e0acc2e36743: Lắp công tắc điều chỉnh độ sáng; cf2faea4-d895-439f-8963-825e2192de75: Di dời công tắc; ec131f57-26fa-40dc-bbe8-191fb60710ee: Sửa công tắc hai chiều / cầu thang |
| 0666ad90-ac9d-4d34-b04a-8925e7d1605d | Thiết bị gia dụng | f37e014f-c25d-4bcf-a5de-af804d32bd40 | Máy pha cà phê / Ấm siêu tốc | True | 8 | 10d77d05-4de9-4bd7-bccb-a7c61ceba034: Sửa máy rò nước; 2fffa268-6c94-4bff-8c65-9f336ae346e4: Thông tắc đường dẫn nước / khử cặn; 309c183f-7dca-430f-86e8-b7a8f5b36061: Sửa máy không lên nguồn; 5f1f7782-c0e4-4d06-afbb-3950be7af60b: Sửa máy pha cà phê không bơm nước; 712efbc1-4876-4aff-ac19-4cf27aca6f8d: Thay gioăng / phin lọc; a7ca7fa7-63ac-4df7-b494-17804f96518e: Sửa công tắc / cảm biến nhiệt; bd0a3bcc-c633-4924-a2cf-64ef4bb9294b: Sửa thiết bị không đun nóng; f561dd5a-a7c2-43eb-80d0-9281cc3409bf: Vệ sinh và bảo dưỡng |
| ef9682ad-e5dc-494e-a22f-45df72b68f9e | Làm vườn | fbcd5b31-5530-43ba-b35b-a32d25479477 | Cây cảnh / Chậu cây | True | 10 | 01a784ff-f8aa-432a-8ebc-a2a5ac939a66: Thay đất / thay chậu; 073cdbd5-174c-4bce-903a-c5c056c6923b: Bón phân cây cảnh; 186052ea-884e-4f5b-93c1-127f2e8af5b6: Di dời chậu cây; 3dc13f46-15c7-4e09-abed-d5aaee470bbf: Xử lý vàng lá / héo cây; 5e5d27a9-2a0f-4af5-bfe5-a651636e8a08: Trồng cây mới; 680b3bb8-5141-4d9d-9f72-02348605f34d: Cắt tỉa cây cảnh; 8ce26311-a2a7-4ac9-9052-70aa0c8f3c60: Tạo dáng cây cảnh; b1aff13c-4bc0-4e60-906f-dc4a859aea05: Kiểm tra sâu bệnh; bd0b0b82-413c-4ca9-be98-5a9cd00e7c5f: Tưới và chăm sóc định kỳ; dfac09df-9437-43c4-90d2-a031eb238e51: Cố định / chống đỡ cây |

## Toàn bộ693services không cắt bớt

| Service ID | Category ID | Object ID | Name | Active | BasePrice | MaxPrice | Unit |
|---|---|---|---|---|---|---|---|
| 0001de42-77b3-48b1-9d05-901ab61c8314 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 470acb27-41b1-4d36-9ee3-84b9bbc857de | Lắp tủ điện dân dụng | True | 100000 | UNKNOWN | điểm |
| 00266281-fe1f-4ba4-8343-7432e856db80 | 76c09b08-3231-4abd-be79-c2da76e06495 | ee850727-ccde-4173-8b16-41e7be8065ca | Vệ sinh chân tường và len tường | True | 120000 | UNKNOWN | giờ |
| 003d2d41-f59b-4592-972a-57915bd42935 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Thay dây cũ / xuống cấp | True | 1 | UNKNOWN | điểm |
| 00a5f8a1-29f9-4179-adc1-556cb7bad482 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Sửa công tắc không hoạt động | True | 100000 | UNKNOWN | điểm |
| 01536e6d-8fc7-4090-bfbf-1761af6f983f | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Xử lý nước xâm nhập hộp điện | True | 100000 | UNKNOWN | điểm |
| 01a784ff-f8aa-432a-8ebc-a2a5ac939a66 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | fbcd5b31-5530-43ba-b35b-a32d25479477 | Thay đất / thay chậu | True | 150000 | UNKNOWN | lần |
| 01fa941f-a076-447d-85b3-8f3c319ddf6f | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 667cd41a-d6ab-42fa-808c-08898ba947dc | Thay bóng / đui đèn chùm | True | 100000 | UNKNOWN | điểm |
| 0217d7d2-76cd-4490-9b0c-2452e212936b | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ec503642-d273-4742-bf35-e8b3d509e7e5 | Kiểm tra ổn áp đầu ra bất thường | True | 100000 | UNKNOWN | điểm |
| 021db225-7361-4333-be45-f9aad171cec4 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a9f91e3c-16d5-484d-92bf-68c526ac9606 | Sửa quạt không quay | True | 120000 | UNKNOWN | máy |
| 02695ade-1d71-4518-a4a3-4112f0f99055 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ca1e389e-6302-4a19-a086-5c815a836473 | Sửa ổ cắm lỏng / tiếp xúc kém | True | 100000 | UNKNOWN | điểm |
| 028ccaac-9cc3-4a66-aff9-654ec731f425 | 76c09b08-3231-4abd-be79-c2da76e06495 | 07174301-9fd2-4a3e-b3da-2b43303663e6 | Vệ sinh bên ngoài tủ lạnh / lò / máy hút mùi | True | 120000 | UNKNOWN | giờ |
| 02e898fb-5380-45a4-adc1-f8f7b5e66aae | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Lắp công tắc cảm ứng | True | 100000 | UNKNOWN | điểm |
| 033c328a-47f5-46dd-8926-941dae227468 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Xử lý dây điện chập | True | 100000 | UNKNOWN | điểm |
| 03ab8e84-6bdf-42f9-ac3a-3029f4f39e3d | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 47c02e77-5604-49ae-8ca7-a38f619acd0d | Sửa bơm không chạy | True | 150000 | UNKNOWN | điểm |
| 04146c0a-8f3b-4d16-9c16-c261fad9d577 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Sửa máy rò nước | True | 120000 | UNKNOWN | máy |
| 0435deb7-25dc-4992-af0d-b73f0ce42816 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Kiểm tra chất lượng nước đầu ra | True | 120000 | UNKNOWN | máy |
| 05830f44-0177-4720-bfc8-1791c41f48c5 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Xử lý mùi hôi quanh bồn cầu | True | 150000 | UNKNOWN | điểm |
| 05ce7278-30a7-44ea-b9b5-fa0c2e0100b6 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Vệ sinh bộ lọc / tay phun | True | 120000 | UNKNOWN | máy |
| 05e6a200-1cb8-4233-8024-907f2d5cd10c | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Lắp đặt / tháo dỡ bình | True | 120000 | UNKNOWN | máy |
| 073cdbd5-174c-4bce-903a-c5c056c6923b | ef9682ad-e5dc-494e-a22f-45df72b68f9e | fbcd5b31-5530-43ba-b35b-a32d25479477 | Bón phân cây cảnh | True | 150000 | UNKNOWN | lần |
| 07aa4ef6-426c-496d-a6ce-e36a85470b96 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Sửa cảm biến / bộ điều nhiệt | True | 180000 | UNKNOWN | máy |
| 07b8b03f-73cd-4a91-bb88-3408b662d940 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 520cae18-9d24-4109-850f-1752f26f05ee | Lắp đặt vòi mới | True | 150000 | UNKNOWN | điểm |
| 07e9e7f4-28de-41d4-9181-b8fb1fd4a9a1 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | e6e9a725-4058-4af4-83b7-a35fc91af354 | Thu gom cành sau cắt | True | 150000 | UNKNOWN | lần |
| 081c04d0-7031-4e10-a18b-bc96c6434175 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Sửa van điện từ | True | 120000 | UNKNOWN | máy |
| 08520d7b-b565-4088-a276-d37fc3ce523f | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Kiểm tra thiết bị chống rò không đóng được | True | 100000 | UNKNOWN | điểm |
| 089a863b-f579-4dc5-8725-3676f278d223 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 93797cd8-e539-456e-a38f-f76316e84107 | Kiểm tra dây cấp cho công tơ phụ | True | 100000 | UNKNOWN | điểm |
| 08fd29c6-7dbb-4084-b3fd-9a8c68392605 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Sửa bồn cầu xả yếu | True | 150000 | UNKNOWN | điểm |
| 098ffa5e-bc48-4236-a951-5c23eed8df33 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 470acb27-41b1-4d36-9ee3-84b9bbc857de | Sắp xếp / đánh nhãn các nhánh | True | 100000 | UNKNOWN | điểm |
| 0a624e1c-1fe9-4bbc-815f-8f981a84917b | 76c09b08-3231-4abd-be79-c2da76e06495 | 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Khử mùi sofa / nệm / thảm | True | 120000 | UNKNOWN | giờ |
| 0a66e531-dd93-46a9-9613-240c13cc2745 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Bảo trì chống sét | True | 100000 | UNKNOWN | điểm |
| 0bc77866-2219-49c7-8d2c-4e91e924ab2a | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 1746c918-2fb7-41ac-a111-5c3e807616bf | Bảo dưỡng máy sấy | True | 180000 | UNKNOWN | máy |
| 0c7f12c9-b08e-4595-ac1f-3e814b7a9519 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Sửa quạt tản nhiệt | True | 120000 | UNKNOWN | máy |
| 0d5ec79b-8b79-498d-9752-93bd48da2c9c | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | cc357a32-647e-4598-9c0c-86c6d62f2427 | Kiểm tra mất điện phòng khách | True | 100000 | UNKNOWN | điểm |
| 0e2a53cf-4204-4316-815b-4c16d9dbff90 | 76c09b08-3231-4abd-be79-c2da76e06495 | ee850727-ccde-4173-8b16-41e7be8065ca | Làm sạch vết bẩn sàn | True | 120000 | UNKNOWN | giờ |
| 0e7a4d39-310f-479a-b12e-015f2dd99494 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Tháo / di dời quạt trần | True | 100000 | UNKNOWN | điểm |
| 0f850fda-9dd7-4a6b-8900-7290bb153e7a | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Lắp đặt / di dời tủ lạnh | True | 180000 | UNKNOWN | máy |
| 10d77d05-4de9-4bd7-bccb-a7c61ceba034 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | f37e014f-c25d-4bcf-a5de-af804d32bd40 | Sửa máy rò nước | True | 120000 | UNKNOWN | máy |
| 12842817-1645-47df-bb4c-7ad640f864e6 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 32acffd8-6255-49b1-8035-eb34a5dff180 | Thu gom cỏ sau cắt | True | 150000 | UNKNOWN | lần |
| 12ac5acb-fc19-442b-9a5b-2912ebd2405f | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Sửa đèn sự cố không sáng | True | 100000 | UNKNOWN | điểm |
| 1358e895-1765-44a5-80dc-767d1ab34ca1 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Cài đặt lịch tưới | True | 150000 | UNKNOWN | lần |
| 135d6be0-63c2-49f0-b569-de78bdd2656e | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 520cae18-9d24-4109-850f-1752f26f05ee | Thay lõi trộn / gioăng | True | 150000 | UNKNOWN | điểm |
| 13d67ca1-a9d8-434d-b1b9-f6772416b39c | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Sửa tủ lạnh yếu | True | 180000 | UNKNOWN | máy |
| 149cc0d7-1d6a-44a4-929a-8f326d59ac5a | 76c09b08-3231-4abd-be79-c2da76e06495 | 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Vệ sinh khu vực pantry | True | 120000 | UNKNOWN | giờ |
| 1549a196-222f-42e0-be3e-e7b1683767a8 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 34f7d2f7-e63f-4081-b968-2b8275cab527 | Kiểm tra ổ sạc phát nóng | True | 100000 | UNKNOWN | điểm |
| 1555a030-574b-40ce-98cd-6f73b707dcdb | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Lắp ổ cắm hẹn giờ | True | 100000 | UNKNOWN | điểm |
| 1596f7dc-d6de-4e7f-9ae2-b73d63b87cef | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Sửa ổ cắm mất kết nối | True | 100000 | UNKNOWN | điểm |
| 162b8294-f2a2-4b69-8c8c-0ec71d299d1f | 76c09b08-3231-4abd-be79-c2da76e06495 | cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Lau bụi nội thất | True | 120000 | UNKNOWN | giờ |
| 1639fc9d-add0-493c-9e09-b76295e7797e | 76c09b08-3231-4abd-be79-c2da76e06495 | 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Vệ sinh cửa ra vào | True | 120000 | UNKNOWN | giờ |
| 173cf3f1-d617-45ef-9bc2-3bb8f493b404 | 76c09b08-3231-4abd-be79-c2da76e06495 | 07174301-9fd2-4a3e-b3da-2b43303663e6 | Làm sạch dầu mỡ khu vực bếp | True | 120000 | UNKNOWN | giờ |
| 17f5ec57-e32a-484a-a4a3-bae8f1ae2d6e | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ec503642-d273-4742-bf35-e8b3d509e7e5 | Lắp UPS | True | 100000 | UNKNOWN | điểm |
| 186052ea-884e-4f5b-93c1-127f2e8af5b6 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | fbcd5b31-5530-43ba-b35b-a32d25479477 | Di dời chậu cây | True | 150000 | UNKNOWN | lần |
| 186f55db-db39-4f5f-9fee-481682bd3220 | 76c09b08-3231-4abd-be79-c2da76e06495 | 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Giặt sofa vải | True | 120000 | UNKNOWN | giờ |
| 18f17266-6a0f-4d37-b6a1-5dd7f27a56e6 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Kiểm tra động cơ quá nhiệt | True | 100000 | UNKNOWN | điểm |
| 1906cd3f-392f-487d-b69c-b94541620877 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Sửa máy không sạc | True | 120000 | UNKNOWN | máy |
| 190fbbb6-fa64-46e1-a030-4339c18a791c | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Sửa bồn cầu rò nước | True | 150000 | UNKNOWN | điểm |
| 1911090f-770e-48a2-8b16-457b20bc442e | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Lắp quạt hút nhà vệ sinh | True | 100000 | UNKNOWN | điểm |
| 192e977f-2e65-4430-8f2d-14e0eb6e4fcc | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Sửa bơm không khởi động | True | 100000 | UNKNOWN | điểm |
| 1998fead-5655-4770-b92f-b3492dce2546 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Lắp đặt máy lạnh | True | 180000 | UNKNOWN | máy |
| 19c89bcc-8add-4925-ba80-70c7e1bad342 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Thay tụ quạt | True | 100000 | UNKNOWN | điểm |
| 1a00a573-29c0-4b5d-a5ee-c378e854edcc | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 520cae18-9d24-4109-850f-1752f26f05ee | Thay vòi lavabo | True | 150000 | UNKNOWN | điểm |
| 1ae10db2-b114-4593-8d3d-8b28132b8bd9 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Sửa quạt và hệ thống xả đá | True | 180000 | UNKNOWN | máy |
| 1ae2e300-8800-48d3-86a8-397aa69f6f64 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Sửa máy không ngắt | True | 120000 | UNKNOWN | máy |
| 1b2cacfe-2cd3-4df4-b9c1-5732265cf84f | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Thay quạt hút | True | 100000 | UNKNOWN | điểm |
| 1b648eab-4c01-42da-9362-c5100ae0ce61 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Sửa tủ đóng tuyết bất thường | True | 180000 | UNKNOWN | máy |
| 1b7489ca-5d5d-4f78-b12b-de3bb72716f9 | 76c09b08-3231-4abd-be79-c2da76e06495 | ee850727-ccde-4173-8b16-41e7be8065ca | Lau sàn gỗ theo vật liệu | True | 120000 | UNKNOWN | giờ |
| 1b8b4da1-287f-44f6-a526-947ae44395fb | 76c09b08-3231-4abd-be79-c2da76e06495 | 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Vệ sinh lan can | True | 120000 | UNKNOWN | giờ |
| 1baccd41-a2e2-4def-b01e-27c274e4d21b | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 8e1a07e4-134d-4214-8841-ad2969a584fa | Sửa quạt không quay | True | 180000 | UNKNOWN | máy |
| 1bb2ec04-09e2-4a21-b36d-14c3d64bf501 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Thay hộp nối | True | 100000 | UNKNOWN | điểm |
| 1bc6be66-6bdc-4f79-be83-749c9d525917 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Xử lý mùi hôi từ phễu thoát | True | 150000 | UNKNOWN | điểm |
| 1c17f055-3778-4715-8e62-cac84cf8ca06 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Lắp thiết bị chống rò | True | 100000 | UNKNOWN | điểm |
| 1c87edda-1635-499c-b6be-dbd0e234b8ce | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Sửa mối nối tiếp địa | True | 100000 | UNKNOWN | điểm |
| 1ca8ca7a-de79-4167-bd58-d58ffda951c2 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | e6e9a725-4058-4af4-83b7-a35fc91af354 | Dọn cành khô / gãy | True | 150000 | UNKNOWN | lần |
| 1ce7ac47-5acc-43b2-a33e-88ecaaf7f5ba | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Lắp van ngăn mùi / ngăn trào | True | 150000 | UNKNOWN | điểm |
| 1cf9dc93-c6a8-4be1-aa39-fba94f522249 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Sửa quạt tủ lạnh | True | 180000 | UNKNOWN | máy |
| 1d295113-19d3-4538-9377-0d5f54229c20 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Lắp công tắc âm tường / nổi | True | 100000 | UNKNOWN | điểm |
| 1d5551e0-eb43-4eae-a64d-e724f3ec68a2 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 481e60aa-a20b-466e-8ae0-c581284e67ee | Kiểm tra sụt áp | True | 100000 | UNKNOWN | điểm |
| 1d65af27-42a9-4049-86f0-757a95ffc298 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | f27226de-570a-4c1e-84b5-dc419fe9c32e | Sửa mối nối / co / tê | True | 150000 | UNKNOWN | điểm |
| 1da87ebe-2778-46f3-a664-e86263a0d0cf | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 32acffd8-6255-49b1-8035-eb34a5dff180 | Trồng mới thảm cỏ | True | 150000 | UNKNOWN | lần |
| 1e0a2d1d-537e-403d-b22b-96b42ed89cdb | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Sửa tủ chạy liên tục | True | 180000 | UNKNOWN | máy |
| 1f7e6cd1-ad48-4fb1-bab3-a175877f8b5d | ef9682ad-e5dc-494e-a22f-45df72b68f9e | cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Lắp hệ thống tưới tự động | True | 150000 | UNKNOWN | lần |
| 1fad2bc9-39ad-47f5-9e66-b9ba60f4abde | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Lắp nguồn riêng cho bếp điện | True | 100000 | UNKNOWN | điểm |
| 1fdecb7e-ee41-48ac-8c83-3940c96eba56 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Kiểm tra CB nhánh thiết bị | True | 100000 | UNKNOWN | điểm |
| 1feda8d1-645f-467a-8399-9238834bfccf | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Xử lý rò nước tại chân bồn cầu | True | 150000 | UNKNOWN | điểm |
| 20399951-fdf7-477b-ad0d-b03945e42e21 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ca1e389e-6302-4a19-a086-5c815a836473 | Sửa ổ cắm chập chờn | True | 100000 | UNKNOWN | điểm |
| 207f32d8-5c6a-4ffd-817f-8ef79f0223eb | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Đánh giá tải để chọn CB đúng thông số | True | 100000 | UNKNOWN | điểm |
| 211e7981-8298-42ec-bc83-1cecc859a3e6 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Lắp công tắc thông minh Wi-Fi | True | 100000 | UNKNOWN | điểm |
| 216e281d-3254-4b65-a1c2-5f753a1e262f | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Sửa máy không làm lạnh | True | 180000 | UNKNOWN | máy |
| 22079aa2-6632-4b19-8a93-5cfbcc38a26d | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Sửa thiết bị không nóng | True | 120000 | UNKNOWN | máy |
| 2227d4d9-d3e5-479b-889c-93bd720b5d74 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 199c79fa-7e5d-424f-bb45-f2fd9242024f | Lắp bộ nguồn đúng thông số | True | 100000 | UNKNOWN | điểm |
| 222dcb57-598c-49d5-b25d-49c3accd6bbe | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ca1e389e-6302-4a19-a086-5c815a836473 | Di dời ổ cắm | True | 100000 | UNKNOWN | điểm |
| 228e8c74-dd60-4981-bf45-0bfcdfb3a881 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 72afafec-8d91-4ed9-b153-238d314ddfdf | Kiểm tra tiếp địa | True | 100000 | UNKNOWN | điểm |
| 22905203-5b12-4c5f-9587-46169862a8a1 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 65f531cd-165d-4feb-b69f-922398fde6db | Sửa nồi không lên nguồn | True | 120000 | UNKNOWN | máy |
| 22c7cb5f-fe7d-4181-ae4c-37fba94e03c8 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Cải tạo / bố trí cây xanh | True | 150000 | UNKNOWN | lần |
| 231257e0-117f-4cdd-b2a5-7dfac1b12948 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Sửa máy rò nước | True | 120000 | UNKNOWN | máy |
| 235c2f5a-d7de-4fc5-997f-4ac5841f2e57 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 72afafec-8d91-4ed9-b153-238d314ddfdf | Bảo dưỡng phần điện | True | 100000 | UNKNOWN | điểm |
| 23df946c-d21e-44ea-83e0-8c7bc4826b59 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Sửa lò không quay đĩa | True | 120000 | UNKNOWN | máy |
| 241f5020-c18c-4ef3-aafa-70b4503c7d47 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 8e1a07e4-134d-4214-8841-ad2969a584fa | Sửa máy không lên nguồn | True | 180000 | UNKNOWN | máy |
| 24239933-0f36-4f59-8b58-e9eb83c6bd75 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Vệ sinh / khử khuẩn hệ thống | True | 120000 | UNKNOWN | máy |
| 249acb3c-1e2a-4f6c-9f32-267abb790a9f | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Sửa cửa / khóa cửa máy giặt | True | 180000 | UNKNOWN | máy |
| 25048ed3-8dcc-4bca-8438-c56502b088b9 | 76c09b08-3231-4abd-be79-c2da76e06495 | 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Vệ sinh khung cửa và ray trượt | True | 120000 | UNKNOWN | giờ |
| 250cb1c7-1f3e-455d-8c38-f9734707ed88 | 76c09b08-3231-4abd-be79-c2da76e06495 | ee850727-ccde-4173-8b16-41e7be8065ca | Lau sàn gạch | True | 120000 | UNKNOWN | giờ |
| 252cc823-cbc1-41d3-ba90-b8d29a0437c8 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Sửa bình rò nước | True | 120000 | UNKNOWN | máy |
| 265289b1-fac0-4db2-b6e8-12ca45d2108a | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Bảo dưỡng máy lạnh định kỳ | True | 180000 | UNKNOWN | máy |
| 2667977e-e8e1-446c-bc91-a58ddefa3ed5 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 53a59ef2-9ffe-4206-940f-bc364951b917 | Kiểm tra an toàn trước sử dụng | True | 100000 | UNKNOWN | điểm |
| 266e601a-f32f-4e8c-b715-2495f2ceb1e1 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 059da690-c6be-46a8-83d5-d96e250cbe4f | Làm luống trồng rau | True | 150000 | UNKNOWN | lần |
| 26888c6e-c6b5-4178-9c2b-3b3f56e09d6b | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 667cd41a-d6ab-42fa-808c-08898ba947dc | Lắp đặt đèn chùm | True | 100000 | UNKNOWN | điểm |
| 278b7653-fa6a-4dbc-8a91-96bb95f5f051 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Sửa máy rửa không sạch | True | 120000 | UNKNOWN | máy |
| 27f3a9d1-0ee5-47aa-b22f-1fd5fbe8e4bc | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 65f531cd-165d-4feb-b69f-922398fde6db | Vệ sinh và bảo dưỡng nồi | True | 120000 | UNKNOWN | máy |
| 27fb76ed-8102-41d7-adb2-49e85440a24b | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Sửa bình nóng yếu | True | 120000 | UNKNOWN | máy |
| 29088e59-3a7b-4e32-af4a-fc4fba4dbf97 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 1746c918-2fb7-41ac-a111-5c3e807616bf | Sửa cửa / công tắc cửa | True | 180000 | UNKNOWN | máy |
| 292731f3-9895-48eb-87fd-db4683c64c01 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Cấu hình lịch bật / tắt | True | 100000 | UNKNOWN | điểm |
| 2932870e-1782-4557-9794-3c5066222807 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Sửa quạt không chạy | True | 100000 | UNKNOWN | điểm |
| 298a3484-650f-4b33-803d-3a9da290f05f | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Kiểm tra hệ thống làm lạnh / rò môi chất | True | 180000 | UNKNOWN | máy |
| 29effb60-c3fa-4d30-b614-2f4b210889eb | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 31a46f93-b19d-46e0-89ec-de97705944e4 | Vệ sinh và bảo dưỡng | True | 120000 | UNKNOWN | máy |
| 29f45efd-2f2b-4ebb-ae78-f82f2512e1cc | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Sửa máy không sấy khô | True | 120000 | UNKNOWN | máy |
| 2a2e19fb-449a-4c8e-b5f5-bba76dd2d552 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a9f91e3c-16d5-484d-92bf-68c526ac9606 | Sửa quạt không đảo gió | True | 120000 | UNKNOWN | máy |
| 2aa208dc-c348-4524-ab5f-c8fe447c5a74 | 76c09b08-3231-4abd-be79-c2da76e06495 | 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Vệ sinh khu vực lễ tân | True | 120000 | UNKNOWN | giờ |
| 2c9b8d41-ed96-4164-a84e-f31fb40b3ec1 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Thay công tắc | True | 100000 | UNKNOWN | điểm |
| 2db74bea-ae10-4061-8108-9d5151a6af8b | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 520cae18-9d24-4109-850f-1752f26f05ee | Sửa vòi chảy yếu | True | 150000 | UNKNOWN | điểm |
| 2dd6c689-fe98-49c1-bd00-f73d8423d7f3 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 470acb27-41b1-4d36-9ee3-84b9bbc857de | Thay vỏ tủ điện | True | 100000 | UNKNOWN | điểm |
| 2e2257b1-d789-4d91-8286-24beddedff6c | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 32acffd8-6255-49b1-8035-eb34a5dff180 | Tưới và chăm sóc thảm cỏ | True | 150000 | UNKNOWN | lần |
| 2e8ef751-b27b-46cf-8413-8856befb87de | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b45c19d2-93d2-43ac-8330-87d223d941b4 | Sửa đèn không sáng | True | 100000 | UNKNOWN | điểm |
| 2eca7baf-5339-4bf4-b094-0fea5c7ecf3a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Lắp công tắc cách ly thiết bị | True | 100000 | UNKNOWN | điểm |
| 2f89aec2-8460-4ed3-a4c5-5a9d5c690584 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Sửa máy giặt không quay lồng | True | 180000 | UNKNOWN | máy |
| 2fa06fc6-773d-451d-9262-96764e95c083 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Sửa công tắc kẹt | True | 100000 | UNKNOWN | điểm |
| 2fcbc650-c060-44b5-b341-264ef7927624 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a9f91e3c-16d5-484d-92bf-68c526ac9606 | Sửa quạt quay chậm | True | 120000 | UNKNOWN | máy |
| 2fffa268-6c94-4bff-8c65-9f336ae346e4 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | f37e014f-c25d-4bcf-a5de-af804d32bd40 | Thông tắc đường dẫn nước / khử cặn | True | 120000 | UNKNOWN | máy |
| 306c9acd-ba0d-45a0-8c9d-2aaf37002bea | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 31a46f93-b19d-46e0-89ec-de97705944e4 | Thay lọc phù hợp | True | 120000 | UNKNOWN | máy |
| 309c183f-7dca-430f-86e8-b7a8f5b36061 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | f37e014f-c25d-4bcf-a5de-af804d32bd40 | Sửa máy không lên nguồn | True | 120000 | UNKNOWN | máy |
| 30c0e314-1276-4f3c-a856-a35ad4a77d55 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 72afafec-8d91-4ed9-b153-238d314ddfdf | Kiểm tra inverter không phát điện | True | 100000 | UNKNOWN | điểm |
| 30e7e7a6-09da-4cda-afb7-911d2c2f8ca7 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Thay bộ xả / nút nhấn | True | 150000 | UNKNOWN | điểm |
| 3129b695-aefc-4577-8476-ef73d32e321f | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Kiểm tra cảm biến an toàn | True | 100000 | UNKNOWN | điểm |
| 3192c1be-0d16-42e1-be09-ba75f069e0dc | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Sửa máy không lên nguồn | True | 120000 | UNKNOWN | máy |
| 31bb6380-ed6a-487d-9074-3b2266c1fd58 | 76c09b08-3231-4abd-be79-c2da76e06495 | 07174301-9fd2-4a3e-b3da-2b43303663e6 | Vệ sinh sàn bếp | True | 120000 | UNKNOWN | giờ |
| 32691430-ce75-4078-b34b-1c499f05d3ad | ef9682ad-e5dc-494e-a22f-45df72b68f9e | e6e9a725-4058-4af4-83b7-a35fc91af354 | Cắt tỉa cành cây | True | 150000 | UNKNOWN | lần |
| 326dd83f-f690-4f85-9229-96c52d543e37 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Thông tắc phễu thoát sàn | True | 150000 | UNKNOWN | điểm |
| 32b089de-bae4-404e-867a-d61bbb33b7de | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | cc357a32-647e-4598-9c0c-86c6d62f2427 | Lắp thêm ổ cắm / công tắc | True | 100000 | UNKNOWN | điểm |
| 32d8ab97-736b-4466-af4b-2dd116aae636 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Sửa cửa / tay cầm / khay | True | 120000 | UNKNOWN | máy |
| 33030944-b49c-4375-96a8-27305ed18d6a | 76c09b08-3231-4abd-be79-c2da76e06495 | cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Thu gom rác sinh hoạt | True | 120000 | UNKNOWN | giờ |
| 342677f8-22f5-4c8f-80fe-3215112842ea | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Vệ sinh khử cặn | True | 120000 | UNKNOWN | máy |
| 34c44e97-0197-42d4-b85a-2e8db7d25dbc | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Thay CB nhánh | True | 100000 | UNKNOWN | điểm |
| 35723267-320f-43cf-8f1b-82582948240d | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Kiểm tra đấu nối trung tính / tiếp địa | True | 100000 | UNKNOWN | điểm |
| 3638ab19-9c73-46fe-ae39-c43edc3b8f4a | 76c09b08-3231-4abd-be79-c2da76e06495 | 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Tổng vệ sinh cửa hàng trước khai trương | True | 120000 | UNKNOWN | giờ |
| 365b57c0-d7f4-4bf6-b42a-2b9cda531cf1 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Xử lý thoát nước sàn chậm | True | 150000 | UNKNOWN | điểm |
| 36ae174e-1143-4370-b51e-cadcf8350332 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Sửa rò nước đường xả sàn | True | 150000 | UNKNOWN | điểm |
| 36d0c403-3760-4104-a6b9-2dafcc4b58d7 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 667cd41a-d6ab-42fa-808c-08898ba947dc | Lắp đèn thả trần | True | 100000 | UNKNOWN | điểm |
| 36e2af46-5c18-48ba-ba3b-683817f7df9f | ef9682ad-e5dc-494e-a22f-45df72b68f9e | cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Khảo sát thiết kế cảnh quan nhỏ | True | 150000 | UNKNOWN | lần |
| 37f63a53-a794-4125-a411-264924a97138 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 4f2dd034-f575-49b6-a913-cea3a620b618 | Sửa thoát nước chậm | True | 150000 | UNKNOWN | điểm |
| 380bddb8-eb00-45ea-b24a-123856399b71 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Sửa đèn lò vi sóng | True | 120000 | UNKNOWN | máy |
| 3833ed30-b243-406a-acad-a96af1aba746 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 481e60aa-a20b-466e-8ae0-c581284e67ee | Kiểm tra mất điện toàn nhà | True | 100000 | UNKNOWN | điểm |
| 3a497c8b-c132-4194-8936-ab3df946d0d5 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Sửa quạt rung / kêu | True | 100000 | UNKNOWN | điểm |
| 3a5f14fa-c059-4819-ae5b-a907c5158d3f | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 1746c918-2fb7-41ac-a111-5c3e807616bf | Kiểm tra dây đai / con lăn | True | 180000 | UNKNOWN | máy |
| 3bb8c888-befe-485a-a8e6-85347e21154b | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Sửa bản lề / tay nắm cửa | True | 180000 | UNKNOWN | máy |
| 3c5b3172-2839-4bed-9a93-4255616ce714 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Kiểm tra SPD | True | 100000 | UNKNOWN | điểm |
| 3c5bb2bf-37d1-4c7a-ad43-593e37a22469 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 53a59ef2-9ffe-4206-940f-bc364951b917 | Lập phương án sửa chữa | True | 100000 | UNKNOWN | điểm |
| 3c5e4b9c-cf09-40ee-96a8-c74f99b61c45 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Sửa tủ lạnh không lên nguồn | True | 180000 | UNKNOWN | máy |
| 3c6e0cd1-d127-4b54-aadb-950ec771d40a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 470acb27-41b1-4d36-9ee3-84b9bbc857de | Sửa tủ điện mất nguồn | True | 100000 | UNKNOWN | điểm |
| 3d3c5f11-34b7-4ef9-9963-d35ebd33e840 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 520cae18-9d24-4109-850f-1752f26f05ee | Sửa vòi rò nước | True | 150000 | UNKNOWN | điểm |
| 3da064b8-c33c-45d0-84b1-45ebec994373 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Lắp chuông thông minh | True | 100000 | UNKNOWN | điểm |
| 3dc13f46-15c7-4e09-abed-d5aaee470bbf | ef9682ad-e5dc-494e-a22f-45df72b68f9e | fbcd5b31-5530-43ba-b35b-a32d25479477 | Xử lý vàng lá / héo cây | True | 150000 | UNKNOWN | lần |
| 3e373171-0db6-48f9-95a6-a1ec671103fb | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 31a46f93-b19d-46e0-89ec-de97705944e4 | Sửa máy hút ẩm không thu nước | True | 120000 | UNKNOWN | máy |
| 3e740414-6221-4ca3-95aa-c00035c32ace | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Lắp quạt treo tường | True | 100000 | UNKNOWN | điểm |
| 3e805c10-b94d-4898-81d8-1d8adfe642fb | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b45c19d2-93d2-43ac-8330-87d223d941b4 | Sửa đèn nhấp nháy | True | 100000 | UNKNOWN | điểm |
| 3ed94135-8eb1-4ccf-abef-f09d177a1a34 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b45c19d2-93d2-43ac-8330-87d223d941b4 | Kiểm tra đèn phát nóng bất thường | True | 100000 | UNKNOWN | điểm |
| 3ef41baf-8915-43bd-b6f1-7ec87c22e1b9 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 4f2dd034-f575-49b6-a913-cea3a620b618 | Lắp đặt / thay chậu rửa | True | 150000 | UNKNOWN | điểm |
| 3ef99885-8979-410b-85c6-fdb5d98a5e84 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 1746c918-2fb7-41ac-a111-5c3e807616bf | Sửa máy sấy không nóng | True | 180000 | UNKNOWN | máy |
| 3f40bafd-04ab-467b-9827-74d1cd275fc5 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Sửa tủ lạnh rò nước | True | 180000 | UNKNOWN | máy |
| 3f6beab4-563a-4411-a84c-18b2b2699390 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2f246a0e-3617-4083-83da-2713460741cb | Lắp đèn chống nước | True | 100000 | UNKNOWN | điểm |
| 3f8a3563-ea71-4611-bc0f-65ae335dea67 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 470acb27-41b1-4d36-9ee3-84b9bbc857de | Bảo trì tủ điện | True | 100000 | UNKNOWN | điểm |
| 402a81a2-dbe2-43c6-943e-601c5b20ca8f | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Thay aptomat hỏng | True | 100000 | UNKNOWN | điểm |
| 40563375-8937-43ef-b1e6-4854b3b836ad | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Sửa thiết bị nóng không đều | True | 120000 | UNKNOWN | máy |
| 4304177e-a7b7-4533-93f4-e50bd8a7f13d | 2a367f64-e8b2-4b94-8227-f5058c842af8 | d9924692-19d1-4185-9e35-b381953c42a3 | Xử lý mùi hôi hố ga | True | 150000 | UNKNOWN | điểm |
| 433eeeac-cb74-4fcc-9c63-f04969d044bd | ef9682ad-e5dc-494e-a22f-45df72b68f9e | e6e9a725-4058-4af4-83b7-a35fc91af354 | Bón phân / cải tạo gốc | True | 150000 | UNKNOWN | lần |
| 448acc9e-87ae-4bab-b1f2-9cc30c59c64b | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Sửa hộp nối bị chập | True | 100000 | UNKNOWN | điểm |
| 44b91ac9-098f-4b74-b9d7-6d88d9da20be | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Sửa bảng điều khiển hoặc mã lỗi | True | 180000 | UNKNOWN | máy |
| 4568d4fb-429a-407c-9830-9a811fcd0606 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Lắp đặt / di dời tủ | True | 180000 | UNKNOWN | máy |
| 45b0a88b-e130-471f-adaa-882db836028a | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 65f531cd-165d-4feb-b69f-922398fde6db | Sửa nồi báo lỗi | True | 120000 | UNKNOWN | máy |
| 460e348c-f29d-4caa-857a-b654cb2f3353 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a9f91e3c-16d5-484d-92bf-68c526ac9606 | Vệ sinh / bảo dưỡng | True | 120000 | UNKNOWN | máy |
| 461d7dda-3438-4f6d-8e69-ff7f608979de | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Sửa phao điện | True | 100000 | UNKNOWN | điểm |
| 4675f253-341a-4c94-b93f-2d0ac9ec883e | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ec503642-d273-4742-bf35-e8b3d509e7e5 | Lắp ổn áp | True | 100000 | UNKNOWN | điểm |
| 46bbe328-8ada-4c8a-92dc-ad26d65d645a | 76c09b08-3231-4abd-be79-c2da76e06495 | 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Giặt thảm trải sàn | True | 120000 | UNKNOWN | giờ |
| 46bc102a-748b-40ed-a528-02d752ca43ce | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2f246a0e-3617-4083-83da-2713460741cb | Sửa đèn chập chờn | True | 100000 | UNKNOWN | điểm |
| 472ee81a-136b-4152-82f9-ea7f345bfc52 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Sửa máy hút yếu / không hút | True | 120000 | UNKNOWN | máy |
| 473b567d-9a48-4f5d-a767-2ee46ce30d5b | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Lắp đặt / thay bồn cầu | True | 150000 | UNKNOWN | điểm |
| 490ac1eb-d246-48dd-82d9-859e31a4eee2 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 470acb27-41b1-4d36-9ee3-84b9bbc857de | Xử lý điểm tiếp xúc phát nóng | True | 100000 | UNKNOWN | điểm |
| 493a632b-7047-468c-b836-dbbe3051327d | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Sửa chức năng sấy của máy giặt sấy | True | 180000 | UNKNOWN | máy |
| 49da4529-0ee8-41ae-b7f6-23690315222d | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Sửa máy không ra nước | True | 120000 | UNKNOWN | máy |
| 4aa5d59e-37f2-45cb-9da2-3f0c7e516e16 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b45c19d2-93d2-43ac-8330-87d223d941b4 | Lắp đèn ốp trần | True | 100000 | UNKNOWN | điểm |
| 4aa99291-633d-43b0-aef9-75f6e699e022 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Sửa lò phát tia lửa | True | 120000 | UNKNOWN | máy |
| 4c06dc7b-593e-4065-baec-22e0ebdd2005 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 47c02e77-5604-49ae-8ca7-a38f619acd0d | Sửa / thay phao điện | True | 150000 | UNKNOWN | điểm |
| 4c0a9108-53d1-4867-b103-74ea9b9826ee | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Sửa bơm xả | True | 180000 | UNKNOWN | máy |
| 4c85103d-041c-49f9-b26b-62f3899a9487 | 76c09b08-3231-4abd-be79-c2da76e06495 | ee850727-ccde-4173-8b16-41e7be8065ca | Hút bụi góc khuất | True | 120000 | UNKNOWN | giờ |
| 4d234ba0-3d60-4b2c-b849-1c7617c34422 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Sửa vòi lấy nước | True | 180000 | UNKNOWN | máy |
| 4d905937-dd5e-44f7-911a-7354bf2a307a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 93797cd8-e539-456e-a38f-f76316e84107 | Kiểm tra công tơ mất hiển thị | True | 100000 | UNKNOWN | điểm |
| 4e2ebf2a-13ed-4f38-a843-973333b0a67b | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Kiểm tra cửa cuốn mất nguồn | True | 100000 | UNKNOWN | điểm |
| 4e76cedc-2498-4f6a-a439-29bcf95d681c | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Đánh giá tiết diện dây theo tải | True | 100000 | UNKNOWN | điểm |
| 4e8bc58d-93dc-456d-b3b1-0d8bd620540c | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ec503642-d273-4742-bf35-e8b3d509e7e5 | Bảo dưỡng UPS / ổn áp | True | 100000 | UNKNOWN | điểm |
| 4ea63891-2697-4a09-bbb4-e627f156c881 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Sửa quạt hút yếu | True | 100000 | UNKNOWN | điểm |
| 4eb3e7ba-7eea-4a5f-8e8e-6a6122829b7c | 76c09b08-3231-4abd-be79-c2da76e06495 | ee850727-ccde-4173-8b16-41e7be8065ca | Lau tủ / kệ / bàn ghế | True | 120000 | UNKNOWN | giờ |
| 4edfd6f5-f7c2-44bf-87a5-3bd4a71761fc | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Thay đầu nối | True | 100000 | UNKNOWN | điểm |
| 4ef1745e-3a36-4af3-b774-48982897ae39 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Đi dây điện nổi | True | 100000 | UNKNOWN | điểm |
| 4f667a88-e6e4-40ce-b248-a5beeb0f1e6e | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 32acffd8-6255-49b1-8035-eb34a5dff180 | Nhổ / dọn cỏ dại | True | 150000 | UNKNOWN | lần |
| 50a7ebe7-5e85-419e-816b-bdf37e6132ca | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Lắp hệ thống tiếp địa | True | 100000 | UNKNOWN | điểm |
| 516ec689-302a-4197-9971-48ab85e50608 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 | Sửa bàn ủi không ra hơi | True | 120000 | UNKNOWN | máy |
| 51926d37-2b77-40a8-90b6-c6a50153cdb5 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Sửa ngăn đá không đông | True | 180000 | UNKNOWN | máy |
| 51a54874-9c2b-414d-abe9-ddd138837263 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 4f2dd034-f575-49b6-a913-cea3a620b618 | Sửa rò nước dưới chậu | True | 150000 | UNKNOWN | điểm |
| 51acae74-7365-4562-a2aa-3430a336ce3d | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Sửa robot mất kết nối | True | 120000 | UNKNOWN | máy |
| 51bc6727-635d-4e9e-a979-090a972ea48a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ca1e389e-6302-4a19-a086-5c815a836473 | Thay ổ cắm cháy / hỏng | True | 100000 | UNKNOWN | điểm |
| 5212f502-3924-4f2a-bfe7-b16a03f03509 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 47c02e77-5604-49ae-8ca7-a38f619acd0d | Thay phao cơ | True | 150000 | UNKNOWN | điểm |
| 523a6c10-b1df-4906-8ea4-f555cb571cbb | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 481e60aa-a20b-466e-8ae0-c581284e67ee | Kiểm tra rò điện | True | 100000 | UNKNOWN | điểm |
| 5270d6fb-9206-4a60-8cef-ac51cf51ec83 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Kiểm tra CB phát nóng | True | 100000 | UNKNOWN | điểm |
| 5293dc6a-f3f6-4dba-a638-50df9529bc33 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 47c02e77-5604-49ae-8ca7-a38f619acd0d | Bảo trì hệ thống cấp nước | True | 150000 | UNKNOWN | điểm |
| 52da88db-1e2a-4e3b-8bdf-82cdbc394bfa | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 93797cd8-e539-456e-a38f-f76316e84107 | Lắp bộ giám sát tiêu thụ điện | True | 100000 | UNKNOWN | điểm |
| 533203a3-eeef-4eaf-a53d-d7b7c3905a37 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 481e60aa-a20b-466e-8ae0-c581284e67ee | Kiểm tra đường cấp nguồn chính | True | 100000 | UNKNOWN | điểm |
| 533b4798-55b7-499c-aa75-53b3157a536e | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Sửa bo mạch hoặc cảm biến máy lạnh | True | 180000 | UNKNOWN | máy |
| 538c4c37-07b7-4faa-beea-2b63dc30dfd6 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Vệ sinh máy lạnh âm trần | True | 180000 | UNKNOWN | máy |
| 544cd861-f88b-4592-9c9b-d0d06aaed0fa | 76c09b08-3231-4abd-be79-c2da76e06495 | 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Lau kính trong nhà | True | 120000 | UNKNOWN | giờ |
| 5498428a-8524-410e-a8af-d802b1290896 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 4f2dd034-f575-49b6-a913-cea3a620b618 | Thay ống mềm cấp nước | True | 150000 | UNKNOWN | điểm |
| 54ba4bee-0628-4601-bf7e-725e63468841 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Thay phụ kiện thoát nước | True | 150000 | UNKNOWN | điểm |
| 54f6cba4-fbdd-4c65-b5f7-91b32362536f | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 812864e5-2682-4d13-bbd4-5c22aba656cd | Sửa công tắc / nút bấm | True | 120000 | UNKNOWN | máy |
| 5511a10d-602a-4fcb-b834-fcde0209d2b2 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 520cae18-9d24-4109-850f-1752f26f05ee | Sửa vòi bị kẹt / khó khóa | True | 150000 | UNKNOWN | điểm |
| 553c30ad-c04b-428c-982a-f4e9a3dff7f8 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Vệ sinh / bảo dưỡng | True | 120000 | UNKNOWN | máy |
| 55779c50-88ea-490f-862c-c94c0fbbb598 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | d9924692-19d1-4185-9e35-b381953c42a3 | Kiểm tra / sửa nắp hố ga | True | 150000 | UNKNOWN | điểm |
| 561e3146-8f35-4f00-8848-e9d21d040d27 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 42c03e7a-0da1-446a-ae1e-db7783716016 | Sửa bảng điều khiển | True | 120000 | UNKNOWN | máy |
| 565d9f8c-e2a7-4bc0-80dd-820acb256fdb | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 059da690-c6be-46a8-83d5-d96e250cbe4f | Thu gom lá / cành | True | 150000 | UNKNOWN | lần |
| 56c08970-3fdc-4cd4-9fa0-e584361a805f | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 47c02e77-5604-49ae-8ca7-a38f619acd0d | Vệ sinh bồn chứa nước | True | 150000 | UNKNOWN | điểm |
| 56f6d17d-bfae-4ab1-8696-27a3b2782d3e | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Sửa bếp không nóng / nóng yếu | True | 120000 | UNKNOWN | máy |
| 57c61d72-76bd-4f3f-a5a9-4eeb1e4ee416 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Vệ sinh và bảo dưỡng tủ lạnh | True | 180000 | UNKNOWN | máy |
| 59a8c425-e92b-4dfa-be64-88edc90d0ed1 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 | Sửa bộ điều nhiệt | True | 120000 | UNKNOWN | máy |
| 5b81cc07-b32a-4e10-b332-b49c573db867 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Khoanh vùng nhánh điện rò | True | 100000 | UNKNOWN | điểm |
| 5be2a0aa-6e0b-4434-b36f-5732fd105513 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Kiểm tra áp lực hệ thống tưới | True | 150000 | UNKNOWN | lần |
| 5be747c9-6c52-4622-ba81-05eba50e1894 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Cài lịch tự động | True | 100000 | UNKNOWN | điểm |
| 5c0e416c-5ad4-41e6-a03a-a69fdce5fb0b | 76c09b08-3231-4abd-be79-c2da76e06495 | 5ef7b978-d4dc-4287-b119-19926b473bac | Khử mùi phòng tắm | True | 120000 | UNKNOWN | giờ |
| 5d0c416f-ef63-4d3d-bd89-aacc6315ca4e | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Vệ sinh lồng giặt cửa trên | True | 180000 | UNKNOWN | máy |
| 5d7e5523-1762-4c3e-8354-cd5e69f50468 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Thay CB tổng | True | 100000 | UNKNOWN | điểm |
| 5d96b6d8-313c-47be-845f-805f9928b4a5 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Thay pin / bộ sạc tương thích | True | 120000 | UNKNOWN | máy |
| 5dac515e-3299-4baf-8135-71989fd1a094 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Sửa đèn không sạc | True | 100000 | UNKNOWN | điểm |
| 5e0791d6-f148-494e-9fd7-3033c5b0da20 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Thay phễu thoát sàn | True | 150000 | UNKNOWN | điểm |
| 5e5d27a9-2a0f-4af5-bfe5-a651636e8a08 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | fbcd5b31-5530-43ba-b35b-a32d25479477 | Trồng cây mới | True | 150000 | UNKNOWN | lần |
| 5e946c41-6d58-4515-8cd3-74b5226c0443 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Đo điện áp cấp cho thiết bị | True | 100000 | UNKNOWN | điểm |
| 5ee5180e-7ab4-4ebf-8939-cc859e812fdb | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Sửa bộ điều nhiệt | True | 180000 | UNKNOWN | máy |
| 5f1f7782-c0e4-4d06-afbb-3950be7af60b | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | f37e014f-c25d-4bcf-a5de-af804d32bd40 | Sửa máy pha cà phê không bơm nước | True | 120000 | UNKNOWN | máy |
| 5f7b159e-a9ab-47ce-943f-76325744f424 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Thay thanh đốt / thanh magie theo loại bình | True | 120000 | UNKNOWN | máy |
| 5f900e92-169d-4ce1-ad57-3434891da4ca | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Sửa bộ nhận điều khiển | True | 100000 | UNKNOWN | điểm |
| 601d4fb0-2942-4ed6-b16d-588f1605fc4f | 76c09b08-3231-4abd-be79-c2da76e06495 | 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Hút bụi / lau sàn văn phòng | True | 120000 | UNKNOWN | giờ |
| 60c4c460-472e-4274-a9d1-5bd296548b9f | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56725529-2a0c-4bdf-a437-4f18d98b5939 | Sửa cảm biến ánh sáng | True | 100000 | UNKNOWN | điểm |
| 60e144f9-2d9f-4e00-aaf3-815befa31db2 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 93797cd8-e539-456e-a38f-f76316e84107 | Chuyển yêu cầu liên quan công tơ niêm phong cho đơn vị điện lực | True | 100000 | UNKNOWN | điểm |
| 60e563cd-cedb-42bd-8050-3342ec25e530 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a9f91e3c-16d5-484d-92bf-68c526ac9606 | Sửa bộ điều khiển tốc độ | True | 120000 | UNKNOWN | máy |
| 61102935-648e-4568-9f54-1a12b9ead59a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Thay bộ nguồn điều khiển | True | 100000 | UNKNOWN | điểm |
| 6112ef98-333f-4a6d-937f-e7056e922ed0 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 812864e5-2682-4d13-bbd4-5c22aba656cd | Thay bộ dao / khớp truyền động | True | 120000 | UNKNOWN | máy |
| 615ae02c-c728-410f-bb0a-63eea379adee | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Thay công tắc quạt | True | 100000 | UNKNOWN | điểm |
| 6176c32c-4756-4b9c-9a3c-1400a285e778 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 34f7d2f7-e63f-4081-b968-2b8275cab527 | Lắp bộ sạc tại nhà | True | 100000 | UNKNOWN | điểm |
| 6202ee51-b6df-4994-8648-a1bbd95d3965 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Sửa ổ cắm thông minh mất điện | True | 100000 | UNKNOWN | điểm |
| 623a293e-5131-4b02-b9f5-737db5e02052 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 8e1a07e4-134d-4214-8841-ad2969a584fa | Sửa máy không làm mát | True | 180000 | UNKNOWN | máy |
| 62960ee6-e1e9-40b8-b783-616797232a3d | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Thay mặt kính bếp nứt vỡ | True | 120000 | UNKNOWN | máy |
| 62df43c5-be78-41c9-90c3-441d78265604 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Thay tụ khởi động | True | 100000 | UNKNOWN | điểm |
| 62eeb182-dea3-43a4-aaca-377334dfa299 | 76c09b08-3231-4abd-be79-c2da76e06495 | 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Vệ sinh định kỳ đồ nội thất vải | True | 120000 | UNKNOWN | giờ |
| 63035f7f-aaa2-43ce-bbf7-184144666422 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Lắp chuông màn hình | True | 100000 | UNKNOWN | điểm |
| 637ee308-00de-4116-bb07-7347929c01f9 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ec503642-d273-4742-bf35-e8b3d509e7e5 | Kiểm tra ổn áp không hoạt động | True | 100000 | UNKNOWN | điểm |
| 64cbc5b0-7aa0-4a12-a710-67f453fb7331 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Sửa ngăn mát đóng tuyết | True | 180000 | UNKNOWN | máy |
| 6504a2d9-e53e-4896-aeb9-fb157eda3425 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56725529-2a0c-4bdf-a437-4f18d98b5939 | Lắp cảm biến hiện diện | True | 100000 | UNKNOWN | điểm |
| 656b0f2e-e6a9-4888-8025-95c1c690acfc | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Sửa bơm không lên nguồn | True | 100000 | UNKNOWN | điểm |
| 657277c9-255a-447c-afae-34a2e9bdd195 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | d9924692-19d1-4185-9e35-b381953c42a3 | Kiểm tra cống thoát bị trào ngược | True | 150000 | UNKNOWN | điểm |
| 660c93a4-0bc0-4b90-8175-6b6b331de93c | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ca1e389e-6302-4a19-a086-5c815a836473 | Sửa ổ cắm không có điện | True | 100000 | UNKNOWN | điểm |
| 662f4c3f-e873-4bbb-9b8b-d01880e93d51 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Sửa đầu tưới bị nghẹt | True | 150000 | UNKNOWN | lần |
| 66a0c614-840e-4c00-a5af-b9c73da23672 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 863b2a1d-05f2-4792-beaa-4073e6197141 | Sửa bếp đánh lửa liên tục | True | 120000 | UNKNOWN | máy |
| 66cd27c0-35aa-4638-a280-55b399096b34 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 34f7d2f7-e63f-4081-b968-2b8275cab527 | Lắp mạch cấp điện riêng | True | 100000 | UNKNOWN | điểm |
| 66e3095d-4bd0-4251-b6c4-7bc631a7bbf3 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Lắp aptomat mới | True | 100000 | UNKNOWN | điểm |
| 66edd4d7-5f36-4e4f-b4fd-4f6a26b27ef6 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Sửa máy giặt rò nước | True | 180000 | UNKNOWN | máy |
| 678cafaa-d1b6-4fa5-9bd0-cea7312ea256 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Đo điện trở tiếp địa | True | 100000 | UNKNOWN | điểm |
| 67d739f0-012e-42f0-bceb-b8e19ca44883 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | f27226de-570a-4c1e-84b5-dc419fe9c32e | Thông tắc ống thoát nước | True | 150000 | UNKNOWN | điểm |
| 680b3bb8-5141-4d9d-9f72-02348605f34d | ef9682ad-e5dc-494e-a22f-45df72b68f9e | fbcd5b31-5530-43ba-b35b-a32d25479477 | Cắt tỉa cây cảnh | True | 150000 | UNKNOWN | lần |
| 681c2439-0460-46f8-8ed1-68cfbec4710e | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Lắp bảo vệ máy bơm | True | 100000 | UNKNOWN | điểm |
| 68e090de-3d4e-4477-87b6-0b3bd8e40bcd | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 34f7d2f7-e63f-4081-b968-2b8275cab527 | Kiểm tra thiết bị bảo vệ nhánh sạc | True | 100000 | UNKNOWN | điểm |
| 6924f9c2-0de5-4b78-867a-265a79358968 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Thay SPD hỏng | True | 100000 | UNKNOWN | điểm |
| 69ac89b3-9bdb-4922-b801-284c448ab90f | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Thay cáp nguồn | True | 100000 | UNKNOWN | điểm |
| 6a35ba37-1f7d-4a10-a0f7-0eb20f96da47 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Thay công tắc hỏng | True | 100000 | UNKNOWN | điểm |
| 6a79ff0d-3fe6-4ec4-87a2-849022e3e958 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Sửa máy lạnh kêu to hoặc rung | True | 180000 | UNKNOWN | máy |
| 6a8ec183-d41d-427b-90d0-be2f6883b5d6 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Lắp ổ cắm thông minh | True | 100000 | UNKNOWN | điểm |
| 6af3ccd0-ec3e-47ac-8603-ffca0d5f5172 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Kiểm tra dây điện đứt | True | 100000 | UNKNOWN | điểm |
| 6b06cd28-62ab-43c1-a7ca-76a1a8df0c07 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Sửa cảm biến nhiệt độ | True | 180000 | UNKNOWN | máy |
| 6b906da0-9b2a-4110-abbc-3c5e36ce36f0 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Bổ sung tiếp địa ổ cắm | True | 100000 | UNKNOWN | điểm |
| 6bb773ef-8672-4477-b128-ac8041c1109d | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Sửa máy lạnh có mùi bất thường | True | 180000 | UNKNOWN | máy |
| 6bed7b71-fc16-413f-92af-fd3c5ba724d6 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Kiểm tra đường cấp điện máy bơm | True | 100000 | UNKNOWN | điểm |
| 6cd63dc0-9b8e-45e7-9a23-cfdaa8062cb4 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Bảo dưỡng quạt | True | 100000 | UNKNOWN | điểm |
| 6d072a17-616e-4e07-9697-20ab792cde27 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Sửa ống tưới rò nước | True | 150000 | UNKNOWN | lần |
| 6d5dd79f-b14b-490d-9cea-7111b6164173 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | cc357a32-647e-4598-9c0c-86c6d62f2427 | Kiểm tra mất điện phòng ngủ | True | 100000 | UNKNOWN | điểm |
| 6d78726c-6267-464d-9de9-a8bdd88c7476 | 76c09b08-3231-4abd-be79-c2da76e06495 | 07174301-9fd2-4a3e-b3da-2b43303663e6 | Vệ sinh tủ bếp | True | 120000 | UNKNOWN | giờ |
| 6d8ed0e3-9794-4f96-93bb-c5b10bf67844 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 667cd41a-d6ab-42fa-808c-08898ba947dc | Tháo / di dời đèn chùm | True | 100000 | UNKNOWN | điểm |
| 6dc5df4d-684b-4817-a37e-260f88777e1c | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Sửa máy không cấp nước | True | 120000 | UNKNOWN | máy |
| 6e99f0fb-22cd-4d01-8be6-f79b5ad1a662 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Kiểm tra hệ thống lạnh | True | 180000 | UNKNOWN | máy |
| 6f477db2-3236-4d11-9244-7544476a6f22 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 42c03e7a-0da1-446a-ae1e-db7783716016 | Sửa đèn máy hút mùi | True | 120000 | UNKNOWN | máy |
| 6f655f8f-32a3-4c18-8ef7-d22b4a5a38b8 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Kiểm tra lỗi quá tải / ngắn mạch | True | 100000 | UNKNOWN | điểm |
| 6f756585-093a-459c-86b5-dea013292d4b | ef9682ad-e5dc-494e-a22f-45df72b68f9e | cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Thu gom lá / rác hữu cơ | True | 150000 | UNKNOWN | lần |
| 6f77a03c-504a-4395-a400-d74574019324 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56725529-2a0c-4bdf-a437-4f18d98b5939 | Sửa bộ điều khiển tự động | True | 100000 | UNKNOWN | điểm |
| 6fa177d7-0c20-4d85-b8fa-a622b21488f0 | 76c09b08-3231-4abd-be79-c2da76e06495 | 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Hút bụi nệm chuyên sâu | True | 120000 | UNKNOWN | giờ |
| 6ffffab4-0886-470c-b731-ff8ed8517ab0 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 72afafec-8d91-4ed9-b153-238d314ddfdf | Kiểm tra giám sát mất kết nối | True | 100000 | UNKNOWN | điểm |
| 7020dbae-713b-4c74-89c0-c9a06063997e | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 667cd41a-d6ab-42fa-808c-08898ba947dc | Sửa bộ điều khiển đèn RGB | True | 100000 | UNKNOWN | điểm |
| 70507947-fcc1-4647-bff0-ec32b323ee68 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Lắp quạt thông gió | True | 100000 | UNKNOWN | điểm |
| 70b8a415-fb62-4d6e-92fe-9de192f1a5de | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 059da690-c6be-46a8-83d5-d96e250cbe4f | Tạo hình cây hàng rào | True | 150000 | UNKNOWN | lần |
| 710a464d-997a-4ed6-84d3-322923088951 | 76c09b08-3231-4abd-be79-c2da76e06495 | 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Xử lý vết bẩn theo chất liệu | True | 120000 | UNKNOWN | giờ |
| 712efbc1-4876-4aff-ac19-4cf27aca6f8d | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | f37e014f-c25d-4bcf-a5de-af804d32bd40 | Thay gioăng / phin lọc | True | 120000 | UNKNOWN | máy |
| 7157a1b5-666d-4afa-a7a7-1ed6c06f001b | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ec503642-d273-4742-bf35-e8b3d509e7e5 | Kiểm tra UPS báo lỗi | True | 100000 | UNKNOWN | điểm |
| 71cf0b05-5caf-468d-9c84-c8f6c7811068 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Lắp đặt / di dời máy giặt | True | 180000 | UNKNOWN | máy |
| 722ffdee-395f-478d-aeba-7564e81a1ca9 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b45c19d2-93d2-43ac-8330-87d223d941b4 | Thay đui đèn | True | 100000 | UNKNOWN | điểm |
| 72b644a2-beb4-4997-b060-a4014f02aab0 | 76c09b08-3231-4abd-be79-c2da76e06495 | ee850727-ccde-4173-8b16-41e7be8065ca | Làm sạch bề mặt nội thất | True | 120000 | UNKNOWN | giờ |
| 72b665c1-ed21-41ac-aca5-59c68199e354 | 76c09b08-3231-4abd-be79-c2da76e06495 | cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Tổng vệ sinh nhà ở | True | 120000 | UNKNOWN | giờ |
| 7332139e-05d5-4f2c-9753-1230b8aed7d0 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Lắp nguồn riêng cho bình nóng lạnh | True | 100000 | UNKNOWN | điểm |
| 733ec47b-5d49-449a-87eb-17c335853ce9 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Sửa máy giặt không lên nguồn | True | 180000 | UNKNOWN | máy |
| 738ae4be-753a-4647-b1b6-ee41550667f0 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Vệ sinh và bảo dưỡng | True | 120000 | UNKNOWN | máy |
| 73af86e3-ca59-4c61-a0d9-80bee5634af8 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Sửa máy giặt không vắt | True | 180000 | UNKNOWN | máy |
| 748f9c96-d961-4d5c-8864-fbf5034b4af1 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 481e60aa-a20b-466e-8ae0-c581284e67ee | Nghiệm thu an toàn điện | True | 100000 | UNKNOWN | điểm |
| 74b5cabb-802c-411b-834e-ea7a8405e6b6 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Bảo dưỡng và vệ sinh bếp | True | 120000 | UNKNOWN | máy |
| 74cf8ce1-0260-45a8-bca6-f12f5aca81db | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Thay nắp hộp nối | True | 100000 | UNKNOWN | điểm |
| 75243fe6-f2e7-40a4-bf6c-09526a0eaabf | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 42c03e7a-0da1-446a-ae1e-db7783716016 | Sửa quạt / động cơ | True | 120000 | UNKNOWN | máy |
| 75c06ae8-58e9-4126-9de8-02104327b388 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 1746c918-2fb7-41ac-a111-5c3e807616bf | Lắp đặt / di dời máy sấy | True | 180000 | UNKNOWN | máy |
| 75c79e7e-812d-43d5-b605-4792a304f83f | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 863b2a1d-05f2-4792-beaa-4073e6197141 | Thay dây / van điều áp phù hợp | True | 120000 | UNKNOWN | máy |
| 75fb64f2-6956-4e56-ba67-36c8e7563d4a | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 | Sửa bàn ủi rò nước | True | 120000 | UNKNOWN | máy |
| 7700114b-7917-4fe9-8d49-a46dc3883034 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 | Sửa bàn ủi không nóng | True | 120000 | UNKNOWN | máy |
| 77cd2aa7-fe2d-4700-a736-624486e25094 | 76c09b08-3231-4abd-be79-c2da76e06495 | ee850727-ccde-4173-8b16-41e7be8065ca | Vệ sinh sàn đá | True | 120000 | UNKNOWN | giờ |
| 77ec0dcc-025e-4350-bbdb-b72d1af5d60a | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 42c03e7a-0da1-446a-ae1e-db7783716016 | Thay lưới lọc / lọc than | True | 120000 | UNKNOWN | máy |
| 7820d04f-c0ce-4b1b-b6b2-b9c822bf7f32 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Thay dây hở lõi | True | 100000 | UNKNOWN | điểm |
| 78318797-f596-42ce-ae25-cf6ecf9240c0 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Sửa van cấp nước | True | 180000 | UNKNOWN | máy |
| 788f48ee-cafc-418a-a195-9503be0ba03b | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Sửa bồn cầu không xả | True | 150000 | UNKNOWN | điểm |
| 78d53f1b-9cbc-4d2f-b64e-dcefd25b3ca8 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | e6e9a725-4058-4af4-83b7-a35fc91af354 | Tạo tán cây | True | 150000 | UNKNOWN | lần |
| 78f58fdb-df7a-489a-8bf9-a9039ed6f214 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | cc357a32-647e-4598-9c0c-86c6d62f2427 | Kiểm tra mất điện nhà bếp | True | 100000 | UNKNOWN | điểm |
| 7905df33-3df5-469b-b610-c13b4b85ac23 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Nâng cấp công tắc cơ | True | 100000 | UNKNOWN | điểm |
| 79330001-34f0-400a-87c7-49e693204f90 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b45c19d2-93d2-43ac-8330-87d223d941b4 | Thay bóng LED | True | 100000 | UNKNOWN | điểm |
| 79383797-0aa4-4c70-969e-e0d53598026a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 667cd41a-d6ab-42fa-808c-08898ba947dc | Sửa đèn chùm không sáng | True | 100000 | UNKNOWN | điểm |
| 7949d419-60a9-4cb3-8a04-cfab8539188e | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Tháo dỡ / di dời máy lạnh | True | 180000 | UNKNOWN | máy |
| 794ad2e7-1c4e-4fb2-9572-c34f1e69a7f1 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 812864e5-2682-4d13-bbd4-5c22aba656cd | Sửa thiết bị quay yếu | True | 120000 | UNKNOWN | máy |
| 7985f365-8ce3-4a30-ae62-f3dc2251c7c6 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 470acb27-41b1-4d36-9ee3-84b9bbc857de | Thay dây điện trong tủ | True | 100000 | UNKNOWN | điểm |
| 79945a6c-3a26-4237-8c64-d86fb01197db | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 93797cd8-e539-456e-a38f-f76316e84107 | Kiểm tra kết nối công tơ phụ | True | 100000 | UNKNOWN | điểm |
| 7a95dce3-b5a9-4c81-b680-7ef78b97163b | 76c09b08-3231-4abd-be79-c2da76e06495 | 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Làm sạch bụi bẩn bề mặt ngoài trong phạm vi an toàn | True | 120000 | UNKNOWN | giờ |
| 7abe4c00-a5a1-411d-b2a3-1a46b842de56 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 1746c918-2fb7-41ac-a111-5c3e807616bf | Sửa máy sấy báo lỗi | True | 180000 | UNKNOWN | máy |
| 7b89ca1b-3953-4de3-84fc-70f951df4c61 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 481e60aa-a20b-466e-8ae0-c581284e67ee | Kiểm tra điện áp bất thường | True | 100000 | UNKNOWN | điểm |
| 7bb1553d-2f31-4303-8316-74b69c906379 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 53a59ef2-9ffe-4206-940f-bc364951b917 | Khảo sát sửa điện tại nhà | True | 100000 | UNKNOWN | điểm |
| 7bd1bd93-7d3d-4e67-b1e3-c6a9f7a5a16f | 76c09b08-3231-4abd-be79-c2da76e06495 | cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Dọn dẹp trước / sau chuyển nhà | True | 120000 | UNKNOWN | giờ |
| 7bde7f24-2090-4f6b-8d0b-361b49cd1246 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 199c79fa-7e5d-424f-bb45-f2fd9242024f | Kiểm tra adapter không ra điện | True | 100000 | UNKNOWN | điểm |
| 7c277d2a-4fa5-4522-867f-5c4348f072b7 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Lắp nguồn riêng cho máy giặt | True | 100000 | UNKNOWN | điểm |
| 7c96aa2f-c090-4f28-b7f8-58416689bf53 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56725529-2a0c-4bdf-a437-4f18d98b5939 | Lắp cảm biến chuyển động | True | 100000 | UNKNOWN | điểm |
| 7cea57a6-662a-429f-8b4d-346d793b128e | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 47c02e77-5604-49ae-8ca7-a38f619acd0d | Sửa bồn nước rò rỉ | True | 150000 | UNKNOWN | điểm |
| 7cf9ce13-e85a-47ae-9049-7a93eb3ffd45 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | cc357a32-647e-4598-9c0c-86c6d62f2427 | Bổ sung mạch điện khu vực | True | 100000 | UNKNOWN | điểm |
| 7da01b28-46d7-42a3-8512-e6d5551284df | 76c09b08-3231-4abd-be79-c2da76e06495 | 5ef7b978-d4dc-4287-b119-19926b473bac | Vệ sinh gạch / ron gạch | True | 120000 | UNKNOWN | giờ |
| 7da35063-9d71-47ec-b1a9-00506bda543b | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Sửa máy không lên nguồn | True | 180000 | UNKNOWN | máy |
| 7ddbc045-1506-4e15-9680-5c592149a4dd | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 53a59ef2-9ffe-4206-940f-bc364951b917 | Kiểm tra điểm phát nóng | True | 100000 | UNKNOWN | điểm |
| 7ddc6714-c06e-4be7-94d8-e6c435d01f94 | 76c09b08-3231-4abd-be79-c2da76e06495 | 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Vệ sinh phòng họp | True | 120000 | UNKNOWN | giờ |
| 7ec9770e-f6d2-4c07-8344-6cbbb5d9b6a2 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b45c19d2-93d2-43ac-8330-87d223d941b4 | Lắp đèn gắn tường | True | 100000 | UNKNOWN | điểm |
| 7edaf521-a33f-424b-9893-5ebcc62949a6 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b45c19d2-93d2-43ac-8330-87d223d941b4 | Thay bóng tuýp | True | 100000 | UNKNOWN | điểm |
| 7f4eff70-a5bf-4a57-9e5a-0540829fd0a0 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 | Khử cặn đường hơi | True | 120000 | UNKNOWN | máy |
| 7f5793cb-2420-49c7-8fc8-189df675caa2 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56725529-2a0c-4bdf-a437-4f18d98b5939 | Lắp bộ điều khiển đèn tự động | True | 100000 | UNKNOWN | điểm |
| 7fa48c20-0e16-4504-a949-64cad8b65263 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Sắp xếp dây trong hộp nối | True | 100000 | UNKNOWN | điểm |
| 800c7c6b-7a45-4d6e-a92e-fdf32386b129 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b45c19d2-93d2-43ac-8330-87d223d941b4 | Lắp đèn âm trần | True | 100000 | UNKNOWN | điểm |
| 803df96c-ed63-4e9b-8d16-b3e3340591ec | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Thay động cơ / tụ | True | 100000 | UNKNOWN | điểm |
| 80d469f3-57be-4372-9fa0-c27ac48de326 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 53a59ef2-9ffe-4206-940f-bc364951b917 | Đánh giá phụ tải | True | 100000 | UNKNOWN | điểm |
| 821f476f-750e-41fc-ad84-4a0d45122525 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Lắp đèn sự cố | True | 100000 | UNKNOWN | điểm |
| 824ceac4-511d-426e-b47c-df1bc0a46a3b | 2a367f64-e8b2-4b94-8227-f5058c842af8 | d9924692-19d1-4185-9e35-b381953c42a3 | Thông tắc đường cống | True | 150000 | UNKNOWN | điểm |
| 82e59186-ffff-4048-b5c8-660d5ce3099f | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 31a46f93-b19d-46e0-89ec-de97705944e4 | Sửa máy báo lỗi | True | 120000 | UNKNOWN | máy |
| 831ddae7-ba82-40c2-b121-74d751c4f20e | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Khử mùi máy giặt | True | 180000 | UNKNOWN | máy |
| 8423fa27-93b9-4c92-a330-e79bfc53ef12 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Kiểm tra mất kết nối chuông | True | 100000 | UNKNOWN | điểm |
| 8476aab0-c6df-474f-9b85-2a92fbd83ca6 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ca1e389e-6302-4a19-a086-5c815a836473 | Lắp đặt ổ cắm mới | True | 100000 | UNKNOWN | điểm |
| 8485abf0-ec09-4a91-a79c-2b317a12aa21 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | cc357a32-647e-4598-9c0c-86c6d62f2427 | Kiểm tra điện chập chờn một phòng | True | 100000 | UNKNOWN | điểm |
| 85f1b3f6-cf91-4af0-86c8-6d216f15b0d9 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Sửa đường thoát nước ngưng máy lạnh | True | 180000 | UNKNOWN | máy |
| 86a75e8f-100e-45b0-b3ad-c0fadafda60a | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 812864e5-2682-4d13-bbd4-5c22aba656cd | Sửa thiết bị không quay | True | 120000 | UNKNOWN | máy |
| 86ccb7fd-d202-4d41-a26a-792720a69b7a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Sửa bộ điều tốc | True | 100000 | UNKNOWN | điểm |
| 86dafb7d-2e27-410a-a94a-06a8363b7b10 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Sửa máy báo lỗi | True | 120000 | UNKNOWN | máy |
| 87138ef1-4a89-4b6b-a618-56cb5d7a99bf | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 1746c918-2fb7-41ac-a111-5c3e807616bf | Sửa máy sấy kêu to | True | 180000 | UNKNOWN | máy |
| 87f6112d-ba24-45c8-9e2f-97f2729129ff | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 863b2a1d-05f2-4792-beaa-4073e6197141 | Lắp đặt / thay bếp gas | True | 120000 | UNKNOWN | máy |
| 8868cad7-b8bc-40ab-be35-1bcb1d77d918 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Lắp chuông có dây | True | 100000 | UNKNOWN | điểm |
| 88cecc91-aff6-40e3-bb89-80c15e87da35 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 47c02e77-5604-49ae-8ca7-a38f619acd0d | Lắp đặt / thay máy bơm | True | 150000 | UNKNOWN | điểm |
| 88f4f66b-24b3-4c20-b9a2-ffad8434a6f2 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Kiểm tra mối nối phát nóng | True | 100000 | UNKNOWN | điểm |
| 89778bb1-6ec3-470a-ab1a-8cff9c826437 | 76c09b08-3231-4abd-be79-c2da76e06495 | ee850727-ccde-4173-8b16-41e7be8065ca | Phủi bụi tường / trần tại vị trí an toàn | True | 120000 | UNKNOWN | giờ |
| 8a422a6d-baca-4289-badc-bb7704f3ac44 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 481e60aa-a20b-466e-8ae0-c581284e67ee | Kiểm tra điện chập chờn | True | 100000 | UNKNOWN | điểm |
| 8ba5f4cf-10ea-4caa-b9cc-c19431ff4ffa | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Lắp nguồn riêng cho máy lạnh | True | 100000 | UNKNOWN | điểm |
| 8c3aaa1c-0be1-4b9a-ad34-f00728444420 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Bảo dưỡng máy giặt | True | 180000 | UNKNOWN | máy |
| 8ccf6fee-7c10-4738-b212-383afa7467c4 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | cc357a32-647e-4598-9c0c-86c6d62f2427 | Nâng cấp điện một phòng | True | 100000 | UNKNOWN | điểm |
| 8ce26311-a2a7-4ac9-9052-70aa0c8f3c60 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | fbcd5b31-5530-43ba-b35b-a32d25479477 | Tạo dáng cây cảnh | True | 150000 | UNKNOWN | lần |
| 8d436442-ecd8-481c-94b7-948edc9d977f | 76c09b08-3231-4abd-be79-c2da76e06495 | 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Thu gom rác và thay túi rác | True | 120000 | UNKNOWN | giờ |
| 8d5d6444-e9df-4820-ad93-1bbb1f659a98 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ec503642-d273-4742-bf35-e8b3d509e7e5 | Thay ắc quy UPS | True | 100000 | UNKNOWN | điểm |
| 8d9bbd62-5db7-4f31-bc83-d14732db1504 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 42c03e7a-0da1-446a-ae1e-db7783716016 | Sửa máy không lên nguồn | True | 120000 | UNKNOWN | máy |
| 8df20feb-9fa3-4aa5-a659-ad40fd8455de | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Thay nguồn đèn EXIT | True | 100000 | UNKNOWN | điểm |
| 8e2e9c0f-9651-4e80-8ea2-b8719dd15058 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Lắp đặt / di dời máy | True | 120000 | UNKNOWN | máy |
| 8e91269d-0c9a-44e1-aebc-d2a998740be5 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Kiểm tra chiếu sáng dự phòng | True | 100000 | UNKNOWN | điểm |
| 8ef4de46-960a-4bfa-8c6b-056380e6acc0 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Chăm sóc sân vườn định kỳ | True | 150000 | UNKNOWN | lần |
| 8f0f7752-4ad8-41f0-a238-60175d698e82 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Sửa tủ kêu to | True | 180000 | UNKNOWN | máy |
| 8f37d9c1-11c6-4717-b258-9e5d2f2f0229 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 93797cd8-e539-456e-a38f-f76316e84107 | Kiểm tra bộ đo điện năng thông minh | True | 100000 | UNKNOWN | điểm |
| 905dd984-98b9-4436-ac72-5a9616002ae5 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Sửa quạt dàn nóng hoặc dàn lạnh | True | 180000 | UNKNOWN | máy |
| 909e15ff-528b-42ac-bc12-c917afb150df | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 481e60aa-a20b-466e-8ae0-c581284e67ee | Bảo trì hệ thống điện | True | 100000 | UNKNOWN | điểm |
| 913794e1-1698-494c-a60d-a35ac13391a1 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Kiểm tra đọng nước khu vực tắm | True | 150000 | UNKNOWN | điểm |
| 915707d0-c0bd-4094-8b5e-23a449034f3f | 76c09b08-3231-4abd-be79-c2da76e06495 | 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Giặt nệm / đệm | True | 120000 | UNKNOWN | giờ |
| 9166c47c-a209-4208-a762-707d5b4509b2 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 47c02e77-5604-49ae-8ca7-a38f619acd0d | Lắp đặt / di dời bồn nước | True | 150000 | UNKNOWN | điểm |
| 927fb3b6-1a05-45c4-a9df-6f5d80663ef4 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Sửa bếp báo mã lỗi | True | 120000 | UNKNOWN | máy |
| 92afd929-508c-4f95-ad77-5c4da3ebc86b | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Thay nắp / bệ ngồi | True | 150000 | UNKNOWN | điểm |
| 93381b09-7b08-4572-9d82-2e7a7cb26bea | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b45c19d2-93d2-43ac-8330-87d223d941b4 | Sửa đèn sáng yếu | True | 100000 | UNKNOWN | điểm |
| 93e6e943-f177-49fd-8f73-b6c19afe8f10 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2f246a0e-3617-4083-83da-2713460741cb | Kiểm tra dây cấp điện ngoài trời | True | 100000 | UNKNOWN | điểm |
| 93f8eb87-a886-4c55-af02-f2ed48fb1ca3 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Sửa công tắc thông minh không hoạt động | True | 100000 | UNKNOWN | điểm |
| 941d723e-212e-4d2f-9d7e-e3535ec0c734 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Thay pin đèn sự cố | True | 100000 | UNKNOWN | điểm |
| 94831775-264b-4af8-a21e-10f523f9f5fc | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Kiểm tra và nạp môi chất lạnh đúng kỹ thuật | True | 180000 | UNKNOWN | máy |
| 95011ad2-f677-4979-93d8-8e40b763e48a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2f246a0e-3617-4083-83da-2713460741cb | Lắp đèn sân vườn | True | 100000 | UNKNOWN | điểm |
| 9518eb48-f975-4e34-8283-5d3a6ae5daf1 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 667cd41a-d6ab-42fa-808c-08898ba947dc | Vệ sinh / bảo dưỡng đèn trang trí | True | 100000 | UNKNOWN | điểm |
| 952392a4-147d-4621-80cc-dc1c5226bf5d | 2a367f64-e8b2-4b94-8227-f5058c842af8 | f27226de-570a-4c1e-84b5-dc419fe9c32e | Kiểm tra áp lực nước | True | 150000 | UNKNOWN | điểm |
| 953df968-7d50-43c8-b9bf-32a916808a25 | 76c09b08-3231-4abd-be79-c2da76e06495 | cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Dọn dẹp nhà theo giờ | True | 120000 | UNKNOWN | giờ |
| 954b2f37-314a-420f-b3e1-bb5d355b7282 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Thay bộ chuông | True | 100000 | UNKNOWN | điểm |
| 961d1e53-6a5a-445b-99f9-9b9a2bb22540 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ec503642-d273-4742-bf35-e8b3d509e7e5 | Kiểm tra UPS không sạc | True | 100000 | UNKNOWN | điểm |
| 9636569a-745d-4adb-a191-87303526815d | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 199c79fa-7e5d-424f-bb45-f2fd9242024f | Kiểm tra dây / đầu cắm nguồn | True | 100000 | UNKNOWN | điểm |
| 97881aea-9b28-4e47-ace7-84d699ff7f3f | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Vệ sinh và bảo dưỡng tủ | True | 180000 | UNKNOWN | máy |
| 97d3ba3e-1b95-4d8d-b908-a44f163c7078 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Thay gioăng cửa | True | 180000 | UNKNOWN | máy |
| 9849354e-c048-4a87-9535-c4adad0c2c3b | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56725529-2a0c-4bdf-a437-4f18d98b5939 | Sửa công tắc hẹn giờ | True | 100000 | UNKNOWN | điểm |
| 986d3d13-08f4-4020-a7ac-cac9c8df75cc | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ec503642-d273-4742-bf35-e8b3d509e7e5 | Kiểm tra UPS không cấp điện | True | 100000 | UNKNOWN | điểm |
| 98890515-bf19-49c0-8133-128b9fa23655 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 667cd41a-d6ab-42fa-808c-08898ba947dc | Sửa đèn LED dây | True | 100000 | UNKNOWN | điểm |
| 99955b07-551f-4e87-8b63-46ee82d6f925 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | f27226de-570a-4c1e-84b5-dc419fe9c32e | Lắp van khóa / van một chiều | True | 150000 | UNKNOWN | điểm |
| 9a0da019-510c-45d5-a470-2a6cf89345c2 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Kiểm tra mất điện do CB | True | 100000 | UNKNOWN | điểm |
| 9a399375-645a-4ff3-8839-acda5c8a3644 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Sửa máy không lên nguồn | True | 120000 | UNKNOWN | máy |
| 9a399eff-86ff-4f39-a9c3-a6cc055f393a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Kiểm tra dây tiếp địa đứt | True | 100000 | UNKNOWN | điểm |
| 9a6ad845-040f-4d61-b77e-54caea1454f9 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 059da690-c6be-46a8-83d5-d96e250cbe4f | Trồng hoa theo mùa | True | 150000 | UNKNOWN | lần |
| 9b00c65b-352b-41db-803c-4198cf572c3f | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56725529-2a0c-4bdf-a437-4f18d98b5939 | Lắp công tắc hẹn giờ | True | 100000 | UNKNOWN | điểm |
| 9b744942-de8a-45d8-a142-0d76184af1dd | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 059da690-c6be-46a8-83d5-d96e250cbe4f | Thay đất / bổ sung giá thể | True | 150000 | UNKNOWN | lần |
| 9b819ab3-67c3-4cc1-8216-ba976fadf703 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 93797cd8-e539-456e-a38f-f76316e84107 | Lắp công tơ phụ nội bộ | True | 100000 | UNKNOWN | điểm |
| 9be149d7-57bf-4e68-b72f-032b0b64275c | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 8e1a07e4-134d-4214-8841-ad2969a584fa | Bảo dưỡng máy làm mát | True | 180000 | UNKNOWN | máy |
| 9be5db29-7326-4fe9-b1da-f4d3278c8a5a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 53a59ef2-9ffe-4206-940f-bc364951b917 | Kiểm tra sự cố chưa xác định | True | 100000 | UNKNOWN | điểm |
| 9c0e175b-0e9f-4363-a2df-1e333313eabe | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2f246a0e-3617-4083-83da-2713460741cb | Thay driver / bộ nguồn | True | 100000 | UNKNOWN | điểm |
| 9c40ffaa-2cfb-4269-9bb6-c34d94a4596f | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 4f2dd034-f575-49b6-a913-cea3a620b618 | Thay xi phông / bộ xả | True | 150000 | UNKNOWN | điểm |
| 9c73a69c-6643-47a9-92a3-cfad2ba93fb3 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Sửa điều khiển quạt | True | 100000 | UNKNOWN | điểm |
| 9d16552c-9f6f-47a7-9089-c5da06aaefd6 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 520cae18-9d24-4109-850f-1752f26f05ee | Sửa / thay van khóa nước | True | 150000 | UNKNOWN | điểm |
| 9d2946fe-fe63-40af-a2ca-69956ed08e00 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 199c79fa-7e5d-424f-bb45-f2fd9242024f | Sửa bộ nguồn không cấp điện | True | 100000 | UNKNOWN | điểm |
| 9dff741b-a0c4-4f60-ab05-6272933f65a9 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Sửa bơm tăng áp | True | 120000 | UNKNOWN | máy |
| 9e267349-173e-4b84-a7b0-741500b7d05a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Lắp đèn EXIT | True | 100000 | UNKNOWN | điểm |
| 9e75b9d1-6956-4641-82f8-6f95246ff39d | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Sửa bình không nóng | True | 120000 | UNKNOWN | máy |
| 9fd03350-5b26-48bd-bd77-fe7ccaabdf1c | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Vệ sinh và bảo dưỡng lò | True | 120000 | UNKNOWN | máy |
| a05c73d2-ebf7-4dab-ade7-b27b37bfd800 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56725529-2a0c-4bdf-a437-4f18d98b5939 | Lắp cảm biến ánh sáng | True | 100000 | UNKNOWN | điểm |
| a070412e-1c25-4b60-9f5d-2457b4a52224 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 812864e5-2682-4d13-bbd4-5c22aba656cd | Sửa máy rò nước từ cối | True | 120000 | UNKNOWN | máy |
| a0967047-d9cb-42c1-a96d-21e2108ef902 | 76c09b08-3231-4abd-be79-c2da76e06495 | 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Vệ sinh cửa kính | True | 120000 | UNKNOWN | giờ |
| a0f3b8a6-fc7a-4c50-95d3-12c5c64ba271 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2f246a0e-3617-4083-83da-2713460741cb | Lắp đèn cổng | True | 100000 | UNKNOWN | điểm |
| a1203b94-9176-4197-a17d-f55eb02f92bd | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 199c79fa-7e5d-424f-bb45-f2fd9242024f | Thay adapter hỏng | True | 100000 | UNKNOWN | điểm |
| a151a47f-0bc6-4802-985f-a6cd454641fd | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 470acb27-41b1-4d36-9ee3-84b9bbc857de | Nâng cấp tủ điện | True | 100000 | UNKNOWN | điểm |
| a1b3f647-ad84-42a9-b8a8-ace0f4e7236c | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Sửa chuông kêu liên tục | True | 100000 | UNKNOWN | điểm |
| a1c9bf76-d658-44a6-8fce-0030cfa7d401 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 93797cd8-e539-456e-a38f-f76316e84107 | Thay công tơ phụ hỏng | True | 100000 | UNKNOWN | điểm |
| a1dda50d-a606-49e5-b412-c31bc3216bdf | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Sửa hộp bụi / đường hút | True | 120000 | UNKNOWN | máy |
| a1e36e47-6d1f-4c52-9f63-32e6e4179c8d | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 1746c918-2fb7-41ac-a111-5c3e807616bf | Sửa máy sấy sấy lâu / không khô | True | 180000 | UNKNOWN | máy |
| a1ef621b-e16e-4083-9d66-4a04879ff133 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Sửa tủ lạnh không lạnh | True | 180000 | UNKNOWN | máy |
| a28bf440-476f-4302-98f2-a9716fbbcb54 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 481e60aa-a20b-466e-8ae0-c581284e67ee | Cải tạo điện nhà cũ | True | 100000 | UNKNOWN | điểm |
| a2b31ebb-5f16-4952-a9a7-30099ce519c8 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Sửa mối nối lỏng | True | 100000 | UNKNOWN | điểm |
| a34504e0-6ba6-4310-9a37-c7cde41ae50e | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 65f531cd-165d-4feb-b69f-922398fde6db | Sửa bộ cảm biến / bộ điều nhiệt | True | 120000 | UNKNOWN | máy |
| a3b74a07-5e80-4de8-88a3-c87fad215617 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Thay dây điện cháy | True | 100000 | UNKNOWN | điểm |
| a3bb76bd-09c2-4ab6-bc0c-b467c99de011 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | f27226de-570a-4c1e-84b5-dc419fe9c32e | Cải tạo đường ống cấp thoát | True | 150000 | UNKNOWN | điểm |
| a3e271f7-9c70-4575-acd2-020db254137f | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Kiểm tra an toàn điện và tiếp địa | True | 120000 | UNKNOWN | máy |
| a4288b4a-f4f9-4719-bf45-4818955cda7f | 76c09b08-3231-4abd-be79-c2da76e06495 | 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Lau kính nội thất | True | 120000 | UNKNOWN | giờ |
| a449dbb5-556d-4b74-ae4c-b6e4f06d4f7d | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Sửa bộ điều nhiệt | True | 120000 | UNKNOWN | máy |
| a44c3260-0d2e-41a8-820a-c136bc5e145b | 76c09b08-3231-4abd-be79-c2da76e06495 | 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Lau cửa sổ | True | 120000 | UNKNOWN | giờ |
| a487e4be-cf0e-4644-87f3-d94ce8801dc7 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 31a46f93-b19d-46e0-89ec-de97705944e4 | Sửa bình chứa / phao báo đầy | True | 120000 | UNKNOWN | máy |
| a48b7fc9-a63c-4de1-b176-d899c57b8d92 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Đi dây trong máng cáp | True | 100000 | UNKNOWN | điểm |
| a4ce8ec6-145d-4e0a-a24a-8cd94431c20b | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 42c03e7a-0da1-446a-ae1e-db7783716016 | Lắp đặt / di dời máy | True | 120000 | UNKNOWN | máy |
| a54ee8d6-f832-4ad7-b171-cfa2905e4b9d | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 520cae18-9d24-4109-850f-1752f26f05ee | Kiểm tra rò nước tại chân vòi | True | 150000 | UNKNOWN | điểm |
| a574b5a9-6330-4cbc-b231-01bde90c15d4 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Sửa bộ hẹn giờ điện | True | 100000 | UNKNOWN | điểm |
| a6bdceae-33eb-4808-b1fc-2ffd653cec7b | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Sửa lò không nóng | True | 120000 | UNKNOWN | máy |
| a7109339-acfd-45d6-b3b5-04bbad722856 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 059da690-c6be-46a8-83d5-d96e250cbe4f | Nhổ cỏ và dọn bồn hoa | True | 150000 | UNKNOWN | lần |
| a732319c-5c9c-4642-a2d2-6b31b1b7a57e | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 470acb27-41b1-4d36-9ee3-84b9bbc857de | Sửa bảng điện hỏng | True | 100000 | UNKNOWN | điểm |
| a7ca7fa7-63ac-4df7-b494-17804f96518e | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | f37e014f-c25d-4bcf-a5de-af804d32bd40 | Sửa công tắc / cảm biến nhiệt | True | 120000 | UNKNOWN | máy |
| a7d4298f-9979-4a13-8ff0-65ad42b8fa24 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Sửa cửa / khóa liên động | True | 120000 | UNKNOWN | máy |
| a8173334-1456-4a0a-a24e-390a8d2c0f51 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a9f91e3c-16d5-484d-92bf-68c526ac9606 | Sửa dây nguồn / công tắc | True | 120000 | UNKNOWN | máy |
| a85a3f67-41e2-481c-9ea1-ec8433cca60e | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Lắp đặt / di dời máy lọc nước | True | 120000 | UNKNOWN | máy |
| a862b5bc-8de3-406c-874e-f294f0f6579e | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 72afafec-8d91-4ed9-b153-238d314ddfdf | Kiểm tra inverter báo lỗi | True | 100000 | UNKNOWN | điểm |
| a8b97798-dbcb-4472-ba53-050e06a105da | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 8e1a07e4-134d-4214-8841-ad2969a584fa | Sửa bơm nước không hoạt động | True | 180000 | UNKNOWN | máy |
| a907b14d-ab0a-4e22-b938-39ec408a3366 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2f246a0e-3617-4083-83da-2713460741cb | Lắp đèn pha LED | True | 100000 | UNKNOWN | điểm |
| a919b199-b77c-4c4f-a463-36e8d39216f0 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Sửa tủ lạnh kêu to | True | 180000 | UNKNOWN | máy |
| a94c8087-bf4d-4371-b66e-e76f5d6bd109 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Kiểm tra cổng không đóng / mở | True | 100000 | UNKNOWN | điểm |
| a9a04fc1-d402-4fd9-a550-2c0267471c1a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Sửa quạt không quay | True | 100000 | UNKNOWN | điểm |
| aa75530f-a4f2-4590-9c8e-0223f7aa6536 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 059da690-c6be-46a8-83d5-d96e250cbe4f | Cắt tỉa hàng rào cây | True | 150000 | UNKNOWN | lần |
| aafff347-72fc-4250-bdab-1aa570335c1d | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2f246a0e-3617-4083-83da-2713460741cb | Lắp đèn cảm biến ánh sáng | True | 100000 | UNKNOWN | điểm |
| ac26e771-1a48-4ecd-80db-61277b73845f | 2a367f64-e8b2-4b94-8227-f5058c842af8 | d9924692-19d1-4185-9e35-b381953c42a3 | Hút bể tự hoại qua đơn vị chuyên trách | True | 150000 | UNKNOWN | điểm |
| ac74ad84-1793-414d-a1de-292e63989d47 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Sửa máy không xả nước | True | 120000 | UNKNOWN | máy |
| ad329a75-5f4d-4a5d-b50b-99b0188c1820 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Kiểm tra tương thích tải / dây trung tính | True | 100000 | UNKNOWN | điểm |
| aec0b69b-88d3-45bc-b84e-b7ea17d3d3ab | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Thay dây cấp nguồn cố định | True | 100000 | UNKNOWN | điểm |
| afed313b-0e2e-45b5-af41-f852821e6573 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a9f91e3c-16d5-484d-92bf-68c526ac9606 | Thay cánh / lồng quạt | True | 120000 | UNKNOWN | máy |
| b02d6729-0ed6-40fd-a9b0-4719381c5bbe | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Sửa công tắc hành trình | True | 100000 | UNKNOWN | điểm |
| b099f902-bf95-452a-a44c-eb8f58d17fbc | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 199c79fa-7e5d-424f-bb45-f2fd9242024f | Kiểm tra bộ nguồn DC | True | 100000 | UNKNOWN | điểm |
| b0bfbff3-296f-4b16-b2d1-cccb9189182d | ef9682ad-e5dc-494e-a22f-45df72b68f9e | e6e9a725-4058-4af4-83b7-a35fc91af354 | Kiểm tra cây nghiêng / nguy cơ đổ | True | 150000 | UNKNOWN | lần |
| b1168177-1822-41b5-b484-c7dff0490c27 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Sửa bộ hẹn giờ | True | 120000 | UNKNOWN | máy |
| b1923127-b4bc-45b2-a975-2673eb4760be | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Thay lõi lọc định kỳ | True | 120000 | UNKNOWN | máy |
| b19b0bb7-4507-47a9-80a5-50f4d42d5138 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Kiểm tra máy lạnh báo mã lỗi | True | 180000 | UNKNOWN | máy |
| b1aff13c-4bc0-4e60-906f-dc4a859aea05 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | fbcd5b31-5530-43ba-b35b-a32d25479477 | Kiểm tra sâu bệnh | True | 150000 | UNKNOWN | lần |
| b1fb07d6-d6be-48d2-9fee-5e3c402fca73 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 199c79fa-7e5d-424f-bb45-f2fd9242024f | Thay bộ chuyển đổi điện áp | True | 100000 | UNKNOWN | điểm |
| b26d4038-fc06-4cb2-9ec3-3cf36c6665f4 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | d9924692-19d1-4185-9e35-b381953c42a3 | Thông tắc hố ga | True | 150000 | UNKNOWN | điểm |
| b2c5d0dc-9001-439b-86c1-07e9502e3685 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Thay ổ cắm thông minh | True | 100000 | UNKNOWN | điểm |
| b334fa16-a1b6-4747-a694-792ff707eee7 | 76c09b08-3231-4abd-be79-c2da76e06495 | 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Vệ sinh bàn làm việc | True | 120000 | UNKNOWN | giờ |
| b34f376a-e675-4b72-ab18-17c0cb7f952b | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 65f531cd-165d-4feb-b69f-922398fde6db | Thay gioăng / van nồi áp suất | True | 120000 | UNKNOWN | máy |
| b38e7a73-0256-479e-ab8d-417b17978102 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 32acffd8-6255-49b1-8035-eb34a5dff180 | Bón phân / cải tạo đất thảm cỏ | True | 150000 | UNKNOWN | lần |
| b559e3a1-85bd-4b71-83ae-7c7c933e8eb0 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Sửa bộ hẹn giờ tưới | True | 150000 | UNKNOWN | lần |
| b58273de-8f5f-4bbd-b1ff-28a6c565c29a | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 31a46f93-b19d-46e0-89ec-de97705944e4 | Sửa máy không lên nguồn | True | 120000 | UNKNOWN | máy |
| b5b9f17f-8040-4249-b1ca-38a5d71f87a5 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 4f2dd034-f575-49b6-a913-cea3a620b618 | Sửa vòi chậu rửa | True | 150000 | UNKNOWN | điểm |
| b6628836-9381-4a02-9c1a-40a39be9715c | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 31a46f93-b19d-46e0-89ec-de97705944e4 | Sửa máy không chạy quạt | True | 120000 | UNKNOWN | máy |
| b6b31b52-419b-432e-a9e4-56e90bc8acac | 76c09b08-3231-4abd-be79-c2da76e06495 | 07174301-9fd2-4a3e-b3da-2b43303663e6 | Vệ sinh bồn rửa và mặt đá | True | 120000 | UNKNOWN | giờ |
| b71ec9b3-8b2e-475b-9718-cb8aad4cc393 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 199c79fa-7e5d-424f-bb45-f2fd9242024f | Thay nguồn LED | True | 100000 | UNKNOWN | điểm |
| b7b43b45-9471-4593-9107-90fac27eea00 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Kiểm tra CB không đóng được | True | 100000 | UNKNOWN | điểm |
| b7b604cd-cf86-4ae6-94d0-5af9c1d42c1d | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 863b2a1d-05f2-4792-beaa-4073e6197141 | Sửa bếp không đánh lửa | True | 120000 | UNKNOWN | máy |
| b7d58e64-d073-46f8-9c42-4b743d3495d4 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ec503642-d273-4742-bf35-e8b3d509e7e5 | Kiểm tra cấp điện dự phòng | True | 100000 | UNKNOWN | điểm |
| b808d866-4bd1-4a34-9c4b-53f451fe65ca | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Luồn dây trong ống | True | 100000 | UNKNOWN | điểm |
| b839573e-cab7-4485-b0be-b6f155c669b4 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 72afafec-8d91-4ed9-b153-238d314ddfdf | Kiểm tra bảo vệ phía DC | True | 100000 | UNKNOWN | điểm |
| b8a3b67f-d181-45d8-bc72-8fed59cc96c4 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | e6e9a725-4058-4af4-83b7-a35fc91af354 | Khảo sát xử lý cây nguy hiểm bởi đội chuyên môn | True | 150000 | UNKNOWN | lần |
| b90930e9-f7c5-4d9e-ab79-13ab180c67ec | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 863b2a1d-05f2-4792-beaa-4073e6197141 | Kiểm tra và xử lý rò rỉ gas bởi kỹ thuật viên đủ điều kiện | True | 120000 | UNKNOWN | máy |
| b90b7315-ee0a-4e31-8746-068f53575390 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Sửa cảm biến va chạm / chống rơi | True | 120000 | UNKNOWN | máy |
| b961e3f3-093d-476f-adcc-6e75baaf188e | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Sửa quạt rung / kêu | True | 100000 | UNKNOWN | điểm |
| b9758450-dcf7-4749-9ac6-de15b13c65f1 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 34f7d2f7-e63f-4081-b968-2b8275cab527 | Kiểm tra tiếp địa sạc | True | 100000 | UNKNOWN | điểm |
| baaab7a2-cf7e-40b6-bd25-73d84d27b0bf | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Sửa máy lạnh không lên nguồn | True | 180000 | UNKNOWN | máy |
| bb7765b6-8005-44fa-a82b-f5680c95fc07 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 481e60aa-a20b-466e-8ae0-c581284e67ee | Khoanh vùng sự cố chập điện | True | 100000 | UNKNOWN | điểm |
| bc0bf2c3-4da1-48f1-a487-f7e2808d2789 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Kết nối ứng dụng | True | 100000 | UNKNOWN | điểm |
| bc8d23c4-d763-49d8-aa06-94d95f10be40 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Sửa tủ không lạnh | True | 180000 | UNKNOWN | máy |
| bd0a3bcc-c633-4924-a2cf-64ef4bb9294b | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | f37e014f-c25d-4bcf-a5de-af804d32bd40 | Sửa thiết bị không đun nóng | True | 120000 | UNKNOWN | máy |
| bd0b0b82-413c-4ca9-be98-5a9cd00e7c5f | ef9682ad-e5dc-494e-a22f-45df72b68f9e | fbcd5b31-5530-43ba-b35b-a32d25479477 | Tưới và chăm sóc định kỳ | True | 150000 | UNKNOWN | lần |
| bd189569-d868-4668-bbc8-5c79e43d9acc | 76c09b08-3231-4abd-be79-c2da76e06495 | 5ef7b978-d4dc-4287-b119-19926b473bac | Tổng vệ sinh phòng tắm | True | 120000 | UNKNOWN | giờ |
| bd958318-a6c6-464a-afde-2411bc1c7e18 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | cc357a32-647e-4598-9c0c-86c6d62f2427 | Kiểm tra mất điện phòng tắm | True | 100000 | UNKNOWN | điểm |
| bdb1c984-6618-4cac-bf66-58a6539f2302 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Sửa đèn tủ lạnh | True | 180000 | UNKNOWN | máy |
| bdb541b8-07b8-4184-aadf-b13ee4165d12 | 76c09b08-3231-4abd-be79-c2da76e06495 | 07174301-9fd2-4a3e-b3da-2b43303663e6 | Vệ sinh mặt bếp | True | 120000 | UNKNOWN | giờ |
| be17d0af-feaf-4097-b1a9-4ef1ba2130ab | 2a367f64-e8b2-4b94-8227-f5058c842af8 | f27226de-570a-4c1e-84b5-dc419fe9c32e | Thay đoạn ống nứt / vỡ | True | 150000 | UNKNOWN | điểm |
| be33d08f-2841-46a0-bb13-49437b49b2ea | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 65f531cd-165d-4feb-b69f-922398fde6db | Sửa nút bấm / bảng điều khiển | True | 120000 | UNKNOWN | máy |
| bf0ffc7a-1ea8-482a-9e67-7b393c3db8eb | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 47c02e77-5604-49ae-8ca7-a38f619acd0d | Sửa bơm kêu to | True | 150000 | UNKNOWN | điểm |
| bf19d10d-fc52-4b26-8116-20559b70b0e0 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 72afafec-8d91-4ed9-b153-238d314ddfdf | Kiểm tra tủ điện mặt trời | True | 100000 | UNKNOWN | điểm |
| bf214603-45cc-49b4-ab82-1e6e24431fe0 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 47c02e77-5604-49ae-8ca7-a38f619acd0d | Sửa bơm không lên nước | True | 150000 | UNKNOWN | điểm |
| bf67fae6-d9ab-4d48-ae09-6b7ae27c211c | 76c09b08-3231-4abd-be79-c2da76e06495 | cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Quét / hút bụi / lau sàn | True | 120000 | UNKNOWN | giờ |
| c03a6bd5-3c2e-4efb-837b-05e32c514a15 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 481e60aa-a20b-466e-8ae0-c581284e67ee | Kiểm tra nhánh điện | True | 100000 | UNKNOWN | điểm |
| c09dba0e-acf8-4caf-80fc-1206054e3320 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 32acffd8-6255-49b1-8035-eb34a5dff180 | Dặm cỏ bị trống | True | 150000 | UNKNOWN | lần |
| c0a035df-1c69-46c0-85a7-3268df1887e6 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ca1e389e-6302-4a19-a086-5c815a836473 | Lắp ổ cắm USB / USB-C | True | 100000 | UNKNOWN | điểm |
| c0a094cc-4d05-40c9-8c13-15e2266a5e49 | 76c09b08-3231-4abd-be79-c2da76e06495 | cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Vệ sinh các khu vực sinh hoạt | True | 120000 | UNKNOWN | giờ |
| c21817b2-56c0-48cd-9569-92d90abd3dfb | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 812864e5-2682-4d13-bbd4-5c22aba656cd | Sửa thiết bị không lên nguồn | True | 120000 | UNKNOWN | máy |
| c224ef3f-0511-41ec-b758-e001aeb1bc44 | 76c09b08-3231-4abd-be79-c2da76e06495 | 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Vệ sinh sofa da đúng chất liệu | True | 120000 | UNKNOWN | giờ |
| c227d4e7-3936-494b-94d1-bc806a36fa43 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | e6e9a725-4058-4af4-83b7-a35fc91af354 | Chăm sóc cây bóng mát | True | 150000 | UNKNOWN | lần |
| c24c2cf8-0c3f-41a4-b2d9-5cee08b8e78a | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 8e1a07e4-134d-4214-8841-ad2969a584fa | Sửa máy rò nước | True | 180000 | UNKNOWN | máy |
| c282b2af-277f-4cb9-93bb-bb4f92c388e5 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Sửa bếp không nhận nồi | True | 120000 | UNKNOWN | máy |
| c3316f8e-d92a-44df-a70b-edd2c8f96758 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | f27226de-570a-4c1e-84b5-dc419fe9c32e | Xử lý thoát nước chậm | True | 150000 | UNKNOWN | điểm |
| c403d74d-a5a9-425d-bffc-de24816bf746 | 76c09b08-3231-4abd-be79-c2da76e06495 | 07174301-9fd2-4a3e-b3da-2b43303663e6 | Làm sạch tường / gạch ốp bếp | True | 120000 | UNKNOWN | giờ |
| c42aff62-2f4a-4ded-98d8-b9e1070ed6da | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Sửa công tắc chập chờn | True | 100000 | UNKNOWN | điểm |
| c4be7cce-dea4-42f9-8d10-721500c5509b | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a9f91e3c-16d5-484d-92bf-68c526ac9606 | Thay tụ quạt | True | 120000 | UNKNOWN | máy |
| c52d697e-3463-493b-84f5-79caa8066590 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 667cd41a-d6ab-42fa-808c-08898ba947dc | Lắp đèn LED dây | True | 100000 | UNKNOWN | điểm |
| c5f7f547-d8a1-4758-becf-96ee14962f36 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Lắp đặt / di dời máy | True | 180000 | UNKNOWN | máy |
| c642c18a-34ee-4381-b7ac-786c8962dac1 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | f27226de-570a-4c1e-84b5-dc419fe9c32e | Sửa đường ống âm tường | True | 150000 | UNKNOWN | điểm |
| c6abaa9c-1921-4b3e-858f-3e734bb9db1b | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 812864e5-2682-4d13-bbd4-5c22aba656cd | Sửa động cơ | True | 120000 | UNKNOWN | máy |
| c6d4c547-e7bb-48a5-8794-56b4fb0ae832 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Vệ sinh quạt | True | 100000 | UNKNOWN | điểm |
| c7add428-6358-4dae-977f-6841eac9821a | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Sửa máy không làm nóng | True | 180000 | UNKNOWN | máy |
| c7c32ec6-ccbf-407c-84b7-cb1526c5a055 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Bảo trì đèn sự cố | True | 100000 | UNKNOWN | điểm |
| c837c2a3-5fe1-4514-9261-0fe3a8551407 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 1746c918-2fb7-41ac-a111-5c3e807616bf | Sửa máy sấy không quay | True | 180000 | UNKNOWN | máy |
| c85d6bc0-c45a-4763-8000-61976d4df7bb | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 34f7d2f7-e63f-4081-b968-2b8275cab527 | Bảo trì cấp điện bộ sạc | True | 100000 | UNKNOWN | điểm |
| c9379559-054a-4a89-9091-a188bf0f455e | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Sửa bảng điều khiển | True | 120000 | UNKNOWN | máy |
| c94710d8-0f06-4b2a-bffc-8c483bd25755 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Thay RCCB / RCBO hỏng | True | 100000 | UNKNOWN | điểm |
| ca2caed2-6dbb-4086-8f8c-3c2c8ecb9d91 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 53a59ef2-9ffe-4206-940f-bc364951b917 | Nghiệm thu sau sửa chữa | True | 100000 | UNKNOWN | điểm |
| cb1af911-52a9-4e98-b622-ede6d8eb4b1a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Sửa công tắc điều chỉnh độ sáng | True | 100000 | UNKNOWN | điểm |
| cb1f303c-cdef-46e4-b2a2-dde5ff28f2ba | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | cc357a32-647e-4598-9c0c-86c6d62f2427 | Kiểm tra mất điện ban công | True | 100000 | UNKNOWN | điểm |
| cb4006fb-2ecc-453f-863a-6d7843944923 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | e6e9a725-4058-4af4-83b7-a35fc91af354 | Trồng / thay cây bóng mát | True | 150000 | UNKNOWN | lần |
| cb79c923-d66f-4c9b-a8ff-d325498e4b07 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Lắp chuông không dây | True | 100000 | UNKNOWN | điểm |
| cba7ec6a-5994-499e-8360-e0acc2e36743 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Lắp công tắc điều chỉnh độ sáng | True | 100000 | UNKNOWN | điểm |
| cbf97e48-963f-489c-af4e-13642d24c9ec | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 481e60aa-a20b-466e-8ae0-c581284e67ee | Lắp đặt điện nhà mới | True | 100000 | UNKNOWN | điểm |
| cc337195-5343-404e-96b9-d12789b0e44a | 76c09b08-3231-4abd-be79-c2da76e06495 | 5ef7b978-d4dc-4287-b119-19926b473bac | Cọ rửa bồn cầu | True | 120000 | UNKNOWN | giờ |
| cd4b5119-6984-4cd0-85c1-1b22b5eab84f | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Sửa mối nối lỏng | True | 100000 | UNKNOWN | điểm |
| cd8039d7-cf74-4f8e-bbed-96deb6ea44b6 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 53a59ef2-9ffe-4206-940f-bc364951b917 | Khảo sát nâng cấp điện | True | 100000 | UNKNOWN | điểm |
| ce98a712-094e-44f4-b1a5-760b7f610d6d | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 32acffd8-6255-49b1-8035-eb34a5dff180 | Cắt cỏ mọc cao | True | 150000 | UNKNOWN | lần |
| cea4f870-b48c-4630-95cf-70e05e956f3c | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Kiểm tra bình nhảy thiết bị chống rò | True | 120000 | UNKNOWN | máy |
| ceac3d5f-6d9d-4a0b-af52-03c2e9fad516 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Sửa điều khiển bơm tự động | True | 100000 | UNKNOWN | điểm |
| ceec2081-0a50-4ca9-91fe-3822552c7f61 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | f27226de-570a-4c1e-84b5-dc419fe9c32e | Dò tìm vị trí rò nước | True | 150000 | UNKNOWN | điểm |
| cf2faea4-d895-439f-8963-825e2192de75 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Di dời công tắc | True | 100000 | UNKNOWN | điểm |
| d059b4a8-9028-464a-a675-8d91e0d2ab16 | 76c09b08-3231-4abd-be79-c2da76e06495 | 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Vệ sinh ghế nệm | True | 120000 | UNKNOWN | giờ |
| d08ac3e6-1c95-4ee7-ba99-f42912da3043 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Vệ sinh lồng giặt cửa ngang | True | 180000 | UNKNOWN | máy |
| d0aaa77b-02e2-4952-9bad-c48af1708c5c | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Kiểm tra RCCB / RCBO nhảy liên tục | True | 100000 | UNKNOWN | điểm |
| d0ddcbd3-5c6e-4a2b-a3bf-ea42821acf6c | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ca1e389e-6302-4a19-a086-5c815a836473 | Kiểm tra ổ cắm phát nóng hoặc có mùi khét | True | 100000 | UNKNOWN | điểm |
| d1039f21-88c9-4cb1-9787-9a8e24a556da | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Thay phao / van cấp | True | 150000 | UNKNOWN | điểm |
| d11cc0c3-c727-4ce4-bccc-9151f5e7fe1a | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 520cae18-9d24-4109-850f-1752f26f05ee | Thay vòi sen / dây sen / bát sen | True | 150000 | UNKNOWN | điểm |
| d13241ea-c31d-4900-996e-ac1b179bdf5a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Kiểm tra dòng rò | True | 100000 | UNKNOWN | điểm |
| d1794193-eabe-4a9f-a8e5-cb936ebb99b5 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 42c03e7a-0da1-446a-ae1e-db7783716016 | Sửa máy không hút / hút yếu | True | 120000 | UNKNOWN | máy |
| d1eddfb8-da4c-42d7-b37e-37452af4d8ef | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ca1e389e-6302-4a19-a086-5c815a836473 | Thay ổ cắm nổi | True | 100000 | UNKNOWN | điểm |
| d23ed354-e360-474d-970a-93b70d777703 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 53a59ef2-9ffe-4206-940f-bc364951b917 | Đo điện áp / dòng tải | True | 100000 | UNKNOWN | điểm |
| d30648d0-a1a8-4775-8557-9b70a130db83 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Lắp quạt trần | True | 100000 | UNKNOWN | điểm |
| d3088dd4-64ed-488b-b127-3a4e67e31756 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Sửa cửa / gioăng tủ | True | 180000 | UNKNOWN | máy |
| d3214c67-1a39-4392-bec6-3eacdf599a21 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 667cd41a-d6ab-42fa-808c-08898ba947dc | Lắp đèn hắt trần | True | 100000 | UNKNOWN | điểm |
| d3ad892a-e482-47e3-a74f-66c063aeb926 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 65f531cd-165d-4feb-b69f-922398fde6db | Thay dây nguồn | True | 120000 | UNKNOWN | máy |
| d3ba360a-9565-4d5d-8d24-0f51690f1cf3 | 76c09b08-3231-4abd-be79-c2da76e06495 | 5ef7b978-d4dc-4287-b119-19926b473bac | Tẩy cặn bám trên bề mặt phù hợp | True | 120000 | UNKNOWN | giờ |
| d3de58b4-91da-4238-8a6a-ea21fe893a39 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Lắp công tắc thông minh Zigbee | True | 100000 | UNKNOWN | điểm |
| d401b239-111f-4122-81b5-e3ec226aa0f4 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 | Sửa dây nguồn | True | 120000 | UNKNOWN | máy |
| d4175c80-d0db-4f06-83d4-930292057d45 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 059da690-c6be-46a8-83d5-d96e250cbe4f | Kiểm tra sâu bệnh | True | 150000 | UNKNOWN | lần |
| d4c6b65d-86f3-4c40-b68a-bfde82bfa519 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | cc357a32-647e-4598-9c0c-86c6d62f2427 | Kiểm tra mất điện sân vườn | True | 100000 | UNKNOWN | điểm |
| d4d49da5-26d1-4d18-9a85-0e7a8570f87b | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ca1e389e-6302-4a19-a086-5c815a836473 | Lắp ổ cắm chống nước | True | 100000 | UNKNOWN | điểm |
| d5e0e8a3-af63-440e-9526-d427b11bb2f3 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 520cae18-9d24-4109-850f-1752f26f05ee | Thay vòi rửa chén | True | 150000 | UNKNOWN | điểm |
| d6126d81-94a5-4cd5-8e61-bff82b69cb91 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 812864e5-2682-4d13-bbd4-5c22aba656cd | Vệ sinh và bảo dưỡng | True | 120000 | UNKNOWN | máy |
| d64b3bf4-6f02-43bc-b3f4-88f6bef09635 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 34f7d2f7-e63f-4081-b968-2b8275cab527 | Kiểm tra sạc báo lỗi | True | 100000 | UNKNOWN | điểm |
| d6636b39-a02e-4572-ba39-0d814babe50f | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Sửa thiết bị không lên nguồn | True | 120000 | UNKNOWN | máy |
| d75190b9-c79f-4ac6-9c96-d29d7a2f808d | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 53a59ef2-9ffe-4206-940f-bc364951b917 | Kiểm tra tình trạng cách điện | True | 100000 | UNKNOWN | điểm |
| d7a58400-d1df-42a9-87a7-9033827e25e4 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Lắp relay điều khiển | True | 100000 | UNKNOWN | điểm |
| d7e5f8d3-65c7-4809-8abb-967a35dc7322 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Sửa công tắc mất kết nối | True | 100000 | UNKNOWN | điểm |
| d7ec427a-26bc-4b1d-b2ff-c7a33264afeb | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56725529-2a0c-4bdf-a437-4f18d98b5939 | Cấu hình điều khiển thông minh | True | 100000 | UNKNOWN | điểm |
| d882f2b2-a52f-4c77-8426-d4b0ed2d25ae | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Sửa bộ cấp nguồn chuông | True | 100000 | UNKNOWN | điểm |
| d8cf18be-6d61-4625-b9f5-957269df3f5f | 76c09b08-3231-4abd-be79-c2da76e06495 | 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Vệ sinh ban công | True | 120000 | UNKNOWN | giờ |
| d98a5506-1cd3-451f-a163-af80055ccb3b | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 32acffd8-6255-49b1-8035-eb34a5dff180 | Cắt cỏ định kỳ | True | 150000 | UNKNOWN | lần |
| db11acf9-cd10-4e2f-acb0-2f8e76da17f2 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Sửa quạt quay chậm | True | 100000 | UNKNOWN | điểm |
| dc0091a4-0af0-429a-8add-90fca698425a | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Kiểm tra máy lạnh không lạnh hoặc lạnh yếu | True | 180000 | UNKNOWN | máy |
| dc2e46c8-f588-4fab-8f30-b4a31664971e | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 667cd41a-d6ab-42fa-808c-08898ba947dc | Thay driver đèn trang trí | True | 100000 | UNKNOWN | điểm |
| dcc074b3-3a7f-42e9-a13c-bf504cfc833d | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 1746c918-2fb7-41ac-a111-5c3e807616bf | Sửa máy sấy không lên nguồn | True | 180000 | UNKNOWN | máy |
| ddc3717d-8142-463f-b789-35d69213c20e | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 470acb27-41b1-4d36-9ee3-84b9bbc857de | Thay terminal / thanh đấu nối | True | 100000 | UNKNOWN | điểm |
| de2cbbc2-cb66-420b-9a86-43645dfaba53 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | cc357a32-647e-4598-9c0c-86c6d62f2427 | Kiểm tra quá tải khu vực | True | 100000 | UNKNOWN | điểm |
| dec74387-53c0-4de0-b7c1-e0ca187e6c88 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Sửa máy giặt không cấp nước | True | 180000 | UNKNOWN | máy |
| df16d7f5-daf5-4e45-b2f3-7897451b2809 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 8e1a07e4-134d-4214-8841-ad2969a584fa | Vệ sinh bình chứa / tấm làm mát | True | 180000 | UNKNOWN | máy |
| df4ce796-5b2c-4ee9-9bb1-1ed894086ee6 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Đi dây điện âm tường | True | 100000 | UNKNOWN | điểm |
| df56d013-ad44-489c-a09b-e18aac7b17a0 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Sửa robot báo lỗi | True | 120000 | UNKNOWN | máy |
| dfac09df-9437-43c4-90d2-a031eb238e51 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | fbcd5b31-5530-43ba-b35b-a32d25479477 | Cố định / chống đỡ cây | True | 150000 | UNKNOWN | lần |
| e00f50aa-9ec2-4dbb-bd42-180bd2dd3f29 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | f27226de-570a-4c1e-84b5-dc419fe9c32e | Sửa ống cấp nước rò rỉ | True | 150000 | UNKNOWN | điểm |
| e0106684-e385-4b61-bdc4-5768e82a7949 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Sửa bộ xả đá | True | 180000 | UNKNOWN | máy |
| e02de01e-6e9a-4d10-8dc4-a0626e195cde | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Kiểm tra CB nhảy liên tục | True | 100000 | UNKNOWN | điểm |
| e04c5c78-5579-4de8-b4f0-4f47f9c65a92 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 72afafec-8d91-4ed9-b153-238d314ddfdf | Kiểm tra dây / đầu nối | True | 100000 | UNKNOWN | điểm |
| e0dbff62-dafe-48b2-827c-cf4d38a3651a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Bảo trì phần điện cửa cuốn | True | 100000 | UNKNOWN | điểm |
| e14866f1-08b8-4cb0-8ea5-e6332f1422e2 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 32acffd8-6255-49b1-8035-eb34a5dff180 | Xử lý sâu bệnh thảm cỏ | True | 150000 | UNKNOWN | lần |
| e18f52cf-0a5f-42ef-9cac-852543cadd9a | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Sửa máy ra nước yếu | True | 120000 | UNKNOWN | máy |
| e1df905e-f0c4-4853-828d-92fbf473bfc2 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 72afafec-8d91-4ed9-b153-238d314ddfdf | Kiểm tra đóng cắt phía AC | True | 100000 | UNKNOWN | điểm |
| e1eca76e-3a7e-4adb-93ec-e93051a93737 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Sửa bảng điều khiển cảm ứng | True | 120000 | UNKNOWN | máy |
| e2439802-889c-4c78-a36f-958b2b97d2d8 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Sửa bảng điều khiển / bo mạch | True | 180000 | UNKNOWN | máy |
| e25233f4-d763-4e27-9d53-535c3dd4ae0c | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56725529-2a0c-4bdf-a437-4f18d98b5939 | Sửa cảm biến chuyển động | True | 100000 | UNKNOWN | điểm |
| e3dfe74b-78b9-40f8-8ef3-502f999df5ed | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 4f2dd034-f575-49b6-a913-cea3a620b618 | Thông tắc lavabo / chậu rửa | True | 150000 | UNKNOWN | điểm |
| e452ba6d-3287-4142-81ef-0a9e4dba308f | 76c09b08-3231-4abd-be79-c2da76e06495 | cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Dọn dẹp nhà định kỳ | True | 120000 | UNKNOWN | giờ |
| e4ad678f-b765-42be-9b36-557fc2297fee | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Kiểm tra motor cửa cuốn | True | 100000 | UNKNOWN | điểm |
| e4d43f4c-ac01-42e6-a35c-3ce03118d1ec | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 42c03e7a-0da1-446a-ae1e-db7783716016 | Vệ sinh dầu mỡ và đường hút | True | 120000 | UNKNOWN | máy |
| e60a5f50-10a0-482e-8f68-cb52e89b9555 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Sửa máy lạnh chảy nước | True | 180000 | UNKNOWN | máy |
| e61e99c4-ec47-48b7-8d5e-4a487af18990 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 470acb27-41b1-4d36-9ee3-84b9bbc857de | Lắp bảng điện | True | 100000 | UNKNOWN | điểm |
| e71c8a8a-7301-44ba-a7f2-69419f2222b2 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Sửa máy giặt rung lắc hoặc kêu to | True | 180000 | UNKNOWN | máy |
| e74be059-895b-4c35-a5c6-5c91c3683c4f | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Sửa lò không lên nguồn | True | 120000 | UNKNOWN | máy |
| e7a2ca7f-6b70-415b-b4f8-78f3b8c949cf | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 4f2dd034-f575-49b6-a913-cea3a620b618 | Trám kín mép chậu | True | 150000 | UNKNOWN | điểm |
| e80e5848-e2ec-4151-ac18-08a84dc6e4ed | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Sửa công tắc áp suất | True | 100000 | UNKNOWN | điểm |
| e8731d90-3919-4091-8815-45116393c75f | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Lắp hộp nối mới | True | 100000 | UNKNOWN | điểm |
| e93e8b8f-aec2-40a8-9692-39bf144e8a5d | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 8e1a07e4-134d-4214-8841-ad2969a584fa | Sửa bảng điều khiển | True | 180000 | UNKNOWN | máy |
| e973c25b-0936-47d4-b778-605c16bd5f73 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 47c02e77-5604-49ae-8ca7-a38f619acd0d | Sửa bơm chạy liên tục | True | 150000 | UNKNOWN | điểm |
| e976b1a4-749a-40f6-8d6f-b7d05118a5e2 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Sửa nút nhấn cửa cuốn | True | 100000 | UNKNOWN | điểm |
| e9881edd-fe0e-47b3-a541-9af3503911b9 | 76c09b08-3231-4abd-be79-c2da76e06495 | 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Giặt rèm cửa | True | 120000 | UNKNOWN | giờ |
| e995f4a2-4ec5-45a1-b2f3-e1ad9eb86d7a | ef9682ad-e5dc-494e-a22f-45df72b68f9e | cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Thay van / đầu phun tưới | True | 150000 | UNKNOWN | lần |
| e9caade5-0f99-4aa2-8c48-e288ecc39bfb | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Kiểm tra và xử lý rò rỉ môi chất lạnh | True | 180000 | UNKNOWN | máy |
| e9f9a799-89dd-4924-bf64-45c03bfb6849 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Sửa quạt đối lưu | True | 120000 | UNKNOWN | máy |
| ea36c98e-1a76-48db-9c5a-840437dc30d8 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 863b2a1d-05f2-4792-beaa-4073e6197141 | Sửa bếp lửa yếu hoặc không đều | True | 120000 | UNKNOWN | máy |
| ead7dbb0-6c6c-41c0-91fa-e2e0ca821e9e | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Vệ sinh khử cặn và bảo dưỡng | True | 180000 | UNKNOWN | máy |
| eade3f4a-ff6f-49a7-97be-8375cd337685 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | f27226de-570a-4c1e-84b5-dc419fe9c32e | Lắp đặt đường ống nước mới | True | 150000 | UNKNOWN | điểm |
| eb593767-9275-46aa-9fec-f078d75146a1 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Sửa tủ rò nước | True | 180000 | UNKNOWN | máy |
| eb69000c-319c-4a70-a816-716aba9bdac5 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | f27226de-570a-4c1e-84b5-dc419fe9c32e | Xử lý mùi hôi đường thoát | True | 150000 | UNKNOWN | điểm |
| eb7d24c5-1dcd-4d75-a2fb-7cdda995f283 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 059da690-c6be-46a8-83d5-d96e250cbe4f | Bón phân và chăm sóc | True | 150000 | UNKNOWN | lần |
| ebd934de-567f-4afe-91c8-74ec08ad10be | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Lắp đặt bếp âm | True | 120000 | UNKNOWN | máy |
| ebdf07f7-0125-406f-98e9-e46676508543 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Sửa chổi / bánh xe | True | 120000 | UNKNOWN | máy |
| ec131f57-26fa-40dc-bbe8-191fb60710ee | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Sửa công tắc hai chiều / cầu thang | True | 100000 | UNKNOWN | điểm |
| ec3baa05-0022-4ee2-a0c5-aff4b4bfc95c | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Vệ sinh máy lạnh treo tường | True | 180000 | UNKNOWN | máy |
| ec54b308-ad22-4fac-aaf1-3b911f6174f5 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Kiểm tra nút TEST | True | 100000 | UNKNOWN | điểm |
| ec6bf364-e610-4867-bbc3-376329a25f6a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Lắp hộp kỹ thuật | True | 100000 | UNKNOWN | điểm |
| eccedb1e-5c58-49e2-be69-db457d2d45a6 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Sửa máy giặt không xả nước | True | 180000 | UNKNOWN | máy |
| ed2f1d4d-7e69-4591-82ee-46f7ce41e65a | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2f246a0e-3617-4083-83da-2713460741cb | Sửa đèn ngoài trời không sáng | True | 100000 | UNKNOWN | điểm |
| edb5e8ce-b7fc-49af-a1fe-369ee4032559 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Sửa bảng điều khiển | True | 120000 | UNKNOWN | máy |
| ede5a69b-06a4-4837-8971-3ce8453d5286 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Lắp quạt hút gắn tường / trần | True | 100000 | UNKNOWN | điểm |
| eed47ab5-d557-4a82-a539-0dc73287ecae | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 1746c918-2fb7-41ac-a111-5c3e807616bf | Vệ sinh lọc xơ vải / đường thoát khí | True | 180000 | UNKNOWN | máy |
| ef5d7829-a0db-491e-aff5-0dbf47fb0186 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 93797cd8-e539-456e-a38f-f76316e84107 | Kiểm tra sai lệch đo đếm sơ bộ | True | 100000 | UNKNOWN | điểm |
| ef6468e6-5b5d-4ed8-a7d5-eef4eefac7c8 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | ca1e389e-6302-4a19-a086-5c815a836473 | Thay ổ cắm âm tường | True | 100000 | UNKNOWN | điểm |
| f0191689-b717-45e0-9f22-79a81711afe2 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Sửa máy rò nước | True | 180000 | UNKNOWN | máy |
| f15560ed-ee2d-4bce-953c-ac07333636e3 | 76c09b08-3231-4abd-be79-c2da76e06495 | cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Vệ sinh nhà sau xây dựng | True | 120000 | UNKNOWN | giờ |
| f1b3f2bb-13f9-4d3c-b827-68e77511d2bf | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 65f531cd-165d-4feb-b69f-922398fde6db | Sửa nồi nấu cơm sống / khê | True | 120000 | UNKNOWN | máy |
| f24f02c8-4aee-40d6-a423-dbc802e1847c | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Sửa bếp không lên nguồn | True | 120000 | UNKNOWN | máy |
| f27e61e6-c1d2-4fd7-969b-4aab457dd22a | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 47c02e77-5604-49ae-8ca7-a38f619acd0d | Sửa rơ le áp suất / bộ điều khiển | True | 150000 | UNKNOWN | điểm |
| f2be9d66-c2ff-418c-bad8-cf36d5613fda | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 34f7d2f7-e63f-4081-b968-2b8275cab527 | Kiểm tra sạc không cấp điện | True | 100000 | UNKNOWN | điểm |
| f2e2cbc1-d024-43fc-a6be-244f96c9a089 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Sửa chuông không kêu | True | 100000 | UNKNOWN | điểm |
| f30e6e86-28f6-4b91-be80-65c575b47cef | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Kiểm tra tiếp điểm phát nóng | True | 100000 | UNKNOWN | điểm |
| f32b429b-d191-48d9-bdbd-64e14a5462bf | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Sửa dây curoa / bộ truyền động | True | 180000 | UNKNOWN | máy |
| f33d1900-297f-4a58-9d0b-6d6b2c4087de | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 863b2a1d-05f2-4792-beaa-4073e6197141 | Bảo dưỡng bếp gas | True | 120000 | UNKNOWN | máy |
| f3555302-43c5-4b95-94a2-e2f3f08287af | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b45c19d2-93d2-43ac-8330-87d223d941b4 | Thay driver / nguồn LED | True | 100000 | UNKNOWN | điểm |
| f3b22584-5fd9-46ea-a066-80fe44becc7a | 76c09b08-3231-4abd-be79-c2da76e06495 | 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Vệ sinh văn phòng theo giờ | True | 120000 | UNKNOWN | giờ |
| f3bc6c21-12ab-4749-bb06-83b0bdd59635 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 31a46f93-b19d-46e0-89ec-de97705944e4 | Sửa cảm biến bụi / độ ẩm | True | 120000 | UNKNOWN | máy |
| f3cc7b75-da0d-48a0-a3a6-9fce8eba9b65 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Sửa mạch công suất | True | 120000 | UNKNOWN | máy |
| f3cd8b92-c315-464c-a025-8099fe9b1b9e | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 2f246a0e-3617-4083-83da-2713460741cb | Lắp đèn cảm biến chuyển động | True | 100000 | UNKNOWN | điểm |
| f454ceed-7d2e-4350-adf6-11d58ec7934f | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Kiểm tra hệ thống tiếp địa | True | 100000 | UNKNOWN | điểm |
| f4e03a3d-1d45-4af1-a193-9be79fe34857 | 76c09b08-3231-4abd-be79-c2da76e06495 | 07174301-9fd2-4a3e-b3da-2b43303663e6 | Tổng vệ sinh bếp sau sử dụng | True | 120000 | UNKNOWN | giờ |
| f52677e7-dd62-420d-9715-d08a550e9630 | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 8e1a07e4-134d-4214-8841-ad2969a584fa | Thay tấm làm mát | True | 180000 | UNKNOWN | máy |
| f561dd5a-a7c2-43eb-80d0-9281cc3409bf | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | f37e014f-c25d-4bcf-a5de-af804d32bd40 | Vệ sinh và bảo dưỡng | True | 120000 | UNKNOWN | máy |
| f584643a-0fa1-4342-8d42-ec3eb97e5077 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 4f2dd034-f575-49b6-a913-cea3a620b618 | Xử lý mùi hôi đường thoát | True | 150000 | UNKNOWN | điểm |
| f6120d5a-528d-42bf-bb37-c4bef4e4bf31 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Kiểm tra quá tải ổ cắm | True | 100000 | UNKNOWN | điểm |
| f61e029b-8e53-4a8d-a619-92ab58ffaf0c | ef9682ad-e5dc-494e-a22f-45df72b68f9e | 059da690-c6be-46a8-83d5-d96e250cbe4f | Trồng rau / cây gia vị | True | 150000 | UNKNOWN | lần |
| f7b57752-3a6a-4e30-838e-fa67984fff45 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 863b2a1d-05f2-4792-beaa-4073e6197141 | Vệ sinh đầu đốt / kiềng bếp | True | 120000 | UNKNOWN | máy |
| f800e940-7eb6-4d83-b0ba-61f0089d843b | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Kiểm tra liên kết đẳng thế | True | 100000 | UNKNOWN | điểm |
| f8017e3d-6473-4fb7-b8cd-94fdae7fbfbc | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Kiểm tra máy giặt báo mã lỗi | True | 180000 | UNKNOWN | máy |
| f802e2ea-f3b9-493c-9d7c-d1f5289e9c83 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 481e60aa-a20b-466e-8ae0-c581284e67ee | Kiểm tra quá tải | True | 100000 | UNKNOWN | điểm |
| f82dc8ee-47da-46e0-8701-8747939a2091 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Thay nút nhấn | True | 100000 | UNKNOWN | điểm |
| f8915252-8c92-4746-b23f-998a10433dd3 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | d9924692-19d1-4185-9e35-b381953c42a3 | Nạo vét hố ga | True | 150000 | UNKNOWN | điểm |
| f89a21ac-02ea-4d43-97b7-3182830a28b7 | 76c09b08-3231-4abd-be79-c2da76e06495 | 5ef7b978-d4dc-4287-b119-19926b473bac | Vệ sinh lavabo và vòi nước | True | 120000 | UNKNOWN | giờ |
| f8da8c0e-41bd-40da-82ab-c3b740bf9750 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a9f91e3c-16d5-484d-92bf-68c526ac9606 | Sửa quạt kêu to / rung | True | 120000 | UNKNOWN | máy |
| f91a6e66-4859-4f24-a572-6551e430e25c | 76c09b08-3231-4abd-be79-c2da76e06495 | 5ef7b978-d4dc-4287-b119-19926b473bac | Lau sàn và vách tắm | True | 120000 | UNKNOWN | giờ |
| f98f3686-880f-4a34-a435-1fe3e64f11b5 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | d9924692-19d1-4185-9e35-b381953c42a3 | Sửa đoạn ống thoát ngoài nhà | True | 150000 | UNKNOWN | điểm |
| f9ebd71d-a320-4e18-bba0-18b2b5474a53 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Sửa đường cấp nước vòi sen | True | 150000 | UNKNOWN | điểm |
| faa4ec87-3f9a-4d1e-8806-8ef588efd816 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 863b2a1d-05f2-4792-beaa-4073e6197141 | Thay núm vặn | True | 120000 | UNKNOWN | máy |
| fae3ff66-6777-4df9-a44b-73ba26999c25 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Sửa relay không đóng / ngắt | True | 100000 | UNKNOWN | điểm |
| fb71ae4f-db5f-4364-8365-0b5f6c5a80d2 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Bổ sung đường dây cấp điện | True | 100000 | UNKNOWN | điểm |
| fca64789-2dd3-433f-a8bc-a53784cabf0b | 8ba77998-c7aa-4b53-875f-b14b8fba78f7 | 3d946ff9-d116-4d07-9f38-c175669f74ed | Sửa máy lạnh đóng tuyết | True | 180000 | UNKNOWN | máy |
| fd553dfa-0afc-4126-8a79-71a823eff038 | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 34f7d2f7-e63f-4081-b968-2b8275cab527 | Khảo sát vị trí lắp sạc | True | 100000 | UNKNOWN | điểm |
| fd737f92-d459-47e5-b680-19317c06e0d2 | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | 65f531cd-165d-4feb-b69f-922398fde6db | Sửa nồi không nóng | True | 120000 | UNKNOWN | máy |
| fe3d85ed-c1f1-4355-849f-fa4e114d331f | 0666ad90-ac9d-4d34-b04a-8925e7d1605d | a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 | Vệ sinh mặt đế / bảo dưỡng | True | 120000 | UNKNOWN | máy |
| fed55f47-c5e3-4afc-a36b-05911f4a8a6c | 76c09b08-3231-4abd-be79-c2da76e06495 | 5ef7b978-d4dc-4287-b119-19926b473bac | Làm sạch kính phòng tắm | True | 120000 | UNKNOWN | giờ |
| ff34b9ec-ea7b-4ae9-abb3-87cfff05f2c3 | ef9682ad-e5dc-494e-a22f-45df72b68f9e | cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Dọn vệ sinh sân vườn | True | 150000 | UNKNOWN | lần |
| ffc8c9d2-30f6-4201-9536-a86a685eae76 | 2a367f64-e8b2-4b94-8227-f5058c842af8 | 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Thông tắc bồn cầu | True | 150000 | UNKNOWN | điểm |
| ffcb3883-aec7-4520-85da-79ae6136d127 | 76c09b08-3231-4abd-be79-c2da76e06495 | cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Sắp xếp đồ dùng theo yêu cầu | True | 120000 | UNKNOWN | giờ |
| ffe23ef5-8e7c-43d5-9133-12d673c1455e | 4d397d29-ec22-4eae-88ea-8e411e04bdb3 | 199c79fa-7e5d-424f-bb45-f2fd9242024f | Kiểm tra nguồn phát nóng | True | 100000 | UNKNOWN | điểm |

## Training assessment — PROPOSED

DB name/ID giữ nguyên. English Name là gợi ý mô tả từ English identity prompt hiện có, không phải cột English DB. YOLO class đề xuất dùng slug ASCII để trace, không là class đang trained.59ứng viên vật lý/hệ thống có điều kiện;7nhóm không gian;4nonvisual. Không đối tượng nào được xác nhận đủ data để train. Chưa phê duyệt việc gộp target chứa nhiều loại thiết bị thành một class.

| Object ID | Object Name | English Name đề xuất | YOLO Class đề xuất | Có thể train? | Lý do | Dataset keywords |
|---|---|---|---|---|---|---|
| 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Máy nước uống nóng lạnh | water dispenser cooler with hot and cold taps | may_nuoc_uong_nong_lanh | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | water dispenser cooler with hot and cold taps object detection bounding box dataset |
| 059da690-c6be-46a8-83d5-d96e250cbe4f | Hàng rào cây / Bồn hoa / Vườn rau | garden green hedge fence, flower bed, or backyard vegetable patch | hang_rao_cay_bon_hoa_vuon_rau | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | garden green hedge fence, flower bed, or backyard vegetable patch object detection bounding box dataset |
| 07174301-9fd2-4a3e-b3da-2b43303663e6 | Khu vực bếp / Thiết bị bếp bên ngoài | a kitchen interior with countertops and cupboards | UNKNOWN | Cần scene/region hoặc tách vật thể | Không gian nhiều vật thể, box chưa được định nghĩa | a kitchen interior with countertops and cupboards object detection bounding box dataset |
| 1746c918-2fb7-41ac-a111-5c3e807616bf | Máy sấy quần áo | clothes tumble dryer laundry machine | may_say_quan_ao | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | clothes tumble dryer laundry machine object detection bounding box dataset |
| 199c79fa-7e5d-424f-bb45-f2fd9242024f | Nguồn điện / Adapter / Bộ nguồn | power adapter brick, DC switching power supply, or transformer | nguon_dien_adapter_bo_nguon | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | power adapter brick, DC switching power supply, or transformer object detection bounding box dataset |
| 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Công tắc thông minh / Relay | smart touch light switch panel or wifi electrical relay module | cong_tac_thong_minh_relay | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | smart touch light switch panel or wifi electrical relay module object detection bounding box dataset |
| 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Ổ cắm thông minh / Hẹn giờ | smart wifi plug socket or timer plug outlet | o_cam_thong_minh_hen_gio | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | smart wifi plug socket or timer plug outlet object detection bounding box dataset |
| 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Sofa / Nệm / Thảm / Rèm | fabric sofa couch, mattress, floor carpet, or window curtain | UNKNOWN | Cần scene/region hoặc tách vật thể | Không gian nhiều vật thể, box chưa được định nghĩa | fabric sofa couch, mattress, floor carpet, or window curtain object detection bounding box dataset |
| 2f246a0e-3617-4083-83da-2713460741cb | Đèn ngoài trời / Sân vườn | outdoor garden landscape lighting or exterior wall sconce lamp | den_ngoai_troi_san_vuon | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | outdoor garden landscape lighting or exterior wall sconce lamp object detection bounding box dataset |
| 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Điện cửa cuốn / Cổng tự động | roller shutter motor box, automatic gate opener control board, or remote receiver | dien_cua_cuon_cong_tu_dong | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | roller shutter motor box, automatic gate opener control board, or remote receiver object detection bounding box dataset |
| 31a46f93-b19d-46e0-89ec-de97705944e4 | Máy lọc không khí / Máy hút ẩm | home air purifier or dehumidifier appliance | may_loc_khong_khi_may_hut_am | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | home air purifier or dehumidifier appliance object detection bounding box dataset |
| 32acffd8-6255-49b1-8035-eb34a5dff180 | Thảm cỏ / Bãi cỏ | a green grass lawn in a garden | tham_co_bai_co | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | a green grass lawn in a garden object detection bounding box dataset |
| 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Văn phòng / Cửa hàng | an office interior with desks and chairs | UNKNOWN | Cần scene/region hoặc tách vật thể | Không gian nhiều vật thể, box chưa được định nghĩa | an office interior with desks and chairs object detection bounding box dataset |
| 34f7d2f7-e63f-4081-b968-2b8275cab527 | Bộ sạc xe điện / Ổ cắm sạc | electric vehicle EV wall charger station or e-bike charging outlet | bo_sac_xe_dien_o_cam_sac | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | electric vehicle EV wall charger station or e-bike charging outlet object detection bounding box dataset |
| 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Dây điện / Cáp điện | electrical wiring cables with copper conductors and plastic insulation | day_dien_cap_dien | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | electrical wiring cables with copper conductors and plastic insulation object detection bounding box dataset |
| 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Phễu thoát sàn / Khu vực phòng tắm | a bathroom floor drain with a metal grate | pheu_thoat_san_khu_vuc_phong_tam | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | a bathroom floor drain with a metal grate object detection bounding box dataset |
| 3d946ff9-d116-4d07-9f38-c175669f74ed | Máy lạnh / Điều hòa | a wall-mounted split air conditioning unit with horizontal air vents | may_lanh_dieu_hoa | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | a wall-mounted split air conditioning unit with horizontal air vents object detection bounding box dataset |
| 42c03e7a-0da1-446a-ae1e-db7783716016 | Máy hút mùi | kitchen cooker hood range hood exhaust | may_hut_mui | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | kitchen cooker hood range hood exhaust object detection bounding box dataset |
| 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Máy rửa chén / Máy rửa bát | home kitchen dishwasher machine | may_rua_chen_may_rua_bat | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | home kitchen dishwasher machine object detection bounding box dataset |
| 470acb27-41b1-4d36-9ee3-84b9bbc857de | Tủ điện / Bảng điện | home electrical distribution board panel box with multiple breakers | tu_dien_bang_dien | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | home electrical distribution board panel box with multiple breakers object detection bounding box dataset |
| 47c02e77-5604-49ae-8ca7-a38f619acd0d | Bồn nước / Máy bơm / Phao nước | electric water booster pump motor | bon_nuoc_may_bom_phao_nuoc | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | electric water booster pump motor object detection bounding box dataset |
| 481e60aa-a20b-466e-8ae0-c581284e67ee | Hệ thống điện toàn nhà | building electrical wiring infrastructure | UNKNOWN | Không phù hợp detection một vật thể | Tác vụ/hệ thống, cần khách mô tả hoặc thợ kiểm tra | building electrical wiring infrastructure object detection bounding box dataset |
| 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Aptomat / CB / MCB | circuit breaker switch, MCB or electrical fuse switch | aptomat_cb_mcb | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | circuit breaker switch, MCB or electrical fuse switch object detection bounding box dataset |
| 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Quạt trần / Quạt treo tường | ceiling fan or wall-mounted electric fan | quat_tran_quat_treo_tuong | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | ceiling fan or wall-mounted electric fan object detection bounding box dataset |
| 4f2dd034-f575-49b6-a913-cea3a620b618 | Lavabo / Chậu rửa / Bồn rửa | bathroom lavabo sink basin or kitchen wash sink | lavabo_chau_rua_bon_rua | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | bathroom lavabo sink basin or kitchen wash sink object detection bounding box dataset |
| 520cae18-9d24-4109-850f-1752f26f05ee | Vòi nước / Vòi sen | a metal water faucet with a handle and spout | voi_nuoc_voi_sen | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | a metal water faucet with a handle and spout object detection bounding box dataset |
| 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Tủ lạnh / Tủ lạnh side-by-side | kitchen refrigerator fridge freezer appliance | tu_lanh_tu_lanh_side_by_side | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | kitchen refrigerator fridge freezer appliance object detection bounding box dataset |
| 53a59ef2-9ffe-4206-940f-bc364951b917 | Kiểm tra / Khảo sát sự cố điện | electrical troubleshooting with multimeter test probes | UNKNOWN | Không phù hợp detection một vật thể | Tác vụ/hệ thống, cần khách mô tả hoặc thợ kiểm tra | electrical troubleshooting with multimeter test probes object detection bounding box dataset |
| 56725529-2a0c-4bdf-a437-4f18d98b5939 | Cảm biến / Thiết bị tự động | motion sensor detector or automated light sensor | cam_bien_thiet_bi_tu_dong | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | motion sensor detector or automated light sensor object detection bounding box dataset |
| 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Hộp nối điện / Hộp kỹ thuật | an electrical junction box with wire connectors and conduit openings | hop_noi_dien_hop_ky_thuat | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | an electrical junction box with wire connectors and conduit openings object detection bounding box dataset |
| 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Tủ đông / Tủ mát | commercial chest deep freezer or beverage cooler showcase | tu_dong_tu_mat | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | commercial chest deep freezer or beverage cooler showcase object detection bounding box dataset |
| 5ef7b978-d4dc-4287-b119-19926b473bac | Nhà vệ sinh / Phòng tắm | a bathroom interior with tiled walls and sanitary fixtures | UNKNOWN | Cần scene/region hoặc tách vật thể | Không gian nhiều vật thể, box chưa được định nghĩa | a bathroom interior with tiled walls and sanitary fixtures object detection bounding box dataset |
| 65f531cd-165d-4feb-b69f-922398fde6db | Nồi cơm điện / Nồi áp suất điện | electric rice cooker appliance | noi_com_dien_noi_ap_suat_dien | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | electric rice cooker appliance object detection bounding box dataset |
| 667cd41a-d6ab-42fa-808c-08898ba947dc | Đèn trang trí / Đèn chùm | decorative ceiling chandelier, crystal light, or hanging pendant lamp | den_trang_tri_den_chum | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | decorative ceiling chandelier, crystal light, or hanging pendant lamp object detection bounding box dataset |
| 72afafec-8d91-4ed9-b153-238d314ddfdf | Điện mặt trời / Inverter | solar power inverter box or rooftop solar panel array | dien_mat_troi_inverter | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | solar power inverter box or rooftop solar panel array object detection bounding box dataset |
| 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Bồn cầu / Két nước | a ceramic toilet bowl with a seat and flush cistern | bon_cau_ket_nuoc | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | a ceramic toilet bowl with a seat and flush cistern object detection bounding box dataset |
| 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Bếp từ / Bếp hồng ngoại | induction cooker electric stove cooktop | bep_tu_bep_hong_ngoai | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | induction cooker electric stove cooktop object detection bounding box dataset |
| 812864e5-2682-4d13-bbd4-5c22aba656cd | Máy xay / Máy ép / Máy đánh trứng | food blender, fruit juicer, or stand mixer | may_xay_may_ep_may_danh_trung | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | food blender, fruit juicer, or stand mixer object detection bounding box dataset |
| 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Máy lọc nước RO / Nano | RO water purifier filtration system | may_loc_nuoc_ro_nano | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | RO water purifier filtration system object detection bounding box dataset |
| 863b2a1d-05f2-4792-beaa-4073e6197141 | Bếp gas / Bếp gas âm | kitchen gas stove burner cooktop | bep_gas_bep_gas_am | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | kitchen gas stove burner cooktop object detection bounding box dataset |
| 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Bình nóng lạnh điện | bathroom electric water heater storage tank cylinder | binh_nong_lanh_dien | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | bathroom electric water heater storage tank cylinder object detection bounding box dataset |
| 8e1a07e4-134d-4214-8841-ad2969a584fa | Máy làm mát / Quạt điều hòa | indoor portable vertical evaporative air cooler tower with water tank and caster wheels | may_lam_mat_quat_dieu_hoa | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | indoor portable vertical evaporative air cooler tower with water tank and caster wheels object detection bounding box dataset |
| 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Đèn sự cố / Đèn thoát hiểm | emergency exit sign light or backup emergency illumination lamp | den_su_co_den_thoat_hiem | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | emergency exit sign light or backup emergency illumination lamp object detection bounding box dataset |
| 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Cửa kính / Cửa sổ / Ban công | glass window panes in a frame | UNKNOWN | Cần scene/region hoặc tách vật thể | Không gian nhiều vật thể, box chưa được định nghĩa | glass window panes in a frame object detection bounding box dataset |
| 93797cd8-e539-456e-a38f-f76316e84107 | Thiết bị đo điện / Công tơ điện | electric utility power meter kWh dial meter | thiet_bi_do_dien_cong_to_dien | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | electric utility power meter kWh dial meter object detection bounding box dataset |
| 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Thiết bị chống rò / Chống giật | RCD residual current device or earth leakage circuit breaker (ELCB) | thiet_bi_chong_ro_chong_giat | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | RCD residual current device or earth leakage circuit breaker (ELCB) object detection bounding box dataset |
| 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Quạt thông gió / Quạt hút | bathroom exhaust ventilation fan or kitchen wall exhaust fan | quat_thong_gio_quat_hut | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | bathroom exhaust ventilation fan or kitchen wall exhaust fan object detection bounding box dataset |
| 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Nguồn cấp cho thiết bị cố định | electrical power connection for fixed heavy home appliance | UNKNOWN | Không phù hợp detection một vật thể | Tác vụ/hệ thống, cần khách mô tả hoặc thợ kiểm tra | electrical power connection for fixed heavy home appliance object detection bounding box dataset |
| a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 | Bàn ủi / Bàn là hơi nước | clothes steam iron appliance | ban_ui_ban_la_hoi_nuoc | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | clothes steam iron appliance object detection bounding box dataset |
| a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Lò nướng / Nồi chiên không dầu | kitchen electric oven or air fryer | lo_nuong_noi_chien_khong_dau | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | kitchen electric oven or air fryer object detection bounding box dataset |
| a9f91e3c-16d5-484d-92bf-68c526ac9606 | Quạt điện / Quạt đứng / Quạt bàn | home standing electric pedestal fan or table fan | quat_dien_quat_dung_quat_ban | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | home standing electric pedestal fan or table fan object detection bounding box dataset |
| aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Tiếp địa / Chống sét | electrical earthing ground wire or lightning rod arrester | tiep_dia_chong_set | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | electrical earthing ground wire or lightning rod arrester object detection bounding box dataset |
| ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Máy hút bụi / Robot hút bụi | robot vacuum cleaner or handheld vacuum cleaner | may_hut_bui_robot_hut_bui | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | robot vacuum cleaner or handheld vacuum cleaner object detection bounding box dataset |
| b45c19d2-93d2-43ac-8330-87d223d941b4 | Bóng đèn / Đèn LED | ceiling light bulb, LED tube light, or downlight lamp | bong_den_den_led | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | ceiling light bulb, LED tube light, or downlight lamp object detection bounding box dataset |
| b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Chuông cửa / Nút nhấn | door chime bell button or wireless doorbell receiver | chuong_cua_nut_nhan | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | door chime bell button or wireless doorbell receiver object detection bounding box dataset |
| bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Máy bơm nước – Phần điện | water pump electrical capacitor, pressure switch, or motor power connection | may_bom_nuoc_phan_dien | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | water pump electrical capacitor, pressure switch, or motor power connection object detection bounding box dataset |
| c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Lò vi sóng | countertop microwave oven appliance | lo_vi_song | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | countertop microwave oven appliance object detection bounding box dataset |
| ca1e389e-6302-4a19-a086-5c815a836473 | Ổ cắm điện | an electrical wall outlet with two or three plug holes | o_cam_dien | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | an electrical wall outlet with two or three plug holes object detection bounding box dataset |
| cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Hệ thống tưới / Sân vườn tổng thể | automated garden irrigation drip system or overall garden landscape | he_thong_tuoi_san_vuon_tong_the | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | automated garden irrigation drip system or overall garden landscape object detection bounding box dataset |
| cc357a32-647e-4598-9c0c-86c6d62f2427 | Hệ thống điện phòng | indoor room electrical wiring layout on wall | UNKNOWN | Không phù hợp detection một vật thể | Tác vụ/hệ thống, cần khách mô tả hoặc thợ kiểm tra | indoor room electrical wiring layout on wall object detection bounding box dataset |
| cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Nhà ở / Căn hộ | an apartment living room with a sofa and furniture | UNKNOWN | Cần scene/region hoặc tách vật thể | Không gian nhiều vật thể, box chưa được định nghĩa | an apartment living room with a sofa and furniture object detection bounding box dataset |
| d9924692-19d1-4185-9e35-b381953c42a3 | Bể tự hoại / Hố ga / Cống thoát | outdoor sewer drain manhole cover, grease trap, or septic tank opening | be_tu_hoai_ho_ga_cong_thoat | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | outdoor sewer drain manhole cover, grease trap, or septic tank opening object detection bounding box dataset |
| e6e9a725-4058-4af4-83b7-a35fc91af354 | Cây bóng mát / Cây lớn | a large shade tree with a trunk and leafy branches | cay_bong_mat_cay_lon | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | a large shade tree with a trunk and leafy branches object detection bounding box dataset |
| eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Máy giặt / Máy giặt sấy | front-loading or top-loading washing machine drum | may_giat_may_giat_say | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | front-loading or top-loading washing machine drum object detection bounding box dataset |
| ec503642-d273-4742-bf35-e8b3d509e7e5 | Ổn áp / UPS / Bộ lưu điện | automatic voltage stabilizer regulator or UPS backup battery unit | on_ap_ups_bo_luu_dien | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | automatic voltage stabilizer regulator or UPS backup battery unit object detection bounding box dataset |
| ee850727-ccde-4173-8b16-41e7be8065ca | Sàn nhà / Tường / Trần / Nội thất | a close view of a wall surface and ceiling | UNKNOWN | Cần scene/region hoặc tách vật thể | Không gian nhiều vật thể, box chưa được định nghĩa | a close view of a wall surface and ceiling object detection bounding box dataset |
| f27226de-570a-4c1e-84b5-dc419fe9c32e | Đường ống cấp / thoát nước | water supply pipes with elbow fittings and shutoff valves | duong_ong_cap_thoat_nuoc | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | water supply pipes with elbow fittings and shutoff valves object detection bounding box dataset |
| f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Công tắc điện | a wall light switch with a flat rocker button | cong_tac_dien | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | a wall light switch with a flat rocker button object detection bounding box dataset |
| f37e014f-c25d-4bcf-a5de-af804d32bd40 | Máy pha cà phê / Ấm siêu tốc | electric water kettle or coffee machine | may_pha_ca_phe_am_sieu_toc | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | electric water kettle or coffee machine object detection bounding box dataset |
| fbcd5b31-5530-43ba-b35b-a32d25479477 | Cây cảnh / Chậu cây | ornamental plants in pots | cay_canh_chau_cay | Có điều kiện: xác định/tách class, review nhãn | Có cấu trúc vật lý quan sát được; nhóm nhiều thiết bị cần tách; ngoại hình không chứng minh chức năng/hư hỏng | ornamental plants in pots object detection bounding box dataset |

## Ontology / ambiguity — INFERRED/PROPOSED

Pump phần điện trùng hình ảnh với pump thuộc nhóm bồn nước/máy bơm/phao. Smart outlet/switch, relay, CB/MCB/chống giật có lookalikes; tính năng cần nhãn/type hoặc khách xác nhận. Blender/juicer/mixer, sofa/nệm/thảm/rèm, tank/pump/float nên tách visual classes và map many-to-one target. Room/kitchen/bathroom là scene/region. Tủ đông/tủ mát/tủ lạnh, microwave/oven, các loại quạt cần đặc tả subtype và annotation. Nhận dạng vật thể không cho biết rò điện/thiếu gas/tắc ống âm/nguyên nhân lỗi; cần hỏi người dùng hoặc thợ kiểm tra.


## Kiểm tra quan hệ snapshot — VERIFIED_DATABASE

Service trỏ target không tồn tại: 0; service.categoryId khác target.categoryId: 0. Đây là kiểm tra trên toàn bộ693records đã đọc bằng Prisma READ ONLY, không thay đổi dữ liệu.


<!-- Source: 04-current-ai-architecture.md -->

# AI architecture và pipeline

Khảo sát 05/12/2026, Asia/Ho_Chi_Minh; working tree branch `vanvi-update`.

Trạng thái: VERIFIED_CODE (source), VERIFIED_DATABASE (DB thật), VERIFIED_RUNTIME (thực thi), VERIFIED_EXTERNAL (nguồn ngoài), INFERRED (suy luận), PROPOSED (đề xuất), UNKNOWN (chưa xác định), NOT_APPLICABLE. NOT VERIFIED: chưa kiểm tra.

## Kiến trúc thực tế — VERIFIED_CODE/RUNTIME

```mermaid
flowchart LR
 A[Expo Customer] -->|image multipart hoặc imageUrl| B[NestJS Orders]
 B -->|local upload| S[Cloudinary]
 B --> D[(PostgreSQL Prisma)]
 B -->|JSON imageUrl| P[FastAPI Python]
 P --> V[Pillow OpenCV validation]
 V --> C[CLIP ViT-B/32 CPU]
 V --> Y[YOLOv8n-cls CPU telemetry]
 T[Backend service-targets] --> E[English identity prompt embeddings]
 E --> C
 C --> M[global cosine negative prototypes top3 margin]
 M --> R[Object-only response]
 Y --> R
 R --> B
 B --> U[Confirm target then list active services]
 U --> A
```

CLIP local cache local_files_only=True; không OpenAI API/LLM sinh kết quả. CLIP là vision-text embedding, không technical diagnosis. Cloudinary external storage, không external AI. AI là độc lập process8000; backend3000; actual health loaded clip,yolo_cls,face_detector,face_recognizer,opencv_cv=true. Face stack khác luồng.

## Pipeline thực thi

| Step | Actual behavior | Owner |
|---|---|---|
| Upload | MIME+magic JPG/PNG/WebP,10MiB,focus crop rồi Cloudinary | diagnosis-upload.interceptor.js:validateDiagnosisImage/DiagnosisImageStorage |
| Fetch | HTTPS default allowlist res.cloudinary.com/public IP/DNS pin/redirect validation/socket+stream8s | scan_images.py:validate_url/fetch_image |
| Decode | Pillow format/MIME,16Mpixel limit,min32side,EXIFtranspose,RGB,thumbnail1600 | scan_images.py:decode_scan_image |
| Image checks | gray mean<12 dark; Laplacian variance<2 blur; uncalibrated heuristics | decode_scan_image |
| CLIP preprocess | CLIPProcessor RGB224 resize/crop/normalize from local config | clip_classifier.py:_encode_image |
| Model | normalized image/text vectors,mean normalized target prompts,CPU eval inference_mode;YOLO.probs | clip_classifier._embed_prompts/predict_clip_full;router.recognize |
| Postprocess | cosine>=.20,negative prototype reject,top<=3,auto margin>=.01 and>=2comparisons | target_matcher.match_targets/select_target |
| Bounding box/NMS | NOT_APPLICABLE in current scan;focusBox is user crop | schemas/router |
| Mapping | slug-keyed prompt embeds → DB UUID; backend active revalidation | reload_targets;resolveDiagnosis |
| Defect diagnosis | NOT IMPLEMENTED in active scan | router/schema/resolver |
| Services | explicit target confirm→active service query→customer service selection | resolveDiagnosis |
| Response | status/candidates,confidence=null,similarity not probability | schemas.py;aiService.ts |

Image classification/embedding/similarity IMPLEMENTED. Object detection,instance segmentation,OCR,technical fault diagnosis,generative multimodal analysis NOT IMPLEMENTED in scan. Optional observer/visual detector modules and weights exist but main.lifespan không load,router không call. Before/after riêng dùng ORB/RANSAC/SSIM; không chứng minh model chẩn đoán.


<!-- Source: 05-current-model-inventory.md -->

# Models và object-model mapping

Khảo sát 05/12/2026, Asia/Ho_Chi_Minh; working tree branch `vanvi-update`.

Trạng thái: VERIFIED_CODE (source), VERIFIED_DATABASE (DB thật), VERIFIED_RUNTIME (thực thi), VERIFIED_EXTERNAL (nguồn ngoài), INFERRED (suy luận), PROPOSED (đề xuất), UNKNOWN (chưa xác định), NOT_APPLICABLE. NOT VERIFIED: chưa kiểm tra.

## Active models — VERIFIED_CODE/RUNTIME + safe artifact metadata

CLIP openai/clip-vit-base-patch32,ViT-B/32 image/text encoder,transformers/PyTorch,CPU,eval+inference_mode,CLIPProcessor224. Generic pretrained reference; local fine-tune/provenance blob UNKNOWN, chưa đối chiếu checksum publisher. Hai cache serializations tồn tại, exact serialization process dùng NOT VERIFIED. Load from_pretrained local_files_only=True. Output normalized embeddings; cosine.20/margin.01/negative prototype;confidence=null;IoU/NMS NOT_APPLICABLE.70catalog entries,66visual candidates không fixed classes.

YOLOv8n-cls FixGo2,974,408bytes.pt,Ultralytics metadata8.4.188,date2026-10-28;custom classification training supported by checkpoint/train args/results; nguồn từng ảnh UNKNOWN. Classes6ordered dien_lanh,lam_vuon,other_unclear,sua_dien,sua_nuoc,thiet_bi. Historical5epochs,batch16,imgsz224,base yolov8n-cls.pt;runtime CPU predict probabilities;top3category telemetry,không gate object/service. Saved iou.7 là generic trainer arg,không có bbox/NMS classification.

## All artifacts existing — VERIFIED_RUNTIME

| Path | Format | Bytes | Class count | Customer flow |
|---|---|---|---|---|
| ai-service/weights/blaze_face_short_range.tflite | .tflite | 229746 | UNKNOWN/NOT_APPLICABLE | False |
| ai-service/weights/face_detection_yunet_2023mar.onnx | .onnx | 232589 | UNKNOWN/NOT_APPLICABLE | False |
| ai-service/weights/yolov8n-cls-fixgo.pt | .pt | 2974408 | 6 | True |
| ai-service/weights/face_recognition_sface_2021dec.onnx | .onnx | 38696353 | UNKNOWN/NOT_APPLICABLE | False |
| ai-service/weights/yolov8n.pt | .pt | 6549796 | 80 | False |
| ai-service/weights/multiservice-observer-v3/crack/weights/best.pt | .pt | 6470954 | 1 | False |
| ai-service/weights/multiservice-observer-v3/general/weights/best.pt | .pt | 6466730 | 10 | False |
| ai-service/weights/multiservice-observer-v2-gated/crack/weights/best.pt | .pt | 6470954 | 1 | False |
| ai-service/weights/multiservice-observer-v2-gated/general/weights/best.pt | .pt | 6466730 | 10 | False |
| ai-service/weights/multiservice-observer-v1/crack/weights/best.pt | .pt | 6470954 | 1 | False |
| ai-service/weights/multiservice-observer-v1/general/weights/best.pt | .pt | 6466730 | 10 | False |
| ai-service/weights/multiservice-observer-v2-tested/crack/weights/best.pt | .pt | 6470954 | 1 | False |
| ai-service/weights/multiservice-observer-v2-tested/general/weights/best.pt | .pt | 6466730 | 10 | False |
| ai-service/weights/multiservice-observer-v2/crack/weights/best.pt | .pt | 6470954 | 1 | False |
| ai-service/weights/multiservice-observer-v2/general/weights/best.pt | .pt | 6466730 | 10 | False |
| ai-service/runs/classify/fixgo_cls_v1/weights/best.pt | .pt | 2974408 | 6 | False |
| ai-service/runs/classify/fixgo_cls_v1/weights/last.pt | .pt | 2974408 | 6 | False |
| ai-service/yolov8n-cls.pt | .pt | 5563076 | 1000 | False |
| /home/vanvi/.cache/huggingface/hub/models--openai--clip-vit-base-patch32/snapshots/c237dc49a33fc61debc9276459120b7eac67e7ef/model.safetensors | .safetensors | 605157884 | UNKNOWN/NOT_APPLICABLE | CLIP family ready; exact cached serialization selected NOT VERIFIED |
| /home/vanvi/.cache/huggingface/hub/models--openai--clip-vit-base-patch32/snapshots/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268/pytorch_model.bin | .bin | 605247071 | UNKNOWN/NOT_APPLICABLE | CLIP family ready; exact cached serialization selected NOT VERIFIED |

COCO yolov8n.pt80class exists nhưng yolo_model=None và không được load trong scan. ImageNet yolov8n-cls.pt1000class là base artifact,không active. Observer v1/v2/tested/gated/v3 general10signs+crack1 có manifests/evals nhưng không active; version packaging không chứng minh independent retraining. YuNet/SFace/BlazeFace thuộc face stack. best/last.pt classifier có thật. Model inspection chỉ zipfile+pickletools.genops,no pickle.load/torch.load/YOLO load; metadata assertions không là authenticated provenance.

## Full classes extracted safely for each .pt

### `ai-service/weights/yolov8n-cls-fixgo.pt`

dien_lanh, lam_vuon, other_unclear, sua_dien, sua_nuoc, thiet_bi

### `ai-service/weights/yolov8n.pt`

person, bicycle, car, motorcycle, airplane, bus, train, truck, boat, traffic light, fire hydrant, stop sign, parking meter, bench, bird, cat, dog, horse, sheep, cow, elephant, bear, zebra, giraffe, backpack, umbrella, handbag, tie, suitcase, frisbee, skis, snowboard, sports ball, kite, baseball bat, baseball glove, skateboard, surfboard, tennis racket, bottle, wine glass, cup, fork, knife, spoon, bowl, banana, apple, sandwich, orange, broccoli, carrot, hot dog, pizza, donut, cake, chair, couch, potted plant, bed, dining table, toilet, tv, laptop, mouse, remote, keyboard, cell phone, microwave, oven, toaster, sink, refrigerator, book, clock, vase, scissors, teddy bear, hair drier, toothbrush

### `ai-service/weights/multiservice-observer-v3/crack/weights/best.pt`

sign:crack

### `ai-service/weights/multiservice-observer-v3/general/weights/best.pt`

sign:broken_part, sign:crack, sign:exposed_conductor, sign:mold_like_growth, sign:peeling_surface, sign:scorched_outlet, sign:socket_damage_or_displacement, sign:stain_or_discoloration, sign:surface_soiling, sign:visible_water

### `ai-service/weights/multiservice-observer-v2-gated/crack/weights/best.pt`

sign:crack

### `ai-service/weights/multiservice-observer-v2-gated/general/weights/best.pt`

sign:broken_part, sign:crack, sign:exposed_conductor, sign:mold_like_growth, sign:peeling_surface, sign:scorched_outlet, sign:socket_damage_or_displacement, sign:stain_or_discoloration, sign:surface_soiling, sign:visible_water

### `ai-service/weights/multiservice-observer-v1/crack/weights/best.pt`

sign:crack

### `ai-service/weights/multiservice-observer-v1/general/weights/best.pt`

sign:broken_part, sign:crack, sign:exposed_conductor, sign:mold_like_growth, sign:peeling_surface, sign:scorched_outlet, sign:socket_damage_or_displacement, sign:stain_or_discoloration, sign:surface_soiling, sign:visible_water

### `ai-service/weights/multiservice-observer-v2-tested/crack/weights/best.pt`

sign:crack

### `ai-service/weights/multiservice-observer-v2-tested/general/weights/best.pt`

sign:broken_part, sign:crack, sign:exposed_conductor, sign:mold_like_growth, sign:peeling_surface, sign:scorched_outlet, sign:socket_damage_or_displacement, sign:stain_or_discoloration, sign:surface_soiling, sign:visible_water

### `ai-service/weights/multiservice-observer-v2/crack/weights/best.pt`

sign:crack

### `ai-service/weights/multiservice-observer-v2/general/weights/best.pt`

sign:broken_part, sign:crack, sign:exposed_conductor, sign:mold_like_growth, sign:peeling_surface, sign:scorched_outlet, sign:socket_damage_or_displacement, sign:stain_or_discoloration, sign:surface_soiling, sign:visible_water

### `ai-service/runs/classify/fixgo_cls_v1/weights/best.pt`

dien_lanh, lam_vuon, other_unclear, sua_dien, sua_nuoc, thiet_bi

### `ai-service/runs/classify/fixgo_cls_v1/weights/last.pt`

dien_lanh, lam_vuon, other_unclear, sua_dien, sua_nuoc, thiet_bi

### `ai-service/yolov8n-cls.pt`

n01440764, n01443537, n01484850, n01491361, n01494475, n01496331, n01498041, n01514668, n01514859, n01518878, n01530575, n01531178, n01532829, n01534433, n01537544, n01558993, n01560419, n01580077, n01582220, n01592084, n01601694, n01608432, n01614925, n01616318, n01622779, n01629819, n01630670, n01631663, n01632458, n01632777, n01641577, n01644373, n01644900, n01664065, n01665541, n01667114, n01667778, n01669191, n01675722, n01677366, n01682714, n01685808, n01687978, n01688243, n01689811, n01692333, n01693334, n01694178, n01695060, n01697457, n01698640, n01704323, n01728572, n01728920, n01729322, n01729977, n01734418, n01735189, n01737021, n01739381, n01740131, n01742172, n01744401, n01748264, n01749939, n01751748, n01753488, n01755581, n01756291, n01768244, n01770081, n01770393, n01773157, n01773549, n01773797, n01774384, n01774750, n01775062, n01776313, n01784675, n01795545, n01796340, n01797886, n01798484, n01806143, n01806567, n01807496, n01817953, n01818515, n01819313, n01820546, n01824575, n01828970, n01829413, n01833805, n01843065, n01843383, n01847000, n01855032, n01855672, n01860187, n01871265, n01872401, n01873310, n01877812, n01882714, n01883070, n01910747, n01914609, n01917289, n01924916, n01930112, n01943899, n01944390, n01945685, n01950731, n01955084, n01968897, n01978287, n01978455, n01980166, n01981276, n01983481, n01984695, n01985128, n01986214, n01990800, n02002556, n02002724, n02006656, n02007558, n02009229, n02009912, n02011460, n02012849, n02013706, n02017213, n02018207, n02018795, n02025239, n02027492, n02028035, n02033041, n02037110, n02051845, n02056570, n02058221, n02066245, n02071294, n02074367, n02077923, n02085620, n02085782, n02085936, n02086079, n02086240, n02086646, n02086910, n02087046, n02087394, n02088094, n02088238, n02088364, n02088466, n02088632, n02089078, n02089867, n02089973, n02090379, n02090622, n02090721, n02091032, n02091134, n02091244, n02091467, n02091635, n02091831, n02092002, n02092339, n02093256, n02093428, n02093647, n02093754, n02093859, n02093991, n02094114, n02094258, n02094433, n02095314, n02095570, n02095889, n02096051, n02096177, n02096294, n02096437, n02096585, n02097047, n02097130, n02097209, n02097298, n02097474, n02097658, n02098105, n02098286, n02098413, n02099267, n02099429, n02099601, n02099712, n02099849, n02100236, n02100583, n02100735, n02100877, n02101006, n02101388, n02101556, n02102040, n02102177, n02102318, n02102480, n02102973, n02104029, n02104365, n02105056, n02105162, n02105251, n02105412, n02105505, n02105641, n02105855, n02106030, n02106166, n02106382, n02106550, n02106662, n02107142, n02107312, n02107574, n02107683, n02107908, n02108000, n02108089, n02108422, n02108551, n02108915, n02109047, n02109525, n02109961, n02110063, n02110185, n02110341, n02110627, n02110806, n02110958, n02111129, n02111277, n02111500, n02111889, n02112018, n02112137, n02112350, n02112706, n02113023, n02113186, n02113624, n02113712, n02113799, n02113978, n02114367, n02114548, n02114712, n02114855, n02115641, n02115913, n02116738, n02117135, n02119022, n02119789, n02120079, n02120505, n02123045, n02123159, n02123394, n02123597, n02124075, n02125311, n02127052, n02128385, n02128757, n02128925, n02129165, n02129604, n02130308, n02132136, n02133161, n02134084, n02134418, n02137549, n02138441, n02165105, n02165456, n02167151, n02168699, n02169497, n02172182, n02174001, n02177972, n02190166, n02206856, n02219486, n02226429, n02229544, n02231487, n02233338, n02236044, n02256656, n02259212, n02264363, n02268443, n02268853, n02276258, n02277742, n02279972, n02280649, n02281406, n02281787, n02317335, n02319095, n02321529, n02325366, n02326432, n02328150, n02342885, n02346627, n02356798, n02361337, n02363005, n02364673, n02389026, n02391049, n02395406, n02396427, n02397096, n02398521, n02403003, n02408429, n02410509, n02412080, n02415577, n02417914, n02422106, n02422699, n02423022, n02437312, n02437616, n02441942, n02442845, n02443114, n02443484, n02444819, n02445715, n02447366, n02454379, n02457408, n02480495, n02480855, n02481823, n02483362, n02483708, n02484975, n02486261, n02486410, n02487347, n02488291, n02488702, n02489166, n02490219, n02492035, n02492660, n02493509, n02493793, n02494079, n02497673, n02500267, n02504013, n02504458, n02509815, n02510455, n02514041, n02526121, n02536864, n02606052, n02607072, n02640242, n02641379, n02643566, n02655020, n02666196, n02667093, n02669723, n02672831, n02676566, n02687172, n02690373, n02692877, n02699494, n02701002, n02704792, n02708093, n02727426, n02730930, n02747177, n02749479, n02769748, n02776631, n02777292, n02782093, n02783161, n02786058, n02787622, n02788148, n02790996, n02791124, n02791270, n02793495, n02794156, n02795169, n02797295, n02799071, n02802426, n02804414, n02804610, n02807133, n02808304, n02808440, n02814533, n02814860, n02815834, n02817516, n02823428, n02823750, n02825657, n02834397, n02835271, n02837789, n02840245, n02841315, n02843684, n02859443, n02860847, n02865351, n02869837, n02870880, n02871525, n02877765, n02879718, n02883205, n02892201, n02892767, n02894605, n02895154, n02906734, n02909870, n02910353, n02916936, n02917067, n02927161, n02930766, n02939185, n02948072, n02950826, n02951358, n02951585, n02963159, n02965783, n02966193, n02966687, n02971356, n02974003, n02977058, n02978881, n02979186, n02980441, n02981792, n02988304, n02992211, n02992529, n02999410, n03000134, n03000247, n03000684, n03014705, n03016953, n03017168, n03018349, n03026506, n03028079, n03032252, n03041632, n03042490, n03045698, n03047690, n03062245, n03063599, n03063689, n03065424, n03075370, n03085013, n03089624, n03095699, n03100240, n03109150, n03110669, n03124043, n03124170, n03125729, n03126707, n03127747, n03127925, n03131574, n03133878, n03134739, n03141823, n03146219, n03160309, n03179701, n03180011, n03187595, n03188531, n03196217, n03197337, n03201208, n03207743, n03207941, n03208938, n03216828, n03218198, n03220513, n03223299, n03240683, n03249569, n03250847, n03255030, n03259280, n03271574, n03272010, n03272562, n03290653, n03291819, n03297495, n03314780, n03325584, n03337140, n03344393, n03345487, n03347037, n03355925, n03372029, n03376595, n03379051, n03384352, n03388043, n03388183, n03388549, n03393912, n03394916, n03400231, n03404251, n03417042, n03424325, n03425413, n03443371, n03444034, n03445777, n03445924, n03447447, n03447721, n03450230, n03452741, n03457902, n03459775, n03461385, n03467068, n03476684, n03476991, n03478589, n03481172, n03482405, n03483316, n03485407, n03485794, n03492542, n03494278, n03495258, n03496892, n03498962, n03527444, n03529860, n03530642, n03532672, n03534580, n03535780, n03538406, n03544143, n03584254, n03584829, n03590841, n03594734, n03594945, n03595614, n03598930, n03599486, n03602883, n03617480, n03623198, n03627232, n03630383, n03633091, n03637318, n03642806, n03649909, n03657121, n03658185, n03661043, n03662601, n03666591, n03670208, n03673027, n03676483, n03680355, n03690938, n03691459, n03692522, n03697007, n03706229, n03709823, n03710193, n03710637, n03710721, n03717622, n03720891, n03721384, n03724870, n03729826, n03733131, n03733281, n03733805, n03742115, n03743016, n03759954, n03761084, n03763968, n03764736, n03769881, n03770439, n03770679, n03773504, n03775071, n03775546, n03776460, n03777568, n03777754, n03781244, n03782006, n03785016, n03786901, n03787032, n03788195, n03788365, n03791053, n03792782, n03792972, n03793489, n03794056, n03796401, n03803284, n03804744, n03814639, n03814906, n03825788, n03832673, n03837869, n03838899, n03840681, n03841143, n03843555, n03854065, n03857828, n03866082, n03868242, n03868863, n03871628, n03873416, n03874293, n03874599, n03876231, n03877472, n03877845, n03884397, n03887697, n03888257, n03888605, n03891251, n03891332, n03895866, n03899768, n03902125, n03903868, n03908618, n03908714, n03916031, n03920288, n03924679, n03929660, n03929855, n03930313, n03930630, n03933933, n03935335, n03937543, n03938244, n03942813, n03944341, n03947888, n03950228, n03954731, n03956157, n03958227, n03961711, n03967562, n03970156, n03976467, n03976657, n03977966, n03980874, n03982430, n03983396, n03991062, n03992509, n03995372, n03998194, n04004767, n04005630, n04008634, n04009552, n04019541, n04023962, n04026417, n04033901, n04033995, n04037443, n04039381, n04040759, n04041544, n04044716, n04049303, n04065272, n04067472, n04069434, n04070727, n04074963, n04081281, n04086273, n04090263, n04099969, n04111531, n04116512, n04118538, n04118776, n04120489, n04125021, n04127249, n04131690, n04133789, n04136333, n04141076, n04141327, n04141975, n04146614, n04147183, n04149813, n04152593, n04153751, n04154565, n04162706, n04179913, n04192698, n04200800, n04201297, n04204238, n04204347, n04208210, n04209133, n04209239, n04228054, n04229816, n04235860, n04238763, n04239074, n04243546, n04251144, n04252077, n04252225, n04254120, n04254680, n04254777, n04258138, n04259630, n04263257, n04264628, n04265275, n04266014, n04270147, n04273569, n04275548, n04277352, n04285008, n04286575, n04296562, n04310018, n04311004, n04311174, n04317175, n04325704, n04326547, n04328186, n04330267, n04332243, n04335435, n04336792, n04344873, n04346328, n04347754, n04350905, n04355338, n04355933, n04356056, n04357314, n04366367, n04367480, n04370456, n04371430, n04371774, n04372370, n04376876, n04380533, n04389033, n04392985, n04398044, n04399382, n04404412, n04409515, n04417672, n04418357, n04423845, n04428191, n04429376, n04435653, n04442312, n04443257, n04447861, n04456115, n04458633, n04461696, n04462240, n04465501, n04467665, n04476259, n04479046, n04482393, n04483307, n04485082, n04486054, n04487081, n04487394, n04493381, n04501370, n04505470, n04507155, n04509417, n04515003, n04517823, n04522168, n04523525, n04525038, n04525305, n04532106, n04532670, n04536866, n04540053, n04542943, n04548280, n04548362, n04550184, n04552348, n04553703, n04554684, n04557648, n04560804, n04562935, n04579145, n04579432, n04584207, n04589890, n04590129, n04591157, n04591713, n04592741, n04596742, n04597913, n04599235, n04604644, n04606251, n04612504, n04613696, n06359193, n06596364, n06785654, n06794110, n06874185, n07248320, n07565083, n07579787, n07583066, n07584110, n07590611, n07613480, n07614500, n07615774, n07684084, n07693725, n07695742, n07697313, n07697537, n07711569, n07714571, n07714990, n07715103, n07716358, n07716906, n07717410, n07717556, n07718472, n07718747, n07720875, n07730033, n07734744, n07742313, n07745940, n07747607, n07749582, n07753113, n07753275, n07753592, n07754684, n07760859, n07768694, n07802026, n07831146, n07836838, n07860988, n07871810, n07873807, n07875152, n07880968, n07892512, n07920052, n07930864, n07932039, n09193705, n09229709, n09246464, n09256479, n09288635, n09332890, n09399592, n09421951, n09428293, n09468604, n09472597, n09835506, n10148035, n10565667, n11879895, n11939491, n12057211, n12144580, n12267677, n12620546, n12768682, n12985857, n12998815, n13037406, n13040303, n13044778, n13052670, n13054560, n13133613, n15075141

## Full70object mapping

| DB Object | Current class | Mapping | Support | Evidence |
|---|---|---|---|---|
| Máy nước uống nóng lạnh | CLIP dynamic prompt;no fixed learned class | may-nuoc-uong-nong-lanh→043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Hàng rào cây / Bồn hoa / Vườn rau | CLIP dynamic prompt;no fixed learned class | hang-rao-cay-bon-hoa-vuon-rau→059da690-c6be-46a8-83d5-d96e250cbe4f | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Khu vực bếp / Thiết bị bếp bên ngoài | CLIP dynamic prompt;no fixed learned class | khu-vuc-bep-thiet-bi-bep-ben-ngoai→07174301-9fd2-4a3e-b3da-2b43303663e6 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Máy sấy quần áo | CLIP dynamic prompt;no fixed learned class | may-say-quan-ao→1746c918-2fb7-41ac-a111-5c3e807616bf | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Nguồn điện / Adapter / Bộ nguồn | CLIP dynamic prompt;no fixed learned class | nguon-dien-adapter-bo-nguon→199c79fa-7e5d-424f-bb45-f2fd9242024f | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Công tắc thông minh / Relay | CLIP dynamic prompt;no fixed learned class | cong-tac-thong-minh-relay→1c1b61c3-be55-4d27-8a32-46410e2a2017 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Ổ cắm thông minh / Hẹn giờ | CLIP dynamic prompt;no fixed learned class | o-cam-thong-minh-hen-gio→215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Sofa / Nệm / Thảm / Rèm | CLIP dynamic prompt;no fixed learned class | sofa-nem-tham-rem→2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Đèn ngoài trời / Sân vườn | CLIP dynamic prompt;no fixed learned class | den-ngoai-troi-san-vuon→2f246a0e-3617-4083-83da-2713460741cb | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Điện cửa cuốn / Cổng tự động | CLIP dynamic prompt;no fixed learned class | dien-cua-cuon-cong-tu-dong→2fe406ed-6aae-4f00-b90f-b262e69645e5 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Máy lọc không khí / Máy hút ẩm | CLIP dynamic prompt;no fixed learned class | may-loc-khong-khi-may-hut-am→31a46f93-b19d-46e0-89ec-de97705944e4 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Thảm cỏ / Bãi cỏ | CLIP dynamic prompt;no fixed learned class | tham-co-bai-co→32acffd8-6255-49b1-8035-eb34a5dff180 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Văn phòng / Cửa hàng | CLIP dynamic prompt;no fixed learned class | van-phong-cua-hang→349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Bộ sạc xe điện / Ổ cắm sạc | CLIP dynamic prompt;no fixed learned class | bo-sac-xe-dien-o-cam-sac→34f7d2f7-e63f-4081-b968-2b8275cab527 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Dây điện / Cáp điện | CLIP dynamic prompt;no fixed learned class | day-dien-cap-dien→36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Phễu thoát sàn / Khu vực phòng tắm | CLIP dynamic prompt;no fixed learned class | pheu-thoat-san-khu-vuc-phong-tam→3a9061ae-55b0-4130-b48c-7b6f1c281247 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Máy lạnh / Điều hòa | CLIP dynamic prompt;no fixed learned class | may-lanh-dieu-hoa→3d946ff9-d116-4d07-9f38-c175669f74ed | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Máy hút mùi | CLIP dynamic prompt;no fixed learned class | may-hut-mui→42c03e7a-0da1-446a-ae1e-db7783716016 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Máy rửa chén / Máy rửa bát | CLIP dynamic prompt;no fixed learned class | may-rua-chen-may-rua-bat→44c6d84b-0c8c-44f0-855b-36aff9d8222a | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Tủ điện / Bảng điện | CLIP dynamic prompt;no fixed learned class | tu-dien-bang-dien→470acb27-41b1-4d36-9ee3-84b9bbc857de | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Bồn nước / Máy bơm / Phao nước | CLIP dynamic prompt;no fixed learned class | bon-nuoc-may-bom-phao-nuoc→47c02e77-5604-49ae-8ca7-a38f619acd0d | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Hệ thống điện toàn nhà | CLIP dynamic prompt;no fixed learned class | he-thong-dien-toan-nha→481e60aa-a20b-466e-8ae0-c581284e67ee | Excluded | clip_classifier.reload_targets;target_matcher.match_targets |
| Aptomat / CB / MCB | CLIP dynamic prompt;no fixed learned class | aptomat-cb-mcb→484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Quạt trần / Quạt treo tường | CLIP dynamic prompt;no fixed learned class | quat-tran-quat-treo-tuong→492a7d40-96f6-4b1a-8146-34956f8a95f8 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Lavabo / Chậu rửa / Bồn rửa | CLIP dynamic prompt;no fixed learned class | lavabo-chau-rua-bon-rua→4f2dd034-f575-49b6-a913-cea3a620b618 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Vòi nước / Vòi sen | CLIP dynamic prompt;no fixed learned class | voi-nuoc-voi-sen→520cae18-9d24-4109-850f-1752f26f05ee | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Tủ lạnh / Tủ lạnh side-by-side | CLIP dynamic prompt;no fixed learned class | tu-lanh-tu-lanh-side-by-side→521d7ce8-9e72-492e-b0cd-4eb88508f58d | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Kiểm tra / Khảo sát sự cố điện | CLIP dynamic prompt;no fixed learned class | kiem-tra-khao-sat-su-co-dien→53a59ef2-9ffe-4206-940f-bc364951b917 | Excluded | clip_classifier.reload_targets;target_matcher.match_targets |
| Cảm biến / Thiết bị tự động | CLIP dynamic prompt;no fixed learned class | cam-bien-thiet-bi-tu-dong→56725529-2a0c-4bdf-a437-4f18d98b5939 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Hộp nối điện / Hộp kỹ thuật | CLIP dynamic prompt;no fixed learned class | hop-noi-dien-hop-ky-thuat→56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Tủ đông / Tủ mát | CLIP dynamic prompt;no fixed learned class | tu-dong-tu-mat→5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Nhà vệ sinh / Phòng tắm | CLIP dynamic prompt;no fixed learned class | nha-ve-sinh-phong-tam→5ef7b978-d4dc-4287-b119-19926b473bac | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Nồi cơm điện / Nồi áp suất điện | CLIP dynamic prompt;no fixed learned class | noi-com-dien-noi-ap-suat-dien→65f531cd-165d-4feb-b69f-922398fde6db | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Đèn trang trí / Đèn chùm | CLIP dynamic prompt;no fixed learned class | den-trang-tri-den-chum→667cd41a-d6ab-42fa-808c-08898ba947dc | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Điện mặt trời / Inverter | CLIP dynamic prompt;no fixed learned class | dien-mat-troi-inverter→72afafec-8d91-4ed9-b153-238d314ddfdf | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Bồn cầu / Két nước | CLIP dynamic prompt;no fixed learned class | bon-cau-ket-nuoc→78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Bếp từ / Bếp hồng ngoại | CLIP dynamic prompt;no fixed learned class | bep-tu-bep-hong-ngoai→79d5736c-c8e1-4514-a9ce-e01899beffa9 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Máy xay / Máy ép / Máy đánh trứng | CLIP dynamic prompt;no fixed learned class | may-xay-may-ep-may-danh-trung→812864e5-2682-4d13-bbd4-5c22aba656cd | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Máy lọc nước RO / Nano | CLIP dynamic prompt;no fixed learned class | may-loc-nuoc-ro-nano→82430f58-a332-4d4f-aa99-5c27f888a0e7 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Bếp gas / Bếp gas âm | CLIP dynamic prompt;no fixed learned class | bep-gas-bep-gas-am→863b2a1d-05f2-4792-beaa-4073e6197141 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Bình nóng lạnh điện | CLIP dynamic prompt;no fixed learned class | binh-nong-lanh-dien→8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Máy làm mát / Quạt điều hòa | CLIP dynamic prompt;no fixed learned class | may-lam-mat-quat-dieu-hoa→8e1a07e4-134d-4214-8841-ad2969a584fa | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Đèn sự cố / Đèn thoát hiểm | CLIP dynamic prompt;no fixed learned class | den-su-co-den-thoat-hiem→8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Cửa kính / Cửa sổ / Ban công | CLIP dynamic prompt;no fixed learned class | cua-kinh-cua-so-ban-cong→8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Thiết bị đo điện / Công tơ điện | CLIP dynamic prompt;no fixed learned class | thiet-bi-do-dien-cong-to-dien→93797cd8-e539-456e-a38f-f76316e84107 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Thiết bị chống rò / Chống giật | CLIP dynamic prompt;no fixed learned class | thiet-bi-chong-ro-chong-giat→9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Quạt thông gió / Quạt hút | CLIP dynamic prompt;no fixed learned class | quat-thong-gio-quat-hut→9b5276c6-9692-46be-a8ad-f3e1afdac569 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Nguồn cấp cho thiết bị cố định | CLIP dynamic prompt;no fixed learned class | nguon-cap-cho-thiet-bi-co-dinh→9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Excluded | clip_classifier.reload_targets;target_matcher.match_targets |
| Bàn ủi / Bàn là hơi nước | CLIP dynamic prompt;no fixed learned class | ban-ui-ban-la-hoi-nuoc→a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Lò nướng / Nồi chiên không dầu | CLIP dynamic prompt;no fixed learned class | lo-nuong-noi-chien-khong-dau→a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Quạt điện / Quạt đứng / Quạt bàn | CLIP dynamic prompt;no fixed learned class | quat-dien-quat-dung-quat-ban→a9f91e3c-16d5-484d-92bf-68c526ac9606 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Tiếp địa / Chống sét | CLIP dynamic prompt;no fixed learned class | tiep-dia-chong-set→aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Máy hút bụi / Robot hút bụi | CLIP dynamic prompt;no fixed learned class | may-hut-bui-robot-hut-bui→ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Bóng đèn / Đèn LED | CLIP dynamic prompt;no fixed learned class | bong-den-den-led→b45c19d2-93d2-43ac-8330-87d223d941b4 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Chuông cửa / Nút nhấn | CLIP dynamic prompt;no fixed learned class | chuong-cua-nut-nhan→b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Máy bơm nước – Phần điện | CLIP dynamic prompt;no fixed learned class | may-bom-nuoc-phan-dien→bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Lò vi sóng | CLIP dynamic prompt;no fixed learned class | lo-vi-song→c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Ổ cắm điện | CLIP dynamic prompt;no fixed learned class | o-cam-dien→ca1e389e-6302-4a19-a086-5c815a836473 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Hệ thống tưới / Sân vườn tổng thể | CLIP dynamic prompt;no fixed learned class | he-thong-tuoi-san-vuon-tong-the→cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Hệ thống điện phòng | CLIP dynamic prompt;no fixed learned class | he-thong-dien-phong→cc357a32-647e-4598-9c0c-86c6d62f2427 | Excluded | clip_classifier.reload_targets;target_matcher.match_targets |
| Nhà ở / Căn hộ | CLIP dynamic prompt;no fixed learned class | nha-o-can-ho→cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Bể tự hoại / Hố ga / Cống thoát | CLIP dynamic prompt;no fixed learned class | be-tu-hoai-ho-ga-cong-thoat→d9924692-19d1-4185-9e35-b381953c42a3 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Cây bóng mát / Cây lớn | CLIP dynamic prompt;no fixed learned class | cay-bong-mat-cay-lon→e6e9a725-4058-4af4-83b7-a35fc91af354 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Máy giặt / Máy giặt sấy | CLIP dynamic prompt;no fixed learned class | may-giat-may-giat-say→eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Ổn áp / UPS / Bộ lưu điện | CLIP dynamic prompt;no fixed learned class | on-ap-ups-bo-luu-dien→ec503642-d273-4742-bf35-e8b3d509e7e5 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Sàn nhà / Tường / Trần / Nội thất | CLIP dynamic prompt;no fixed learned class | san-nha-tuong-tran-noi-that→ee850727-ccde-4173-8b16-41e7be8065ca | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Đường ống cấp / thoát nước | CLIP dynamic prompt;no fixed learned class | duong-ong-cap-thoat-nuoc→f27226de-570a-4c1e-84b5-dc419fe9c32e | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Công tắc điện | CLIP dynamic prompt;no fixed learned class | cong-tac-dien→f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Máy pha cà phê / Ấm siêu tốc | CLIP dynamic prompt;no fixed learned class | may-pha-ca-phe-am-sieu-toc→f37e014f-c25d-4bcf-a5de-af804d32bd40 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |
| Cây cảnh / Chậu cây | CLIP dynamic prompt;no fixed learned class | cay-canh-chau-cay→fbcd5b31-5530-43ba-b35b-a32d25479477 | Configured only;accuracy UNKNOWN | clip_classifier.reload_targets;target_matcher.match_targets |

66configured/4excluded;measured supported target count UNKNOWN. YOLO direct learned targetUUID classes0/70. Six category labels are not6orphan object labels; semantic category mapping only. CLIP unmatched fixed-class count NOT_APPLICABLE. COCO80/ImageNet1000 inactive,full labels retained but no current target mapping implied. object-model-mapping.json has all effective prompts.


## Cached CLIP preprocessing — VERIFIED_RUNTIME

```json
{
  "/home/vanvi/.cache/huggingface/hub/models--openai--clip-vit-base-patch32/snapshots/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268/preprocessor_config.json": {
    "crop_size": 224,
    "do_center_crop": true,
    "do_normalize": true,
    "do_resize": true,
    "feature_extractor_type": "CLIPFeatureExtractor",
    "image_mean": [
      0.48145466,
      0.4578275,
      0.40821073
    ],
    "image_std": [
      0.26862954,
      0.26130258,
      0.27577711
    ],
    "resample": 3,
    "size": 224
  }
}
```

Metadata cache được đọc JSON trực tiếp, không load model mới. Mean/std RGB cụ thể ở trên; resize224,center crop224,resample3. HF model architecture/source reference không xác nhận chuỗi download lịch sử hoặc publisher checksum.


## Artifact integrity snapshot

VERIFIED_RUNTIME: SHA256 của mọi file model inventory đã tính read-only, lưu sha256Observed trong model-inventory.json. Đây là checksum local hiện tại, không phải bằng chứng publisher checksum hoặc chính xác model mà process đã load trước đó.


<!-- Source: 06-service-recommendation.md -->

# Service recommendation và ánh xạ

Khảo sát 05/12/2026, Asia/Ho_Chi_Minh; working tree branch `vanvi-update`.

Trạng thái: VERIFIED_CODE (source), VERIFIED_DATABASE (DB thật), VERIFIED_RUNTIME (thực thi), VERIFIED_EXTERNAL (nguồn ngoài), INFERRED (suy luận), PROPOSED (đề xuất), UNKNOWN (chưa xác định), NOT_APPLICABLE. NOT VERIFIED: chưa kiểm tra.

## Thuật toán — VERIFIED_CODE

1. Fetch service-targets từ backend,filter active target/category; fallback target_catalog.py khi không có data. Slug là key,UUID là targetId. prompts_for ưu tiên neutral DB prompt edit mới,curated override hoặc neutral/static fallback; lọc fault words. English identity prompts bridge với Vietnamese display names; không LLM translation hay object-alias table.
2. CLIP normalized image vector,normalized prompt vectors averaged per target rồi normalize. Global cosine không category hard gate;negative prototype thắng→UNKNOWN;top<=3similarity>=.20;auto requires>=2comparisons and margin>=.01. Không probability calibration.
3. resolveDiagnosis lấy active category/targets; chỉ call AI nếu chưa manual category/target. targetFor nhận UUID/slug,revalidate DB;finite similarity[.2,1],dedup UUID. Không tin AI name/category làm authoritative.
4. Chưa answers.targetId thì chỉ candidates/manual picker. Sau explicit targetId validate target/category,query all services active,targetId+categoryId+active relations,order name/id. services/availableServices/suggestedServices cùng list; không symptom score/rank.
5. answers.serviceId phải thuộc list,else400. status suggested,source manual,price từ Decimal DB qua formatPriceRange;không AI-generated price/service.

Keywords/description/symptom/alias không rank services trong current resolver. Vector similarity chỉ object identity. Rule-based phần active relationship validation/ranking gates/manual flow. Unknown target/inactive service bị loại/400. Catalog fallback stale được backend revalidate;sync chưa durable multiworker retry. Multiple target candidates là alternative identities,không multiple instances. User focus crop/chụp lại để tách thiết bị. Low margin AMBIGUOUS;low cosine/negative UNKNOWN;model unavailable manual fallback.

## Object/defect/cause/service

Object identity=CLIP;visible defect detector=trial modules present but inactive;technical cause=không current model/rule;service=DB+user selection. Symptom schema/aliases tồn tại không chứng minh current scan khai thác. Mapping đầy đủ70UUID/slug/prompts tại object-model-mapping.json và05.


`server/src/modules/orders/diagnosis/diagnosis-resolver.js` (VERIFIED_CODE)

```javascript
import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { validateDiagnosisInput } from './diagnosis-input-validator';
import { formatPriceRange } from './service-pricing';

/** Object recognition proposes identities; only the customer selects a service. */
export async function resolveDiagnosis(prisma, aiClient, input) {
  validateDiagnosisInput(input);
  const { imageUrl, description = '', answers = {} } = input;
  const categories = (await prisma.serviceCategory.findMany({ where: { isActive: true } })).filter(c => c.isActive !== false);
  const targets = (await prisma.serviceTarget.findMany({
    where: { isActive: true, categoryId: { in: categories.map(c => c.id) } },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  })).filter(t => t.isActive !== false && categories.some(c => c.id === t.categoryId));
  const result = {
    requestId: input.requestId || randomUUID(), status: 'manual_selection', recognitionStatus: 'UNKNOWN',
    source: 'manual', decisionSource: 'manual', modelVersion: 'fixgo-object-v1',
    modelInfo: { objectRecognition: 'CLIP ViT-B/32', categoryClassification: 'YOLOv8n-cls FixGo' },
    imageUrl, issueDescription: description, confidence: null, similarity: null,
    requiresConfirmation: true, requiresManualSelection: true, needsMoreInfo: true,
    suggestedCategoryId: null, suggestedCategoryName: null, suggestedTargetId: null, suggestedTargetName: null,
    suggestedServiceId: null, suggestedServiceName: null, category: null, target: null, service: null,
    detectedLabels: [], targetCandidates: [], aiTargetOptions: [], availableTargets: [],
    availableCategories: categories.map(c => ({ id:c.id, name:c.name, basePrice:Number(c.basePrice) })),
    availableServices: [], suggestedServices: [], services: [],
    estimatedPriceMin: null, estimatedPriceMax: null, estimatedPriceRange: null,
    message: 'Chọn hoặc xác nhận đối tượng để xem dịch vụ.',
  };
  const targetFor = id => typeof id === 'string' && id ? targets.find(t => t.id === id || t.slug === id) : null;
  const categoryFor = t => categories.find(c => c.id === t?.categoryId);
  let category = answers.categoryId ? categories.find(c => c.id === answers.categoryId) : null;
  if (answers.categoryId && !category) throw new BadRequestException('Danh mục không khả dụng');
  const target = answers.targetId ? targets.find(t => t.id === answers.targetId) : null;
  if (answers.targetId && !target) throw new BadRequestException('Đối tượng không khả dụng');
  if (target && category && target.categoryId !== category.id) throw new BadRequestException('TARGET_CATEGORY_MISMATCH');
  if (target) category = categoryFor(target);

  if (!answers.targetId && !answers.categoryId) {
    const ai = await aiClient.diagnoseIncident(imageUrl, '', result.requestId);
    result.recognitionStatus = ['RECOGNIZED','AMBIGUOUS','UNKNOWN','INVALID_IMAGE','MODEL_UNAVAILABLE'].includes(ai.recognitionStatus)
      ? ai.recognitionStatus : 'MODEL_UNAVAILABLE';
    if (ai.engine === 'model') {
      result.source = result.decisionSource = 'model';
      const candidates = (Array.isArray(ai.targetCandidates) ? ai.targetCandidates : []).slice(0, 10);
      result.targetCandidates = candidates.flatMap(c => {
        const t = targetFor(c?.targetId), cat = categoryFor(t);
        if (!t || !cat || typeof c.similarity !== 'number' || !Number.isFinite(c.similarity) || c.similarity < .2 || c.similarity > 1) return [];
        return [{ targetId:t.id, targetName:t.name, targetCategory:cat.slug, categoryId:cat.id,
          categoryName:cat.name, similarity:c.similarity, rankingScore:c.rankingScore ?? c.similarity }];
      }).filter((c,i,all) => all.findIndex(v => v.targetId === c.targetId) === i);
      const suggested = result.recognitionStatus === 'RECOGNIZED'
        ? result.targetCandidates.find(c => c.targetId === targetFor(ai.suggestedTargetId)?.id) : null;
      if (suggested) {
        category = categories.find(c => c.id === suggested.categoryId);
        result.suggestedTargetId = suggested.targetId; result.suggestedTargetName = suggested.targetName;
        result.similarity = suggested.similarity; result.detectedLabels = [suggested.targetName];
      } else if (result.targetCandidates.length) result.recognitionStatus = 'AMBIGUOUS';
      else result.recognitionStatus = 'UNKNOWN';
      result.aiTargetOptions = result.targetCandidates.map(c => ({ id:c.targetId, name:c.targetName, categoryId:c.categoryId }));
    } else {
      result.status = 'unavailable'; result.source = result.decisionSource = 'unavailable';
      result.message = result.recognitionStatus === 'INVALID_IMAGE' ? 'Ảnh chưa hợp lệ. Chụp rõ một đối tượng hoặc chọn thủ công.' : 'AI chưa sẵn sàng. Bạn có thể chọn đối tượng thủ công.';
    }
  }
  if (category) {
    result.category = { id:category.id, name:category.name, slug:category.slug };
    result.suggestedCategoryId=category.id; result.suggestedCategoryName=category.name;
    if (result.status !== 'unavailable') result.status='needs_more_info';
  }
  // Ambiguous recognition may span categories. Do not hide those candidates.
  const visibleTargets = answers.categoryId && !target ? targets.filter(t => t.categoryId === category.id) : targets;
  result.availableTargets=visibleTargets.map(t => ({ id:t.id,name:t.name,slug:t.slug,categoryId:t.categoryId }));
  if (!target) {
    if (answers.serviceId) throw new BadRequestException('Vui lòng xác nhận đối tượng trước khi chọn dịch vụ.');
    return result;
  }
  result.target={id:target.id,name:target.name,slug:target.slug,categoryId:target.categoryId};
  result.suggestedTargetId=target.id; result.suggestedTargetName=target.name;
  result.requiresConfirmation=false; result.recognitionStatus='RECOGNIZED';
  const services=await prisma.service.findMany({
    where:{ targetId:target.id,categoryId:category.id,isActive:true,category:{isActive:true},target:{isActive:true} },
    orderBy:[{name:'asc'},{id:'asc'}],
  });
  const items=services.filter(s => s.isActive !== false && s.targetId === target.id && s.categoryId === category.id).map(s => ({...s,basePrice:s.basePrice==null?null:Number(s.basePrice),maxPrice:s.maxPrice==null?null:Number(s.maxPrice)}));
  result.services=result.availableServices=result.suggestedServices=items;
  result.message=items.length ? 'Chọn dịch vụ hiện có cho đối tượng đã xác nhận.' : 'Đối tượng này chưa có dịch vụ đang hoạt động.';
  if (!answers.serviceId) return result;
  const service=items.find(s => s.id === answers.serviceId && s.targetId === target.id && s.categoryId === category.id);
  if (!service) throw new BadRequestException('Dịch vụ không khả dụng hoặc không thuộc đối tượng.');
  const price=formatPriceRange(service.basePrice,service.maxPrice,service.unit);
  return {...result,status:'suggested',source:'manual',decisionSource:'manual',needsMoreInfo:false,
    requiresManualSelection:false,service,suggestedServiceId:service.id,suggestedServiceName:service.name,
    estimatedPriceMin:price.min,estimatedPriceMax:price.max,estimatedPriceRange:price,
    message:'Dịch vụ bạn đã chọn. Giá lấy từ danh mục hiện tại.'};
}

```


<!-- Source: 07-api-contracts.md -->

# API contracts

Khảo sát05/12/2026 Asia/Ho_Chi_Minh;working tree branch vanvi-update.

Trạng thái: VERIFIED_CODE=source;VERIFIED_DATABASE=DB;VERIFIED_RUNTIME=thực thi;VERIFIED_EXTERNAL=nguồn ngoài;INFERRED=suy luận;PROPOSED=đề xuất;UNKNOWN=chưa xác định;NOT_APPLICABLE. NOT VERIFIED=chưa kiểm.

## API contract — VERIFIED_CODE

Backend global prefix `/api` (server/src/main.js). @Public ở hai diagnosis routes override class guards; không giả định scan yêu cầu JWT. AI authenticated facade khác public Orders scan. Không gọi upload/analysis có thể ghi storage/order trong khảo sát. No dedicated customer scan history/AI feedback route found in active scan path; AIAnalysis model tồn tại nhưng resolveDiagnosis không ghi history. General feedback/order review khác AI recognition feedback.

| HTTP | Endpoint | Request | Response | Authentication | Controller | Service |
|---|---|---|---|---|---|---|
| POST | /api/orders/diagnose | JSON imageUrl,description?,answers?{categoryId,targetId,serviceId} | object response below | Public @Public | OrdersController.diagnose | OrdersService.diagnose→resolveDiagnosis |
| POST | /api/orders/diagnose-upload | multipart image,description,answers JSON,focusBox JSON | same + stored imageUrl | Public @Public | OrdersController.diagnoseUpload | DiagnosisUploadInterceptor→diagnose |
| GET | /api/service-categories | none | Category[] include active services | Public | ServicesController.getCategories | ServicesService |
| GET | /api/service-categories/tree | none | Category[]→targets[]→services[] active | Public | getCategoryTree | ServicesService |
| GET | /api/service-targets | categoryId? | Target[]+category+_count.services | Public | getTargets | ServicesService |
| GET | /api/services | categoryId?,targetId?,page?,limit?,search? | Service[] or{items,total,page,limit,hasMore} | Public | getServices | ServicesService |
| GET | /api/services/:id | id | Service+category+target or404 | Public | getServiceById | ServicesService |
| POST | /api/ai/analyze-incident | orderId?,imageUrl,description? | raw Python result | JWT | AiController.analyzeIncident | AiService→FastApiAiClient |
| POST | /api/ai/analyze-before-after | orderId?,beforeImageUrl,afterImageUrl | comparison result | JWT | AiController.analyzeBeforeAfter | AiService→FastApiAiClient |
| POST | /ai/v2/diagnose | file multipart or imageUrl JSON/Form,description? | DiagnosisV2Response | No auth guard | router.diagnose_v2 | recognize |
| POST | /ai/diagnose; /api/v1/ai/diagnose | legacy input | delegated DiagnosisV2Response | No auth guard | main.diagnose | diagnose_v2 |
| GET | /health; / | none | version,engine,models_loaded,weights_available | Public | main.health_check | app.state |
| GET | /ai/v2/catalog/status | none | source,version,updatedAt,targetCount,visualTargetCount | Public | router.catalog_status_endpoint | get_catalog_state |
| POST | /ai/v2/catalog/sync; /ai/sync-targets; /api/v1/ai/sync-targets | none | CatalogSyncResponse | Loopback client | sync_catalog_endpoint/main.sync_targets | reload_targets |
| POST | /ai/v2/internal/diagnose-debug | diagnose input + token header | {result,debug} | flag+dev/staging/test+token | diagnose_debug | diagnose_v2 |
| POST | /ai/compare-before-after; /api/v1/ai/analyze-before-after | JSON URLs or beforeFile/afterFile | CompareBeforeAfterResponse | No guard shown | main.compare_before_after | analyze_before_after_opencv |

## Backend actual response schema

resolveDiagnosis trả requestId,status(manual_selection|needs_more_info|suggested|unavailable),recognitionStatus(RECOGNIZED|AMBIGUOUS|UNKNOWN|INVALID_IMAGE|MODEL_UNAVAILABLE),source,decisionSource,modelVersion,modelInfo,imageUrl,issueDescription,confidence:null,similarity:number|null,requiresConfirmation,requiresManualSelection,needsMoreInfo,suggestedCategory/Target/ServiceId/Name,category,target,service,detectedLabels[],targetCandidates[],aiTargetOptions[],availableTargets[],availableCategories[],availableServices/suggestedServices/services[],optional message/estimatedPriceMin/Max/Range. Backend targetCandidate fields targetId,targetName,targetCategory,categoryId,categoryName,similarity,rankingScore. DTO below is not full input validation; validateDiagnosisInput also applies URL/answer constraints. Full executable response builder in06.


`server/src/modules/orders/dto/diagnose-order.dto.js` — VERIFIED_CODE

```javascript
import { IsNotEmpty, IsString, IsOptional, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DiagnoseOrderDto {
  @ApiProperty({
    type: String,
    description: 'URL HTTPS của ảnh đối tượng cần nhận diện',
    example: 'https://storage.fixgo.vn/issues/cb-chap-chay.jpg',
  })
  @IsString({ message: 'imageUrl phải là chuỗi ký tự hợp lệ' })
  @IsNotEmpty({ message: 'imageUrl không được để trống' })
  imageUrl;

  @ApiPropertyOptional({
    type: String,
    description: 'Ghi chú thủ công cho thợ; không dùng để chẩn đoán bằng AI',
    example: 'Aptomat tổng trong nhà bị nổ lép bép và bốc khói đen',
  })
  @IsOptional()
  @IsString({ message: 'description phải là chuỗi ký tự' })
  description;

  @ApiPropertyOptional({
    type: Object,
    description:
      'Xác nhận đối tượng/dịch vụ: categoryId, targetId, serviceId. Không nhận symptom/damage answers.',
  })
  @IsOptional()
  @IsObject()
  answers;
}

```

`ai-service/recommendation/schemas.py` — VERIFIED_CODE

```python
from typing import List, Optional, Literal, Dict, Any
from pydantic import BaseModel, Field

class CategoryCandidate(BaseModel):
    id: str
    slug: str
    name: str
    confidence: float
    provenance: str = 'category_support'

class TargetCandidate(BaseModel):
    targetId: str
    targetName: str
    targetCategory: str
    similarity: float
    rankingScore: float
    margin: Optional[float] = None
    comparisons: int = 0
    provenance: str = 'clip_global_cosine'

class DiagnosisV2Request(BaseModel):
    imageUrl: Optional[str] = None
    description: Optional[str] = ''

class DiagnosisV2Response(BaseModel):
    recognitionStatus: Literal['RECOGNIZED','AMBIGUOUS','UNKNOWN','INVALID_IMAGE','MODEL_UNAVAILABLE'] = 'MODEL_UNAVAILABLE'
    suggestedCategoryId: Optional[str] = None
    suggestedCategoryName: Optional[str] = None
    suggestedTargetId: Optional[str] = None
    suggestedTargetName: Optional[str] = None
    categoryCandidates: List[CategoryCandidate] = Field(default_factory=list)
    targetCandidates: List[TargetCandidate] = Field(default_factory=list)
    similarity: Optional[float] = None
    confidence: None = None  # No calibrated probability is available.
    detectedLabels: List[str] = Field(default_factory=list)
    requiresConfirmation: bool = True
    decision_source: str = 'unavailable'
    engine: str = 'unavailable'
    model_version: str = 'fixgo-object-v1'
    modelInfo: Dict[str, Any] = Field(default_factory=lambda: {'objectRecognition':'CLIP ViT-B/32', 'categoryClassification':'YOLOv8n-cls FixGo'})
    notes: str = ''

class CatalogSyncResponse(BaseModel):
    status: str
    version: str
    categoryCount: int
    targetCount: int

```
## Runtime GETs — VERIFIED_RUNTIME

Health200,categories200,targets200,catalogStatus200,Python openapi200. Full actual generated OpenAPI schemas and sanitized public responses stored runtime-evidence.json. source backend,targetCount70,visualTargetCount66. Other API rows VERIFIED_CODE/NOT RUN; authenticated order/storage mutations skipped.

## Error/timeout/limits — VERIFIED_CODE

10MiB image,one file,JPG/PNG/WebP MIME+magic. Python16Mpixels/min32side. focus crop child timeout5s,failure falls back original. Storage errors mapped400invalid/413size/502unavailable/504timeout. Python invalid image returns schema status INVALID_IMAGE (normally200),not necessarily HTTP400. Unknown/low-margin/model-down return candidate/manual states,confidence=null;multiple candidates are alternatives,not bbox objects.

Mobile upload45s;URL JSON30s;retry once only ERR_NETWORK local upload. Backend FastApiAiClient15s per route,v2 then legacy,aggregate can reach30s+overhead;mobile30s may expire first. Python remote fetch8s socket+bounded stream,up to4redirect attempts. App shared alert/manual fallback for network+timeout,not distinct timeout screen. No measured E2E latency guarantee.

## Supplementary route declarations (admin/upload/feedback)

Below is exhaustive decorator index for relevant controllers found, NOT RUN. Prefix/method/guards are actual source; administration dataset endpoints are separate from Customer inference. This index is evidence discovery, not permission to execute mutations.

### `server/src/modules/admin/admin-categories-v1.controller.js`

```text
39: @Controller('v1/admin/categories')
40: @UseGuards(JwtAuthGuard, RolesGuard)
41: @Roles('ADMIN')
53: @Get()
83: @Post()
94: @Put(':id')
106: @Patch(':id/toggle')
118: @Delete(':id')
```

### `server/src/modules/admin/admin-services-v1.controller.js`

```text
37: @Controller('v1/admin/services')
38: @UseGuards(JwtAuthGuard, RolesGuard)
39: @Roles('ADMIN')
50: @Get()
79: @Get('categories')
92: @Post()
103: @Put(':id')
115: @Patch(':id')
127: @Patch(':id/toggle')
141: @Delete(':id')
```

### `server/src/modules/admin/admin.controller.js`

```text
33: @Controller('admin')
34: @UseGuards(JwtAuthGuard, RolesGuard)
35: @Roles('ADMIN')
46: @Get('users')
65: @Get('users/:id')
73: @Post('users')
82: @Patch('users/:id')
90: @Delete('users/:id')
103: @Post('service-categories')
110: @Patch('service-categories/:id')
121: @Get('workers')
137: @Post('workers/:id/approve')
146: @Patch('workers/:id/approve')
155: @Post('workers/:id/reject')
164: @Patch('workers/:id/reject')
173: @Delete('workers/:id')
185: @Get('orders')
199: @Get('orders/:id')
208: @Patch('orders/:id/status')
221: @Patch('orders/:id/cancel')
229: @Delete('orders/:id')
240: @Get('service-categories')
246: @Get('services/targets')
254: @Post('services/targets/sync-ai')
260: @Post('services/targets')
267: @Patch('services/targets/:id')
274: @Patch('services/targets/:id/toggle')
281: @Delete('services/targets/:id')
288: @Get('services')
304: @Post('services')
311: @Patch('services/:id')
320: @Patch('services/:id/toggle')
329: @Delete('services/:id')
347: @Get('analytics/overview')
359: @Get('analytics/revenue')
373: @Get('analytics/services-distribution')
381: @Get('analytics/top-workers')
387: @Get('analytics/export')
403: @Get('settings')
411: @Patch('settings')
422: @Get('dashboard/overview')
436: @Get('stats')
```

### `server/src/modules/admin/dashboard-v1.controller.js`

```text
27: @Controller('v1/dashboard')
28: @UseGuards(JwtAuthGuard, RolesGuard)
29: @Roles('ADMIN')
41: @Get('overview')
63: @Get('activities')
81: @Get('service-distribution')
```

### `server/src/modules/ai/ai.controller.js`

```text
18: @UseGuards(JwtAuthGuard)
20: @Controller('ai')
27: @Post('verify-face')
38: @Post('analyze-before-after')
49: @Post('analyze-incident')
```

### `server/src/modules/ai01-review/ai01-permissions.controller.js`

```text
9: @ApiTags('admin-ai01-permissions') @ApiBearerAuth() @Controller('admin/ai01/permissions') @UseGuards(JwtAuthGuard,RolesGuard,Ai01AuthConfigurationGuard) @Roles('ADMIN') @Dependencies(Ai01PermissionsService)
12: @Get() @ApiOperation({summary:'Tài khoản Admin thật và vai trò AI; ADMIN active, không cần bootstrap'}) @Bind(Req(),Query())
14: @Post('grant') @ApiOperation({summary:'Cấp vai trò AI cho user khác, không tự cấp, không đổi DB'}) @ApiBody({type:GrantAi01PermissionDto}) @Bind(Req(),Body())
16: @Post('revoke') @ApiOperation({summary:'Thu hồi vai trò AI, giữ nguyên lịch sử'}) @ApiBody({type:RevokeAi01PermissionDto}) @Bind(Req(),Body())
```

### `server/src/modules/ai01-review/ai01-review.controller.js`

```text
16: @Controller('admin/ai01')
17: @UseGuards(JwtAuthGuard, Ai01AuthConfigurationGuard)
21: @Get('access') @ApiOperation({ summary: 'Vai trò AI của authenticated FixGo principal; không tự cấp quyền' })
23: @Get('data/:operation') @ApiOperation({ summary: 'Đọc dữ liệu AI-01 theo quyền; reviewer chỉ thấy bản của mình' })
25: @Post('actions/:operation') @ApiOperation({ summary: 'Quyết định của user FixGo; gọi approval gate TASK 03C' }) @ApiBody({ type: ReviewActionDto })
27: @Get('dataset/limits') @UseGuards(RolesGuard) @Roles('ADMIN')
30: @Post('dataset/preview') @UseGuards(RolesGuard) @Roles('ADMIN')
38: @Get('dataset/batches/:batchId') @UseGuards(RolesGuard) @Roles('ADMIN')
41: @Post('dataset/batches/:batchId/validate') @UseGuards(RolesGuard) @Roles('ADMIN')
44: @Post('dataset/batches/:batchId/items/:itemId') @UseGuards(RolesGuard) @Roles('ADMIN')
47: @Post('dataset/images')
48: @UseGuards(RolesGuard) @Roles('ADMIN')
58: @Get('images/:imageId') @ApiOperation({ summary: 'Ảnh pilot có JWT và quyền AI; không trả filesystem path' })
60: @Get('images/:imageId/related/:memberId') @ApiOperation({ summary: 'Ảnh family chỉ cho điều phối/phân xử' })
62: @Get('exports/:file') @ApiOperation({ summary: 'Tải approved artifact đã kiểm hash, chỉ Coordinator' })
64: @Get('solo/images/:imageId') @ApiOperation({ summary: 'Ảnh chế độ một người; chỉ Admin active' })
66: @Get('solo/images/:imageId/related/:memberId')
68: @Get('solo/exports/:file') @ApiOperation({ summary: 'Bản xuất solo-development; không phải GT độc lập' })
70: @Get('fast/images/:imageId') @ApiOperation({ summary: 'Ảnh gán nhãn nhanh phát triển; chỉ Admin active' })
72: @Get('fast/exports/:file') @ApiOperation({ summary: 'Tải solo-development đã kiểm hash và audit; chỉ Admin chủ bản xuất' })
74: @Get('fast/quality/images/:imageId') @ApiOperation({ summary: 'Ảnh bản sao quality cho Admin sửa bbox; không sửa raw' })
```

### `server/src/modules/feedback/admin-feedback.controller.js`

```text
12: @Controller('admin/feedback')
13: @UseGuards(JwtAuthGuard, RolesGuard)
14: @Roles('ADMIN')
21: @Get()
28: @Get(':id')
35: @Patch(':id/read')
42: @Post(':id/reply')
```

### `server/src/modules/feedback/feedback.controller.js`

```text
10: @Controller('feedback')
11: @UseGuards(JwtAuthGuard, RolesGuard)
12: @Roles('CUSTOMER', 'WORKER')
19: @Post()
26: @Get('my')
```

### `server/src/modules/services/services.controller.js`

```text
14: @Controller()
21: @Get('service-categories')
30: @Get('service-categories/tree')
39: @Get('service-targets')
50: @Get('services')
65: @Get('services/:id')
```



## Validation và AI01 dispatch contract bổ sung


`server/src/modules/orders/diagnosis/diagnosis-input-validator.js` — VERIFIED_CODE

```javascript
import { BadRequestException } from '@nestjs/common';
import { isIP } from 'node:net';

export function validateDiagnosisInput(input) {
  const {imageUrl,description='',answers={}}=input || {};
  if (typeof imageUrl!=='string' || imageUrl.length>4096 || typeof description!=='string' || description.length>5000 || !answers || typeof answers!=='object' || Array.isArray(answers))
    throw new BadRequestException('Dữ liệu nhận diện không hợp lệ');
  try {
    const url=new URL(imageUrl);
    const allowedHosts=(process.env.AI_IMAGE_ALLOWED_HOSTS || 'res.cloudinary.com').split(',').map(h=>h.trim().toLowerCase()).filter(Boolean);
    if(!allowedHosts.includes(url.hostname.toLowerCase()) || url.protocol!=='https:' || url.username || url.password || (url.port && url.port!=='443') || isIP(url.hostname.replace(/^\[|\]$/g,'')) || !url.hostname.includes('.') || /(^|\.)(localhost|local|internal|test)$/i.test(url.hostname)) throw new Error();
  } catch { throw new BadRequestException('Ảnh phải là URL HTTPS công khai hợp lệ.'); }
  for(const [key,value] of Object.entries(answers)) {
    if(!['categoryId','targetId','serviceId'].includes(key) || typeof value!=='string' || !value || value.length>100)
      throw new BadRequestException('Câu trả lời không hợp lệ');
  }
  if(answers.serviceId && !answers.targetId) throw new BadRequestException('Vui lòng xác nhận đối tượng trước');
}

```

`server/src/modules/ai01-review/ai01-review.controller.js` — VERIFIED_CODE

```javascript
import { datasetStorage, datasetLimits, datasetFileFilter } from './dataset-upload';
import { DatasetOptionsDto } from './dto/dataset-options.dto';
import { Ai01AuthConfigurationGuard } from './ai01-auth-configuration.guard';
import { Controller, Get, Post, Req, Res, Param, Query, Body, Bind, UseGuards, Dependencies, UseInterceptors, UploadedFile, UploadedFiles, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiBody, ApiConsumes, ApiResponse } from '@nestjs/swagger';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Ai01ReviewService } from './ai01-review.service';
import { ImportImageDto } from './dto/import-image.dto';
import { ReviewActionDto } from './dto/review-action.dto';
@ApiTags('admin-ai01-review')
@ApiBearerAuth()
@Controller('admin/ai01')
@UseGuards(JwtAuthGuard, Ai01AuthConfigurationGuard)
@Dependencies(Ai01ReviewService)
export class Ai01ReviewController {
  constructor(service) { this.service = service; }
  @Get('access') @ApiOperation({ summary: 'Vai trò AI của authenticated FixGo principal; không tự cấp quyền' })
  @Bind(Req()) access(req) { return { success: true, data: this.service.access(req.user) }; }
  @Get('data/:operation') @ApiOperation({ summary: 'Đọc dữ liệu AI-01 theo quyền; reviewer chỉ thấy bản của mình' })
  @Bind(Req(), Param('operation'), Query()) async read(req, op, query) { return { success: true, data: await this.service.read(req.user, op, query) }; }
  @Post('actions/:operation') @ApiOperation({ summary: 'Quyết định của user FixGo; gọi approval gate TASK 03C' }) @ApiBody({ type: ReviewActionDto })
  @Bind(Req(), Param('operation'), Body()) async mutate(req, op, body) { return { success: true, data: await this.service.mutate(req.user, op, body) }; }
  @Get('dataset/limits') @UseGuards(RolesGuard) @Roles('ADMIN')
  @ApiOperation({summary:'Giới hạn nhập dataset hiện hành'})
  @Bind(Req()) datasetLimits(req) { this.service.principal(req.user,'fast_dataset_limits'); return {success:true,data:datasetLimits()}; }
  @Post('dataset/preview') @UseGuards(RolesGuard) @Roles('ADMIN')
  @ApiOperation({summary:'Kiểm tra ZIP/ảnh và metadata; chỉ staging, chưa nhập vào thư viện'})
  @ApiConsumes('multipart/form-data')
  @ApiBody({schema:{type:'object',properties:{files:{type:'array',items:{type:'string',format:'binary'}},categoryId:{type:'string'},targetId:{type:'string'},sourceType:{type:'string'},sourceReference:{type:'string'},rightsType:{type:'string'},rightsEvidence:{type:'string'},groupKey:{type:'string'},generatorTool:{type:'string'},generatedAt:{type:'string'},prompt:{type:'string'},datasetName:{type:'string'},developmentOnly:{type:'boolean'},classMapping:{type:'string',description:'JSON map class ID → {kind,label}'}}}})
  @ApiResponse({status:201,description:'Bản xem trước theo từng ảnh; chưa xác nhận nhãn'})
  @ApiResponse({status:413,description:'Vượt giới hạn upload, ZIP hoặc số ảnh'})
  @UseInterceptors(FilesInterceptor('files',500,{storage:datasetStorage,limits:{fileSize:datasetLimits().maxUploadBytes,files:500,fields:16,fieldSize:64000,parts:516},fileFilter:datasetFileFilter}))
  @Bind(Req(),UploadedFiles(),Body()) async datasetPreview(req,files,body) { return {success:true,data:await this.service.previewDataset(req.user,files,body)}; }
  @Get('dataset/batches/:batchId') @UseGuards(RolesGuard) @Roles('ADMIN')
  @ApiOperation({summary:'Khôi phục tiến trình nhập dataset của chính Admin'})
  @Bind(Req(),Param('batchId')) async datasetStatus(req,id) { return {success:true,data:await this.service.datasetOperation(req.user,'status',id)}; }
  @Post('dataset/batches/:batchId/validate') @UseGuards(RolesGuard) @Roles('ADMIN')
  @ApiOperation({summary:'Kiểm tra lại class mapping/danh mục trước khi xác nhận nhập'}) @ApiBody({type:DatasetOptionsDto})
  @Bind(Req(),Param('batchId'),Body()) async datasetValidate(req,id,body) { return {success:true,data:await this.service.datasetOperation(req.user,'validate',id,null,body)}; }
  @Post('dataset/batches/:batchId/items/:itemId') @UseGuards(RolesGuard) @Roles('ADMIN')
  @ApiOperation({summary:'Nhập một ảnh đã kiểm tra; gọi tuần tự, idempotent và có thể tiếp tục sau gián đoạn'})
  @Bind(Req(),Param('batchId'),Param('itemId')) async datasetCommit(req,id,item) { return {success:true,data:await this.service.datasetOperation(req.user,'commit',id,item)}; }
  @Post('dataset/images')
  @UseGuards(RolesGuard) @Roles('ADMIN')
  @ApiOperation({summary:'Thêm ảnh phát triển vào vùng dataset riêng; chưa xác nhận nhãn hoặc quyền xuất'})
  @ApiConsumes('multipart/form-data')
  @ApiBody({schema:{type:'object',required:['image','uploadId','categoryId','sourceType','sourceReference','rightsType','rightsEvidence','groupKey','developmentOnly'],properties:{image:{type:'string',format:'binary'},uploadId:{type:'string',format:'uuid'},categoryId:{type:'string',format:'uuid'},targetId:{type:'string'},sourceType:{type:'string',enum:['own_photo','licensed','permission']},sourceReference:{type:'string'},rightsType:{type:'string',enum:['owned','licensed','permission']},rightsEvidence:{type:'string'},groupKey:{type:'string'},developmentOnly:{type:'boolean'}}}})
  @ApiResponse({status:201,description:'Đã nhập hoặc tìm thấy ảnh trùng; ảnh mới còn quarantine'})
  @ApiResponse({status:413,description:'Ảnh tối đa 10 MB'})
  @UseInterceptors(FileInterceptor('image',{storage:memoryStorage(),limits:{fileSize:10*1024*1024,files:1,fields:12,fieldSize:10000,parts:14},fileFilter:(_req,file,cb)=>cb(['image/jpeg','image/png','image/webp'].includes(file.mimetype)?null:new BadRequestException('Chỉ nhận JPG, PNG hoặc WebP.'),true)}))
  @Bind(Req(), UploadedFile(), Body()) async importImage(req,file,body) {
    return {success:true,data:await this.service.importImage(req.user,file,body)};
  }
  @Get('images/:imageId') @ApiOperation({ summary: 'Ảnh pilot có JWT và quyền AI; không trả filesystem path' })
  @Bind(Req(), Param('imageId'), Res()) async image(req, imageId, res) { return this.send(res, await this.service.binary(req.user, 'image', { imageId })); }
  @Get('images/:imageId/related/:memberId') @ApiOperation({ summary: 'Ảnh family chỉ cho điều phối/phân xử' })
  @Bind(Req(), Param('imageId'), Param('memberId'), Res()) async relatedImage(req, imageId, memberId, res) { return this.send(res, await this.service.binary(req.user, 'related_image', { imageId, memberId })); }
  @Get('exports/:file') @ApiOperation({ summary: 'Tải approved artifact đã kiểm hash, chỉ Coordinator' })
  @Bind(Req(), Param('file'), Res()) async download(req, file, res) { return this.send(res, await this.service.binary(req.user, 'download', { file })); }
  @Get('solo/images/:imageId') @ApiOperation({ summary: 'Ảnh chế độ một người; chỉ Admin active' })
  @Bind(Req(), Param('imageId'), Res()) async soloImage(req, imageId, res) { return this.send(res, await this.service.binary(req.user, 'solo_image', { imageId })); }
  @Get('solo/images/:imageId/related/:memberId')
  @Bind(Req(), Param('imageId'), Param('memberId'), Res()) async soloRelated(req, imageId, memberId, res) { return this.send(res, await this.service.binary(req.user, 'solo_related_image', { imageId, memberId })); }
  @Get('solo/exports/:file') @ApiOperation({ summary: 'Bản xuất solo-development; không phải GT độc lập' })
  @Bind(Req(), Param('file'), Res()) async soloDownload(req, file, res) { return this.send(res, await this.service.binary(req.user, 'solo_download', { file })); }
  @Get('fast/images/:imageId') @ApiOperation({ summary: 'Ảnh gán nhãn nhanh phát triển; chỉ Admin active' })
  @Bind(Req(), Param('imageId'), Res()) async fastImage(req, imageId, res) { return this.send(res, await this.service.binary(req.user, 'fast_image', { imageId })); }
  @Get('fast/exports/:file') @ApiOperation({ summary: 'Tải solo-development đã kiểm hash và audit; chỉ Admin chủ bản xuất' })
  @Bind(Req(), Param('file'), Res()) async fastDownload(req, file, res) { return this.send(res, await this.service.binary(req.user, 'fast_download', { file })); }
  @Get('fast/quality/images/:imageId') @ApiOperation({ summary: 'Ảnh bản sao quality cho Admin sửa bbox; không sửa raw' })
  @Bind(Req(), Param('imageId'), Res()) async qualityImage(req, imageId, res) { return this.send(res, await this.service.binary(req.user, 'fast_quality_image', { imageId })); }
  send(res, output) {
    res.setHeader('Content-Type', output.contentType); res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Content-Type-Options', 'nosniff');
    if (output.filename) res.setHeader('Content-Disposition', `attachment; filename="${output.filename}"`);
    return res.send(Buffer.from(output.binary, 'base64'));
  }
}

```

AI01 data/actions có operation dispatch động; exact per-operation response không có một DTO/schema chung. Các nhánh service và permission riêng cần được kiểm khi lựa chọn tái sử dụng, NOT VERIFIED runtime trong khảo sát. Các endpoint review/import/export không phải Customer scan analysis history.



`server/src/modules/ai01-review/dto/ai01-permission.dto.js` — VERIFIED_CODE

```javascript
import { IsUUID, IsString, IsBoolean, IsIn, MinLength, MaxLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { AI01_ROLES } from '../ai01-policy';
export class RevokeAi01PermissionDto {
  @ApiProperty({type:String,description:'User FixGo đích; actor luôn lấy từ JWT'}) @IsUUID() targetUserId;
  @ApiProperty({type:String,description:'Lý do cấp/thu hồi quyền'}) @IsString() @MinLength(5) @MaxLength(2000) reason;
  @ApiProperty({type:String,description:'Revision policy người quản trị đã đọc'}) @Matches(/^[a-f0-9]{64}$/) expectedRevision;
}
export class GrantAi01PermissionDto extends RevokeAi01PermissionDto {
  @ApiProperty({type:String,enum:AI01_ROLES}) @IsIn(AI01_ROLES) role;
  @ApiProperty({type:Boolean,description:'Chuyên môn đã được người quản trị xác minh'}) @IsBoolean() expert;
}

```



`server/src/modules/ai01-review/dto/dataset-options.dto.js` — VERIFIED_CODE

```javascript
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsIn, IsUUID, IsOptional, MaxLength, IsBoolean, Equals, IsObject, ValidateIf } from 'class-validator';
import { Transform } from 'class-transformer';
export class DatasetOptionsDto {
 @ApiPropertyOptional({type:String,enum:['auto','csv','jsonl']}) @IsIn(['auto','csv','jsonl']) metadataSource='auto';
 @ApiPropertyOptional({type:String,format:'uuid'}) @ValidateIf((_o,v)=>v!=='' && v!==undefined) @IsUUID() categoryId='';
 @ApiPropertyOptional({type:String}) @IsOptional() @IsString() @MaxLength(100) targetId='';
 @ApiPropertyOptional({type:String,enum:['','roboflow','own_photo','licensed','permission','synthetic_ai']}) @IsIn(['','roboflow','own_photo','licensed','permission','synthetic_ai']) sourceType='';
 @ApiPropertyOptional({type:String}) @IsString() @MaxLength(3000) sourceReference='';
 @ApiPropertyOptional({type:String,enum:['','owned','licensed','permission']}) @IsIn(['','owned','licensed','permission']) rightsType='';
 @ApiPropertyOptional({type:String}) @IsString() @MaxLength(3000) rightsEvidence='';
 @ApiPropertyOptional({type:String}) @IsString() @MaxLength(200) groupKey='';
 @ApiPropertyOptional({type:String}) @IsOptional() @IsString() @MaxLength(200) generatorTool='';
 @ApiPropertyOptional({type:String}) @IsOptional() @IsString() @MaxLength(40) generatedAt='';
 @ApiPropertyOptional({type:String}) @IsOptional() @IsString() @MaxLength(10000) prompt='';
 @ApiPropertyOptional({type:String,description:'Tên dataset hiển thị'}) @IsOptional() @IsString() @MaxLength(200) datasetName='';
 @ApiPropertyOptional({type:'object',additionalProperties:{type:'object',required:['kind','label'],properties:{kind:{type:'string',enum:['object','sign']},label:{type:'string'}}},description:'Mapping class YOLO sang kind object/sign và ID taxonomy/code dấu hiệu'})
 @IsOptional() @Transform(({value})=>{if(typeof value!=='string')return value;try{return JSON.parse(value);}catch{return value;}}) @IsObject() classMapping={};
 @ApiProperty({type:Boolean}) @Transform(({value})=>value==='true'?true:value==='false'?false:value) @IsBoolean() @Equals(true) developmentOnly;
}

```



`server/src/modules/ai01-review/dto/import-image.dto.js` — VERIFIED_CODE

```javascript
import {IsString,IsIn,IsUUID,MaxLength,MinLength,IsBoolean,Equals,IsOptional} from 'class-validator';
import {ApiProperty,ApiPropertyOptional} from '@nestjs/swagger';
import {Transform} from 'class-transformer';
export class ImportImageDto {
 @ApiProperty() @IsUUID() uploadId;
 @ApiProperty() @IsUUID() categoryId;
 @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) targetId='';
 @ApiProperty({enum:['own_photo','licensed','permission']}) @IsIn(['own_photo','licensed','permission']) sourceType;
 @ApiProperty() @IsString() @MinLength(3) @MaxLength(3000) sourceReference;
 @ApiProperty({enum:['owned','licensed','permission']}) @IsIn(['owned','licensed','permission']) rightsType;
 @ApiProperty() @IsString() @MinLength(3) @MaxLength(3000) rightsEvidence;
 @ApiProperty({description:'Mã cùng thiết bị/phiên chụp; dùng chung cho các ảnh liên quan'}) @IsString() @MinLength(3) @MaxLength(200) groupKey;
 @ApiProperty({description:'Xác nhận ảnh phát triển, không thuộc bộ test/benchmark độc lập'})
 @Transform(({value})=>value==='true'?true:value==='false'?false:value) @IsBoolean() @Equals(true) developmentOnly;
}

```



`server/src/modules/ai01-review/dto/label-browser-query.dto.js` — VERIFIED_CODE

```javascript
import { Type } from 'class-transformer';
import { IsOptional, IsString, MaxLength, IsInt, Min, Max, IsIn, IsUUID, Matches } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class LabelBrowserQueryDto {
  @ApiPropertyOptional({default:1}) @Type(()=>Number) @IsInt() @Min(1) @Max(100000)
  page = 1;
  @ApiPropertyOptional({default:12,maximum:50}) @Type(()=>Number) @IsInt() @Min(1) @Max(50)
  pageSize = 12;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100)
  q;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  category;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  target;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  status;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  dataset;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  sourceLabel;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  sourceType;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  sign;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  labelType;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  quality;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  bbox;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  imageType;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  duplicate;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  queue;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  priority;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  usage;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  quick;
  @ApiPropertyOptional({enum:['id','status','priority']}) @IsOptional() @IsIn(['id','status','priority'])
  sort;
  @ApiPropertyOptional({enum:['asc','desc']}) @IsOptional() @IsIn(['asc','desc'])
  direction;
  @ApiPropertyOptional() @IsOptional() @IsUUID()
  queueId;
  @ApiPropertyOptional() @IsOptional() @Matches(/^img-\d{5}$/)
  imageId;
  @ApiPropertyOptional({enum:['next','previous']}) @IsOptional() @IsIn(['next','previous'])
  move;
}

```



`server/src/modules/ai01-review/dto/review-action.dto.js` — VERIFIED_CODE

```javascript
import { IsObject, IsDefined } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class ReviewActionDto {
  @ApiProperty({ description: 'Nội dung quyết định review; danh tính lấy từ JWT, không chấp nhận reviewerId/role.', type: Object })
  @IsDefined({ message: 'Cần nội dung quyết định review.' })
  @IsObject({ message: 'Nội dung quyết định phải là object.' })
  payload;
}

```


<!-- Source: 08-customer-app-flow.md -->

# Customer App flow và model integration

Khảo sát05/12/2026 Asia/Ho_Chi_Minh;working tree branch vanvi-update.

Trạng thái: VERIFIED_CODE=source;VERIFIED_DATABASE=DB;VERIFIED_RUNTIME=thực thi;VERIFIED_EXTERNAL=nguồn ngoài;INFERRED=suy luận;PROPOSED=đề xuất;UNKNOWN=chưa xác định;NOT_APPLICABLE. NOT VERIFIED=chưa kiểm.

## Current user flow — VERIFIED_CODE

HomeScreen.handleScanPress mở AiScanModal qua AiBanner. useAiScanFlow dùng local React useState/useRef; không model mobile. API shared apiClient/Axios; Zustand/React Query package có nhưng scan progress là state hook. Camera/library expo-image-picker permission+quality.85→focus screen→user crop→upload;crop backend,Cloudinary storage,Python URL inference. AiScanResultStep hiển thị object/category/labels/candidates/manual choices;không %confidence. DiagnosisChoices confirm target→diagnose answers.targetId→active services→select service→diagnose answers.serviceId→suggested.

HomeScreen.handleConfirmAiBooking checks phone/status/categoryId/serviceId→router.push `/(user)/booking/create-booking` với category/target/service ID/name,price,imageUrl,note. useBooking/bookingService tiếp tục POST orders,backend requires actor CUSTOMER. Không tạo đơn trong khảo sát.

```mermaid
sequenceDiagram
 participant U as Khách
 participant M as Expo Home/AiScanModal
 participant B as NestJS Orders
 participant S as Cloudinary
 participant P as FastAPI
 participant D as PostgreSQL
 U->>M: Mở AI, camera/library, chọn focus
 M->>B: POST diagnose-upload image+focusBox
 B->>S: Validate/crop/upload
 S-->>B: imageUrl
 B->>D: Active category/targets
 B->>P: POST /ai/v2/diagnose imageUrl
 P->>S: Fetch ảnh HTTPS
 P-->>B: Object candidates/status/cosine
 B-->>M: DB validated target candidates
 U->>M: Confirm target
 M->>B: POST diagnose answers.targetId
 B->>D: Query active services for target/category
 B-->>M: availableServices
 U->>M: Select service
 M->>B: POST diagnose targetId+serviceId
 B->>D: Validate service/get price
 B-->>M: status suggested + selected service
 U->>M: Confirm booking
 M->>M: Navigate create-booking
 Note over M,D: Actual order creation not executed in survey
```

## UI state

| Feature | Status | Evidence |
|---|---|---|
| Camera | IMPLEMENTED(code);device NOT VERIFIED | useAiScanFlow.handleLaunchCamera |
| Image Picker | IMPLEMENTED | handleLaunchLibrary |
| Preview/user crop | IMPLEMENTED | AiScanModal focus/selectedImageUri |
| Loading | IMPLEMENTED | scanning messages |
| Model Bounding Box | NOT IMPLEMENTED | contract no boxes;focus user crop |
| Detected Object | IMPLEMENTED | AiScanResultStep objectTitle/labels |
| Calibrated confidence score | NOT IMPLEMENTED | confidence=null |
| Multiple objects | PARTIAL | alternative candidates/manual focus,no instance detections |
| Service recommendation/selection | IMPLEMENTED | DiagnosisChoices/ServiceRecommendationSection |
| Low confidence | IMPLEMENTED as ambiguity/manual | AMBIGUOUS status |
| No detection | IMPLEMENTED | UNKNOWN/manual/retake |
| Invalid Image | IMPLEMENTED | INVALID_IMAGE |
| Network error | IMPLEMENTED | catch Alert+unavailable/manual |
| Timeout | PARTIAL | timeout config/shared alert,not distinct UI |
| Manual object selection | IMPLEMENTED | TargetCandidateSection/DiagnosisChoices |
| Booking navigation | IMPLEMENTED;live E2E NOT VERIFIED | handleConfirmAiBooking |

## Model integration — INFERRED/PROPOSED

Same-contract classifier category weights may preserve App but do not add70object detector classes. Detection weights cannot replace category classifier blindly: router reads probs. CLIP not interchangeable YOLO .pt. New detector needs AI loader+pre/postprocess+class-index→targetUUID adapter/manifest. Backend active relationship validation and service listing reusable. Keeping object-only candidate response may preserve API/App mostly;boxes/multi-instance require API/backend/UI extension. DB migration conditional on metadata registry decision,not inherently required for file manifest. Service inference remains manual catalog selection unless separately specified;do not infer diagnosis capability from detector.

## Mobile contract exact source


`customer-app/src/services/api/ai.types.ts` — VERIFIED_CODE

```typescript
export interface FocusBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CandidateItem {
  id: string;
  name: string;
  slug?: string;
  confidence: number;
  provenance?: string;
}

export interface TargetCandidateItem {
  targetId: string;
  targetName: string;
  targetCategory: string;
  similarity?: number;
  confidence?: number | null;
  rankingScore?: number;
  provenance?: string;
}

export interface SuggestedServiceItem {
  targetId?: string;
  id: string;
  name: string;
  slug?: string;
  basePrice: number;
  maxPrice?: number | null;
  unit?: string;
  confidence?: number | null;
  rankingScore?: number;
  matchScore?: number;
  reason?: string;
  provenance?: string;
}

export interface AiDiagnosisResponse {
  requestId: string;
  hasMore?: boolean;
  status: 'suggested' | 'needs_more_info' | 'manual_selection' | 'unavailable';
  source: 'model' | 'manual' | 'unavailable';
  suggestedCategoryId: string | null;
  categoryName: string;
  suggestedTargetId?: string | null;
  suggestedTargetName?: string | null;
  suggestedServiceId: string | null;
  suggestedServiceName: string | null;
  confidence: number | null;
  detectedLabels: string[];
  recognitionStatus?: 'RECOGNIZED' | 'AMBIGUOUS' | 'UNKNOWN' | 'INVALID_IMAGE' | 'MODEL_UNAVAILABLE';
  similarity?: number | null;
  requiresConfirmation?: boolean;
  issueDescription?: string;
  target?: { id: string; name: string; slug?: string; categoryId?: string } | null;
  services?: SuggestedServiceItem[];
  needsMoreInfo?: boolean;
  decisionSource?: string;
  modelVersion?: string;
  reasonCodes?: string[];
  estimatedPriceRange: { min: number; max: number | null; formatted?: string } | null;
  estimatedPrice: { min: number | null; max: number | null };
  notes: string;
  imageUrl: string;
  requiresManualSelection: boolean;
  categoryCandidates?: CandidateItem[];
  targetCandidates?: TargetCandidateItem[];
  availableCategories: Array<{ id: string; name: string; basePrice: number }>;
  aiTargetOptions?: Array<{ id: string; name: string; slug?: string }>;
  availableTargets?: Array<{ id: string; name: string; slug?: string; categoryId: string }>;
  availableServices: Array<{ id: string; name: string; basePrice: number; unit?: string }>;
  suggestedServices?: SuggestedServiceItem[];
}

```


<!-- Source: 09-existing-dataset-and-training.md -->

# Existing dataset và training

Khảo sát05/12/2026 Asia/Ho_Chi_Minh;working tree branch vanvi-update.

Trạng thái: VERIFIED_CODE=source;VERIFIED_DATABASE=DB;VERIFIED_RUNTIME=thực thi;VERIFIED_EXTERNAL=nguồn ngoài;INFERRED=suy luận;PROPOSED=đề xuất;UNKNOWN=chưa xác định;NOT_APPLICABLE. NOT VERIFIED=chưa kiểm.

## Local dataset — VERIFIED_RUNTIME/CODE

ai-service/dataset ImageFolder classification,1200images,654unique SHA256,210hashgroups trùng xuyên splits. Label là class folder;không YOLO bbox dataset/data.yaml tại root này. Negative other_unclear synthetic không đại diện real OOD. Source generator ai-service/training/prepare_dataset.py OpenCV synthetic;quyền/provenance từng ảnh UNKNOWN. Không visually review/decode toàn bộ hoặc đo near-duplicates trong khảo sát;exact hashes đã tính toàn bộ.

| Split/class | Images |
|---|---|
| val/dien_lanh | 40 |
| val/thiet_bi | 40 |
| val/other_unclear | 40 |
| val/sua_nuoc | 40 |
| val/lam_vuon | 40 |
| val/sua_dien | 40 |
| train/dien_lanh | 140 |
| train/thiet_bi | 140 |
| train/other_unclear | 140 |
| train/sua_nuoc | 140 |
| train/lam_vuon | 140 |
| train/sua_dien | 140 |
| test/dien_lanh | 20 |
| test/thiet_bi | 20 |
| test/other_unclear | 20 |
| test/sua_nuoc | 20 |
| test/lam_vuon | 20 |
| test/sua_dien | 20 |

Train840/val240/test120;each class140/40/20;6classes thiếu giup_viec. train.cache không bbox annotation. Bounding-box annotation count0 trong layout classification.

## Training scripts/artifacts — VERIFIED_CODE + safe metadata

train.py train_model default15epochs,imgsz224,batch16,lr.01;CLI default10epochs. Actual saved args fixgo_cls_v1:5epochs,batch16,imgsz224,pretrained yolov8n-cls.pt,optimizer auto,seed0. Results5rows top1/top5=1.0,không independent performance bởi leakage/synthetic. best/last.pt+plots tồn tại. Current train.py blocks invalid split/leak before model creation và deployed weight overwrite;không chạy training entrypoint.

server/scripts/ai01/train_prepared.py có checksum,source supervision,exact/pixel/phash/leakageGroup checks,YOLO coordinate/class validation,object_detection/visible_sign_detection/category_classification tasks. Chỉ train khi --execute-train+acknowledgement+local weights+new output,CPU/workers0;không production copy. Đây là pipeline có thật,cần tái dùng,không được kết luận training chưa tồn tại.

ai-service/training/visual_service_training.py có bbox journal hashchain/source rights/object-sign completeness/groups/negatives/export gates. Trial minimum20train5valimages/class,2train1valgroups/class,5train2valnegatives;trial thresholds không production quality guarantee. scripts/ai-data-02 train/evaluate/audit/exporter/source_profiles/label_review_store/studio có thật. Observer release/manifests/evals10general signs+1crack hiện PILOT_AI_UNVERIFIED;không active scan. Packaging versions không chứng minh fresh training. train_colab.ipynb tồn tại,NOT RUN/cloud quota UNKNOWN.

## External referenced paths — VERIFIED_CODE/RUNTIME

scripts/ai-data-02/multiservice_data.py/train_signs_trial.py tham chiếu `/home/vanvi/Work/datasetai`;path hiện KHÔNG TỒN TẠI. Raw sources,YOLO labels,license,source journals ở đó NOT VERIFIED. Không lấy số historical docs làm current actual image counts. Existing observer weights/evaluation không đủ full reproducibility khi raw missing.

## Dataset/training/evaluation artifact inventory

| Path | Bytes |
|---|---|
| ai-service/training/prepare_dataset.py | 8222 |
| ai-service/training/train.py | 3157 |
| ai-service/training/train_colab.ipynb | 5367 |
| ai-service/training/visual_service_training.py | 13931 |
| ai-service/runs/classify/fixgo_cls_v1/args.yaml | 1793 |
| ai-service/runs/classify/fixgo_cls_v1/confusion_matrix.png | 132768 |
| ai-service/runs/classify/fixgo_cls_v1/confusion_matrix_normalized.png | 133448 |
| ai-service/runs/classify/fixgo_cls_v1/results.csv | 407 |
| ai-service/runs/classify/fixgo_cls_v1/results.png | 104027 |
| scripts/ai-data-02/audit_observable_labels.py | 3654 |
| scripts/ai-data-02/audit_yolo_zip.py | 4780 |
| scripts/ai-data-02/autolabel.py | 19740 |
| scripts/ai-data-02/batch.py | 17185 |
| scripts/ai-data-02/build_multiservice_trial.py | 12006 |
| scripts/ai-data-02/build_reviewed_scope_packs.py | 6106 |
| scripts/ai-data-02/core.py | 15616 |
| scripts/ai-data-02/evaluate_crack_specialist.py | 7307 |
| scripts/ai-data-02/evaluate_multiservice_trial.py | 7153 |
| scripts/ai-data-02/evaluate_observable_v2.py | 8142 |
| scripts/ai-data-02/evaluate_observer_challenge.py | 9957 |
| scripts/ai-data-02/evaluate_signs_trials.py | 3765 |
| scripts/ai-data-02/exporter.py | 10293 |
| scripts/ai-data-02/external_crack_test.py | 12494 |
| scripts/ai-data-02/freeze_observer_challenge.py | 4671 |
| scripts/ai-data-02/grounding.py | 13076 |
| scripts/ai-data-02/grounding_catalog.py | 4224 |
| scripts/ai-data-02/grounding_setup.py | 2625 |
| scripts/ai-data-02/label_review_store.py | 1720 |
| scripts/ai-data-02/multiservice-taxonomy.json | 7006 |
| scripts/ai-data-02/multiservice_data.py | 6693 |
| scripts/ai-data-02/observable-prompts.json | 7466 |
| scripts/ai-data-02/package_gated_observer.py | 3945 |
| scripts/ai-data-02/package_multiservice_observer.py | 6762 |
| scripts/ai-data-02/package_tested_observer.py | 3299 |
| scripts/ai-data-02/plot_observer_quality.py | 2043 |
| scripts/ai-data-02/predict_observable_trial.py | 2322 |
| scripts/ai-data-02/prepare_crack_specialist.py | 3839 |
| scripts/ai-data-02/prepare_observable_v2.py | 8417 |
| scripts/ai-data-02/prepare_observer_challenge.py | 5248 |
| scripts/ai-data-02/prepare_priority_review.py | 3344 |
| scripts/ai-data-02/prepare_reviewed_signs.py | 9738 |
| scripts/ai-data-02/prepare_service_specialists.py | 3437 |
| scripts/ai-data-02/refine_crack_specialist.py | 1657 |
| scripts/ai-data-02/render_reviewed_regions.py | 1772 |
| scripts/ai-data-02/roboflow-sources.json | 3436 |
| scripts/ai-data-02/selection.py | 1815 |
| scripts/ai-data-02/sign_model.py | 4972 |
| scripts/ai-data-02/smoke_multiservice_observer.py | 3349 |
| scripts/ai-data-02/smoke_observable_api.py | 3067 |
| scripts/ai-data-02/source_profiles.py | 6645 |
| scripts/ai-data-02/studio.py | 14124 |
| scripts/ai-data-02/test_auto_ui.py | 2199 |
| scripts/ai-data-02/test_autolabel.py | 12429 |
| scripts/ai-data-02/test_canvas.py | 665 |
| scripts/ai-data-02/test_crack_specialist.py | 2183 |
| scripts/ai-data-02/test_grounding.py | 6970 |
| scripts/ai-data-02/test_grounding_catalog.py | 7678 |
| scripts/ai-data-02/test_grounding_ui.py | 2631 |
| scripts/ai-data-02/test_multiservice_data.py | 889 |
| scripts/ai-data-02/test_multiservice_evaluation.py | 932 |
| scripts/ai-data-02/test_observer_quality.py | 2335 |
| scripts/ai-data-02/test_quick_review.py | 1871 |
| scripts/ai-data-02/test_redesign.py | 1387 |
| scripts/ai-data-02/test_reviewed_scope_packs.py | 1446 |
| scripts/ai-data-02/test_source_profiles.py | 6009 |
| scripts/ai-data-02/test_studio.py | 9432 |
| scripts/ai-data-02/test_trial.py | 10662 |
| scripts/ai-data-02/test_ui.py | 566 |
| scripts/ai-data-02/train_crack_specialist.py | 1877 |
| scripts/ai-data-02/train_multiservice_trial.py | 2555 |
| scripts/ai-data-02/train_observable_stable.py | 2115 |
| scripts/ai-data-02/train_observable_v2.py | 2131 |
| scripts/ai-data-02/train_service_specialist.py | 4828 |
| scripts/ai-data-02/train_signs_trial.py | 2569 |
| scripts/ai-data-02/trial.py | 21930 |
| server/scripts/ai01/build_quality.py | 16358 |
| server/scripts/ai01/dataset_import.py | 35757 |
| server/scripts/ai01/dataset_package.py | 4927 |
| server/scripts/ai01/fast_review.py | 21584 |
| server/scripts/ai01/label_browser.py | 17398 |
| server/scripts/ai01/prepare_dataset.py | 28192 |
| server/scripts/ai01/prepared_dataset.py | 2784 |
| server/scripts/ai01/quality_cases.py | 1663 |
| server/scripts/ai01/quality_review.py | 19791 |
| server/scripts/ai01/review_bridge.py | 15393 |
| server/scripts/ai01/solo_review.py | 14241 |
| server/scripts/ai01/task04a.py | 12836 |
| server/scripts/ai01/task04a_compare.py | 5215 |
| server/scripts/ai01/task04a_compare_strict.py | 5221 |
| server/scripts/ai01/task04a_finalize.py | 9061 |
| server/scripts/ai01/task04a_finalize_strict.py | 9285 |
| server/scripts/ai01/task04a_strict.py | 13516 |
| server/scripts/ai01/train_prepared.py | 8571 |
| server/scripts/ai01/uploaded_dataset.py | 18569 |
| server/scripts/ai01/validate_fixgo_dataset.py | 4661 |
| server/scripts/ai01/verify_integrity.py | 2361 |


`ai-service/runs/classify/fixgo_cls_v1/args.yaml` — VERIFIED_CODE

```yaml
task: classify
mode: train
model: yolov8n-cls.pt
data: /home/vanvi/Work/do-an-fix-go-tho-tot/ai-service/dataset
epochs: 5
time: null
patience: 100
batch: 16
imgsz: 224
save: true
save_period: -1
cache: false
device: ''
workers: 8
project: /home/vanvi/Work/do-an-fix-go-tho-tot/ai-service/runs/classify
name: fixgo_cls_v1
exist_ok: true
pretrained: true
cls_remap: true
optimizer: auto
verbose: true
seed: 0
deterministic: true
single_cls: false
rect: false
cos_lr: false
close_mosaic: 10
resume: false
amp: true
fraction: 1.0
profile: false
freeze: null
multi_scale: 0.0
compile: false
channels_last: null
overlap_mask: true
mask_ratio: 4
dropout: 0.0
val: true
split: val
save_json: false
conf: null
iou: 0.7
max_det: 300
quantize: null
dnn: false
plots: true
nms: null
source: null
vid_stride: 1
stream_buffer: false
visualize: false
augment: false
agnostic_nms: false
classes: null
retina_masks: false
embed: null
show: false
save_frames: false
save_txt: false
save_conf: false
save_crop: false
show_labels: true
show_conf: true
show_boxes: true
line_width: null
format: torchscript
optimize: false
dynamic: false
simplify: true
opset: null
workspace: null
lr0: 0.01
lrf: 0.01
momentum: 0.937
weight_decay: 0.0005
warmup_epochs: 3.0
warmup_momentum: 0.8
warmup_bias_lr: 0.1
distill_model: null
dis: 6.0
box: 7.5
cls: 0.5
cls_pw: 0.0
dfl: 1.5
pose: 12.0
kobj: 1.0
rle: 1.0
angle: 1.0
dlog: 1.0
dgrad: 0.5
dlam: 1.0
nbs: 64
hsv_h: 0.015
hsv_s: 0.7
hsv_v: 0.4
degrees: 0.0
translate: 0.1
scale: 0.5
shear: 0.0
perspective: 0.0
flipud: 0.0
fliplr: 0.5
bgr: 0.0
mosaic: 1.0
mixup: 0.0
cutmix: 0.0
copy_paste: 0.0
copy_paste_mode: flip
auto_augment: randaugment
erasing: 0.4
cfg: null
tracker: tracktrack.yaml
save_dir: /home/vanvi/Work/do-an-fix-go-tho-tot/ai-service/runs/classify/fixgo_cls_v1

```

`ai-service/runs/classify/fixgo_cls_v1/results.csv` — VERIFIED_CODE

```csv
epoch,time,train/loss,metrics/accuracy_top1,metrics/accuracy_top5,val/loss,lr/pg0,lr/pg1,lr/pg2
1,16.0703,1.03524,1,1,0.0408,0.000327044,0.000327044,0.000327044
2,39.6221,0.08206,1,1,0.00146,0.000529623,0.000529623,0.000529623
3,64.3288,0.03629,1,1,0.00059,0.000600201,0.000600201,0.000600201
4,86.7792,0.01947,1,1,0.00042,0.000406,0.000406,0.000406
5,111.402,0.01044,1,1,0.00065,0.000208,0.000208,0.000208

```


## Hyperparameter/source/output declarations của detection trial scripts

Các dòng sau là cấu hình source, không chứng minh job từng chạy thành công hoặc dữ liệu còn sẵn. --help cũng không gọi để tránh import side effects; không chạy training script.

### `scripts/ai-data-02/train_crack_specialist.py` — VERIFIED_CODE, NOT RUN

```text
11: OUT=BASE/'04-training/fixgo-crack-reviewed-v5'
20: weights=__import__('pathlib').Path(__file__).resolve().parents[2]/'ai-service/weights/yolov8n.pt'
21: settings={'epochs':25,'patience':7,'imgsz':416,'batch':8,'device':'cpu','workers':0,'optimizer':'AdamW','lr0':.001,'lrf':.1,'weight_decay':.0005,'warmup_epochs':2,'warmup_bias_lr':.001,'freeze':10,'mosaic':0,'mixup':0,'scale':.1,'translate':.03,'fliplr':.5,'hsv_h':.01,'hsv_s':.2,'hsv_v':.2,'seed':42,'deterministic':True}
23: start=time.time();model=YOLO(str(weights));model.train(data=str(DATA/'data.yaml'),project=str(OUT),name='candidate',exist_ok=False,plots=True,**settings);verify()
24: (OUT/'run.json').write_text(json.dumps({'weights':str(model.trainer.save_dir/'weights/best.pt'),'elapsedSeconds':time.time()-start,'productionActivated':False},indent=2)+'\n')
```
### `scripts/ai-data-02/train_multiservice_trial.py` — VERIFIED_CODE, NOT RUN

```text
11: DATA=BASE/'02-curated/fixgo-multiservice-ai-v1/data.yaml'
12: OUT=BASE/'04-training/fixgo-multiservice-v1'
18: p=argparse.ArgumentParser();p.add_argument('--stage',choices=['head','finetune'],required=True);a=p.parse_args();torch.set_num_threads(2)
24: if a.stage=='head':initial=Path(__file__).resolve().parents[2]/'ai-service/weights/yolov8n.pt';settings={'epochs':20,'freeze':10,'lr0':.001}
25: else:initial=Path(json.loads((OUT/'head-run.json').read_text())['weights']);settings={'epochs':15,'freeze':0,'lr0':.0001}
27: model.train(data=str(DATA),device='cpu',imgsz=320,batch=8,workers=0,optimizer='AdamW',lrf=.1,weight_decay=.0005,warmup_epochs=2,warmup_bias_lr=(.01 if a.stage=='head' else .0001),
31: report={'stage':a.stage,'weights':str(Path(model.trainer.save_dir)/'weights/best.pt'),'settings':settings,'initialWeights':str(initial),'initialWeightsSha256':hashlib.sha256(initial.read_bytes()).hexdigest(),'elapsedSeconds':round(time.time()-started,1),'ultralytics':ultralytics.__version__,'torch':torch.__version__,'dataUnchanged':True,'labelStatus':'AI_UNVERIFIED','independentTest':False}
```
### `scripts/ai-data-02/train_observable_stable.py` — VERIFIED_CODE, NOT RUN

```text
12: OUT=BASE/'04-training/fixgo-observable-v3-stable'
19: verify();torch.set_num_threads(2);OUT.mkdir(parents=True);bundle=BASE/'05-models/fixgo-observable-v1';m=json.loads((bundle/'model-manifest.json').read_text());initial=bundle/m['weights']
21: settings={'epochs':12,'patience':4,'imgsz':320,'batch':8,'device':'cpu','workers':0,'optimizer':'AdamW','lr0':.0001,'lrf':.1,'weight_decay':.0005,'warmup_epochs':1,'warmup_bias_lr':.0001,'freeze':10,'mosaic':0,'mixup':0,'scale':.05,'translate':.02,'fliplr':.5,'hsv_h':.01,'hsv_s':.2,'hsv_v':.15,'seed':42,'deterministic':True}
25: model.train(data=str(DATA/'data.yaml'),project=str(OUT),name='candidate',plots=True,exist_ok=False,**settings);verify()
26: (OUT/'run.json').write_text(json.dumps({'weights':str(Path(model.trainer.save_dir)/'weights/best.pt'),'elapsedSeconds':time.time()-start,'dataUnchanged':True,'productionActivated':False},indent=2)+'\n')
```
### `scripts/ai-data-02/train_observable_v2.py` — VERIFIED_CODE, NOT RUN

```text
12: OUT=BASE/'04-training/fixgo-observable-v2'
21: bundle=BASE/'05-models/fixgo-observable-v1';m=json.loads((bundle/'model-manifest.json').read_text());weights=bundle/m['weights']
23: settings={'epochs':20,'patience':5,'imgsz':416,'batch':8,'device':'cpu','workers':0,'optimizer':'AdamW','lr0':.0002,'lrf':.1,'weight_decay':.0005,'warmup_epochs':2,'warmup_bias_lr':.0002,'freeze':0,'mosaic':0,'mixup':0,'scale':.15,'translate':.05,'fliplr':.5,'hsv_h':.01,'hsv_s':.3,'hsv_v':.2,'seed':42,'deterministic':True}
25: start=time.time();model=YOLO(str(weights));model.train(data=str(DATA/'data.yaml'),project=str(OUT),name='candidate',plots=True,exist_ok=False,**settings);verify()
26: report={'weights':str(Path(model.trainer.save_dir)/'weights/best.pt'),'elapsedSeconds':round(time.time()-start,1),'dataUnchanged':True,'labelStatus':'AI_AND_SOURCE_UNVERIFIED','productionActivated':False}
```
### `scripts/ai-data-02/train_service_specialist.py` — VERIFIED_CODE, NOT RUN

```text
14: ROOT=Path(__file__).resolve().parents[2]
21: settings={'epochs':25 if code=='water_spray' else 35,'patience':7,'imgsz':320,'batch':8,'device':'cpu','workers':0,'optimizer':'AdamW','lr0':.001,'lrf':.1,'weight_decay':.0005,'warmup_epochs':1,'warmup_bias_lr':.001,'freeze':10,'mosaic':0,'mixup':0,'scale':.05,'translate':.02,'fliplr':.5,'hsv_h':.01,'hsv_s':.2,'hsv_v':.15,'seed':42,'deterministic':True}
22: initial=ROOT/'ai-service/weights/yolov8n.pt';(out/'request.json').write_text(json.dumps({'initialWeightsSha256':sha(initial.read_bytes()),'dataPinsSha256':sha((data/'SHA256SUMS.json').read_bytes()),'settings':settings},indent=2)+'\n');start=time.time();model=YOLO(str(initial));model.train(data=str(data/'data.yaml'),project=str(out),name='candidate',exist_ok=False,plots=True,**settings)
23: weights=Path(model.trainer.save_dir)/'weights/best.pt';model=YOLO(str(weights));pred={}
31: p=argparse.ArgumentParser();p.add_argument('code',choices=list(META));main(p.parse_args().code)
```
### `scripts/ai-data-02/train_signs_trial.py` — VERIFIED_CODE, NOT RUN

```text
11: ROOT=Path('/home/vanvi/Work/datasetai')
12: DATA=ROOT/'02-curated/fixgo-signs-dev-v2/data.yaml'
14: OUT=ROOT/'04-training/signs-managed-v1'
21: p=argparse.ArgumentParser();p.add_argument('--experiment',choices=['frozen','finetune'],required=True);a=p.parse_args()
26: settings={'frozen':dict(freeze=10,lr0=.001,epochs=40),'finetune':dict(freeze=0,lr0=.0001,epochs=40)}[a.experiment]
29: model.train(data=str(DATA),device='cpu',workers=0,batch=4,imgsz=480,optimizer='AdamW',lrf=.1,weight_decay=.0005,warmup_epochs=3,warmup_bias_lr=.01,
33: result={'experiment':a.experiment,'elapsedSeconds':round(time.time()-start,2),'settings':settings,'initialWeights':str(initialization),'initialWeightsSha256':hashlib.sha256(initialization.read_bytes()).hexdigest(),'imgsz':480,'modelPath':str(Path(model.trainer.save_dir)/'weights/best.pt'),'datasetUnchanged':True,'ultralytics':ultralytics.__version__,'torch':torch.__version__,'independentTest':False}
```


<!-- Source: 10-training-environment.md -->

# Training environment

Khảo sát05/12/2026 Asia/Ho_Chi_Minh;working tree branch vanvi-update.

Trạng thái: VERIFIED_CODE=source;VERIFIED_DATABASE=DB;VERIFIED_RUNTIME=thực thi;VERIFIED_EXTERNAL=nguồn ngoài;INFERRED=suy luận;PROPOSED=đề xuất;UNKNOWN=chưa xác định;NOT_APPLICABLE. NOT VERIFIED=chưa kiểm.

## Hardware — VERIFIED_RUNTIME

Ubuntu26.04.1LTS, Linux7.0.0-44-generic x86_64;Intel13thGen i5-13420H;lscpu8cores/socket1socket12logicalCPU (hybrid architecture,không suy16threads). IntelUHD RaptorLake-P; nvidia-smi/nvcc/conda không trên PATH. GPU driver version/dedicated VRAM UNKNOWN;shared iGPU memory không dedicated NVIDIA VRAM.

| Resource | Observed |
|---|---|
| MemTotal | 15379100 kB |
| MemAvailable | 4445520 kB |
| SwapTotal | 4194300 kB |
| SwapFree | 4193908 kB |
| Project disk | /dev/nvme0n1p5 mounted /;113G total91G used16G avail85% |
| Python AI .venv | 3.14.4 |
| pip .venv | 26.2.2 |
| Docker | 29.1.3 |
| Torch CUDA build | 13.0 |
| CUDA availability | False |
| XPU availability | False |

| AI package installed | Version |
|---|---|
| torch | 2.14.1 |
| torchvision | 0.29.1 |
| ultralytics | 8.4.188 |
| transformers | 5.20.2 |
| opencv-python-headless | 5.0.0.93 |
| opencv-python | 5.0.0.93 |
| Pillow | 13.0.0 |
| onnxruntime | UNKNOWN |
| roboflow | UNKNOWN |
| fastapi | 0.162.0 |
| pip | 26.2.2 |
| httpx | 0.28.1 |

## Training suitability — INFERRED

PyTorch usable training device CPU trong hiện trạng. CUDA build13.0 không đồng nghĩa có CUDA device. Intel iGPU không được torch.XPU nhận;OpenVINO face inference không YOLO GPU training. Chưa benchmark CPU hoặc cloud. Có thể thử nhỏ sau giải phóng RAM và clean data,nhưng~4GiBavailable và16GiBdisk gây nguy cơ OOM/cache/export/checkpoint hết chỗ. Không khẳng định số ảnh tối đa hay duration. PROPOSED cân nhắc Colab/Kaggle GPU tùy model/dataset;không mặc định bắt buộc cloud,account/quota UNKNOWN. Không cài mới/train thử. Raw lscpu/meminfo/df/package evidence trong environment-report.json;free resources là snapshot biến động.


<!-- Source: 11-roboflow-dataset-discovery.md -->

# Roboflow dataset discovery

Khảo sát 05/12/2026 Asia/Ho_Chi_Minh; working tree branch vanvi-update.

Trạng thái: VERIFIED_CODE=source; VERIFIED_DATABASE=DB; VERIFIED_RUNTIME=thực thi; VERIFIED_EXTERNAL=nguồn ngoài; INFERRED=suy luận; PROPOSED=đề xuất; UNKNOWN=chưa xác định; NOT_APPLICABLE. NOT VERIFIED=chưa kiểm.

## Internet, SDK, auth

**VERIFIED_RUNTIME:** workspace shell urllib Universe GET403, api.roboflow.com GET200. Web search tool available and reads Universe metadata. Internet access does not imply automated download will bypass current403. network-evidence.json records status. Roboflow SDK absent in AI .venv. No nonempty Roboflow variable found in process/server.env/ai-service.env; only boolean presence checked. Other auth stores UNKNOWN; scopes/quota/download permission NOT VERIFIED, no login/download.

**VERIFIED_EXTERNAL:** [Official CLI repository](https://github.com/roboflow/roboflow-python/blob/main/CLI-COMMANDS.md) documents Universe search and version download today. A2023forum statement of no API is outdated as a basis for present conclusions. Supported CLI metadata search can be integrated after compatible SDK/auth setup; no SDK installed in this survey. [Official SDK example](https://supervision.roboflow.com/0.30.9/how_to/process_datasets/) documents version.download with YOLO export. No invented private search endpoint or dataset URL.

**INFERRED:** metadata search and version-pinned downloads can be automated with source/permission review, network/auth and SDK verified. Local authenticated download not proven. Minimum user input at future implementation: ontology priorities, approved sources/rights and secure auth configuration when needed; no need to share secret in report/chat.

## Verified primary-page metadata

| Dataset | Source URL | Published license | Image count | Annotation | Download | Status |
|---|---|---|---|---|---|---|
| AIR CONDITIONER v1 | https://universe.roboflow.com/sut-nzvsb/air-conditioner-q7pxp/dataset/1 | CC BY 4.0 | 254 | Object Detection | YOLOv8 export advertised; authenticated download NOT VERIFIED | VERIFIED_EXTERNAL |
| OUTLET | https://universe.roboflow.com/outletv2/outlet-4xvv4 | CC BY 4.0 | 4668 | Object Detection | Fork Dataset present; version export page inaccessible, NOT VERIFIED | VERIFIED_EXTERNAL |
| Plumbing | https://universe.roboflow.com/plumbing-msfqf/plumbing-2rlki | CC BY 4.0 | 4697 | Object Detection | Fork Dataset present; version export NOT VERIFIED | VERIFIED_EXTERNAL |
| Indoor object detection | https://universe.roboflow.com/cse498r-je3ip/indoor-object-detection-hgdil | CC BY 4.0 | 6589 | Object Detection | Fork Dataset present; version export NOT VERIFIED | VERIFIED_EXTERNAL |

Metadata task Object Detection supports bbox candidacy; actual labels/box quality/completeness NOT VERIFIED because no images/labels downloaded. AIRv1 advertises YOLOv8 with222/20/12splits and3outputs/training example. Others project-level counts, not originals or per-object support; do not add counts into a training total. License published is not proof of per-image provenance or production approval. Outlet current project4668 differs from11204historical local augmented count; keep units separate. No source deemed sufficient for training yet.

## Full70object search disposition

UNKNOWN means no verified object-specific candidate in this survey, not evidence none exists. Matched broad/multi-device targets may be partial, e.g. e-kettle covers only kettle portion of coffee-machine/kettle target. Human relevance/box review remains needed.

| Object ID | Object Name | Search Keywords | Dataset Candidate | URL | License | Image Count | Annotation Type | Download Availability | Verified Status |
|---|---|---|---|---|---|---|---|---|---|
| 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Máy nước uống nóng lạnh | water dispenser cooler with hot and cold taps object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 059da690-c6be-46a8-83d5-d96e250cbe4f | Hàng rào cây / Bồn hoa / Vườn rau | garden green hedge fence, flower bed, or backyard vegetable patch object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 07174301-9fd2-4a3e-b3da-2b43303663e6 | Khu vực bếp / Thiết bị bếp bên ngoài | a kitchen interior with countertops and cupboards object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 1746c918-2fb7-41ac-a111-5c3e807616bf | Máy sấy quần áo | clothes tumble dryer laundry machine object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 199c79fa-7e5d-424f-bb45-f2fd9242024f | Nguồn điện / Adapter / Bộ nguồn | power adapter brick, DC switching power supply, or transformer object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Công tắc thông minh / Relay | smart touch light switch panel or wifi electrical relay module object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Ổ cắm thông minh / Hẹn giờ | smart wifi plug socket or timer plug outlet object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Sofa / Nệm / Thảm / Rèm | fabric sofa couch, mattress, floor carpet, or window curtain object detection bounding box dataset | Indoor object detection | https://universe.roboflow.com/cse498r-je3ip/indoor-object-detection-hgdil | CC BY 4.0 | 6589project/version total | Object Detection | Fork Dataset present; version export NOT VERIFIED | VERIFIED_EXTERNAL metadata; relevance INFERRED/PARTIAL |
| 2f246a0e-3617-4083-83da-2713460741cb | Đèn ngoài trời / Sân vườn | outdoor garden landscape lighting or exterior wall sconce lamp object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Điện cửa cuốn / Cổng tự động | roller shutter motor box, automatic gate opener control board, or remote receiver object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 31a46f93-b19d-46e0-89ec-de97705944e4 | Máy lọc không khí / Máy hút ẩm | home air purifier or dehumidifier appliance object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 32acffd8-6255-49b1-8035-eb34a5dff180 | Thảm cỏ / Bãi cỏ | a green grass lawn in a garden object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Văn phòng / Cửa hàng | an office interior with desks and chairs object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 34f7d2f7-e63f-4081-b968-2b8275cab527 | Bộ sạc xe điện / Ổ cắm sạc | electric vehicle EV wall charger station or e-bike charging outlet object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Dây điện / Cáp điện | electrical wiring cables with copper conductors and plastic insulation object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Phễu thoát sàn / Khu vực phòng tắm | a bathroom floor drain with a metal grate object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 3d946ff9-d116-4d07-9f38-c175669f74ed | Máy lạnh / Điều hòa | a wall-mounted split air conditioning unit with horizontal air vents object detection bounding box dataset | AIR CONDITIONER v1 | https://universe.roboflow.com/sut-nzvsb/air-conditioner-q7pxp/dataset/1 | CC BY 4.0 | 254project/version total | Object Detection | YOLOv8 export advertised; authenticated download NOT VERIFIED | VERIFIED_EXTERNAL metadata; relevance INFERRED/PARTIAL |
| 42c03e7a-0da1-446a-ae1e-db7783716016 | Máy hút mùi | kitchen cooker hood range hood exhaust object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Máy rửa chén / Máy rửa bát | home kitchen dishwasher machine object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 470acb27-41b1-4d36-9ee3-84b9bbc857de | Tủ điện / Bảng điện | home electrical distribution board panel box with multiple breakers object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 47c02e77-5604-49ae-8ca7-a38f619acd0d | Bồn nước / Máy bơm / Phao nước | electric water booster pump motor object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 481e60aa-a20b-466e-8ae0-c581284e67ee | Hệ thống điện toàn nhà | building electrical wiring infrastructure object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Aptomat / CB / MCB | circuit breaker switch, MCB or electrical fuse switch object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Quạt trần / Quạt treo tường | ceiling fan or wall-mounted electric fan object detection bounding box dataset | Indoor object detection | https://universe.roboflow.com/cse498r-je3ip/indoor-object-detection-hgdil | CC BY 4.0 | 6589project/version total | Object Detection | Fork Dataset present; version export NOT VERIFIED | VERIFIED_EXTERNAL metadata; relevance INFERRED/PARTIAL |
| 4f2dd034-f575-49b6-a913-cea3a620b618 | Lavabo / Chậu rửa / Bồn rửa | bathroom lavabo sink basin or kitchen wash sink object detection bounding box dataset | Plumbing; Indoor object detection | https://universe.roboflow.com/plumbing-msfqf/plumbing-2rlki; https://universe.roboflow.com/cse498r-je3ip/indoor-object-detection-hgdil | CC BY 4.0 | 4697project/version total; 6589project/version total | Object Detection | Fork Dataset present; version export NOT VERIFIED; Fork Dataset present; version export NOT VERIFIED | VERIFIED_EXTERNAL metadata; relevance INFERRED/PARTIAL |
| 520cae18-9d24-4109-850f-1752f26f05ee | Vòi nước / Vòi sen | a metal water faucet with a handle and spout object detection bounding box dataset | Plumbing; Indoor object detection | https://universe.roboflow.com/plumbing-msfqf/plumbing-2rlki; https://universe.roboflow.com/cse498r-je3ip/indoor-object-detection-hgdil | CC BY 4.0 | 4697project/version total; 6589project/version total | Object Detection | Fork Dataset present; version export NOT VERIFIED; Fork Dataset present; version export NOT VERIFIED | VERIFIED_EXTERNAL metadata; relevance INFERRED/PARTIAL |
| 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Tủ lạnh / Tủ lạnh side-by-side | kitchen refrigerator fridge freezer appliance object detection bounding box dataset | Indoor object detection | https://universe.roboflow.com/cse498r-je3ip/indoor-object-detection-hgdil | CC BY 4.0 | 6589project/version total | Object Detection | Fork Dataset present; version export NOT VERIFIED | VERIFIED_EXTERNAL metadata; relevance INFERRED/PARTIAL |
| 53a59ef2-9ffe-4206-940f-bc364951b917 | Kiểm tra / Khảo sát sự cố điện | electrical troubleshooting with multimeter test probes object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 56725529-2a0c-4bdf-a437-4f18d98b5939 | Cảm biến / Thiết bị tự động | motion sensor detector or automated light sensor object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Hộp nối điện / Hộp kỹ thuật | an electrical junction box with wire connectors and conduit openings object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Tủ đông / Tủ mát | commercial chest deep freezer or beverage cooler showcase object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 5ef7b978-d4dc-4287-b119-19926b473bac | Nhà vệ sinh / Phòng tắm | a bathroom interior with tiled walls and sanitary fixtures object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 65f531cd-165d-4feb-b69f-922398fde6db | Nồi cơm điện / Nồi áp suất điện | electric rice cooker appliance object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 667cd41a-d6ab-42fa-808c-08898ba947dc | Đèn trang trí / Đèn chùm | decorative ceiling chandelier, crystal light, or hanging pendant lamp object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 72afafec-8d91-4ed9-b153-238d314ddfdf | Điện mặt trời / Inverter | solar power inverter box or rooftop solar panel array object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Bồn cầu / Két nước | a ceramic toilet bowl with a seat and flush cistern object detection bounding box dataset | Plumbing | https://universe.roboflow.com/plumbing-msfqf/plumbing-2rlki | CC BY 4.0 | 4697project/version total | Object Detection | Fork Dataset present; version export NOT VERIFIED | VERIFIED_EXTERNAL metadata; relevance INFERRED/PARTIAL |
| 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Bếp từ / Bếp hồng ngoại | induction cooker electric stove cooktop object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 812864e5-2682-4d13-bbd4-5c22aba656cd | Máy xay / Máy ép / Máy đánh trứng | food blender, fruit juicer, or stand mixer object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Máy lọc nước RO / Nano | RO water purifier filtration system object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 863b2a1d-05f2-4792-beaa-4073e6197141 | Bếp gas / Bếp gas âm | kitchen gas stove burner cooktop object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Bình nóng lạnh điện | bathroom electric water heater storage tank cylinder object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 8e1a07e4-134d-4214-8841-ad2969a584fa | Máy làm mát / Quạt điều hòa | indoor portable vertical evaporative air cooler tower with water tank and caster wheels object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Đèn sự cố / Đèn thoát hiểm | emergency exit sign light or backup emergency illumination lamp object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Cửa kính / Cửa sổ / Ban công | glass window panes in a frame object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 93797cd8-e539-456e-a38f-f76316e84107 | Thiết bị đo điện / Công tơ điện | electric utility power meter kWh dial meter object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Thiết bị chống rò / Chống giật | RCD residual current device or earth leakage circuit breaker (ELCB) object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Quạt thông gió / Quạt hút | bathroom exhaust ventilation fan or kitchen wall exhaust fan object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Nguồn cấp cho thiết bị cố định | electrical power connection for fixed heavy home appliance object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 | Bàn ủi / Bàn là hơi nước | clothes steam iron appliance object detection bounding box dataset | Indoor object detection | https://universe.roboflow.com/cse498r-je3ip/indoor-object-detection-hgdil | CC BY 4.0 | 6589project/version total | Object Detection | Fork Dataset present; version export NOT VERIFIED | VERIFIED_EXTERNAL metadata; relevance INFERRED/PARTIAL |
| a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Lò nướng / Nồi chiên không dầu | kitchen electric oven or air fryer object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| a9f91e3c-16d5-484d-92bf-68c526ac9606 | Quạt điện / Quạt đứng / Quạt bàn | home standing electric pedestal fan or table fan object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Tiếp địa / Chống sét | electrical earthing ground wire or lightning rod arrester object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Máy hút bụi / Robot hút bụi | robot vacuum cleaner or handheld vacuum cleaner object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| b45c19d2-93d2-43ac-8330-87d223d941b4 | Bóng đèn / Đèn LED | ceiling light bulb, LED tube light, or downlight lamp object detection bounding box dataset | Indoor object detection | https://universe.roboflow.com/cse498r-je3ip/indoor-object-detection-hgdil | CC BY 4.0 | 6589project/version total | Object Detection | Fork Dataset present; version export NOT VERIFIED | VERIFIED_EXTERNAL metadata; relevance INFERRED/PARTIAL |
| b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Chuông cửa / Nút nhấn | door chime bell button or wireless doorbell receiver object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Máy bơm nước – Phần điện | water pump electrical capacitor, pressure switch, or motor power connection object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Lò vi sóng | countertop microwave oven appliance object detection bounding box dataset | Indoor object detection | https://universe.roboflow.com/cse498r-je3ip/indoor-object-detection-hgdil | CC BY 4.0 | 6589project/version total | Object Detection | Fork Dataset present; version export NOT VERIFIED | VERIFIED_EXTERNAL metadata; relevance INFERRED/PARTIAL |
| ca1e389e-6302-4a19-a086-5c815a836473 | Ổ cắm điện | an electrical wall outlet with two or three plug holes object detection bounding box dataset | OUTLET; Indoor object detection | https://universe.roboflow.com/outletv2/outlet-4xvv4; https://universe.roboflow.com/cse498r-je3ip/indoor-object-detection-hgdil | CC BY 4.0 | 4668project/version total; 6589project/version total | Object Detection | Fork Dataset present; version export page inaccessible, NOT VERIFIED; Fork Dataset present; version export NOT VERIFIED | VERIFIED_EXTERNAL metadata; relevance INFERRED/PARTIAL |
| cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Hệ thống tưới / Sân vườn tổng thể | automated garden irrigation drip system or overall garden landscape object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| cc357a32-647e-4598-9c0c-86c6d62f2427 | Hệ thống điện phòng | indoor room electrical wiring layout on wall object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Nhà ở / Căn hộ | an apartment living room with a sofa and furniture object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| d9924692-19d1-4185-9e35-b381953c42a3 | Bể tự hoại / Hố ga / Cống thoát | outdoor sewer drain manhole cover, grease trap, or septic tank opening object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| e6e9a725-4058-4af4-83b7-a35fc91af354 | Cây bóng mát / Cây lớn | a large shade tree with a trunk and leafy branches object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Máy giặt / Máy giặt sấy | front-loading or top-loading washing machine drum object detection bounding box dataset | Indoor object detection | https://universe.roboflow.com/cse498r-je3ip/indoor-object-detection-hgdil | CC BY 4.0 | 6589project/version total | Object Detection | Fork Dataset present; version export NOT VERIFIED | VERIFIED_EXTERNAL metadata; relevance INFERRED/PARTIAL |
| ec503642-d273-4742-bf35-e8b3d509e7e5 | Ổn áp / UPS / Bộ lưu điện | automatic voltage stabilizer regulator or UPS backup battery unit object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| ee850727-ccde-4173-8b16-41e7be8065ca | Sàn nhà / Tường / Trần / Nội thất | a close view of a wall surface and ceiling object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| f27226de-570a-4c1e-84b5-dc419fe9c32e | Đường ống cấp / thoát nước | water supply pipes with elbow fittings and shutoff valves object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Công tắc điện | a wall light switch with a flat rocker button object detection bounding box dataset | Indoor object detection | https://universe.roboflow.com/cse498r-je3ip/indoor-object-detection-hgdil | CC BY 4.0 | 6589project/version total | Object Detection | Fork Dataset present; version export NOT VERIFIED | VERIFIED_EXTERNAL metadata; relevance INFERRED/PARTIAL |
| f37e014f-c25d-4bcf-a5de-af804d32bd40 | Máy pha cà phê / Ấm siêu tốc | electric water kettle or coffee machine object detection bounding box dataset | Indoor object detection | https://universe.roboflow.com/cse498r-je3ip/indoor-object-detection-hgdil | CC BY 4.0 | 6589project/version total | Object Detection | Fork Dataset present; version export NOT VERIFIED | VERIFIED_EXTERNAL metadata; relevance INFERRED/PARTIAL |
| fbcd5b31-5530-43ba-b35b-a32d25479477 | Cây cảnh / Chậu cây | ornamental plants in pots object detection bounding box dataset | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |



<!-- Source: 12-testing-inventory.md -->

# Testing inventory

Khảo sát 05/12/2026 Asia/Ho_Chi_Minh; working tree branch vanvi-update.

Trạng thái: VERIFIED_CODE=source; VERIFIED_DATABASE=DB; VERIFIED_RUNTIME=thực thi; VERIFIED_EXTERNAL=nguồn ngoài; INFERRED=suy luận; PROPOSED=đề xuất; UNKNOWN=chưa xác định; NOT_APPLICABLE. NOT VERIFIED=chưa kiểm.

## Executed tests — VERIFIED_RUNTIME

15selected cases of ai-service/eval/test_object_recognition.py PASS,0fail,0error. Names and output in test-results.json. Tested cosine/margin/single-entry/negative/nonvisual/category no hardgate/invalid scores,neutral prompts,model/catalog unavailable,input size/dark/MIME/EXIF/private URL/DNS. Synthetic tensor/PIL fixtures and mocks;no model weights load/training. Excluded3test names related historical training entrypoint,before_after,legacy_routes. PYTHONDONTWRITEBYTECODE=1 used for selected run. Not a model accuracy or device E2E test.

Command executed: .venv Python unittest.TestSuite of15selected ObjectRecognitionTests (exact names and runner log stored test-results.json). Test declarations/source inventory below; for broader files inventory does not mean full semantic test review or execution.

## Commands from manifests / standard entrypoints — NOT RUN full suites

Python: `ai-service/.venv/bin/python -m unittest discover -s ai-service/eval`; server: `cd server && npm test -- --runInBand`; Customer: `cd customer-app && npm run test:ci`; client: `cd client && npm test`; scripts individual Python/Node entrypoints. These describe test execution, not authorization to run possible mutation/E2E suites without checking environment.

| Path | Framework | Execution | Test declarations / scope |
|---|---|---|---|
| ai-service/eval/test_diagnose_contract.py | Python unittest/script | NOT RUN | def test_no_fault_or_service_fields(self):; def test_public_paths_and_invalid_bytes_are_invalid_images(self):; def test_remote_catalog_sync_is_forbidden(self): |
| ai-service/eval/test_face_models.py | Python unittest/script | NOT RUN | def test_quality_sample_never_releases_embedding_without_pad(self):; def test_identity_match_remains_separate_and_cannot_be_authorization(self):; def test_missing_or_wrong_hash_artifacts_fail_closed(self):; def test_real_detector_rejects_blank_capture_and_real_recognizer_emits_finite_shape(self):; def test_actual_router_capabilities_and_enrollment_fail_closed_with_real_loaded_models(self): |
| ai-service/eval/test_face_research.py | Python unittest/script | NOT RUN | def test_independent_measurements_no_authority_or_embedding(self):; def test_identity_error_does_not_fabricate_or_suppress_pad_score(self):; def test_pad_error_does_not_become_pass_or_suppress_identity(self):; def test_no_reference_never_releases_embedding(self):; def test_quality_recorded_separately(self):; def test_bad_capture_no_scores(self):; def test_authenticated_synthetic_only_api(self):; def test_isolation_missing(self):; def test_high_pad_real_score_still_not_evaluated(self):; def test_detection_geometry_without_landmarks(self):; def test_no_face(self):; def test_multiple_faces(self):; def test_low_confidence_detection(self):; def test_small_face(self):; def test_dark_and_flat_image_quality_reasons(self):; def test_overexposed(self):; def test_blurred_texture(self):; def test_pad_timeout_is_inconclusive_with_reason(self):; def test_capabilities_report_gate_status(self): |
| ai-service/eval/test_recommendation_debug.py | Python unittest/script | NOT RUN | async def test_disabled_by_default(self):; async def test_never_enabled_in_production(self):; async def test_auth_required(self):; async def test_failed_clip_stage_is_sanitized_and_not_fake_success(self):; async def test_catalog_publication_is_coherent_and_content_versioned(self):; def test_hashes_file_bytes_and_changes_cache_key_with_artifact_version(self): |
| ai-service/eval/test_live_inference.py | Python unittest/script | NOT RUN | def test_sample_appliance_live_execution_not_accuracy(self):; def test_sample_garden_live_execution_not_accuracy(self):; def test_known_synthetic_face_is_rejected(self):; def test_public_local_path_is_rejected(self): |
| ai-service/eval/test_visual_training.py | Python unittest/script | NOT RUN | def test_empty_real_state_is_a_blocker_not_a_fake_training_success(self):; def test_tampered_journal_is_rejected(self):; def test_an_arbitrary_dataset_cannot_bypass_existing_export_audit(self):; def test_records_must_match_current_journal_and_have_frozen_development_split(self):; def test_rights_and_unreviewed_signs_still_block_an_audited_export(self):; def test_recorded_test_split_cannot_be_used(self):; def test_insufficient_sign_support_does_not_create_a_training_directory(self):; def test_raw_test_path_is_not_repurposed_even_if_export_calls_it_development_train(self):; def test_source_changes_are_detected_before_training(self): |
| ai-service/eval/test_s03_routes.py | Python unittest/script | NOT RUN | def test_production_routes(self): |
| ai-service/eval/test_pad_policy.py | Python unittest/script | NOT RUN | def test_runtime_registry_is_empty_so_no_runtime_pass_exists(self):; def test_high_real_score_without_evaluation_is_not_evaluated(self):; def test_no_environment_switch(self):; def test_measurement_errors_are_inconclusive_never_pass(self):; def test_invalid_scores_inconclusive(self):; def test_measurement_from_other_model_or_preprocessing_rejected(self):; def test_threshold_applied_only_with_acceptable_record(self):; def test_record_version_mismatch_blocks(self):; def test_insufficient_or_failing_evaluations_block(self):; def test_good_evidence_without_approval_is_blocked_approval(self):; def test_data_problems_reported_before_approval(self):; def test_non_record_registry_entry_rejected(self): |
| ai-service/eval/test_face_pad_integration.py | Python unittest/script | NOT RUN | def test_runtime_without_review_never_releases_template(self):; def test_approved_exact_provider_can_release_embedding_to_internal_backend(self):; def test_fail_or_error_prevents_enrollment(self): |
| ai-service/eval/test_face_metrics.py | Python unittest/script | NOT RUN | def test_empty_never_becomes_zero_error(self):; def test_identity_denominators_keep_nonacquisition_separate(self):; def test_pad_species_denominators(self):; def test_latency_uses_observed_values_only(self):; def test_invalid_duplicate_and_image_payloads_reject(self): |
| ai-service/eval/test_face_live_bridge.py | Python unittest/script | NOT RUN | def test_actual_nest_transport_and_real_models_fail_closed_without_face_or_pad(self): |
| ai-service/eval/test_observable_candidate.py | Python unittest/script | NOT RUN | def test_proposals_validate_geometry_and_never_invent_parent_or_normal(self):; def test_no_detection_and_failure_never_return_normal(self):; def test_wrong_hash_or_class_map_cannot_load(self):; def test_candidate_cannot_override_main_category_or_select_service(self): |
| ai-service/eval/test_target_matcher.py | Python unittest/script | NOT RUN | def test_non_visual_service_task_is_never_matched_from_pixels(self):; def test_catalog_flag_can_mark_other_targets_non_visual(self):; def test_near_tie_returns_options_without_auto_selection(self):; def test_clear_winner_is_selected(self):; def test_single_candidate_and_empty_are_handled(self): |
| ai-service/eval/test_face_security.py | Python unittest/script | NOT RUN | def test_identity_match_is_not_pad_or_proof(self):; def test_non_match(self):; def test_missing_models(self):; def test_invalid_templates_and_versions(self):; def test_no_and_multiple_faces(self):; def test_quality(self):; def test_invalid_scores(self):; def test_feature_and_alignment_failure(self):; def test_face_threshold_separate_and_finite(self):; def test_decode_inline_only(self):; def test_auth_fail_closed(self):; def test_json_contract_and_model_unavailable(self):; def test_payload_size(self): |
| ai-service/eval/test_face_evaluation.py | Python unittest/script | NOT RUN | def test_valid(self):; def test_rejections(self):; def test_wilson(self):; def test_threshold_selected_just_above_worst_attack(self):; def test_pad_metrics_separate_acquisition_and_technical(self):; def test_identity_metrics(self):; def test_insufficient_data_is_blocked_not_a_pass(self):; def test_threshold_chosen_on_calibration_only(self):; def test_cross_split_identity_pair_rejected(self):; def test_trial_cannot_carry_images_or_unscored_score(self):; def test_empty_inputs(self): |
| ai-service/eval/test_object_recognition.py | Python unittest/script | PASS15selected | def test_category_cannot_remove_correct_object(self):; def test_rejects_low_runner_up_instead_of_padding(self):; def test_single_catalog_entry_is_not_auto_recognized(self):; def test_near_tie_is_ambiguous(self):; def test_non_visual_and_invalid_scores_are_excluded(self):; def test_no_affine_probability(self):; def test_prompts_describe_identity(self):; def test_admin_neutral_prompt_edit_takes_precedence(self):; def test_public_paths_and_private_urls_are_rejected_before_fetch(self):; def test_dns_rebinding_address_is_not_allowed(self):; def test_invalid_dark_and_oversized_input(self):; def test_negative_prompt_evidence_can_reject_outside_catalog(self):; def test_catalog_unavailable_is_explicit(self):; def test_model_unavailable_cannot_manufacture_a_target(self):; def test_mime_and_exif_orientation(self):; def test_historical_training_entrypoint_blocks_leakage_before_model_creation(self):; def test_before_after_result_does_not_depend_on_unused_coco_model(self):; def test_legacy_routes_delegate_to_object_only_handler(self): |
| ai-service/eval/test_visual_detector.py | Python unittest/script | NOT RUN | def test_disabled_and_missing_model_never_invent_signs(self):; def test_object_and_sign_are_spatially_associated(self):; def test_outside_ambiguous_low_confidence_and_invalid_boxes_abstain(self):; def test_general_detector_or_unreviewed_manifest_cannot_load(self):; def test_detector_failure_degrades_without_fault_labels(self):; def test_old_visual_flag_cannot_reactivate_detector_in_scan(self): |
| ai-service/eval/test_source_label_mapping.py | Python unittest/script | NOT RUN | def test_all_twelve_and_unsupported(self):; def test_direct_suggestion_is_not_order_confirmation(self):; def test_context_and_need_remain_required(self):; def test_disabled_or_reassigned_catalog_entries_are_removed(self):; def test_live_names_and_prices(self):; def test_laundry_browses_only_confirmed_target(self): |
| ai-service/eval/test_multiservice_observer.py | Python unittest/script | NOT RUN | def test_evaluation_receipt_requires_matching_report_and_protocol_checksums(self):; def test_context_gating_and_unsupported_gardening_never_confirm_absence(self):; def test_weak_class_is_disabled_and_reported_not_silently_called_normal(self):; def test_expert_ownership_thresholds_geometry_and_no_fault_confirmation(self):; def test_failed_expert_keeps_other_signs_and_reports_partial_result(self):; def test_total_failure_and_disable_are_explicit(self):; def test_checksum_failure_cannot_load_models(self):; def test_api_ignores_old_observer_state_and_flags(self):; def test_default_release_enables_only_signs_that_passed_held_out_gate(self): |
| ai-service/eval/test_pad_threshold.py | Python unittest/script | NOT RUN | def test_real_model_decision_is_not_evaluation_approval(self):; def test_low_spoof_and_invalid_scores_never_pass(self):; def test_revised_experimental_boundary_keeps_lower_scores_rejected(self):; def test_experimental_threshold_sixty_accepts_indoor_real_and_rejects_spoof(self):; def test_experimental_crop_matches_upstream_expansion_without_mutating_evaluated(self):; def test_missing_model_and_exceptions_do_not_pass(self):; def test_invalid_thresholds_and_production_rejected(self): |
| ai-service/eval/test_face_test_app.py | Python unittest/script | NOT RUN | def test_consent_auth_and_local_mode_required(self):; def test_enroll_verify_no_authority_or_biometric_output(self):; def test_no_template_on_pad_failure_and_technical_error(self):; def test_reject_blur_even_when_pad_good(self):; def test_single_use_expiry_wrong_nonce_and_workspace(self):; def test_mismatch_delete_and_reenrollment_guard(self):; def test_bad_image_consumes_session_and_no_external_fetch(self): |
| ai-service/eval/test_pad_mn3.py | Python unittest/script | NOT RUN | def test_missing(self):; def test_checksum(self):; def test_channel_normalization(self):; def test_preprocessing_invalid(self):; def test_invalid_outputs(self):; def test_timeout_poison(self):; def test_technical_error(self):; def test_valid_scores_never_authorize(self):; def test_busy(self): |
| ai-service/eval/test_pad_contract.py | Python unittest/script | NOT RUN | def test_default_never_passes(self):; def test_decisions_need_provenance(self): |
| ai-service/eval/test_recommendation_pipeline.py | Python unittest/script | NOT RUN | def test_ensemble_agreement_boosts_confidence(self):; def test_yolo_unclear_falls_back_to_clip(self):; def test_ambiguous_image_abstains(self):; def test_description_does_not_change_visual_category_scores(self):; def test_target_matcher_ranks_visual_objects_globally(self):; def test_target_matcher_negative_below_similarity_threshold(self):; def test_target_matcher_does_not_hard_filter_category(self):; def test_catalog_manager_sync_and_state(self): |
| ai-service/eval/ai01/test_tools.py | Python unittest/script | NOT RUN | def test_f1_abstention_and_percentile(self):; def test_error_is_not_abstention_and_false_emission(self):; def test_manifest_rejects_cross_split_hash_leakage(self):; def test_schema_rejects_fixture_prediction_fields(self):; def test_real_resolver_unavailable_and_category_gate(self):; def test_split_keeps_transitive_device_and_session_groups(self): |
| server/src/infrastructure/external/ai/face-template.spec.js | Jest/Node harness | NOT RUN | describe('versioned template transport', () => {; test('identity match remains explicitly not PAD evaluated', async () => {; test('missing auth configuration does not call service', async () => { |
| server/src/infrastructure/external/ai/face-security.spec.js | Jest/Node harness | NOT RUN | describe('FACE-SEC-01 contract and transport', () => {; test('accepts explicit matching and non-matching contracts only', () => {; test('aborts a stalled fetch rather than waiting indefinitely', async () => {; test('generic comparison cannot approve identity card', async () => {; describe('FACE-SEC-01 no proof grants', () => {; test('transport rejection does not write proof', async () => {; test('does not substitute avatar for missing reference', async () => {; test('preserves actor, ownership and stage checks before AI', async () => { |
| server/src/infrastructure/external/ai/face-live-contract.spec.js | Jest/Node harness | NOT RUN | test('identity model readiness cannot approve PAD even when an AI response claims it',async()=>{; test('unavailable or invalid capability contract remains closed',async()=>{; test('enrollment can report quality PASS with PAD unevaluated without publishing embedding',async()=>{ |
| server/src/modules/bank-accounts/bank-catalog.spec.js | Jest/Node harness | NOT RUN | test('includes Vietnamese banks and searchable brands, excludes wallets and invented length rules', () => {; test('repeat initialization preserves existing IDs, admin-disabled state and length rules', async () => { |
| server/src/modules/orders/diagnosis/diagnosis-target-service.spec.js | Jest/Node harness | NOT RUN | describe('Object catalog edge cases',()=>{; it('does not map absent AI target to a nullable slug',async()=>{const {prisma,ai}=setup();const r=await resolveDiagnosis(prisma,ai,{imageUrl});expect(r.suggestedTargetId).toBeNull();expect(r.suggested; it('returns a clear empty state for target without services',async()=>{const {prisma,ai}=setup();const r=await resolveDiagnosis(prisma,ai,{imageUrl,answers:{targetId:'t'}});expect(r.services).toEqual(; it('does not query services for an unconfirmed AI target',async()=>{const {prisma,ai}=setup();await resolveDiagnosis(prisma,ai,{imageUrl});expect(prisma.service.findMany).not.toHaveBeenCalled();});; it('keeps customer description as a note rather than inferring a fault',async()=>{const {prisma,ai}=setup();const r=await resolveDiagnosis(prisma,ai,{imageUrl,description:'Máy có tiếng lạ'});expect(r. |
| server/src/modules/orders/diagnosis/diagnosis-upload.spec.js | Jest/Node harness | NOT RUN | describe('Diagnosis upload boundary', () => {; it('rejects disguised/empty images before storage', () => {; it('never uploads corrupt content', (done) => {; it('preserves storage result after validation', (done) => {; it('maps decoder rejection of a malformed PNG to safe 400', () => {; it('parses and ignores invalid or full-frame focusBox cleanly', async () => { |
| server/src/modules/orders/diagnosis/recommendation-debug.spec.js | Jest/Node harness | NOT RUN | describe('Recommendation debug security and failure gates', () => {; it('is disabled by default and always disabled in production', () => {; it('requires a strong token in dev/staging/test', () => {; it('preserves request ID through resolver and AI transport', async () => {; describe('Diagnosis AI correlation transport', () => {; it('forwards correlation ID without changing the production JSON payload', async () => {; it('preserves a whitelisted failed AI stage without leaking upstream details', async () => { |
| server/src/modules/orders/diagnosis/diagnosis-resolver.spec.js | Jest/Node harness | NOT RUN | describe('Object-first diagnosis contract',()=>{; it('uses canonical target category, without category confidence gate or preselecting a service',async()=>{; it('returns every active target service without inference or symptom queries',async()=>{; it('selects only database service and database price',async()=>{; it('rejects target/category mismatch',async()=>{; it('filters disabled or cross-target services and never picks foreign ID',async()=>{; it('maps ambiguity across categories and discards invented AI IDs',async()=>{; it('supports manual selection during AI outage',async()=>{ |
| server/src/modules/orders/diagnosis/visual-service-resolver.spec.js | Jest/Node harness | NOT RUN | it('never accepts AI-produced services or visual evidence as a customer selection',async()=>{ |
| server/src/modules/orders/diagnosis/catalog-sync-validation.spec.js | Jest/Node harness | NOT RUN | describe('Catalog Sync and Server-side Commercial Invariants', () => {; it('rejects order creation if service is deactivated in DB regardless of cache', async () => {; it('enforces current DB price over stale client/cache price', async () => {; it('reports a failed AI sync without disrupting an already saved catalog change', async () => {; it('emits realtime catalog sync events on OrdersGateway after service update', async () => {; it('does not emit delete event if deleted service does not exist in DB', async () => {; it('excludes services under inactive targets when listing category services', async () => {; it('exposes manual Admin AI catalog sync through AdminController', async () => { |
| server/src/modules/orders/diagnosis/observable-evidence.spec.js | Jest/Node harness | NOT RUN | it('does not publish untrusted legacy damage proposals or query symptoms',async()=>{ |
| server/src/modules/orders/diagnosis/create-order-validation.spec.js | Jest/Node harness | NOT RUN | describe('Order catalog validation', () => {; it('uses server catalog price instead of client price', async () => {; it('saves the incident image using fields supported by Prisma', async () => {; it('rejects service/category mismatch before writing', async () => {; it('rejects missing/disabled service before writing', async () => {; it('never substitutes the first category for missing input', async () => {; it('rejects a forged targetId even when the service itself is active', async () => {; it('rejects a service whose target has become inactive', async () => {; it('rejects inconsistent database category-target relations', async () => { |
| server/src/modules/support/domain/support-domain.spec.js | Jest/Node harness | NOT RUN | describe('Support ticket FSM', () => {; it('requires a resolution note for RESOLVED and reasons for close/reopen', () => {; it('CLOSED is terminal and sets timestamps', () => {; describe('Support helpers', () => {; it('generates readable unique-looking ticket codes', () => {; it('keeps only whitelisted technical fields, only for TECHNICAL', () => {; it('hides staff identity from requesters and flags unread staff activity', () => {; it('builds admin filters without status so stats cover all matching rows', () => { |
| server/src/modules/worker-services/domain/worker-service-domain.spec.js | Jest/Node harness | NOT RUN | describe('worker service display status', () => {; it('exposes only backend-allowed actions', () => {; it('never counts PENDING/REJECTED as active', () => {; describe('dispatch eligibility', () => {; it('requires APPROVED + available + offered + the order service', () => {; describe('review rules', () => {; it('treats a replay of the same decision as a no-op and blocks other transitions', () => {; it('includes live DB basePrice (including 0), maxPrice, and unit in workerServiceView', () => { |
| server/src/modules/workers/dto/update-availability.dto.spec.js | Jest/Node harness | NOT RUN | it('generates availability Swagger documentation without crashing startup', async () => { |
| server/test/check-ai01-import-ui.cjs | Jest/Node harness | NOT RUN | harness/fixture; inventory only |
| server/test/check-ai01-management-ui.cjs | Jest/Node harness | NOT RUN | harness/fixture; inventory only |
| server/test/check-ai01-label-table-ui.cjs | Jest/Node harness | NOT RUN | if(requests.some(u=>u.includes('/data/fast_items')))throw Error('Fetched full inventory');if(new Set(requests.filter(u=>/\/fast\/images\//.test(u))).size!==12)throw Error('Expected only twelve initial; const scrollTop=await opener.evaluate(el=>{let p=el.parentElement;while(p){if(p.scrollHeight>p.clientHeight+2&&/auto\|scroll/.test(getComputedStyle(p).overflowY))return p.scrollTop;p=p.parentElement;}r; await modal.getByRole('button',{name:'Đóng',exact:true}).click();if(await page.getByText(/Trang \d+\/\d+ · 12 ảnh\/trang/).innerText()!==tablePage)throw Error('Lost pagination');const after=await open |
| server/test/check-ai01-fast-ui.cjs | Jest/Node harness | NOT RUN | harness/fixture; inventory only |
| server/test/check-ai01-solo-ui.cjs | Jest/Node harness | NOT RUN | harness/fixture; inventory only |
| server/test/check-ai01-quality-ui.cjs | Jest/Node harness | NOT RUN | harness/fixture; inventory only |
| server/test/check-ai01-dataset-ui.cjs | Jest/Node harness | NOT RUN | harness/fixture; inventory only |
| server/test/test_ai01_preparation.py | Python unittest/script | NOT RUN | def test_yolo_format_bounds_and_polygon_conversion(self):; def test_empty_not_automatically_negative_and_tiny_box_requires_review(self):; def test_mapping_uses_live_active_taxonomy_and_never_approves(self):; def test_transitive_source_phash_union(self):; def test_no_prepared_report_does_not_fabricate_progress(self):; def test_validation_never_loads_training_model(self): |
| server/test/check-ai01-admin-ui.cjs | Jest/Node harness | NOT RUN | harness/fixture; inventory only |
| customer-app/__tests__/bookingBackgroundMatching.test.js | Jest/Node harness | NOT RUN | it('counts real time after JS timers were suspended in another app without cancelling the search', async () => {; it('recovers a worker who accepted while the app was suspended, even after the countdown expired', async () => {; it('finishes the wait immediately on return when the real deadline passed and server confirms no match', async () => {; it('keeps matching through temporary network loss and recovers the server result on reconnect', async () => {; it('polls to recover a missed acceptance socket event without resetting the timer', async () => {; it('refreshes on return even when a pre-background request is still suspended', async () => {; it('does not let a late response or timeout undo cancellation or a confirmed match', async () => {; it('cleans up timers and lifecycle listeners without cancelling server-side matching', async () => {; it('waits for initial GPS on the first submit and blocks duplicate submissions', async () => { |
| customer-app/__tests__/orderDetailActions.test.js | Jest/Node harness | NOT RUN | it('exposes acceptance on reopened pending orders and hides travel map', () => {; it('shows travel map only during travel and no acceptance while work is in progress', () => {; it('shows payment status instead of accepting a second time', () => {; it('updates order detail, acceptance and feedback together when app theme changes without duplicate keys', () => {; expect(errors.mock.calls.filter(args => args.some(arg => /same key\|unique.*key/i.test(String(arg))))).toHaveLength(0); |
| customer-app/__tests__/aiScanUi.test.js | Jest/Node harness | NOT RUN | describe('Redesigned AI Scan Banner & Modal', () => {; it('renders redesigned AiBanner and handles scan button press', () => {; it('opens AiScanModal, picks an image from library, scans, and confirms booking', async () => {; it('reveals expanded categories after layout without scrolling on unrelated updates or collapse', () => { |
| customer-app/__tests__/catalogRealtimeSync.test.js | Jest/Node harness | NOT RUN | describe('Customer realtime service price sync', () => {; it('fetches live DB catalog tree instead of returning stale AsyncStorage cache', async () => {; it('refreshes usePriceList live prices on catalog:updated and AppState active', async () => {; it('refreshes useHomeData prices when service.updated is emitted and preserves 0đ price in mapServerOrders', async () => {; it('applies active dark theme palette to CategoryDetailModal and renders live 0đ prices', async () => { |
| customer-app/__tests__/bookingForm.test.jsx | Jest/Node harness | NOT RUN | it('uses the app theme for the form and input fields in both modes', async () => {; it('fills contact details when the profile finishes loading without replacing customer edits', async () => {; it('allows empty notes and sends optional condition notes when provided', async () => {; it('submits the chosen start time and includes the two-hour arrival window for the worker', async () => {; it('formats windows across midnight and rejects past appointments', () => {; it('shows date and time fields only in scheduled mode and preserves the chosen schedule when switching', async () => { |
| customer-app/__tests__/orderDetailSync.test.js | Jest/Node harness | NOT RUN | describe('CUS-04 — Order Detail Server Snapshot & Guard', () => {; it('AC-04-2: Cache có MATCHED nhưng server AWAITING_PAYMENT -> cập nhật về AWAITING_PAYMENT', async () => {; it('Server trả 403 Forbidden: xóa cache và không hiển thị dữ liệu không có quyền', async () => {; it('Server trả 404 Not Found: xóa cache và hiển thị lỗi NOT_FOUND', async () => {; it('Mất mạng khi đã có cache an toàn: hiển thị cache tạm thời kèm cờ isOffline', async () => {; it('Lỗi 401 Unauthorized: xóa snapshot và thông báo hết hạn phiên', async () => { |
| customer-app/__tests__/bookingCatalog.test.js | Jest/Node harness | NOT RUN | it('resolves real service price/unit and loads only its target', async () => {; it('does not request the entire service catalog without context', async () => { |
| customer-app/__tests__/bookingLocation.test.js | Jest/Node harness | NOT RUN | it('does not read GPS when permission is denied', async () => {; it('times out stalled GPS and allows a successful subsequent attempt', async () => { |
| customer-app/__tests__/objectRecognitionFlow.test.jsx | Jest/Node harness | NOT RUN | it('requires target confirmation and explicit catalog service selection before booking',async()=>{ |
| customer-app/__tests__/catalogPresentation.test.js | Jest/Node harness | NOT RUN | it('shows an empty service state instead of fake service cards', () => {; it('does not display fabricated ratings when review data is absent', () => {; it('uses the live catalog view for the price estimate route', () => { |
| customer-app/src/components/diagnosis/TargetCandidateSection.test.jsx | Jest/Node harness | NOT RUN | it('searches without Vietnamese accents and sends the actual catalog ID',()=>{; it('offers correction when the suggested device is wrong, with a no-match state',()=>{; it('shows ambiguous AI options first without preselecting one',()=>{ |
| customer-app/src/components/diagnosis/ServiceRecommendationSection.test.jsx | Jest/Node harness | NOT RUN | it('shows every active service and loads only the selected target when browsing', async () => {; it('supports retry after a catalog network failure', async () => {; it('shows the confirmed device, clears search, and closes the catalog', async () => { |
| customer-app/src/components/diagnosis/VisualAnalysisSummary.test.jsx | Jest/Node harness | NOT RUN | it('ignores obsolete sign overlays even if an older server sends proposals',()=>{ |
| customer-app/src/components/diagnosis/SymptomQuestionSection.test.jsx | Jest/Node harness | NOT RUN | it('does not require or display old symptom questions',()=>{ |
| customer-app/src/components/diagnosis/VisualServiceSuggestions.test.jsx | Jest/Node harness | NOT RUN | it('never displays legacy damage-derived services before target confirmation',()=>{ |
| customer-app/src/components/diagnosis/DiagnosisChoices.test.jsx | Jest/Node harness | NOT RUN | it('chooses a canonical service without sending symptoms',async()=>{; it('retains failed selection for retry',async()=>{; it('category change clears target and service',async()=>{; it('blocks double taps and ignores responses for an old image',async()=>{; it('requires explicit target confirmation before showing services',()=>{; it('preserves a manual note when selecting a service',async()=>{ |
| customer-app/src/components/diagnosis/DiagnosisChoicesTargetFlow.test.jsx | Jest/Node harness | NOT RUN | describe('DiagnosisChoices Target and Flow Tests', () => {; it('confirms detected target when user clicks "Đúng thiết bị này"', async () => {; it('allows user to change target via "Không đúng thiết bị"', async () => {; it('selects suggested service and includes targetId in answers', async () => {; it('shows progress then a confirmed state and prevents duplicate confirmations', async () => {; it('keeps the device unconfirmed when confirmation fails and allows retry', async () => { |
| customer-app/src/services/api/aiService.test.js | Jest/Node harness | NOT RUN | describe('AI mobile adapter', () => {; it('does not expose an old category score as calibrated probability', async () => {; it('keeps unavailable results without adding confidence or prices', async () => {; it('propagates connection errors instead of creating an electrical diagnosis', async () => {; it('rejects responses from an incompatible backend', async () => {; it('sends structured answers to the backend', async () => {; describe('AI upload failures and multipart contract', () => {; it('preserves bounded timeout error', async () => {; it('keeps AI unavailable without fabricated suggestion', async () => {; describe('transient diagnosis upload recovery', () => {; it('retries once with fresh multipart data preserving the photo and focus box', async () => {; it('stops after the second transport failure', async () => { |
| client/src/pages/ai01-review/useLabelDraft.test.jsx | Vitest | NOT RUN | it('restores unsaved work after unmount and login by the same account',()=>{const first=render(<Editor/>);fireEvent.change(screen.getByLabelText('note'),{target:{value:'Ổ cắm cháy'}});first.unmount();; it('isolates accounts and clears a saved draft',()=>{render(<Editor/>);fireEvent.change(screen.getByLabelText('note'),{target:{value:'private'}});const key=draftKey('bbox','img-1');expect(readDraft(ke; it('does not silently replace a newer server revision with an old draft',()=>{const key=draftKey('bbox','img-1');sessionStorage.setItem(key,JSON.stringify({revision:'older',value:{reason:'old work'}}); it('removes an abandoned draft when edits are undone to the original value',()=>{render(<Editor/>);fireEvent.change(screen.getByLabelText('note'),{target:{value:'edit'}});fireEvent.change(screen.getBy |
| client/src/pages/ai01-review/components/DatasetImportModal.test.jsx | Vitest | NOT RUN | it('requires preview before commit and preserves synthetic provenance',async()=>{const onImported=vi.fn(),onLabel=vi.fn();render(<DatasetImportModal onImported={onImported} onClose={vi.fn()} onLabel={; it('invalidates confirmation after category/class mapping changes until rechecked',async()=>{const value={...batch(),classes:[{id:'0',name:'OUTLET',mapping:null}]};api.previewDataset.mockResolvedValue; it('resumes a batch and skips already imported items after a transport failure',async()=>{api.previewDataset.mockResolvedValue({...batch(),items:[item('item-0000'),item('item-0001')]});api.commitDatas; it('rejects oversized selections before uploading and restores the saved batch on reopen',async()=>{sessionStorage.setItem('ai01:dataset-batch:admin','batch-1');api.datasetStatus.mockResolvedValue({..; it('accepts a ZIP dropped on the upload region with clear feedback before any API upload',async()=>{render(<DatasetImportModal onClose={vi.fn()}/>);await screen.findByRole('region',{name:'Vùng thả dat; it('accepts file items dropped elsewhere in the modal and reports empty or unsupported drops',async()=>{render(<DatasetImportModal onClose={vi.fn()}/>);await screen.findByRole('region',{name:'Vùng thả; it('keeps source and generator fields collapsed and allows metadata-only preview',async()=>{render(<DatasetImportModal onClose={vi.fn()}/>);await fill();expect(screen.getByText('Thông tin nâng cao').c; it('blocks missing provenance and opens advanced fields only on request, then revalidates',async()=>{api.previewDataset.mockResolvedValue({...batch(),items:[{...item(),status:'invalid',sourceType:'',m; it('reports equivalent metadata and never offers a duplicate import path',async()=>{api.previewDataset.mockResolvedValue({...batch(),metadataComparison:{mode:'equivalent',selected:'csv',requiresSelect; it('blocks conflicts until choosing a metadata source and revalidating',async()=>{const comparison={mode:'conflict',selected:null,requiresSelection:true,differentImages:1,files:[{id:'csv',recordCount:; it('previews ZIP with no taxonomy selection and fills metadata without requiring it again',async()=>{ |
| client/src/pages/ai01-review/components/ObjectRecognitionPanel.test.jsx | Vitest | NOT RUN | describe('Object recognition Admin panel',()=>{; it('shows only the two recommendation models and catalog status',()=>{; it('uses the upload contract, then reads services only after a canonical target confirmation',async()=>{; it('triggers manual AI catalog sync and handles unavailable status',async()=>{ |
| client/src/pages/ai01-review/components/DataTab.test.jsx | Vitest | NOT RUN | it('uses saved Admin taxonomy for filters instead of source suggestions; paginates and resets',async()=>{; it('opens details, closes with Escape, and passes the selected image to labeling without saving',async()=>{; it('shows a recoverable error when reading data fails',async()=>{api.read.mockRejectedValueOnce(new Error('Không thể tải dữ liệu'));render(<DataTab onLabel={vi.fn()}/>);expect(await screen.findByRole( |
| client/src/pages/ai01-review/components/LabelTab.test.jsx | Vitest | NOT RUN | it('loads a bounded page and only its thumbnails; opens and closes modal without changing page or filters',async()=>{; it('combines dependent taxonomy filters, advanced bbox and priority, sorting and ID search',async()=>{render(<LabelTab/>);await screen.findByRole('table');fireEvent.change(screen.getByLabelText('Danh ; it('keeps validation, saved payload and filtered snapshot order when saved rows leave the list',async()=>{render(<LabelTab/>);await screen.findByRole('table');fireEvent.change(screen.getByLabelText('T; it('supports multiple targets and corrections; does not save from typing or choosing a shortcut',async()=>{render(<LabelTab/>);const dialog=await openFirst();fireEvent.change(within(dialog).getByLabel; it('retains unsaved draft on failed save and canceled close; accepted close preserves table state',async()=>{render(<LabelTab/>);const dialog=await openFirst();fireEvent.change(within(dialog).getByLab; it('at the final matching image, keeps filters and shows end-of-list without wrapping',async()=>{render(<LabelTab/>);await screen.findByRole('table');fireEvent.change(screen.getByLabelText('Tìm ID ảnh |
| client/src/pages/ai01-review/components/TrainingTab.test.jsx | Vitest | NOT RUN | it('shows four sections, real per-task counts, only supported dataset tasks and honest unavailable training',async()=>{; it('explains blockers and rechecks only existing read APIs; keeps review links and export gate',async()=>{; it('handles a preparation failure independently and recovers without inventing datasets or history',async()=>{; it('does not call a prepared dataset trainable when leakage is reported',async()=>{prepared.summary.tasks.object_detection={...stats(30,10,true),groupOverlap:2};render(<TrainingTab/>);await screen.fin; it('preserves explicit gated export through the old API, including server rejections',async()=>{ |
| client/src/pages/ai01-review/components/DatasetUploadModal.test.jsx | Vitest | NOT RUN | it('filters dependent targets, requires provenance, uploads once and hands the returned ID to labeling',async()=>{const onImported=vi.fn(),onLabel=vi.fn();render(<DatasetUploadModal onClose={vi.fn()} ; it('rejects wrong types and files larger than ten MB locally',async()=>{render(<DatasetUploadModal onClose={vi.fn()} onImported={vi.fn()} onLabel={vi.fn()}/>);await fill();fireEvent.change(screen.getB; it('keeps individual failures and retries only failed files with the same idempotency key',async()=>{api.importImage.mockRejectedValueOnce(new Error('Mất kết nối'));render(<DatasetUploadModal onClose=; it('warns before discarding pending files and cleans preview URLs after accepting close',async()=>{const onClose=vi.fn();render(<DatasetUploadModal onClose={onClose} onImported={vi.fn()} onLabel={vi.f; it('reports server duplicate results without announcing a new image or refreshing the dataset',async()=>{api.importImage.mockResolvedValueOnce({status:'duplicate',imageId:'img-00010'});const onImporte |
| client/src/pages/test-ai/utils/faceQuality.test.js | Vitest | NOT RUN | describe('capture guidance', () => {; it('requires exactly one sufficiently large complete face', () => {; it('resets stability on bad quality or frame gaps', () => {; it('rejects dark and blurred frames', () => { |
| scripts/ai-data-02/test_reviewed_scope_packs.py | Python unittest/script | NOT RUN | def test_invalid_geometry_is_rejected(self):; def test_latest_revision_and_tampering(self): |
| scripts/ai-data-02/test_redesign.cjs | Jest/Node harness | NOT RUN | harness/fixture; inventory only |
| scripts/ai-data-02/test_autolabel.py | Python unittest/script | NOT RUN | def test_report_does_not_make_absence_normal_or_verify(self):; def test_queue_keeps_human_revisions_and_drafts(self):; def test_conflicts_and_errors_are_separated(self):; def test_pseudo_export_requires_ack_rights_and_real_sign_model(self):; def test_export_rechecks_human_source_and_report_tampering(self):; def test_whole_filter_selection_and_exposure_grouping(self):; def test_batch_continues_after_bad_image_with_stub_model(self):; def test_queue_over_500_and_exact_duplicate_cache_reuse(self):; def test_model_load_failure_fails_once_and_can_resume_cache(self):; def test_optional_sign_model_exports_positive_proposals_only(self):; def test_sign_manifest_hash_classes_and_geometry_with_stub_detector(self): |
| scripts/ai-data-02/test_grounding_ui.py | Python unittest/script | NOT RUN | harness/fixture; inventory only |
| scripts/ai-data-02/test_chromium.cjs | Jest/Node harness | NOT RUN | harness/fixture; inventory only |
| scripts/ai-data-02/test_observer_quality.py | Python unittest/script | NOT RUN | def test_zero_detection_and_zero_positive_scope_is_counted_without_crash(self):; def test_unreviewed_classes_are_not_implicit_negatives(self):; def test_fewer_false_positives_does_not_promote_a_candidate_with_worse_precision_weighted_score(self):; def test_calibration_rejects_tiny_or_weak_support(self):; def test_metadata_update_cannot_change_operational_policy(self): |
| scripts/ai-data-02/test_source_profiles.py | Python unittest/script | NOT RUN | def test_imported_roboflow_corpus_retains_exact_source_identity(self):; def test_one_profile_inherited_without_bulk_verification(self):; def test_profile_cannot_cross_dataset_version_or_synthetic(self):; def test_confirmation_types_revision_and_revocation(self):; def test_audit_reload_and_tamper(self):; def test_restore_removes_inheritance_and_confirmation(self): |
| scripts/ai-data-02/test_trial.py | Python unittest/script | NOT RUN | def test_prepare_roundtrip_remapping_and_no_overwrite(self):; def test_stale_revision_and_label_tamper_block_before_publish(self):; def test_bad_export_label(self):; def test_coverage_rights_and_human_group_overlap(self):; def test_trial_approval_and_minimum_coverage(self):; def test_freeze_traversal_and_seal_rejected(self):; def test_rights_unknown_outcome_and_orphan_blocked(self):; def test_excluded_sign_and_ambiguous_geometry_blocked(self):; def test_seal_tamper_and_extra_file(self):; def test_freeze_new_intake_and_verify(self):; def test_freeze_rejects_known_images_groups_and_exposure(self): |
| scripts/ai-data-02/test_canvas.py | Python unittest/script | NOT RUN | harness/fixture; inventory only |
| scripts/ai-data-02/test_quick_review.py | Python unittest/script | NOT RUN | def test_single_action_records_confirmation(self):; def test_action_does_not_resolve_unknown_or_missing_sign(self):; def test_action_never_grants_rights_or_bypasses_revision(self): |
| scripts/ai-data-02/test_canvas.cjs | Jest/Node harness | NOT RUN | harness/fixture; inventory only |
| scripts/ai-data-02/test_auto_ui.cjs | Jest/Node harness | NOT RUN | harness/fixture; inventory only |
| scripts/ai-data-02/test_multiservice_evaluation.py | Python unittest/script | NOT RUN | def test_one_match_duplicate_and_negative_image_alert(self):; def test_wrong_class_cannot_match(self):; def test_missing_prediction_is_not_silently_ignored(self): |
| scripts/ai-data-02/test_multiservice_data.py | Python unittest/script | NOT RUN | def test_yolo_box(self):; def test_polygon_keeps_enclosing_extent(self):; def test_rejects_invalid_class_nonfinite_and_bounds(self): |
| scripts/ai-data-02/test_studio.py | Python unittest/script | NOT RUN | def test_explicit_verification_revision_and_history(self):; def test_multiple_signs_and_link_validation(self):; def test_bulk_cannot_verify_or_copy_boxes(self):; def test_session_and_log_reload_tamper(self):; def test_bad_geometry_and_source_change(self):; def test_export_gates_and_version(self):; def test_duplicate_bridge_determinism_synthetic_exposure(self):; def test_empty_unreviewed_not_negative(self):; def test_cache_profile_integrity_and_state_separation(self):; def test_truth_and_rights_flags_cannot_be_injected(self):; def test_http_pagination_and_csrf(self): |
| scripts/ai-data-02/test_grounding_ui.cjs | Jest/Node harness | NOT RUN | harness/fixture; inventory only |
| scripts/ai-data-02/test_redesign.py | Python unittest/script | NOT RUN | harness/fixture; inventory only |
| scripts/ai-data-02/test_auto_ui.py | Python unittest/script | NOT RUN | harness/fixture; inventory only |
| scripts/ai-data-02/test_grounding_catalog.py | Python unittest/script | NOT RUN | def test_all_six_categories_have_relevant_observable_signs(self):; def test_scope_is_immutable_and_explicit_target_overrides_stale_category(self):; def test_nonvisual_service_does_not_get_fabricated_box_prompts(self):; def test_source_hints_only_narrow_search_not_positive_label(self):; def test_real_catalog_prompt_coverage_and_ontology(self):; def test_cache_key_includes_search_scope_even_for_identical_pixels(self):; def test_switching_compatible_service_scopes_keeps_proposals_visible(self):; def test_multitarget_sign_parent_compatibility(self): |
| scripts/ai-data-02/test_crack_specialist.py | Python unittest/script | NOT RUN | def test_incomplete_candidate_does_not_consume_reserved_test(self):; def test_multiclass_baseline_keeps_only_crack_and_remaps_id(self):; def test_exported_negatives_have_explicit_scope_review(self): |
| scripts/ai-data-02/test_ui.py | Python unittest/script | NOT RUN | harness/fixture; inventory only |
| scripts/ai-data-02/test_grounding.py | Python unittest/script | NOT RUN | def test_descriptor_pins_artifacts_prompts_and_scope(self):; def test_invalid_prompt_or_target_rejected(self):; def test_nested_object_duplicates_removed_but_distinct_objects_kept(self):; def test_signs_require_unique_parent_and_not_whole_object(self):; def test_existing_detector_routes_unscoped_image_and_keeps_geometry(self):; def test_explicit_target_survives_other_detector_class(self):; def test_grounding_runtime_does_not_load_clip_yolo(self):; def test_inspection_request_can_process_reviewed_without_overwriting(self): |

## Missing/unverified coverage — INFERRED

No fresh line/branch coverage collected. No independent70target bbox detector metrics because active pipeline is not detector. Need per-class box precision/recall/mAP, class-index↔UUID version tests, OOD calibration, dataset dedup/source/split gates, rollback/promotion, live DB inactive/null/many-to-one mapping,physical camera→storage→AI→manual confirmation→booking creation. Historical logs not labeled as run today. Old symptom/observer tests may target disconnected modules; filenames do not prove active architecture coverage.


<!-- Source: 13-gap-analysis.md -->

# Gap analysis

Khảo sát 05/12/2026 Asia/Ho_Chi_Minh; working tree branch vanvi-update.

Trạng thái: VERIFIED_CODE=source; VERIFIED_DATABASE=DB; VERIFIED_RUNTIME=thực thi; VERIFIED_EXTERNAL=nguồn ngoài; INFERRED=suy luận; PROPOSED=đề xuất; UNKNOWN=chưa xác định; NOT_APPLICABLE. NOT VERIFIED=chưa kiểm.

## Twelve target stages — present status VERIFIED_CODE/RUNTIME; new work PROPOSED

| Work | Current status | Reusable | Build/extend | Dependency | Blocker |
|---|---|---|---|---|---|
| 1Read DB objects | IMPLEMENTED catalog/Prisma | UUID/slug/category/aiPrompts | freeze snapshot+ontology | DB read | group/scene taxonomy |
| 2Search dataset | official CLI available/local absent | web metadata research | candidate scoring/review job | SDK/auth/network | Universe shell403 |
| 3Download | ingest/prepare toolkit;download NOT VERIFIED | source profiles/import validation | version-pin/checksum downloader | key/quota/license | SDK/key absent |
| 4Normalize/merge | AI01 exporters/YOLO checks exist | normalization pipeline | general target ontology | review mapping | grouped targets |
| 5Dedup | exact/pixel/phash/group code;local leak | existing validators | integrate all sources before split | source/group IDs | 210cross-split hashgroups |
| 6Negatives | synthetic other_unclear/trial gates | negative annotation gates | real OOD/negative coverage | complete labels | independent OOD absent |
| 7Split | existing splits leak;group split code | frozen group hash split | clean train/val/test | dedup/provenance | external root absent |
| 8Train | classification history+detection trial scripts | Ultralytics isolated runner | object model config/trial | clean data/local base weights | CPU/RAM/disk+data |
| 9Evaluate | CSV/observer eval files | eval scripts | independent per-object metrics | expert test set | history not quality guarantee |
| 10Version | manifest/release/checksums | artifact patterns | unified registry/promotion/rollback | storage/policy | no unified lifecycle |
| 11Integrate | CLIP object contract/manual service flow | DB validation/app | detector loader/class adapter | mapped ontology | cannot blind swap weights |
| 12Customer test | component tests/navigation | existing UI/booking | physical-device E2E | auth/storage/test env | not run mutation flow |

## Recommended scope — PROPOSED

Reuse catalog/active relationship validation/prices/manual service flow,Customer camera/library/focus/manual selection/booking,AI01 source profile/journal/dedup/YOLO export validations. Extend AI with detector loader+versioned class→target adapter+independent evaluation. Replace synthetic/leaked data as acceptance benchmark with reviewed real/group-disjoint data. Do not automatically delete historical artifacts or override deployed weights.

Automation candidates: snapshotDB,metadata search,approved-version download,format/box sanity/hash/phash/grouping/splits/train/eval/contract checks. Human decisions: target/class boundaries,scene vs object,source/rights,exhaustive labels,acceptance metrics and release approval. Migration only if registry/schema design needs it;not inherent requirement for file manifest. Keep Worker FaceID/account/order workflow outside object detector scope.

Risks: subtype ambiguity,many-to-one targets,false diagnosis from identity,augmented leakage,uncalibratedOOD,stale fallback/non-durable catalog sync,mobile vs backend timeout overlap,missing external roots,CPU/RAM/disk pressure.


<!-- Source: 14-blockers-and-open-questions.md -->

# Blockers và open questions

Khảo sát 05/12/2026 Asia/Ho_Chi_Minh; working tree branch vanvi-update.

Trạng thái: VERIFIED_CODE=source; VERIFIED_DATABASE=DB; VERIFIED_RUNTIME=thực thi; VERIFIED_EXTERNAL=nguồn ngoài; INFERRED=suy luận; PROPOSED=đề xuất; UNKNOWN=chưa xác định; NOT_APPLICABLE. NOT VERIFIED=chưa kiểm.

## Verified blockers

1. VERIFIED_RUNTIME: synthetic classification data has210cross-split SHA256groups;not independent acceptance set.
2. VERIFIED_CODE/INFERRED:70business targets include groups/spaces/systems;66visual prompt candidates not66approved bbox classes. Need approved detector ontology/mapping.
3. VERIFIED_RUNTIME: `/home/vanvi/Work/datasetai` missing;referenced raw/source journal/label/license metadata unavailable.
4. VERIFIED_RUNTIME:local Roboflow SDK/key absent in checked sources;Universe shell403;auth/quota/download not tested.
5. VERIFIED_RUNTIME:torch CPU usable only,~4GiBavailable RAM/~16GiBdisk;training scale not benchmarked.
6. VERIFIED_CODE:active YOLO classifier6categories cannot become object detector by blind weight swap.

## UNKNOWN / NOT VERIFIED

- Independent per-object70target quality,multi-instance recall,OOD false acceptance,threshold calibration.
- Exact cached CLIP serialization/revision chosen by existing process;publisher checksum/chain of custody and local fine-tuning history.
- Per-image provenance/license,exhaustive bbox labels,original counts,near duplicates of missing raw packs.
- Roboflow account scopes/quota/authenticated download and exportability of all candidate versions;only AIRv1 advertises checked YOLOformats.
- Most targets lack verified dataset candidate;UNKNOWN does not prove no dataset exists.
- GPU driver version/dedicatedVRAM;CPU/cloud training speed/capacity/account/quota.
- Full DB migration drift beyond scoped catalog/analysis/symptom columns/constraints.
- Physical Android/iOS camera→storage→AI→ordercreation E2E;not executed to avoid writes.
- Full suite and line coverage,trial reproducibility/human label approval.

## Decisions before implementation — PROPOSED

Choose priority target classes,detection vs scene scope,subtypes and many-to-one visual→business mapping. Approve sources/rights/version/format,label review and per-class/OOD acceptance criteria;independent test set separate from prompt tuning. Choose compute/budget/disk,metadata file registry vs DB,promotion/rollback and whether box/multi-instance API/UI is in scope. No user password/API key required in discovery report. No proposed actions executed.


<!-- Source: 15-evidence-index.md -->

# Evidence index

Khảo sát 05/12/2026 Asia/Ho_Chi_Minh; working tree branch vanvi-update.

Trạng thái: VERIFIED_CODE=source; VERIFIED_DATABASE=DB; VERIFIED_RUNTIME=thực thi; VERIFIED_EXTERNAL=nguồn ngoài; INFERRED=suy luận; PROPOSED=đề xuất; UNKNOWN=chưa xác định; NOT_APPLICABLE. NOT VERIFIED=chưa kiểm.

## Runtime/database evidence

| File | Proves | Status |
|---|---|---|
| object-catalog.json | DB name/version/schema,full70objects693services,actual columns | VERIFIED_DATABASE;training assessment PROPOSED |
| database-evidence.json | READ ONLY=on,actual PK/FK/unique/extensions | VERIFIED_DATABASE |
| runtime-evidence.json | GET health/catalog/public catalog/OpenAPI actual responses | VERIFIED_RUNTIME |
| environment-report.json | lscpu,meminfo,df,package versions,CUDA/XPU | VERIFIED_RUNTIME |
| network-evidence.json | workspace Universe403/API200,key presence boolean | VERIFIED_RUNTIME |
| dataset-local-evidence.json | 1200images654unique210cross-split hashgroups | VERIFIED_RUNTIME |
| test-results.json | 15selected tests PASS,no training | VERIFIED_RUNTIME |
| model-inventory.json | existing model paths,bytes,classes,safe metadata | VERIFIED_RUNTIME |
| object-model-mapping.json | full UUID/slug/effective prompts/visual exclusions | VERIFIED_CODE |
| dataset-candidates.json | four primary metadata sources,all70target disposition | VERIFIED_EXTERNAL/INFERRED/UNKNOWN |
| workspace-status.txt | changed/untracked workspace snapshot | VERIFIED_RUNTIME |

## Source file:line / symbol index

Line numbers refer working tree during survey,may change as user edits. Environment/credentials not included.

| File | Line | Symbol/declaration | Status |
|---|---|---|---|
| server/prisma/schema.prisma | 12 | model User { | VERIFIED_CODE |
| server/prisma/schema.prisma | 43 | model CustomerProfile { | VERIFIED_CODE |
| server/prisma/schema.prisma | 59 | model WorkerProfile { | VERIFIED_CODE |
| server/prisma/schema.prisma | 104 | model Address { | VERIFIED_CODE |
| server/prisma/schema.prisma | 123 | model ServiceCategory { | VERIFIED_CODE |
| server/prisma/schema.prisma | 145 | model ServiceTarget { | VERIFIED_CODE |
| server/prisma/schema.prisma | 164 | model Service { | VERIFIED_CODE |
| server/prisma/schema.prisma | 189 | model WorkerService { | VERIFIED_CODE |
| server/prisma/schema.prisma | 233 | model WorkerServiceAudit { | VERIFIED_CODE |
| server/prisma/schema.prisma | 250 | model Order { | VERIFIED_CODE |
| server/prisma/schema.prisma | 306 | model OrderStatusHistory { | VERIFIED_CODE |
| server/prisma/schema.prisma | 319 | model OrderImage { | VERIFIED_CODE |
| server/prisma/schema.prisma | 337 | model FaceProfile { | VERIFIED_CODE |
| server/prisma/schema.prisma | 351 | model FaceVerification { | VERIFIED_CODE |
| server/prisma/schema.prisma | 365 | model AIAnalysis { | VERIFIED_CODE |
| server/prisma/schema.prisma | 380 | model Payment { | VERIFIED_CODE |
| server/prisma/schema.prisma | 399 | model CommissionRecord { | VERIFIED_CODE |
| server/prisma/schema.prisma | 414 | model WorkerWallet { | VERIFIED_CODE |
| server/prisma/schema.prisma | 425 | model Wallet { | VERIFIED_CODE |
| server/prisma/schema.prisma | 440 | model WalletTransaction { | VERIFIED_CODE |
| server/prisma/schema.prisma | 463 | model Review { | VERIFIED_CODE |
| server/prisma/schema.prisma | 479 | model SystemSetting { | VERIFIED_CODE |
| server/prisma/schema.prisma | 501 | model Voucher { | VERIFIED_CODE |
| server/prisma/schema.prisma | 522 | model spatial_ref_sys { | VERIFIED_CODE |
| server/prisma/schema.prisma | 592 | model RegistrationProof { | VERIFIED_CODE |
| server/prisma/schema.prisma | 605 | model BiometricState { | VERIFIED_CODE |
| server/prisma/schema.prisma | 618 | model BiometricReview { | VERIFIED_CODE |
| server/prisma/schema.prisma | 640 | model BiometricTemplate { | VERIFIED_CODE |
| server/prisma/schema.prisma | 663 | model BiometricSession { | VERIFIED_CODE |
| server/prisma/schema.prisma | 698 | model BiometricProof { | VERIFIED_CODE |
| server/prisma/schema.prisma | 727 | model BiometricAudit { | VERIFIED_CODE |
| server/prisma/schema.prisma | 752 | model Symptom { | VERIFIED_CODE |
| server/prisma/schema.prisma | 776 | model SymptomService { | VERIFIED_CODE |
| server/prisma/schema.prisma | 796 | model SymptomCatalogAudit { | VERIFIED_CODE |
| server/prisma/schema.prisma | 834 | model SupportTicket { | VERIFIED_CODE |
| server/prisma/schema.prisma | 872 | model SupportMessage { | VERIFIED_CODE |
| server/prisma/schema.prisma | 889 | model SupportAttachment { | VERIFIED_CODE |
| server/prisma/schema.prisma | 907 | model SupportTicketHistory { | VERIFIED_CODE |
| server/prisma/schema.prisma | 923 | model Bank { | VERIFIED_CODE |
| server/prisma/schema.prisma | 937 | model WorkerBankAccount { | VERIFIED_CODE |
| server/prisma/schema.prisma | 960 | model WorkerBankAccountVersion { | VERIFIED_CODE |
| server/prisma/schema.prisma | 995 | model BankAccountAudit { | VERIFIED_CODE |
| server/prisma/schema.prisma | 1021 | model BankAccountIdentity { | VERIFIED_CODE |
| server/prisma/schema.prisma | 1033 | model BankAccountActionRequest { | VERIFIED_CODE |
| server/prisma/schema.prisma | 1044 | model BankAccountEvidence { | VERIFIED_CODE |
| server/prisma/schema.prisma | 1075 | model Feedback { | VERIFIED_CODE |
| server/prisma/schema.prisma | 1100 | model PlatformBankAccount { | VERIFIED_CODE |
| server/prisma/schema.prisma | 1117 | model WorkerWalletRequest { | VERIFIED_CODE |
| server/src/main.js | 15 | app.setGlobalPrefix('api'); | VERIFIED_CODE |
| server/src/infrastructure/database/prisma.service.js | 5 | export class PrismaService extends PrismaClient { | VERIFIED_CODE |
| server/src/infrastructure/database/prisma.service.js | 6 | async onModuleInit() { | VERIFIED_CODE |
| server/src/infrastructure/database/prisma.service.js | 10 | async onModuleDestroy() { | VERIFIED_CODE |
| server/src/modules/services/services.controller.js | 14 | @Controller() | VERIFIED_CODE |
| server/src/modules/services/services.controller.js | 16 | export class ServicesController { | VERIFIED_CODE |
| server/src/modules/services/services.controller.js | 17 | constructor(servicesService) { | VERIFIED_CODE |
| server/src/modules/services/services.controller.js | 21 | @Get('service-categories') | VERIFIED_CODE |
| server/src/modules/services/services.controller.js | 26 | async getCategories() { | VERIFIED_CODE |
| server/src/modules/services/services.controller.js | 30 | @Get('service-categories/tree') | VERIFIED_CODE |
| server/src/modules/services/services.controller.js | 35 | async getCategoryTree() { | VERIFIED_CODE |
| server/src/modules/services/services.controller.js | 39 | @Get('service-targets') | VERIFIED_CODE |
| server/src/modules/services/services.controller.js | 46 | async getTargets(categoryId) { | VERIFIED_CODE |
| server/src/modules/services/services.controller.js | 50 | @Get('services') | VERIFIED_CODE |
| server/src/modules/services/services.controller.js | 61 | async getServices(categoryId, targetId, query) { | VERIFIED_CODE |
| server/src/modules/services/services.controller.js | 65 | @Get('services/:id') | VERIFIED_CODE |
| server/src/modules/services/services.controller.js | 69 | async getServiceById(id) { | VERIFIED_CODE |
| server/src/modules/services/services.service.js | 7 | export class ServicesService { | VERIFIED_CODE |
| server/src/modules/services/services.service.js | 8 | constructor(prisma) { | VERIFIED_CODE |
| server/src/modules/services/services.service.js | 12 | async getCategories() { | VERIFIED_CODE |
| server/src/modules/services/services.service.js | 24 | async getCategoryTree() { | VERIFIED_CODE |
| server/src/modules/services/services.service.js | 43 | async getTargets(categoryId) { | VERIFIED_CODE |
| server/src/modules/services/services.service.js | 59 | async getServices(categoryId, targetId, query = {}) { | VERIFIED_CODE |
| server/src/modules/services/services.service.js | 88 | async getServiceById(id) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 56 | @Controller('orders') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 58 | export class OrdersController { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 59 | constructor(ordersService, afterMedia) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 68 | @Post('diagnose') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 80 | async diagnose(req, diagnoseDto) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 88 | @Post('diagnose-upload') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 94 | async diagnoseUpload(req, file, body) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 114 | @Post() | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 131 | async createOrder(req, createOrderDto) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 138 | @Get() | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 155 | async getMyOrders(req, query) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 166 | @Get('worker/offers') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 171 | async getWorkerOffers(req) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 175 | @Get('worker/current') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 182 | async getCurrentWorkerOrder(req) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 189 | @Get(':id') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 199 | async getOrderById(req, id) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 222 | async cancelOrder(req, id, cancelDto) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 235 | @Post(':id/match') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 247 | async matchNearbyWorkers(req, id, radiusKm) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 254 | @Post(':id/accept') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 274 | async acceptOrderPost(req, id) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 286 | async acceptOrder(req, id) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 294 | @Post(':id/face-verify') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 311 | async verifyFace(req, id, faceVerifyDto) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 319 | @Post(':id/face-verify-upload') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 327 | async verifyFaceUpload(req, id, file) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 349 | async updateStatus(req, id, updateStatusDto) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 360 | @Post(':id/before-media') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 372 | async uploadBeforeMedia(req, id, file) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 376 | @Post(':id/after-media') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 387 | async uploadAfterMedia(req, id, file) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 391 | @Post(':id/images') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 401 | async uploadImage(req, id, uploadDto) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 408 | @Post(':id/verify-completion') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 423 | async verifyCompletion(req, id) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 430 | @Post(':id/accept-completion') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 446 | async acceptCompletion(req, id) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 453 | @Post(':id/dispute') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 467 | async disputeOrder(req, id, disputeDto) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 474 | @Post(':id/pay') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 491 | async payOrder(req, id, body) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 499 | @Post(':id/review') | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 513 | async reviewOrder(req, id, reviewDto) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 537 | async adjustPrice(req, id, adjustPriceDto) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 558 | async scheduleOrder(req, id, scheduledAt) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 571 | async markArriving(req, id) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 579 | async markArrived(req, id) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 587 | async startWork(req, id) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 597 | async finishWork(req, id) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 605 | async confirmCompletion(req, id) { | VERIFIED_CODE |
| server/src/modules/orders/orders.controller.js | 613 | async completePayment(req, id) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 54 | export class OrdersService { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 55 | constructor( | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 92 | expandSearch(orderId, fromKm, toKm) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 100 | async diagnose(userId, diagnoseDto) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 107 | async createOrder(userId, createOrderDto) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 246 | async getOrderById(orderId, userId, userRole) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 306 | async getMyOrders(userId, userRole, query = {}) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 385 | async cancelOrder(orderId, userId, userRole, reason = 'Hủy theo yêu cầu') { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 391 | async getWorkerOffers(userId) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 395 | async matchNearbyWorkers(orderId, radiusKm = 5, minRadiusKm = 0) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 487 | async acceptOrder(orderId, workerUserId) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 499 | async verifyFace(orderId, workerUserId, faceVerifyDto) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 521 | async updateStatus(orderId, workerUserId, dto) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 525 | async uploadImage(orderId, uploadDto, userId) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 561 | async verifyCompletion(orderId, userId) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 617 | async acceptCompletion(orderId, userId) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 624 | async disputeOrder(orderId, userId, dto) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 629 | async processPayment(orderId, userId, method) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 633 | async reviewOrder(orderId, customerUserId, reviewDto) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 711 | async adjustPrice(orderId, userId, userRole, adjustPriceDto) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 864 | async scheduleOrder(orderId, userId, scheduledAt) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 870 | async getCurrentWorkerOrder(userId) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 880 | async markArriving(orderId, userId) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 884 | async markArrived(orderId, userId) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 888 | async startWork(orderId, userId) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 892 | async finishWork(orderId, userId) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 898 | async confirmCompletion(orderId, userId) { | VERIFIED_CODE |
| server/src/modules/orders/orders.service.js | 902 | async completePayment(orderId, userId) { | VERIFIED_CODE |
| server/src/modules/orders/diagnosis/diagnosis-resolver.js | 7 | export async function resolveDiagnosis(prisma, aiClient, input) { | VERIFIED_CODE |
| server/src/modules/orders/diagnosis/diagnosis-resolver.js | 8 | validateDiagnosisInput(input); | VERIFIED_CODE |
| server/src/modules/orders/diagnosis/diagnosis-input-validator.js | 4 | export function validateDiagnosisInput(input) { | VERIFIED_CODE |
| server/src/modules/orders/diagnosis/diagnosis-input-validator.js | 13 | for(const [key,value] of Object.entries(answers)) { | VERIFIED_CODE |
| server/src/modules/orders/diagnosis/diagnosis-input-validator.js | 17 | if(answers.serviceId && !answers.targetId) throw new BadRequestException('Vui lòng xác nhận đối tượng trước'); | VERIFIED_CODE |
| server/src/modules/orders/diagnosis/diagnosis-upload.interceptor.js | 13 | const MAX_BYTES = 10 * 1024 * 1024; | VERIFIED_CODE |
| server/src/modules/orders/diagnosis/diagnosis-upload.interceptor.js | 14 | export function validateDiagnosisImage(buffer, mime) { | VERIFIED_CODE |
| server/src/modules/orders/diagnosis/diagnosis-upload.interceptor.js | 36 | export function mapDiagnosisUploadError(error) { | VERIFIED_CODE |
| server/src/modules/orders/diagnosis/diagnosis-upload.interceptor.js | 65 | export class DiagnosisImageStorage { | VERIFIED_CODE |
| server/src/modules/orders/diagnosis/diagnosis-upload.interceptor.js | 66 | constructor(storage = incidentStorage) { | VERIFIED_CODE |
| server/src/modules/orders/diagnosis/diagnosis-upload.interceptor.js | 116 | if (bytes <= MAX_BYTES) chunks.push(chunk); | VERIFIED_CODE |
| server/src/modules/orders/diagnosis/diagnosis-upload.interceptor.js | 141 | limits: { fileSize: MAX_BYTES, files: 1 }, | VERIFIED_CODE |
| server/src/modules/orders/diagnosis/crop-focus-image.js | 30 | export function parseFocusBox(raw) { | VERIFIED_CODE |
| server/src/modules/orders/diagnosis/crop-focus-image.js | 51 | export function cropBufferToFocus(buffer, mime, rawFocusBox) { | VERIFIED_CODE |
| server/src/modules/orders/diagnosis/service-pricing.js | 1 | export function formatPriceRange(min, max, unit = 'lần') { | VERIFIED_CODE |
| server/src/infrastructure/external/ai/fastapi-ai.client.js | 8 | export class FastApiAiClient { | VERIFIED_CODE |
| server/src/infrastructure/external/ai/fastapi-ai.client.js | 9 | constructor(configService) { | VERIFIED_CODE |
| server/src/infrastructure/external/ai/fastapi-ai.client.js | 26 | async diagnoseIncident(imageUrl, description = '', requestId) { | VERIFIED_CODE |
| server/src/infrastructure/external/ai/fastapi-ai.client.js | 52 | async compareBeforeAfter(beforeImageUrl, afterImageUrl) { | VERIFIED_CODE |
| server/src/infrastructure/external/ai/fastapi-ai.client.js | 66 | async verifyFace(workerId, selfieUrl, idCardImageUrl = '') { | VERIFIED_CODE |
| server/src/infrastructure/external/ai/fastapi-ai.client.js | 85 | async verifyFaceTemplate({ workerId, sessionId, photo, templateEmbedding, templateVersion, modelVersion }) { | VERIFIED_CODE |
| server/src/infrastructure/external/ai/fastapi-ai.client.js | 110 | async faceCapabilities() { | VERIFIED_CODE |
| server/src/infrastructure/external/ai/fastapi-ai.client.js | 135 | async enrollFaceTemplate({ workerId, sessionId, photo, templateVersion, modelVersion }) { | VERIFIED_CODE |
| server/src/infrastructure/external/ai/fastapi-ai.client.js | 164 | async analyzeIncident(imageUrl, description) { | VERIFIED_CODE |
| server/src/infrastructure/external/ai/fastapi-ai.client.js | 168 | async analyzeBeforeAfter(beforeImageUrl, afterImageUrl) { | VERIFIED_CODE |
| server/src/modules/ai/ai.controller.js | 20 | @Controller('ai') | VERIFIED_CODE |
| server/src/modules/ai/ai.controller.js | 22 | export class AiController { | VERIFIED_CODE |
| server/src/modules/ai/ai.controller.js | 23 | constructor(aiService) { | VERIFIED_CODE |
| server/src/modules/ai/ai.controller.js | 27 | @Post('verify-face') | VERIFIED_CODE |
| server/src/modules/ai/ai.controller.js | 30 | async verifyFace(req, verifyFaceDto) { | VERIFIED_CODE |
| server/src/modules/ai/ai.controller.js | 38 | @Post('analyze-before-after') | VERIFIED_CODE |
| server/src/modules/ai/ai.controller.js | 41 | async analyzeBeforeAfter(analyzeDto) { | VERIFIED_CODE |
| server/src/modules/ai/ai.controller.js | 49 | @Post('analyze-incident') | VERIFIED_CODE |
| server/src/modules/ai/ai.controller.js | 52 | async analyzeIncident(incidentDto) { | VERIFIED_CODE |
| server/src/modules/ai/ai.service.js | 7 | export class AiService { | VERIFIED_CODE |
| server/src/modules/ai/ai.service.js | 8 | constructor(fastApiAiClient, prisma) { | VERIFIED_CODE |
| server/src/modules/ai/ai.service.js | 13 | async verifyFace(workerUserId, faceImageUrl, idCardImageUrl) { | VERIFIED_CODE |
| server/src/modules/ai/ai.service.js | 18 | async analyzeBeforeAfter(orderId, beforeImageUrl, afterImageUrl) { | VERIFIED_CODE |
| server/src/modules/ai/ai.service.js | 37 | async analyzeIncident(orderId, imageUrl, description) { | VERIFIED_CODE |
| ai-service/main.py | 78 | def decode_image_to_cv2(image_input: Union[bytes, str, None]) -> Optional[np.ndarray]: | VERIFIED_CODE |
| ai-service/main.py | 122 | def compute_ssim_opencv(img1: np.ndarray, img2: np.ndarray) -> float: | VERIFIED_CODE |
| ai-service/main.py | 156 | def compute_hist_correlation(img1: np.ndarray, img2: np.ndarray) -> float: | VERIFIED_CODE |
| ai-service/main.py | 179 | async def lifespan(app: FastAPI): | VERIFIED_CODE |
| ai-service/main.py | 274 | class CompareBeforeAfterRequest(BaseModel): | VERIFIED_CODE |
| ai-service/main.py | 279 | class CompareBeforeAfterResponse(BaseModel): | VERIFIED_CODE |
| ai-service/main.py | 295 | async def diagnose(request: Request, response: Response, | VERIFIED_CODE |
| ai-service/main.py | 304 | def analyze_before_after_opencv( | VERIFIED_CODE |
| ai-service/main.py | 476 | async def compare_before_after( | VERIFIED_CODE |
| ai-service/main.py | 557 | async def sync_targets(request: Request): | VERIFIED_CODE |
| ai-service/main.py | 567 | async def health_check(request: Request): | VERIFIED_CODE |
| ai-service/clip_classifier.py | 16 | def _to_tensor(value): | VERIFIED_CODE |
| ai-service/clip_classifier.py | 20 | def _embed_prompts(prompts): | VERIFIED_CODE |
| ai-service/clip_classifier.py | 27 | def fetch_targets_from_backend(): | VERIFIED_CODE |
| ai-service/clip_classifier.py | 32 | def reload_targets(): | VERIFIED_CODE |
| ai-service/clip_classifier.py | 49 | def load_clip(): | VERIFIED_CODE |
| ai-service/clip_classifier.py | 55 | _model=CLIPModel.from_pretrained(MODEL_NAME,local_files_only=True).to('cpu').eval() | VERIFIED_CODE |
| ai-service/clip_classifier.py | 56 | _processor=CLIPProcessor.from_pretrained(MODEL_NAME,local_files_only=True) | VERIFIED_CODE |
| ai-service/clip_classifier.py | 66 | def is_ready(): return _model is not None and _processor is not None and _text_features is not None | VERIFIED_CODE |
| ai-service/clip_classifier.py | 68 | def get_target_embeddings(): return _target_embeddings | VERIFIED_CODE |
| ai-service/clip_classifier.py | 70 | def _encode_image(image): | VERIFIED_CODE |
| ai-service/clip_classifier.py | 77 | def predict_clip_full(image_input,category_hint=None): | VERIFIED_CODE |
| ai-service/clip_classifier.py | 90 | def predict_clip(image_input): | VERIFIED_CODE |
| ai-service/recommendation/router.py | 7 | from recommendation.scan_images import decode_scan_image,ScanImageError,MAX_BYTES | VERIFIED_CODE |
| ai-service/recommendation/router.py | 14 | def recognize(app,image): | VERIFIED_CODE |
| ai-service/recommendation/router.py | 47 | async def diagnose_v2(request:Request,response:Response,file:Optional[UploadFile]=File(None), | VERIFIED_CODE |
| ai-service/recommendation/router.py | 53 | value=await file.read(MAX_BYTES+1) | VERIFIED_CODE |
| ai-service/recommendation/router.py | 63 | async def sync_catalog_endpoint(request:Request): | VERIFIED_CODE |
| ai-service/recommendation/router.py | 74 | async def catalog_status_endpoint(): | VERIFIED_CODE |
| ai-service/recommendation/router.py | 82 | async def diagnose_debug(request:Request,response:Response,file:Optional[UploadFile]=File(None), | VERIFIED_CODE |
| ai-service/recommendation/router.py | 96 | def _artifact_sha256(path,mtime_ns=None,size=None): | VERIFIED_CODE |
| ai-service/recommendation/schemas.py | 4 | class CategoryCandidate(BaseModel): | VERIFIED_CODE |
| ai-service/recommendation/schemas.py | 11 | class TargetCandidate(BaseModel): | VERIFIED_CODE |
| ai-service/recommendation/schemas.py | 21 | class DiagnosisV2Request(BaseModel): | VERIFIED_CODE |
| ai-service/recommendation/schemas.py | 25 | class DiagnosisV2Response(BaseModel): | VERIFIED_CODE |
| ai-service/recommendation/schemas.py | 43 | class CatalogSyncResponse(BaseModel): | VERIFIED_CODE |
| ai-service/recommendation/target_matcher.py | 7 | TARGET_MIN_SIMILARITY = .20 | VERIFIED_CODE |
| ai-service/recommendation/target_matcher.py | 8 | TARGET_MIN_MARGIN = .01 | VERIFIED_CODE |
| ai-service/recommendation/target_matcher.py | 11 | def is_visual_target(key, meta): | VERIFIED_CODE |
| ai-service/recommendation/target_matcher.py | 14 | def select_target(candidates, min_margin=TARGET_MIN_MARGIN): | VERIFIED_CODE |
| ai-service/recommendation/target_matcher.py | 20 | return first if first['similarity'] >= TARGET_MIN_SIMILARITY and margin >= min_margin else None | VERIFIED_CODE |
| ai-service/recommendation/target_matcher.py | 22 | def match_targets(img_feat, category_slug, targets_dict, target_embeddings, top_k=3, | VERIFIED_CODE |
| ai-service/recommendation/target_matcher.py | 23 | min_similarity=TARGET_MIN_SIMILARITY, category_scores=None, prior_weight=0.0, negative_similarity=None): | VERIFIED_CODE |
| ai-service/recommendation/object_prompts.py | 24 | NON_VISUAL = frozenset({'kiem-tra-khao-sat-su-co-dien', 'he-thong-dien-toan-nha', | VERIFIED_CODE |
| ai-service/recommendation/object_prompts.py | 48 | def prompts_for(slug, meta): | VERIFIED_CODE |
| ai-service/recommendation/object_prompts.py | 76 | def target_kind(slug, category): | VERIFIED_CODE |
| ai-service/recommendation/catalog_manager.py | 23 | def get_catalog_state() -> Dict[str, Any]: | VERIFIED_CODE |
| ai-service/recommendation/catalog_manager.py | 28 | def load_targets_from_backend() -> Dict[str, Dict[str, Any]]: | VERIFIED_CODE |
| ai-service/recommendation/catalog_manager.py | 51 | def sync_catalog(embed_func=None) -> Dict[str, Any]: | VERIFIED_CODE |
| ai-service/recommendation/catalog_manager.py | 87 | def publish_catalog_snapshot(targets, embeddings, source): | VERIFIED_CODE |
| ai-service/recommendation/scan_images.py | 14 | MAX_BYTES=10*1024*1024 | VERIFIED_CODE |
| ai-service/recommendation/scan_images.py | 15 | MAX_PIXELS=16_000_000 | VERIFIED_CODE |
| ai-service/recommendation/scan_images.py | 17 | class ScanImageError(ValueError): pass | VERIFIED_CODE |
| ai-service/recommendation/scan_images.py | 19 | def validate_url(url): | VERIFIED_CODE |
| ai-service/recommendation/scan_images.py | 33 | def fetch_image(url): | VERIFIED_CODE |
| ai-service/recommendation/scan_images.py | 46 | if response.getheader('Content-Length') and int(response.getheader('Content-Length'))>MAX_BYTES:raise ScanImageError('IMAGE_TOO_LARGE') | VERIFIED_CODE |
| ai-service/recommendation/scan_images.py | 52 | chunk=response.read1(min(65536,MAX_BYTES+1-size)) | VERIFIED_CODE |
| ai-service/recommendation/scan_images.py | 55 | if size>MAX_BYTES:raise ScanImageError('IMAGE_TOO_LARGE') | VERIFIED_CODE |
| ai-service/recommendation/scan_images.py | 61 | def decode_scan_image(value, content_type=None): | VERIFIED_CODE |
| ai-service/recommendation/scan_images.py | 64 | if not raw or len(raw)>MAX_BYTES:raise ScanImageError('IMAGE_SIZE_INVALID') | VERIFIED_CODE |
| ai-service/recommendation/scan_images.py | 69 | if image.width*image.height>MAX_PIXELS or min(image.size)<32:raise ScanImageError('IMAGE_DIMENSIONS_INVALID') | VERIFIED_CODE |
| ai-service/recommendation/visual_detector.py | 10 | def empty(status='disabled'): | VERIFIED_CODE |
| ai-service/recommendation/visual_detector.py | 14 | def valid_box(box): | VERIFIED_CODE |
| ai-service/recommendation/visual_detector.py | 20 | def containment(sign, obj): | VERIFIED_CODE |
| ai-service/recommendation/visual_detector.py | 26 | class VisualDetector: | VERIFIED_CODE |
| ai-service/recommendation/visual_detector.py | 54 | def load_visual_detector(): | VERIFIED_CODE |
| ai-service/recommendation/visual_detector.py | 84 | def analyze_visual(image, detector, enabled=None): | VERIFIED_CODE |
| ai-service/training/train.py | 27 | def train_model(epochs: int = 15, imgsz: int = 224, batch: int = 16, lr0: float = 0.01): | VERIFIED_CODE |
| ai-service/training/prepare_dataset.py | 70 | def generate_class_images(cls_key: str, count: int, output_dir: Path): | VERIFIED_CODE |
| ai-service/training/prepare_dataset.py | 146 | def build_dataset(): | VERIFIED_CODE |
| ai-service/training/visual_service_training.py | 15 | def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest() | VERIFIED_CODE |
| ai-service/training/visual_service_training.py | 17 | def read_journal(state): | VERIFIED_CODE |
| ai-service/training/visual_service_training.py | 32 | def pinned(folder, name, pins): | VERIFIED_CODE |
| ai-service/training/visual_service_training.py | 38 | def audit(state, export=None): | VERIFIED_CODE |
| ai-service/training/visual_service_training.py | 71 | def read_import_journal(state): | VERIFIED_CODE |
| ai-service/training/visual_service_training.py | 82 | def imported_source(state,record,imports): | VERIFIED_CODE |
| ai-service/training/visual_service_training.py | 95 | def prepare_trial(state, export, raw, target_slug, signs, out): | VERIFIED_CODE |
| ai-service/training/visual_service_training.py | 164 | def main(): | VERIFIED_CODE |
| server/scripts/ai01/train_prepared.py | 13 | def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest() | VERIFIED_CODE |
| server/scripts/ai01/train_prepared.py | 16 | def validate(root, raw): | VERIFIED_CODE |
| server/scripts/ai01/train_prepared.py | 83 | def main(): | VERIFIED_CODE |
| customer-app/src/features/home/screens/HomeScreen.tsx | 83 | useFocusEffect( | VERIFIED_CODE |
| customer-app/src/features/home/screens/HomeScreen.tsx | 208 | const handleConfirmAiBooking = (diagnosis: AiDiagnosisResponse) => { | VERIFIED_CODE |
| customer-app/src/features/home/hooks/useAiScanFlow.ts | 16 | export function useAiScanFlow(visible: boolean, onClose: () => void) { | VERIFIED_CODE |
| customer-app/src/features/home/hooks/useAiScanFlow.ts | 24 | useEffect(() => { | VERIFIED_CODE |
| customer-app/src/features/home/hooks/useAiScanFlow.ts | 29 | useEffect(() => { | VERIFIED_CODE |
| customer-app/src/features/home/components/AiScanModal.tsx | 31 | useEffect(() => { | VERIFIED_CODE |
| customer-app/src/features/home/components/ai-scan/AiScanResultStep.tsx | 19 | export function AiScanResultStep({ | VERIFIED_CODE |
| customer-app/src/components/diagnosis/DiagnosisChoices.jsx | 15 | useEffect(()=>{generation.current+=1;locked.current=false;setBusy(false);setError('');return()=>{generation.current+=1;};},[imageUrl]); | VERIFIED_CODE |
| customer-app/src/components/diagnosis/DiagnosisChoices.jsx | 16 | useEffect(()=>{let active=true;if(!result?.availableCategories?.length) catalogService.getCategories().then(v=>{if(active)setCategories(v);}).catch(()=>{if(active)setError('Không tải được danh mục. Vui lòng thử lại.');});return()=>{active=f | VERIFIED_CODE |
| customer-app/src/services/api/aiService.ts | 28 | export async function diagnoseIssueImage( | VERIFIED_CODE |
| customer-app/src/features/booking/services/bookingService.js | 14 | async createBooking(payload) { | VERIFIED_CODE |
| customer-app/src/features/booking/services/bookingService.js | 59 | async cancelBooking(orderId) { | VERIFIED_CODE |
| customer-app/src/features/booking/services/bookingService.js | 74 | async getAvailableServices(categoryId, targetId) { | VERIFIED_CODE |
| customer-app/src/features/booking/services/bookingService.js | 92 | async uploadEvidencePhoto(orderId, imageUri) { | VERIFIED_CODE |
| customer-app/src/features/booking/hooks/useBooking.js | 20 | export function useBooking(initialService = null, context = {}) { | VERIFIED_CODE |
| customer-app/src/features/booking/hooks/useBooking.js | 96 | useEffect(() => { | VERIFIED_CODE |
| customer-app/src/features/booking/hooks/useBooking.js | 107 | useEffect(() => { | VERIFIED_CODE |
| customer-app/src/features/booking/hooks/useBooking.js | 120 | useEffect(() => { | VERIFIED_CODE |
| scripts/start-usb-ai.cjs | 7 | readFileSync(resolve(root, "server/.env")), | VERIFIED_CODE |
| scripts/start-usb-ai.cjs | 15 | resolve(root, "ai-service/.venv/bin/python"), | VERIFIED_CODE |
| scripts/ai-data-02/multiservice_data.py | 10 | def sha(data):return hashlib.sha256(data).hexdigest() | VERIFIED_CODE |
| scripts/ai-data-02/multiservice_data.py | 11 | def parse_annotation(line,names): | VERIFIED_CODE |
| scripts/ai-data-02/multiservice_data.py | 25 | def main(): | VERIFIED_CODE |

## Primary external sources

- [Official Roboflow CLI](https://github.com/roboflow/roboflow-python/blob/main/CLI-COMMANDS.md): Universe search/version download.
- [Official SDK examples](https://supervision.roboflow.com/0.30.9/how_to/process_datasets/): version download YOLO.
- [AIRv1](https://universe.roboflow.com/sut-nzvsb/air-conditioner-q7pxp/dataset/1),[OUTLET](https://universe.roboflow.com/outletv2/outlet-4xvv4),[Plumbing](https://universe.roboflow.com/plumbing-msfqf/plumbing-2rlki),[Indoor](https://universe.roboflow.com/cse498r-je3ip/indoor-object-detection-hgdil): source metadata checked via web,no images downloaded.

## Methods and boundaries

DB Prisma transactions SET TRANSACTION READ ONLY;catalog and metadata only,no user records. Model stat/ZIP/pickletools opcode,no unpickle or new model loading. Existing image hashes local. Runtime GET public/catalog/health/OpenAPI only.15unit cases use mocks/tensor/PIL fixtures. No migrations/train/download/install/commit/push;report files only written. Existing working changes preserved. Earlier audit docs used only navigation,not runtime evidence.


## Danh sách file đầu ra

- `docs/ai-training-discovery/00-executive-summary.md`
- `docs/ai-training-discovery/01-project-structure-and-stack.md`
- `docs/ai-training-discovery/02-database-schema.md`
- `docs/ai-training-discovery/03-object-catalog.md`
- `docs/ai-training-discovery/04-current-ai-architecture.md`
- `docs/ai-training-discovery/05-current-model-inventory.md`
- `docs/ai-training-discovery/06-service-recommendation.md`
- `docs/ai-training-discovery/07-api-contracts.md`
- `docs/ai-training-discovery/08-customer-app-flow.md`
- `docs/ai-training-discovery/09-existing-dataset-and-training.md`
- `docs/ai-training-discovery/10-training-environment.md`
- `docs/ai-training-discovery/11-roboflow-dataset-discovery.md`
- `docs/ai-training-discovery/12-testing-inventory.md`
- `docs/ai-training-discovery/13-gap-analysis.md`
- `docs/ai-training-discovery/14-blockers-and-open-questions.md`
- `docs/ai-training-discovery/15-evidence-index.md`
- `docs/ai-training-discovery/MASTER-DISCOVERY-REPORT.md`
- `docs/ai-training-discovery/database-evidence.json`
- `docs/ai-training-discovery/dataset-candidates.json`
- `docs/ai-training-discovery/dataset-local-evidence.json`
- `docs/ai-training-discovery/environment-report.json`
- `docs/ai-training-discovery/model-inventory.json`
- `docs/ai-training-discovery/network-evidence.json`
- `docs/ai-training-discovery/object-catalog.json`
- `docs/ai-training-discovery/object-model-mapping.json`
- `docs/ai-training-discovery/runtime-evidence.json`
- `docs/ai-training-discovery/test-results.json`
- `docs/ai-training-discovery/workspace-status.txt`

Bộ yêu cầu có đủ17Markdown và5JSON chính. Evidence bổ sung gồm5JSON vàworkspace-status.txt.
