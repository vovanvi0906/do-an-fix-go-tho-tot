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
