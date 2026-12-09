/** Validate optional detector metadata against the authoritative active catalog. */
const scoreValid = (value) =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= 1;
const boxValid = (box) =>
  Array.isArray(box) &&
  box.length === 4 &&
  box.every(scoreValid) &&
  box[0] < box[2] &&
  box[1] < box[3];
function targetCandidate(candidate, detection, targets, categories, index) {
  const t = targets.find(
    (row) => row.id === candidate.targetId && row.isActive !== false,
  );
  const c = categories.find(
    (row) => row.id === t?.categoryId && row.isActive !== false,
  );
  if (!t || !c) return [];
  return [
    {
      targetId: t.id,
      targetName: t.name,
      targetCategory: c.slug,
      categoryId: c.id,
      categoryName: c.name,
      similarity: null,
      detectionConfidence: detection.detectionConfidence,
      rankingScore: detection.detectionConfidence,
      detectionId: `object-${index}`,
      provenance: 'yolo_detection',
    },
  ];
}
function detectionRow(d, index, targets, categories) {
  if (
    !boxValid(d.xyxy) ||
    !scoreValid(d.detectionConfidence) ||
    d.detectionConfidence < 0.05 ||
    typeof d.className !== 'string' ||
    d.className.length > 100
  )
    return [];
  const mapped = (Array.isArray(d.targets) ? d.targets : [])
    .slice(0, 10)
    .flatMap((candidate) =>
      targetCandidate(candidate, d, targets, categories, index),
    )
    .filter(
      (t, i, all) => all.findIndex((v) => v.targetId === t.targetId) === i,
    );
  return mapped.length
    ? [
        {
          id: `object-${index}`,
          className: d.className,
          xyxy: d.xyxy,
          detectionConfidence: d.detectionConfidence,
          targets: mapped,
        },
      ]
    : [];
}
export function detectorResult(ai, targets, categories) {
  if (ai.decision_source !== 'yolo_detection' || ai.engine !== 'model')
    return null;
  const detections = (Array.isArray(ai.detections) ? ai.detections : [])
    .slice(0, 20)
    .flatMap((d, index) => detectionRow(d, index, targets, categories));
  const experimental = ai.detectorSupportStatus === 'EXPERIMENTAL_PREVIEW';
  return {
    detections,
    targetCandidates: detections.flatMap((d) => d.targets),
    modelInfo: {
      objectRecognition: 'YOLO object detection',
      categoryClassification: null,
      experimentalPreview: experimental,
    },
    recognitionSource: 'yolo_detection',
    detectorSupportStatus: !detections.length
      ? 'NO_SUPPORTED_DETECTION'
      : experimental
        ? 'EXPERIMENTAL_PREVIEW'
        : 'READY',
    experimentalPreview: experimental,
    modelVersion:
      typeof ai.model_version === 'string'
        ? ai.model_version.slice(0, 100)
        : null,
  };
}
