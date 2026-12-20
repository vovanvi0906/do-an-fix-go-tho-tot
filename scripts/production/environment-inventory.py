import re,pathlib,json,os
root=pathlib.Path.cwd();rows={}
def source_files(folder):
 for current, dirs, files in os.walk(root/folder):
  dirs[:] = [d for d in dirs if d not in {'node_modules','venv','android','ios','eval','training','__tests__','research-app','.expo','dist','build','__pycache__','.git'} and not d.startswith('.venv')]
  for name in files: yield pathlib.Path(current)/name
for component,folder,suffixes in [('Backend','server/src',{'.js'}),('AI','ai-service',{'.py'}),('Admin','client/src',{'.js','.jsx','.ts','.tsx'}),('Customer','customer-app',{'.js','.jsx','.ts','.tsx'}),('Worker','worker-app',{'.js','.jsx','.ts','.tsx'})]:
 for p in source_files(folder):
  if not p.is_file() or p.suffix not in suffixes or any(x in p.parts for x in ['node_modules','.venv','venv','android','ios','eval','training','__tests__','research-app','.expo']) or '.test.' in p.name or '.spec.' in p.name:continue
  s=p.read_text(errors='replace');names=set(re.findall(r'(?:process\.env\.|import\.meta\.env\.)([A-Z][A-Z0-9_]*)',s))
  names.update(re.findall(r'(?:getenv|environ\.get|env\.get|configService\.get|this\.config\.get)\(\s*[\'\"]([A-Z][A-Z0-9_]*)',s))
  names.update(re.findall(r'(?:process\.env|os\.environ|environ)\[[\'\"]([A-Z][A-Z0-9_]*)',s))
  for name in names:rows.setdefault((component,name),set()).add(str(p.relative_to(root)))
# Deployment engine inputs are an additional distinct runtime boundary.
for p in list((root/'deploy/production').glob('*.example')) + list((root/'deploy/demo').glob('*.example')):
 for l in p.read_text().splitlines():
  if re.match(r'^[A-Z][A-Z0-9_]*=',l):rows.setdefault(('Deployment',l.split('=',1)[0]),set()).add(str(p.relative_to(root)))
for component,name,path in [('Deployment','FIXGO_COMPOSE_ENV','scripts/production/common.sh'),('Deployment','FIXGO_PROJECT','scripts/production/common.sh'),('Deployment','FIXGO_BACKUP_DIR','scripts/production/backup.sh'),('Deployment','FIXGO_RETENTION_DAYS','scripts/production/backup.sh'),('Deployment','FIXGO_SMOKE_ORIGIN','scripts/production/smoke.sh')]:
 rows.setdefault((component,name),set()).add(path)
for component,file in [('Backend','server/Dockerfile'),('AI','ai-service/Dockerfile.production')]:
 for name in re.findall(r'(?:^|[ \\])([A-Z][A-Z0-9_]*)=',(root/file).read_text(),re.M):rows.setdefault((component,name),set()).add(file)
secret=re.compile(r'SECRET|PASSWORD|TOKEN|PRIVATE|CREDENTIAL|SERVICE_ACCOUNT_KEY|API_KEY|ENCRYPTION|NONCE_KEY|TEMPLATE_KEYS|SMTP_PASS|DATABASE_URL|REDIS_URL|AWS_ACCESS_KEY')
required={'FIXGO_DEPLOYMENT_SCOPE','DATABASE_URL','REDIS_URL','REDIS_HOST','REDIS_PASSWORD','JWT_SECRET','JWT_REFRESH_SECRET','CORS_ORIGINS','AI_SERVICE_URL','BACKEND_API_URL','AI_FACE_SERVICE_TOKEN','FACE_MODEL_DIR','FACE_PAD_MODEL_PATH','FACE_CORE_ENABLED','FIREBASE_PROJECT_ID','BANK_ACCOUNT_ENCRYPTION_KEY','EXPO_PUBLIC_API_URL','EXPO_PUBLIC_SOCKET_URL','VITE_API_BASE_URL','VITE_WS_URL','FACE_TEMPLATE_KEYS_JSON','FACE_TEMPLATE_KEY_ID','FACE_NONCE_KEY_BASE64'}
examples={}
for p in list((root/'deploy/production').glob('*.example')) + list((root/'deploy/demo').glob('*.example')):
 for l in p.read_text().splitlines():
  k,sep,v=l.partition('=')
  if sep and re.fullmatch(r'[A-Z][A-Z0-9_]*',k):examples.setdefault(k,v.replace('|','&#124;'))
