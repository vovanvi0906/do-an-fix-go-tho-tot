import React, { useEffect, useState, useCallback } from 'react';
import { Ticket, Plus, RefreshCw } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import VoucherForm from './VoucherForm';
import { voucherService } from './voucherService';
const money = value => Number(value || 0).toLocaleString('vi-VN') + ' đ';
const status = row => !row.isActive ? 'Đã tắt' : new Date(row.endDate) <= new Date() ? 'Hết hạn' : new Date(row.startDate) > new Date() ? 'Sắp bắt đầu' : row.usageLimit != null && row.usedCount >= row.usageLimit ? 'Hết lượt' : 'Đang hoạt động';
export default function VouchersPage() {
  const [rows, setRows] = useState([]), [total, setTotal] = useState(0), [page, setPage] = useState(1);
  const [search, setSearch] = useState(''), [activeFilter, setActiveFilter] = useState('');
  const [categories, setCategories] = useState([]), [editing, setEditing] = useState(null), [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [mutation, setMutation] = useState('');
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision(r => r + 1), []);
  useEffect(() => { voucherService.categories().then(setCategories).catch(() => setError('Không tải được danh mục áp dụng.')); }, []);
  useEffect(() => {
    let current = true;
    const timer = setTimeout(async () => {
      setLoading(true); setError('');
      try { const result = await voucherService.list({ page, search, isActive: activeFilter }); if (current) { setRows(result.items); setTotal(result.total); } }
      catch (err) { if (current) setError(err.response?.data?.message?.toString() || 'Không tải được voucher.'); }
      finally { if (current) setLoading(false); }
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [page, search, activeFilter, revision]);
  const toggle = async row => {
    if (mutation) return; setMutation(row.id); setError('');
    try { await voucherService.activate(row.id, !row.isActive); refresh(); }
    catch (err) { setError(err.response?.data?.message?.toString() || 'Không đổi được trạng thái voucher.'); }
    finally { setMutation(''); }
  };
  return <div className="p-4 sm:p-6 space-y-5 text-slate-900 dark:text-slate-100">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-xl font-bold flex gap-2 items-center"><Ticket size={23} className="text-blue-500" />Quản lý voucher</h1><p className="text-sm text-slate-500 mt-1">Ưu đãi do FixGo tài trợ · Kiểm tra điều kiện và lượt dùng khi khách tạo đơn.</p></div>
      <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus size={16} />Tạo voucher</Button>
    </div>
    <div className="flex flex-wrap items-center gap-3 p-4 border rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div className="flex-1 min-w-48"><Input aria-label="Tìm voucher" placeholder="Tìm mã hoặc tên voucher..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} /></div>
      <select aria-label="Trạng thái kích hoạt" value={activeFilter} onChange={e => { setActiveFilter(e.target.value); setPage(1); }} className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-900 text-sm"><option value="">Tất cả trạng thái</option><option value="true">Đã bật</option><option value="false">Đã tắt</option></select>
      <Button variant="secondary" onClick={refresh}><RefreshCw size={14} />Tải lại</Button>
    </div>
    {error && <p role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600">{error}</p>}
    <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900">
      <table className="w-full text-sm text-left"><thead className="bg-slate-50 dark:bg-slate-800 text-xs text-slate-500"><tr>{['Voucher', 'Mức giảm', 'Điều kiện', 'Thời hạn', 'Lượt dùng', 'Trạng thái', 'Thao tác'].map(h => <th key={h} className="p-4">{h}</th>)}</tr></thead>
        <tbody>{loading ? <tr><td colSpan={7} className="p-6"><div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" aria-label="Đang tải voucher" /></td></tr> : rows.length ? rows.map(row => <tr key={row.id} className="border-t border-slate-100 dark:border-slate-800">
          <td className="p-4"><p className="font-mono text-blue-600 dark:text-blue-300 font-bold">{row.code}</p><p className="mt-1 font-medium">{row.title}</p></td>
          <td className="p-4 whitespace-nowrap">{row.discountType === 'PERCENTAGE' ? `${row.discountValue}%` : money(row.discountValue)}{row.maxDiscount != null && <p className="text-xs text-slate-500 mt-1">Tối đa {money(row.maxDiscount)}</p>}</td>
          <td className="p-4 text-xs space-y-1"><p>Từ {money(row.minOrderValue)}</p><p>{row.categoryId ? categories.find(c => c.id === row.categoryId)?.name || 'Theo danh mục' : 'Tất cả danh mục'}</p><p>{row.firstOrderOnly ? 'Chỉ đơn đầu' : `${row.perUserLimit} lượt/khách`}</p></td>
          <td className="p-4 text-xs whitespace-nowrap">{new Date(row.startDate).toLocaleString('vi-VN')}<br />→ {new Date(row.endDate).toLocaleString('vi-VN')}</td>
          <td className="p-4 whitespace-nowrap">{row.usedCount} / {row.usageLimit ?? '∞'}</td>
          <td className="p-4"><span className="text-xs px-2 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-200 whitespace-nowrap">{status(row)}</span></td>
          <td className="p-4"><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => { setEditing(row); setOpen(true); }}>Sửa</Button><Button variant="secondary" size="sm" disabled={!!mutation} onClick={() => toggle(row)}>{row.isActive ? 'Tắt' : 'Bật'}</Button></div></td>
        </tr>) : <tr><td colSpan={7} className="p-8 text-center text-slate-500">Chưa có voucher phù hợp.</td></tr>}</tbody>
      </table>
    </div>
    <div className="flex justify-between items-center text-sm"><p>{total} voucher · Trang {page}</p><div className="flex gap-2"><Button variant="secondary" disabled={page === 1 || loading} onClick={() => setPage(p => p - 1)}>Trước</Button><Button variant="secondary" disabled={page * 20 >= total || loading} onClick={() => setPage(p => p + 1)}>Sau</Button></div></div>
    {open && <VoucherForm voucher={editing} categories={categories} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); refresh(); }} />}
  </div>;
}
