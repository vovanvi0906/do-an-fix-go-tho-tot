import * as Haptics from 'expo-haptics';

const formatVnd = (n) =>
  Number.isFinite(Number(n)) ? `${Number(n).toLocaleString('vi-VN')} đ` : '—';

export function triggerWalletHaptic(tone) {
  try {
    const type = tone === 'error'
      ? Haptics.NotificationFeedbackType.Error
      : Haptics.NotificationFeedbackType.Success;
    void Haptics.notificationAsync?.(type);
  } catch {}
}

export function extractWalletBanks(data, kind) {
  if (kind === 'DEPOSIT') return data?.accounts || [];
  return (data?.payoutAccounts || []).map((a) => a.currentVersion).filter(Boolean);
}

export function summarizePending(requests = []) {
  const pending = requests.filter((req) => req?.status === 'PENDING');
  const total = pending.reduce((sum, req) => sum + Number(req.amount || 0), 0);
  return { count: pending.length, total, latest: pending[0] || null };
}

export function resolveActiveRequest({
  requests = [],
  selectedId,
  createdFallback,
  dismissedId,
}) {
  if (selectedId) {
    const fresh = requests.find((req) => req.id === selectedId);
    if (fresh) return fresh;
    return createdFallback?.id === selectedId ? createdFallback : null;
  }
  const latestPending = requests.find((req) => req.status === 'PENDING');
  if (latestPending && latestPending.id !== dismissedId) return latestPending;
  return createdFallback && createdFallback.id !== dismissedId ? createdFallback : null;
}

function buildRequestTransition(req, nextBalance) {
  if (req.kind === 'DEPOSIT' && req.status === 'APPROVED') {
    const amount = Number(req.amount || 0);
    return {
      id: `${req.id}:APPROVED`,
      tone: 'success',
      title: 'Nạp tiền thành công',
      subtitle: `+${formatVnd(amount)} đã cộng vào ví · Số dư: ${formatVnd(nextBalance)}`,
      delta: amount,
      requestId: req.id,
    };
  }
  if (req.kind === 'WITHDRAW' && req.status === 'APPROVED') {
    return {
      id: `${req.id}:APPROVED`,
      tone: 'success',
      title: 'Đã duyệt rút tiền',
      subtitle: `${formatVnd(req.amount)} đã được chuyển về ngân hàng của bạn.`,
      delta: 0,
      requestId: req.id,
    };
  }
  if (req.status === 'REJECTED') {
    return {
      id: `${req.id}:REJECTED`,
      tone: 'error',
      title: req.kind === 'DEPOSIT' ? 'Yêu cầu nạp bị từ chối' : 'Yêu cầu rút đã hoàn ví',
      subtitle: req.reviewNote || 'Vui lòng kiểm tra lại thông tin giao dịch.',
      delta: 0,
      requestId: req.id,
    };
  }
  return null;
}

export function detectWalletTransition(prevData, nextData) {
  if (!prevData || !nextData) return null;
  const prevById = new Map((prevData.requests || []).map((r) => [r.id, r]));
  for (const req of nextData.requests || []) {
    const prevReq = prevById.get(req.id);
    if (prevReq?.status === 'PENDING' && req.status !== 'PENDING') {
      const notice = buildRequestTransition(req, nextData.balance);
      if (notice) return notice;
    }
  }
  const diff = Number(nextData.balance || 0) - Number(prevData.balance || 0);
  if (diff > 0) {
    return {
      id: `balance:${nextData.balance}:${diff}`,
      tone: 'success',
      title: 'Số dư ví vừa tăng',
      subtitle: `+${formatVnd(diff)} vừa được cập nhật · Số dư: ${formatVnd(nextData.balance)}`,
      delta: diff,
      requestId: null,
    };
  }
  return null;
}