lines=['# Inventory biến môi trường','', 'Trích xuất tĩnh từ code không phải test/training và production templates. Không đọc hoặc sao chép giá trị .env thật.', '', 'Bắt buộc = runtime production hoặc luồng tính năng cần dùng; tùy tính năng = cần xác minh trước khi bật, không đồng nghĩa có thể bỏ qua khi tính năng hoạt động. Các config S3/AI01/research có thể tồn tại trong source nhưng chưa được AppModule sử dụng. Không bật chúng chỉ để điền inventory.', '', 'Nguồn: secrets lấy từ chủ dự án/provider console; URL/domain từ cấu hình triển khai; cờ và ngưỡng từ policy đã được phê duyệt. `EXPO_PUBLIC_*` và `VITE_*` được đưa vào bundle công khai, tuyệt đối không chứa server secret.', '', '| Biến | Thành phần | Bắt buộc | Mục đích / nguồn code | Mẫu an toàn | Secret | Thời điểm |','|---|---|---|---|---|---|---|']
for (component,name),paths in sorted(rows.items()):
 issecret=bool(secret.search(name)) and not name.startswith(('EXPO_PUBLIC_','VITE_'))
 timing='build-time' if component in ['Admin','Customer','Worker'] else 'runtime'
 example=examples.get(name,'CHANGE_ME_PRIVATE' if issecret else 'Theo policy / default trong source')
 lines.append(f'| `{name}` | {component} | {"Có" if name in required else "Tùy tính năng"} | '+', '.join('`'+p+'`' for p in sorted(paths))+f' | `{example}` | {"Có" if issecret else "Không"} | {timing} |')
lines+=['','## Đối chiếu demo với local — 20/12/2026','','- Local server/.env: NODE_ENV=development, FACE_PAD_MODE=experimental, FACE_PAD_THRESHOLD=0.60, FACE_CORE_ENABLED=true, FACE_BIOMETRIC_CAPTURE_APPROVED=true. AI .env cũng experimental/0.60. Đây là cấu hình file quan sát, không chứng minh process đang chạy dùng đúng mọi giá trị. Demo đã được owner duyệt: dùng FIXGO_DEPLOYMENT_SCOPE=thesis-demo, production NODE_ENV/APP_ENV, exact experimental/0.60 và deploy/demo templates. Commercial vẫn evaluated-only. Không chuyển NODE_ENV sang development hoặc sửa threshold.', '- Local Backend và cả hai app .env khai báo Firebase project `fixgo-mobile-app`; fallback source `fixgo-a0c01` không chứng minh runtime local đang dùng project đó. Service-account runtime/Console cần kiểm riêng, giữ project đang hoạt động; không tạo/migrate Firebase.', '- DEMO_ALLOWED_CIDRS bắt buộc chỉ cho demo, là peer IP/VPN CIDRs đã duyệt (IPv4 /24+, IPv6 /64+, ưu tiên /32 hoặc /128). common.sh chọn riêng demo override/project và bỏ shell overrides của scope/allowlist. Giá trị mẫu trong bảng ưu tiên commercial; không trộn hai bộ templates.', '- EAS Customer/Worker đã link hai UUID độc lập; xem09. Không chạy lại init hoặc tạo project.', '- Khóa mã hóa bank/template phải bảo toàn khi restore dữ liệu cũ; đổi khóa mà không có kế hoạch rotation sẽ mất khả năng đọc dữ liệu.', '- REDIS_URL và REDIS_HOST/PORT/PASSWORD cùng cần thiết: RedisService và BullMQ dùng hai cách cấu hình khác nhau.', '- SYMPTOM_CATALOG_ENABLED local unset nên source mặc định false; production template false để giữ hành vi đó. Observer research không phục vụ traffic, giữ disabled; object detector local unset nên false.', '- Thanh toán trực tiếp/commission/wallet hiện có được giữ nguyên; không thêm provider credentials hoặc sandbox gate.']
(root/'docs/aws-production-deployment/03-environment-inventory.md').write_text('\n'.join(lines)+'\n');print('Inventory rows:',len(rows))
