import { useWorkerUI } from '../../workbench/WorkerUI';

export function useSupportTheme() {
  return useWorkerUI();
}

export function toneColors(C, tone) {
  if (tone === 'green') return { fg: C.success, bg: C.successBg };
  if (tone === 'info') return { fg: C.info, bg: C.infoBg };
  if (tone === 'muted') return { fg: C.textSecondary, bg: C.disabledBg };
  return { fg: C.warning, bg: C.warningBg };
}
