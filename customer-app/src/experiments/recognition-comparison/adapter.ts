/** Pure offline adapter. Never uploads, confirms a target, or queries services. */
export type Pipeline = 'CLIP_BASELINE' | 'YOLO_V2_PREVIEW' | 'FULL_CATALOG';
export interface CatalogTarget { id: string; name: string; categoryId: string }
export interface ComparisonRow {
  pipeline: Pipeline;
  status: 'AWAIT_CUSTOMER_CONFIRMATION' | 'UNKNOWN';
  candidates: Array<{ targetId: string; name: string; categoryId: string }>;
  confirmationRequired: true;
  manualPickerAvailable: true;
  servicesQueried: false;
  scope: 'RESEARCH_ONLY';
  pipelineVersion: string;
}
const object = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** expectedVersion must come from a separately verified lock/manifest, never from the response. */
export function adaptOfflineComparison(
  pipeline: Pipeline, payload: unknown, catalog: CatalogTarget[], expectedVersion: string,
): ComparisonRow {
  if (!['CLIP_BASELINE', 'YOLO_V2_PREVIEW', 'FULL_CATALOG'].includes(pipeline) ||
      !object(payload) || !expectedVersion || !Array.isArray(catalog)) throw new Error('COMPARISON_CONTRACT');
  const map = new Map<string, CatalogTarget>();
  for (const t of catalog) {
    if (!object(t) || !uuid.test(t.id) || !uuid.test(t.categoryId) || !t.name || map.has(t.id)) throw new Error('CATALOG_CONTRACT');
    map.set(t.id, t);
  }
  let ids: string[];
  let version: string;
  if (pipeline === 'FULL_CATALOG') {
    if (payload.scope !== 'RESEARCH_ONLY' || payload.confirmationRequired !== true || payload.servicesQueried !== false ||
        !['UNKNOWN', 'AWAIT_CUSTOMER_CONFIRMATION'].includes(payload.status) || !Array.isArray(payload.candidates) ||
        payload.candidates.length > 3) throw new Error('COMPARISON_CONTRACT');
    if (payload.candidates.some((c: unknown) => !object(c) || typeof c.targetId !== 'string')) throw new Error('COMPARISON_CONTRACT');
    ids = payload.candidates.map((c: { targetId: string }) => c.targetId);
    if ((payload.status === 'UNKNOWN') !== (ids.length === 0) || payload.manualPickerRequired !== !ids.length) throw new Error('COMPARISON_CONTRACT');
    version = payload.pipelineVersion;
  } else {
    // Existing backend responses are observations only. Already confirmed/service responses are invalid inputs.
    if (!['suggested', 'manual_selection', 'needs_more_info', 'unavailable'].includes(payload.status) ||
        payload.target || payload.suggestedServiceId || (payload.services?.length ?? 0) > 0 ||
        !Array.isArray(payload.targetCandidates) || payload.targetCandidates.length > 3) throw new Error('COMPARISON_CONTRACT');
    if (pipeline === 'YOLO_V2_PREVIEW' && payload.experimentalPreview !== true) throw new Error('PREVIEW_PROVENANCE');
    ids = payload.targetCandidates.map((c: { targetId: string }) => c?.targetId);
    version = payload.modelVersion;
  }
  if (version !== expectedVersion) throw new Error('COMPARISON_VERSION_MISMATCH');
  if (new Set(ids).size !== ids.length || ids.some(id => !uuid.test(id) || !map.has(id))) throw new Error('COMPARISON_TARGET_MAPPING');
  return {
    pipeline, status: ids.length ? 'AWAIT_CUSTOMER_CONFIRMATION' : 'UNKNOWN',
    candidates: ids.map(id => ({ targetId: id, name: map.get(id)!.name, categoryId: map.get(id)!.categoryId })),
    confirmationRequired: true, manualPickerAvailable: true, servicesQueried: false,
    scope: 'RESEARCH_ONLY', pipelineVersion: version,
  };
}
