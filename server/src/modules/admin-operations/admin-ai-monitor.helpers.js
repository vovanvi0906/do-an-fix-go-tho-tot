import fs from 'node:fs/promises';
import path from 'node:path';

const EVAL_DIR = path.resolve(
  __dirname,
  '../../../../docs/ai-object-detection-implementation/v2-final-evaluation',
);

export async function readEvalJsonSafe(fileName) {
  try {
    const raw = await fs.readFile(path.join(EVAL_DIR, fileName), 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function pingAiServiceHealth() {
  const base = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';
  const started = Date.now();
  try {
    const [hRes, cRes] = await Promise.all([
      fetch(`${base}/health`, { signal: AbortSignal.timeout(2500) }),
      fetch(`${base}/ai/v2/catalog/status`, { signal: AbortSignal.timeout(2500) }),
    ]);
    return {
      status: hRes.ok ? 'ONLINE' : 'DEGRADED',
      latencyMs: Date.now() - started,
      checkedAt: new Date().toISOString(),
      health: hRes.ok ? await hRes.json() : null,
      catalog: cRes.ok ? await cRes.json() : null,
    };
  } catch {
    return {
      status: 'OFFLINE',
      latencyMs: null,
      checkedAt: new Date().toISOString(),
      health: null,
      catalog: null,
    };
  }
}

export function buildAiModelRegistry(live, manifest, lock) {
  const detectorEnabled = process.env.OBJECT_DETECTOR_ENABLED === 'true';
  return [
    {
      id: 'clip-vit-b32',
      name: 'CLIP ViT-B/32 Zero-Shot',
      version: live?.catalog?.version || '66-visual-targets',
      architecture: 'CLIP ViT-B/32',
      role: 'Nhận diện gợi ý đối tượng & xếp hạng dịch vụ',
      servingStatus: live?.health?.models_loaded?.clip ? 'SERVING' : 'DISABLED',
      acceptanceStatus: 'PRODUCTION_BASELINE',
      scope: '66 visual targets / 70 total targets',
      license: 'MIT (OpenAI CLIP)',
      checksum: null,
    },
    {
      id: 'yolov8n-cls',
      name: 'YOLOv8n Classification FixGo',
      version: 'fixgo-cls-v1',
      architecture: 'YOLOv8n-cls',
      role: 'Phân loại bổ trợ ảnh đối tượng',
      servingStatus: live?.health?.models_loaded?.yolo_cls ? 'SERVING' : 'DISABLED',
      acceptanceStatus: 'PRODUCTION_BASELINE',
      scope: 'Trained visual categories',
      license: 'AGPL-3.0 (Ultralytics)',
      checksum: null,
    },
    {
      id: 'yolo-det-v1',
      name: 'YOLO Detection V1',
      version: 'mc10-v1',
      architecture: 'YOLOv8n Detect',
      role: 'Benchmark đối chứng 10 thiết bị',
      servingStatus: 'BENCHMARK_ONLY',
      acceptanceStatus: 'BENCHMARK_ONLY',
      scope: '10 targets (mc10)',
      license: 'RESEARCH_ONLY (AGPL-3.0)',
      checksum: lock?.preRegisteredV4BenchmarkCandidates?.['YOLO_V1_0.35']?.sha256 || null,
    },
    {
      id: 'yolo-det-v2',
      name: 'YOLO Detection V2 (mc10 GPU Export)',
      version: lock?.selectedRun || 'mc10-gpu-v2-research',
      architecture: manifest?.lineage?.baseArchitecture || 'YOLOv8n Detection (imgsz=640)',
      role: 'Thử nghiệm phát hiện đối tượng 10 lớp',
      servingStatus: detectorEnabled ? 'EXPERIMENTAL' : 'DISABLED',
      acceptanceStatus: lock?.approvedAcceptanceGates?.approved ? 'APPROVED' : 'ACCEPTANCE_FAILED',
      scope: `${manifest?.modelSpecs?.numClasses || 10} targets / 66 visual targets`,
      license: 'RESEARCH_ONLY (CC BY-NC / AGPL-3.0)',
      checksum: manifest?.weights?.bestPtSha256 || lock?.modelSha256 || null,
    },
  ];
}
