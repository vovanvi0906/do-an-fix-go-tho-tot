import React, { useState } from 'react';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { voucherService } from './voucherService';

const localDate = value => {
  const d = value ? new Date(value) : new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const defaultForm = () => ({ code: '', title: '', description: '', discountType: 'PERCENTAGE', discountValue: 10,
  minOrderValue: '', maxDiscount: '', startDate: localDate(), endDate: localDate(Date.now() + 30 * 86400000),
  usageLimit: '', perUserLimit: 1, categoryId: '', firstOrderOnly: false, isActive: true });
const fieldClass = 'w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm';
export default function VoucherForm({ voucher, categories, onClose, onSaved }) {
  const [form, setForm] = useState(() => voucher ? { ...defaultForm(), ...voucher,
    startDate: localDate(voucher.startDate), endDate: localDate(voucher.endDate),
    minOrderValue: voucher.minOrderValue ?? '', maxDiscount: voucher.maxDiscount ?? '', usageLimit: voucher.usageLimit ?? '', categoryId: voucher.categoryId || '' } : defaultForm());
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const field = (name, value) => setForm(previous => ({ ...previous, [name]: value }));
  const save = async event => {
    event.preventDefault(); if (busy) return;
    setBusy(true); setError('');
    try {
      const body = Object.fromEntries(['code', 'title', 'description', 'discountType', 'firstOrderOnly', 'isActive'].map(key => [key, form[key]]));
      Object.assign(body, { discountValue: Number(form.discountValue), perUserLimit: Number(form.perUserLimit), categoryId: form.categoryId || null,
        minOrderValue: form.minOrderValue === '' ? null : Number(form.minOrderValue), maxDiscount: form.maxDiscount === '' ? null : Number(form.maxDiscount),
        usageLimit: form.usageLimit === '' ? null : Number(form.usageLimit), startDate: new Date(form.startDate).toISOString(), endDate: new Date(form.endDate).toISOString() });
      await voucherService.save(voucher?.id, body); onSaved();
    } catch (err) { setError(err.response?.data?.message?.toString() || err.message || 'Không lưu được voucher'); }
    finally { setBusy(false); }
  };
  return <Modal isOpen onClose={() => !busy && onClose()} title={voucher ? 'Chỉnh sửa voucher' : 'Tạo voucher'} size="lg">
    <form onSubmit={save} className="space-y-4">
      <p className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-200 text-xs">FixGo tài trợ khoản giảm và bù vào ví thợ khi thanh toán. Thu nhập thợ và hoa hồng được tính trên giá dịch vụ trước giảm.</p>
      <div className="grid sm:grid-cols-2 gap-3">
        <Input id="voucher-code" label="Mã voucher" value={form.code} required minLength={3} maxLength={40} disabled={!!voucher} pattern="[A-Za-z0-9_-]+" onChange={e => field('code', e.target.value.toUpperCase())} />
        <Input id="voucher-title" label="Tên ưu đãi" value={form.title} required minLength={3} maxLength={120} onChange={e => field('title', e.target.value)} />
        <label className="text-xs space-y-1">Loại giảm<select aria-label="Loại giảm" value={form.discountType} onChange={e => field('discountType', e.target.value)} className={fieldClass}><option value="PERCENTAGE">Theo phần trăm</option><option value="FIXED">Số tiền cố định</option></select></label>
        <Input id="voucher-value" label={form.discountType === 'PERCENTAGE' ? 'Mức giảm (%)' : 'Mức giảm (VND)'} type="number" min="1" max={form.discountType === 'PERCENTAGE' ? 100 : 9999999999} step={form.discountType === 'PERCENTAGE' ? '0.01' : '1'} required value={form.discountValue} onChange={e => field('discountValue', e.target.value)} />
        <Input id="voucher-min" label="Giá đơn tối thiểu (VND)" type="number" min="0" step="1" value={form.minOrderValue} onChange={e => field('minOrderValue', e.target.value)} />
        <Input id="voucher-max" label="Giảm tối đa (VND, để trống nếu không giới hạn)" type="number" min="1" step="1" value={form.maxDiscount} onChange={e => field('maxDiscount', e.target.value)} />
        <Input id="voucher-start" label="Bắt đầu (giờ địa phương)" type="datetime-local" required value={form.startDate} onChange={e => field('startDate', e.target.value)} />
        <Input id="voucher-end" label="Kết thúc (giờ địa phương)" type="datetime-local" required value={form.endDate} onChange={e => field('endDate', e.target.value)} />
        <Input id="voucher-limit" label="Tổng lượt tối đa (trống = không giới hạn)" type="number" min={Math.max(1, voucher?.usedCount || 0)} step="1" value={form.usageLimit} onChange={e => field('usageLimit', e.target.value)} />
        <Input id="voucher-user-limit" label="Số lượt mỗi khách" type="number" min="1" step="1" required value={form.perUserLimit} onChange={e => field('perUserLimit', e.target.value)} />
        <label className="text-xs space-y-1 sm:col-span-2">Danh mục áp dụng<select aria-label="Danh mục áp dụng" value={form.categoryId} onChange={e => field('categoryId', e.target.value)} className={fieldClass}><option value="">Tất cả danh mục</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      </div>
      <Input id="voucher-description" label="Mô tả điều kiện" value={form.description || ''} maxLength={500} onChange={e => field('description', e.target.value)} />
      <div className="flex gap-5 flex-wrap text-sm">
        <label><input type="checkbox" checked={form.firstOrderOnly} onChange={e => field('firstOrderOnly', e.target.checked)} /> Chỉ đơn đầu tiên</label>
        <label><input type="checkbox" checked={form.isActive} onChange={e => field('isActive', e.target.checked)} /> Kích hoạt voucher</label>
      </div>
      {error && <p role="alert" className="text-sm text-rose-500">{error}</p>}
      <div className="flex justify-end gap-2"><Button variant="secondary" disabled={busy} onClick={onClose}>Hủy</Button><Button type="submit" loading={busy}>Lưu voucher</Button></div>
    </form>
  </Modal>;
}
