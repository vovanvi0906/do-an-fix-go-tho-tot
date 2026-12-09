import type { AiDiagnosisResponse } from './ai.types';

/** Booking handoff is allowed only for the confirmed target and a returned catalog service. */
export function hasConfirmedServiceSelection(result: AiDiagnosisResponse | null): boolean {
  if (!result || result.status !== 'suggested' || result.requiresConfirmation !== false ||
      !result.target?.id || !result.suggestedCategoryId || !result.suggestedServiceId) return false;
  return (result.services || []).some(service => service.id === result.suggestedServiceId && service.targetId === result.target!.id);
}
