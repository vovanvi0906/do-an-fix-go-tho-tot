/** Explicit internal consent; strict metadata allowlist. No captures, URLs, names or free-text notes. */
const uuid = value => typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
const nullableTarget = value => value === null || uuid(value);
const validators = {
  consent: value => value === true,
  scope: value => value === 'INTERNAL_NO_IMAGES',
  testCaseId: value => typeof value === 'string' && /^AI-[A-Z0-9-]{1,48}$/.test(value),
  actualTargetId: value => value === 'OOD' || uuid(value),
  pipelineVersion: value => typeof value === 'string' && /^[a-zA-Z0-9:._-]{1,128}$/.test(value),
  top1TargetId: nullableTarget,
  top3TargetIds: value => Array.isArray(value) && value.length <= 3 && value.every(uuid) && new Set(value).size === value.length,
  recognitionStatus: value => ['RECOGNIZED','AMBIGUOUS','UNKNOWN','INVALID_IMAGE','MODEL_UNAVAILABLE'].includes(value),
  userDecision: value => ['CONFIRMED','CORRECTED','MANUAL','NOT_SELECTED'].includes(value),
  selectedTargetId: nullableTarget,
  returnedServiceIds: value => Array.isArray(value) && value.length <= 200 && value.every(uuid) && new Set(value).size === value.length,
  latencyMs: value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 600000,
  errorCategory: value => ['NONE','WRONG_TARGET','MISSED_TARGET','OOD_FALSE_SUGGESTION','DARK','BLUR','TIMEOUT','NETWORK','AI_UNAVAILABLE','TARGET_REMOVED','NO_SERVICES','MAPPING','OTHER'].includes(value),
};
function validateFeedback(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) throw Error('FEEDBACK_SCHEMA');
  if (Object.keys(record).some(key => !Object.hasOwn(validators,key))) throw Error('FEEDBACK_UNEXPECTED_FIELD');
  for (const [key,validate] of Object.entries(validators)) if (!validate(record[key])) throw Error(`FEEDBACK_INVALID_${key}`);
  if ((record.top3TargetIds[0] || null) !== record.top1TargetId) throw Error('FEEDBACK_RANKING');
  if ((record.userDecision === 'NOT_SELECTED') !== (record.selectedTargetId === null)) throw Error('FEEDBACK_SELECTION');
  if (record.userDecision === 'CONFIRMED' && record.selectedTargetId !== record.top1TargetId) throw Error('FEEDBACK_CONFIRMATION');
  if (record.returnedServiceIds.length && !record.selectedTargetId) throw Error('FEEDBACK_SERVICES_BEFORE_SELECTION');
  return { ...record, recordedAt:new Date().toISOString(), independentFinalTestEligible:false };
}
module.exports={validateFeedback};
