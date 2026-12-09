/** Preparation only. No serving module imports this experiment. */
export const recognitionComparisonConfig = Object.freeze({
  enabled: false,
  scope: 'RESEARCH_ONLY' as const,
  fullCatalogInternalActivationAllowed: false,
  blockers: Object.freeze([
    'QUALITY_AND_DATA_GATES_NOT_PASSED',
    'FRESH_INDEPENDENT_TEST_REQUIRED',
    'CATALOG_OWNER_AND_DEVICE_LINEAGE_REVIEW_REQUIRED',
    'NO_ISOLATED_COMPARISON_API',
  ]),
});

export function comparisonActivationStatus() {
  return { enabled: false as const, blockers: recognitionComparisonConfig.blockers };
}
