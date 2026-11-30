import { useMemo } from 'react';
import * as WorkerUI from '../../workbench/WorkerUI';

// Uses the app theme hook when available (dark mode), else the static light tokens.
const FALLBACK = {
  error: '#C94E4E', errorBg: '#FDECEC', warningBg: '#FFF3DE', info: '#2563EB', infoBg: '#E8F0FF',
  input: '#F0F3F4', disabled: '#83938E', onPrimary: '#FFFFFF', primary: '#087F68',
};
const useBaseTheme = WorkerUI.useWorkerUI || (() => ({ C: WorkerUI.C, u: WorkerUI.u }));

export function useSupportTheme() {
  const { C, u } = useBaseTheme();
  return useMemo(() => ({ C: { ...FALLBACK, ...C }, u }), [C, u]);
}

export function toneColors(C, tone) {
  if (tone === 'green') return { fg: C.green, bg: C.mint };
  if (tone === 'info') return { fg: C.info, bg: C.infoBg };
  if (tone === 'muted') return { fg: C.muted, bg: C.input };
  return { fg: C.amber, bg: C.warningBg };
}
