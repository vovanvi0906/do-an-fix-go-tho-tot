import { detectorResult } from './detector-result';
import { resolveDiagnosis } from './diagnosis-resolver';
const target = {
  id: 't1',
  slug: 'pump',
  name: 'Máy bơm',
  categoryId: 'c1',
  isActive: true,
};
const category = {
  id: 'c1',
  slug: 'sua-nuoc',
  name: 'Nước',
  isActive: true,
  basePrice: 100,
};
const detection = {
  id: 'upstream',
  className: 'water_pump',
  xyxy: [0.1, 0.2, 0.8, 0.9],
  detectionConfidence: 0.88,
  targets: [{ targetId: 't1' }],
};
const aiResult = (detections) => ({
  engine: 'model',
  decision_source: 'yolo_detection',
  model_version: 'v1',
  detections,
});
describe('Object detector optional metadata', () => {
  it('separates detector confidence from CLIP cosine and canonicalizes UUID metadata', () => {
    const r = detectorResult(aiResult([detection]), [target], [category]);
    expect(r.targetCandidates[0]).toMatchObject({
      targetId: 't1',
      similarity: null,
      detectionConfidence: 0.88,
      targetName: 'Máy bơm',
    });
    expect(r.detections[0].id).toBe('object-0');
  });
  it('rejects invalid boxes, inactive and invented target mappings', () => {
    expect(
      detectorResult(
        aiResult([{ ...detection, xyxy: [0, 0, 2, 1] }]),
        [target],
        [category],
      ).detections,
    ).toEqual([]);
    expect(
      detectorResult(
        aiResult([detection]),
        [{ ...target, isActive: false }],
        [category],
      ).detections,
    ).toEqual([]);
    expect(
      detectorResult(
        aiResult([detection]),
        [target],
        [{ ...category, isActive: false }],
      ).detections,
    ).toEqual([]);
    expect(
      detectorResult(
        aiResult([{ ...detection, targets: [{ targetId: 'forged' }] }]),
        [target],
        [category],
      ).detections,
    ).toEqual([]);
  });
  it('keeps multiple instances rather than collapsing equal classes', () => {
    const r = detectorResult(
      aiResult([detection, detection]),
      [target],
      [category],
    );
    expect(r.detections).toHaveLength(2);
    expect(r.targetCandidates).toHaveLength(2);
  });
  it('keeps existing CLIP path untouched', () =>
    expect(
      detectorResult(
        { engine: 'model', targetCandidates: [] },
        [target],
        [category],
      ),
    ).toBeNull());
  it('requires manual target confirmation before service query', async () => {
    const prisma = {
      serviceCategory: { findMany: jest.fn().mockResolvedValue([category]) },
      serviceTarget: { findMany: jest.fn().mockResolvedValue([target]) },
      service: { findMany: jest.fn().mockResolvedValue([]) },
    };
    const ai = {
      diagnoseIncident: jest.fn().mockResolvedValue({
        ...aiResult([detection]),
        recognitionStatus: 'RECOGNIZED',
      }),
    };
    const r = await resolveDiagnosis(prisma, ai, {
      imageUrl: 'https://res.cloudinary.com/demo/x.jpg',
    });
    expect(r).toMatchObject({
      recognitionStatus: 'RECOGNIZED',
      suggestedTargetId: 't1',
      similarity: null,
      confidence: null,
      suggestedServiceId: null,
      target: null,
    });
    expect(prisma.service.findMany).not.toHaveBeenCalled();
  });
  it('propagates experimental preview metadata when AI detector runs in dev preview', () => {
    const r = detectorResult(
      { ...aiResult([detection]), detectorSupportStatus: 'EXPERIMENTAL_PREVIEW' },
      [target],
      [category],
    );
    expect(r.detectorSupportStatus).toBe('EXPERIMENTAL_PREVIEW');
    expect(r.experimentalPreview).toBe(true);
  });
});
