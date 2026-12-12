import React, { useEffect, useState } from 'react';
import { Activity, Cpu, Database, RefreshCw, ShieldAlert } from 'lucide-react';
import { apiClient } from '../../../services/api/client';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import ErrorState from '../../../components/feedback/ErrorState';
import { formatVietnameseDateTime } from '../../../utils/formatDate';

const STATUS_TONE = { SERVING: 'success', BENCHMARK_ONLY: 'info', ACCEPTANCE_FAILED: 'danger', DISABLED: 'neutral' };

export default function AiSystemOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterCat, setFilterCat] = useState('ALL');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/admin/ai/overview');
      setData(res.data?.data ?? res.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Không tải được trạng thái tổng quan AI.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  if (loading && !data) return <div className="h-32 rounded-2xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const { serviceHealth, catalogStats, models = [], evaluationReport, scopeTargets = [], analyses } = data;
  const categories = ['ALL', ...Array.from(new Set(scopeTargets.map((t) => t.categoryName)))];
  const visibleTargets = filterCat === 'ALL' ? scopeTargets : scopeTargets.filter((t) => t.categoryName === filterCat);

  return (
    <div className="space-y-4 text-xs">
      <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Activity className="w-4 h-4 text-blue-500" />
          <span className="font-bold text-slate-900 dark:text-white">AI Service Monitor</span>
          <Badge tone={serviceHealth?.status === 'ONLINE' ? 'success' : 'danger'} dot>{serviceHealth?.status || 'OFFLINE'}</Badge>
          {serviceHealth?.latencyMs != null && <span className="font-mono text-slate-500">{serviceHealth.latencyMs}ms</span>}
          <span className="text-slate-500">Catalog DB: <strong>{catalogStats?.categories}</strong> danh mục • <strong>{catalogStats?.targets}</strong> đối tượng • <strong>{catalogStats?.services}</strong> dịch vụ</span>
        </div>
        <Button size="sm" variant="secondary" onClick={load} disabled={loading}><RefreshCw className="w-3.5 h-3.5" /> Kiểm tra lại</Button>
      </div>

      <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5"><Cpu className="w-4 h-4 text-indigo-500" /> Model Registry (Chỉ đọc — khóa bật model chưa đạt gate)</span>
          <span className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1"><ShieldAlert className="w-3.5 h-3.5" /> Không tự thay đổi weights/FaceID</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {models.map((m) => {
            const badgeKey = m.acceptanceStatus === 'ACCEPTANCE_FAILED' ? 'ACCEPTANCE_FAILED' : (m.servingStatus || m.status);
            return (
              <div key={m.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-slate-900 dark:text-white">{m.name} <span className="font-mono text-[10.5px] text-slate-400">({m.version})</span></strong>
                  <Badge tone={STATUS_TONE[badgeKey] || 'neutral'}>{badgeKey}</Badge>
                </div>
                <p className="text-[11px] text-slate-500">{m.architecture} • Phạm vi: {m.scope}</p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">{m.role || m.note}</p>
              </div>
            );
          })}
        </div>
      </div>

      {evaluationReport && (
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-slate-900 dark:text-white">Đánh giá độc lập ({evaluationReport.split})</span>
            <Badge tone={evaluationReport.acceptancePassed ? 'success' : 'danger'}>
              {evaluationReport.acceptancePassed ? 'Đạt Gate' : 'Chưa đạt Acceptance Gate (V4 Holdout)'}
            </Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead><tr className="text-slate-400 border-b border-slate-200 dark:border-slate-800"><th className="py-1.5">Pipeline</th><th>Top-1</th><th>Top-3</th><th>Coverage</th><th>OOD FPR</th><th>Latency p50</th></tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {(evaluationReport.pipelines || []).map((p) => (
                  <tr key={p.id}><td className="py-1.5 font-semibold">{p.id}</td><td className="font-mono">{p.top1}</td><td className="font-mono">{p.top3}</td><td className="font-mono">{p.coverage}</td><td className="font-mono">{p.oodFpr}</td><td className="font-mono">{p.latencyP50Ms}ms</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5"><Database className="w-4 h-4 text-emerald-500" /> Phạm vi {scopeTargets.length} đối tượng</span>
            <select aria-label="Lọc danh mục AI" value={filterCat} onChange={(e) => setFilterCat(e.target.value)} className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]">
              {categories.map((c) => <option key={c} value={c}>{c === 'ALL' ? 'Tất cả danh mục' : c}</option>)}
            </select>
          </div>
          <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
            {visibleTargets.map((t) => (
              <div key={t.id} className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 text-[11px]">
                <span className="truncate">{t.name} <span className="text-slate-400">({t.categoryName} • {t.servicesCount} DV)</span></span>
                <Badge tone={t.yoloTrained ? 'success' : 'info'}>{t.yoloTrained ? 'YOLO + CLIP' : 'CLIP'}</Badge>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-2">
          <span className="font-bold text-slate-900 dark:text-white block">Lịch sử phân tích ảnh (ai_analyses: {analyses?.total ?? 0})</span>
          {!(analyses?.data?.length) ? (
            <p className="text-slate-400 py-8 text-center">Chưa có lượt phân tích ảnh khách hàng nào được lưu trong DB (NOT_AVAILABLE / EMPTY).</p>
          ) : (
            <div className="max-h-48 overflow-y-auto space-y-1.5">
              {analyses.data.map((a) => (
                <div key={a.id} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 flex justify-between text-[11px]">
                  <span>#{a.orderId?.slice(0, 8)} • {a.resultSummary || a.analysisType || a.detectedObject || 'UNKNOWN'}</span>
                  <span className="text-slate-400 font-mono">{formatVietnameseDateTime(a.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
