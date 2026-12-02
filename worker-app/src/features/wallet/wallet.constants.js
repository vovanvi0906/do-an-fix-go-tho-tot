export const WALLET_KINDS = {
  DEPOSIT: 'Nạp tiền',
  WITHDRAW: 'Rút tiền',
  COMMISSION: 'Phí đơn hàng',
  BONUS: 'Thưởng FixGo',
  FEE: 'Phí FixGo',
  WITHDRAW_REFUND: 'Hoàn tiền rút',
  PAYOUT: 'Thu nhập cũ',
};

export const WALLET_STATUSES = {
  PENDING: 'Chờ đối soát',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  CANCELLED: 'Đã hủy',
};

export const WALLET_REQUEST_TITLES = {
  DEPOSIT: {
    PENDING: 'Thông tin chuyển khoản nạp ví',
    APPROVED: 'Yêu cầu nạp ví đã được duyệt',
    REJECTED: 'Yêu cầu nạp ví bị từ chối',
    CANCELLED: 'Yêu cầu nạp ví đã hủy',
  },
  WITHDRAW: {
    PENDING: 'Đã giữ tiền cho yêu cầu rút',
    APPROVED: 'Đã duyệt chuyển khoản rút tiền',
    REJECTED: 'Yêu cầu rút bị từ chối · Đã hoàn ví',
    CANCELLED: 'Yêu cầu rút đã hủy · Đã hoàn ví',
  },
};

export const DEPOSIT_PRESETS = [100000, 200000, 500000, 1000000];
export const WITHDRAW_PRESETS = [100000, 200000, 500000];

export const WALLET_SOCKET_EVENTS = [
  'wallet:updated',
  'wallet:policy_updated',
  'wallet:accounts_updated',
  'bank-account:changed',
  'order:status_changed',
  'connect',
];

export function buildVietQrUrl(account, amount, transferCode) {
  const bankCode = String(account?.bankCode || '').trim();
  const accountNumber = String(account?.accountNumber || '').trim();
  const numAmount = Number(amount || 0);
  if (!bankCode || !accountNumber || !transferCode || !(numAmount > 0)) return null;
  const info = encodeURIComponent(String(transferCode));
  const holder = encodeURIComponent(String(account?.holderName || 'FIXGO'));
  return `https://img.vietqr.io/image/${encodeURIComponent(bankCode)}-${encodeURIComponent(accountNumber)}-compact2.png?amount=${numAmount}&addInfo=${info}&accountName=${holder}`;
}
