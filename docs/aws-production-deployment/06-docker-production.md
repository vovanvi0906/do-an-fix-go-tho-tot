# Docker production

Backend image dùng Node 22 bookworm-slim hai stages. npm ci từ lock; generate Prisma Linux; build Babel; prune devDependencies; kiểm tra require Prisma/bcrypt/dotenv trong build. Runtime non-root UID1000, OpenSSL, dist, Prisma artifacts, config example; init:true và grace 45s trong Compose. Không auto-migrate ở CMD.

AI dùng Dockerfile.production riêng, giữ nguyên Dockerfile/.dockerignore development. Dockerfile.production.dockerignore allowlist; production COPY chỉ root Python và recommendation. Dataset/eval/training/venv/.env/weights không vào final image. Models mounted read-only, không tải CLIP ở build/startup; cần chuẩn bị cache đúng revision từ inventory. requirements.production.lock là version snapshot của runtime closure, không có CUDA toolkit/cuDNN/Triton; nvidia-ml-py là NVML Python dependency của Ultralytics, không phải CUDA compute runtime. Torch/vision +cpu install từ CPU index và assert torch.version.cuda is None. Phase2 actual Python3.12 CPU image build/pip check/native smoke đã PASS; xem phase2-ai-image-results.json.

Python 3.10 bị loại vì versions local không tương thích; target 3.12 cần kiểm thử lại so với 3.14 local. OpenVINO vẫn pin 2026.4.1; giữ nguyên model/weights/PAD policy.

## Laptop — validation và image QA

WD: repository root. Không cần cloud approval.

```bash
python3 scripts/production/validate-compose.py
docker build -t fixgo/backend:aws-readiness-local-dce7336 -f server/Dockerfile server
python3 scripts/production/backend-image-qa.py
python3 scripts/production/local-db-qa.py
```

Expected: config boundary PASS; backend startup fixture PASS nếu source/schema tương thích; migration QA hiện FAIL được giữ làm bằng chứng. local-db-qa trả nonzero khi một check FAIL. Không dùng kết quả db push fixture như bằng chứng migration deploy.

AI build chỉ khi Docker filesystem đủ dung lượng (preflight release yêu cầu >=12 GiB free). Không prune image/volume development để giải phóng chỗ nếu chưa được yêu cầu. Khi đủ dung lượng:

```bash
docker build -t fixgo/ai-service:REVIEWED_SHA -f ai-service/Dockerfile.production ai-service
```

Kỳ vọng CPU-only deps resolve, pip check thành công; nếu CPU wheels/version không có thì dừng, chọn version có bằng chứng compatibility, không đổi weights hoặc lặng lẽ dùng CUDA. Phase2 AI image actual build/start/restart/inference PASS sau approved cleanup; ready503 vì PAD và standalone catalog offline; full Compose startup/Caddy routing TLS issuance chưa thực hiện.

Compose config --quiet không chứng minh image startup/readiness. Caddyfile đã validate bằng Caddy 2.10.2 cho HTTP localhost và HTTPS hostname giả lập (chỉ parsing, không ACME). Reverse proxy hỗ trợ WebSocket mặc định; timeout header 180s và request max20MB. App-level timeout/ngưỡng upload vẫn có thể thấp hơn; không nới lỏng giới hạn xác thực khuôn mặt.

Base image tags Postgres16-3.4-alpine/Redis7-alpine/Caddy2.10-alpine/Node22/Python3.12 chưa pin digest: cần record digest và vulnerability review khi chốt release, không dùng latest. Backend local QA tag chỉ phục vụ kiểm thử, chưa phải release immutable đã commit.

## Phase2 measured build

AI tag aws-phase2-local-dce7336 (d4ab0abec70c), Docker CLI2.95GB; backend cùngtag(f586926093f9),937MB. Không phải published release hoặc immutable source commit vì worktree chưa commit. Exact API/CLI/disk accounting trong phase2-runtime-inventory.json. AI context~0.22MB, all30historical staged hashes verified, active subset loạiObserver trong phase2-production-artifacts.json. Requirements/models không bị đổi chỉ để giảm disk.

Backend npm ci/build/prune/cache removal trong một RUN để không giữ devDependency layer; runtime nonroot1000, openssl, Linuxx64 bcrypt packaged native. Prepared baseline schema/ops scripts có trong image, actual migration/startup/12networkchecks PASS, runtime audit0. Node22 isolated unit496 và business123 PASS.

Approved cleanup chỉ exact3+15 images không containerrefs/taggedrollback ancestors và npmcache qua officialcommands, noforce/noprune. AI build dùng min4GiB plus monitored750MiB reserve; backend min2250MiB. Evidence build reports ghi lowestfree/snapshots; reserve là polling guard, không bảo đảm disk không giảm giữa polls. Giữ generic production preflight12GiB làm headroom cho release/backup/rollback, không giảm chỉ vì local QA build vừa đủ. Nếu thiếu dừng; không tựprune hoặc xóa dữ liệu.
