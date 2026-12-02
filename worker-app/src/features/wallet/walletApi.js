import { AppState } from 'react-native';
import * as Crypto from 'expo-crypto';
import { apiClient } from '../../services/api/apiClient';
import { socketService } from '../../services/socket/socketService';
import { WALLET_SOCKET_EVENTS } from './wallet.constants';

export async function fetchWalletSummary(page) {
  const response = await apiClient.get('/workers/me/wallet', { params: { page } });
  if (response?.success !== true || !response.data) {
    throw new Error('Chưa đọc được ví FixGo.');
  }
  return response.data;
}

export function validateWalletAmount(amount) {
  const value = Number(amount);
  if (!/^\d+$/.test(amount) || !Number.isSafeInteger(value) || value < 10000 || value > 100000000) {
    return { valid: false, message: 'Nhập từ 10.000đ đến 100.000.000đ.' };
  }
  return { valid: true, value };
}

export function prepareWalletPayload(kind, amount, bankId) {
  const check = validateWalletAmount(amount);
  if (!check.valid) return { errorTitle: 'Số tiền không hợp lệ', errorMessage: check.message };
  if (!bankId) {
    return {
      errorTitle: 'Chọn ngân hàng',
      errorMessage: kind === 'DEPOSIT' ? 'Chọn tài khoản FixGo nhận tiền.' : 'Chọn tài khoản ngân hàng của bạn đã được xác minh.',
    };
  }
  return {
    payload: {
      kind,
      amount: check.value,
      ...(kind === 'DEPOSIT' ? { platformBankAccountId: bankId } : { bankAccountVersionId: bankId }),
    },
  };
}

export async function submitWalletRequest(payload) {
  const response = await apiClient.post('/workers/me/wallet/requests', payload);
  if (response.success !== true || !response.data?.id) {
    throw new Error('Chưa xác nhận được yêu cầu. Hãy thử lại.');
  }
  return response.data;
}

export async function submitIdempotentRequest(payload, retryKeyRef) {
  const sig = JSON.stringify(payload);
  if (retryKeyRef.current?.signature !== sig) {
    retryKeyRef.current = { signature: sig, id: Crypto.randomUUID() };
  }
  const saved = await submitWalletRequest({ ...payload, clientRequestId: retryKeyRef.current.id });
  retryKeyRef.current = null;
  return saved;
}

export async function cancelWalletRequest(id) {
  const response = await apiClient.post(`/workers/me/wallet/requests/${encodeURIComponent(id)}/cancel`);
  if (response?.success !== true || !response.data) {
    throw new Error('Chưa hủy được yêu cầu.');
  }
  return response.data;
}

export function subscribeWalletRealtime(onRefresh, intervalMs = 30000) {
  let timer = null;
  let prevState = AppState.currentState;
  const triggerQuiet = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { timer = null; onRefresh(); }, 100);
  };
  const onAppState = (next) => {
    if (prevState !== 'active' && next === 'active') triggerQuiet();
    prevState = next;
  };
  try {
    socketService?.connect?.();
    WALLET_SOCKET_EVENTS.forEach((ev) => socketService?.on?.(ev, triggerQuiet));
  } catch {}
  const sub = AppState?.addEventListener?.('change', onAppState);
  const interval = setInterval(onRefresh, intervalMs);
  return () => {
    if (timer) clearTimeout(timer);
    clearInterval(interval);
    try { WALLET_SOCKET_EVENTS.forEach((ev) => socketService?.off?.(ev, triggerQuiet)); } catch {}
    sub?.remove?.();
  };
}
