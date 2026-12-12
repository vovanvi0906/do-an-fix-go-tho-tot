import React, { useState } from 'react';
import { Percent } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Input from '../../../components/ui/Input';
import Button from '../../../components/ui/Button';
import adminCommissionsService from '../services/adminCommissions.service';
import { formatCurrency } from '../../../utils/formatCurrency';

export default function CommissionPolicyModal({ policy, onClose, onSaved }) {
  const [rate, setRate] = useState(String(policy.configuredRate));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const value = Number(rate);
  const valid = rate.trim() !== '' && Number.isFinite(value) && value >= 0 && value <= 100 && Number(value.toFixed(2)) === value;
  const fee = valid ? Math.round(200000 * value / 100) : null;
  const save = async event => {
    event.preventDefault(); if (busy) return;
    if (!valid) { setError('Nhập tỷ lệ từ 0 đến 100%, tối đa 2 chữ số thập phân.'); return; }
    setBusy(true); setError('');
    try {
      await adminCommissionsService.updatePolicy({ defaultCommissionRate: value, expectedUpdatedAt: policy.updatedAt || undefined });
      onSaved();
    } catch (err) { setError(err.response?.data?.message?.toString() || err.message || 'Không lưu được cấu hình hoa hồng.'); }
    finally { setBusy(false); }
  };
  return <Modal isOpen onClose={() => !busy && onClose()} title="Cấu hình tỷ lệ hoa hồng" subtitle="Áp dụng cho các đơn mới sau khi lưu">
    <form onSubmit={save} className="space-y-4">
      <Input id="commission-policy-rate" label="Tỷ lệ hoa hồng FixGo (%)" type="number" min="0" max="100" step="0.01" required
        icon={Percent} value={rate} onChange={e => { setRate(e.target.value); setError(''); }} />
      <p className="text-xs text-slate-500 dark:text-slate-400">Mức hiện tại: {policy.configuredRate}%. Cho phép 0% đến 100%, tối đa 2 chữ số thập phân.</p>
      <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 space-y-2 text-sm">
        <p className="font-semibold text-slate-900 dark:text-white">Ví dụ đơn {formatCurrency(200000)}</p>
        <div className="flex justify-between text-blue-700 dark:text-blue-300"><span>Phí FixGo ({valid ? value : '—'}%)</span><strong>{fee == null ? '—' : formatCurrency(fee)}</strong></div>
        <div className="flex justify-between text-emerald-700 dark:text-emerald-300"><span>Thợ nhận ròng</span><strong>{fee == null ? '—' : formatCurrency(200000 - fee)}</strong></div>
      </div>
      <div className="text-xs text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed">
        <p>Đơn đã tạo giữ nguyên tỷ lệ cũ, bao gồm đơn đang thực hiện và đơn đã thanh toán.</p>
        <p>Hoa hồng tính trên giá dịch vụ trước giảm voucher. Voucher do FixGo tài trợ được bù riêng cho thợ.</p>
      </div>
      {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      <div className="flex justify-end gap-2"><Button variant="secondary" disabled={busy} onClick={onClose}>Hủy</Button><Button type="submit" loading={busy}>Lưu cấu hình hoa hồng</Button></div>
    </form>
  </Modal>;
}
