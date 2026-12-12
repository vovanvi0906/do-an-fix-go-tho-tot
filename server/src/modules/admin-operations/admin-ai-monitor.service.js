import { Dependencies, Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { parsePage } from './admin-finance.helpers';
import { buildAiModelRegistry, pingAiServiceHealth, readEvalJsonSafe } from './admin-ai-monitor.helpers';

@Injectable()
@Dependencies(PrismaService)
export class AdminAiMonitorService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async overview(query = {}) {
    const { page, limit, skip } = parsePage(query);
    const [live, manifest, lock, v4Eval, catCnt, tgtCnt, srvCnt, totalAnalyses, analyses, targets] =
      await Promise.all([
        pingAiServiceHealth(),
        readEvalJsonSafe('gpu-v2-model-manifest.json'),
        readEvalJsonSafe('selection-lock-v2.json'),
        readEvalJsonSafe('v4-evaluation-results.json'),
        this.prisma.serviceCategory.count({ where: { isActive: true } }),
        this.prisma.serviceTarget.count({ where: { isActive: true } }),
        this.prisma.service.count({ where: { isActive: true } }),
        this.prisma.aIAnalysis.count(),
        this.prisma.aIAnalysis.findMany({
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true, orderId: true, orderImageId: true, analysisType: true,
            resultSummary: true, confidence: true, createdAt: true,
          },
        }),
        this.prisma.serviceTarget.findMany({
          where: { isActive: true },
          include: { category: { select: { name: true } }, _count: { select: { services: true } } },
          orderBy: [{ category: { name: 'asc' } }, { name: 'asc' }],
        }),
      ]);

    const mc10Set = new Set(manifest?.modelSpecs?.classes || []);
    return {
      serviceHealth: live,
      catalogStats: { categories: catCnt, targets: tgtCnt, services: srvCnt },
      models: buildAiModelRegistry(live, manifest, lock),
      evaluationReport: v4Eval ? {
        split: `Fresh Holdout V4 (${v4Eval.holdoutSummary?.totalImages || 577} images: ${v4Eval.holdoutSummary?.positiveImages || 508} pos + ${v4Eval.holdoutSummary?.oodNegatives || 69} OOD)`,
        evaluatedAt: v4Eval.disclosureClaim?.reservedAt || lock?.lockedAt || null,
        pipelines: Object.entries(v4Eval.businessMetrics || {}).map(([id, m]) => {
          const det = v4Eval.detectorMetrics?.[id];
          return {
            id,
            top1: Number((m.targetTop1Accuracy ?? 0).toFixed(3)),
            top3: Number((m.targetTop3Accuracy ?? 0).toFixed(3)),
            coverage: Number((det?.micro?.recognitionCoverage ?? m.correctTargetAvailability ?? 0).toFixed(3)),
            oodFpr: Number((det?.oodFalsePositiveImageRate ?? m.falseTargetSuggestionImageRate ?? 0).toFixed(3)),
            latencyP50Ms: Math.round(det?.micro?.meanLatencyMs ?? m.offlineWallLatencyMeanMs ?? 0),
          };
        }),
        acceptancePassed: Boolean(v4Eval.acceptanceGateCheck?.acceptancePassed),
      } : null,
      scopeTargets: targets.map((t) => ({
        id: t.id, name: t.name, slug: t.slug, categoryName: t.category?.name || '',
        servicesCount: t._count?.services || 0,
        yoloTrained: mc10Set.has(t.slug),
      })),
      analyses: {
        total: totalAnalyses,
        data: analyses,
        pagination: { page, limit, total: totalAnalyses, totalPages: Math.max(1, Math.ceil(totalAnalyses / limit)) },
      },
    };
  }
}
