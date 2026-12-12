import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AiSystemOverview from './AiSystemOverview';
import { apiClient } from '../../../services/api/client';

vi.mock('../../../services/api/client', () => ({
  apiClient: { get: vi.fn() },
}));

describe('AiSystemOverview', () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    vi.clearAllMocks();
    apiClient.get.mockResolvedValue({
      data: {
        serviceHealth: { status: 'ONLINE', latencyMs: 18 },
        catalogStats: { categories: 6, targets: 70, services: 693 },
        models: [
          { id: 'clip', name: 'CLIP ViT-B/32', version: 'OpenAI ViT-B/32', architecture: 'Dual Encoder', scope: '70 targets', status: 'SERVING', note: 'Đang phục vụ đề xuất' },
          { id: 'v2', name: 'YOLO Detection V2', version: 'gpu_v2', architecture: 'YOLO', scope: '13 targets', status: 'ACCEPTANCE_FAILED', note: 'Chưa đạt gate' },
        ],
        evaluationReport: {
          split: 'V4 Holdout (n=296)',
          acceptancePassed: false,
          pipelines: [{ id: 'clip_only', top1: 0.72, top3: 0.89, coverage: 0.91, oodFpr: 0.14, latencyP50Ms: 28 }],
        },
        scopeTargets: [{ id: 't1', name: 'Điều hòa', categoryName: 'Điện lạnh', servicesCount: 12, yoloTrained: true }],
        analyses: { total: 0, data: [] },
      },
    });
  });

  it('displays real health, model serving vs acceptance failed badges, evaluation provenance and empty analyses', async () => {
    render(<AiSystemOverview />);

    expect(await screen.findByText('ONLINE')).toBeTruthy();
    expect(screen.getByText(/CLIP ViT-B\/32/i)).toBeTruthy();
    expect(screen.getByText('ACCEPTANCE_FAILED')).toBeTruthy();
    expect(screen.getByText(/Chưa đạt Acceptance Gate \(V4 Holdout\)/i)).toBeTruthy();
    expect(screen.getByText(/ai_analyses: 0/i)).toBeTruthy();
  });
});
