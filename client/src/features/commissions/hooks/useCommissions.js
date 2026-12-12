import { useCallback, useEffect, useState } from 'react';
import adminCommissionsService from '../services/adminCommissions.service';

const DEFAULT_FILTERS = {
  timeRange: '30d',
  dateFrom: '',
  dateTo: '',
  categoryId: 'ALL',
  paymentMethod: 'ALL',
  search: '',
  page: 1,
  limit: 12,
};

export default function useCommissions() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [summary, setSummary] = useState(null);
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [analytics, setAnalytics] = useState({ timeline: [], byCategory: [], byWorker: [] });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const loadData = useCallback(async (activeFilters) => {
    setLoading(true);
    setError(null);
    try {
      const [sumRes, listRes, anaRes] = await Promise.all([
        adminCommissionsService.getSummary(activeFilters),
        adminCommissionsService.getList(activeFilters),
        adminCommissionsService.getAnalytics(activeFilters),
      ]);
      setSummary(sumRes || null);
      setRows(listRes?.data || []);
      setPagination(listRes?.pagination || { page: activeFilters.page, limit: activeFilters.limit, total: 0, totalPages: 1 });
      setAnalytics(anaRes || { timeline: [], byCategory: [], byWorker: [] });
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Không thể tải dữ liệu hoa hồng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);

  useEffect(() => {
    adminCommissionsService.getCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  const updateFilter = useCallback((patch) => {
    setFilters((prev) => ({
      ...prev,
      ...patch,
      page: patch.page !== undefined ? patch.page : 1,
    }));
  }, []);

  const handleExportCsv = useCallback(async () => {
    setExporting(true);
    try {
      const { fileName, content } = await adminCommissionsService.exportCsv(filters);
      const blob = new Blob([`\uFEFF${content || ''}`], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName || `fixgo-commissions-${Date.now()}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      setToast({ type: 'success', message: 'Đã xuất file CSV hoa hồng.' });
    } catch (err) {
      setToast({ type: 'error', message: err?.message || 'Xuất CSV thất bại.' });
    } finally {
      setExporting(false);
    }
  }, [filters]);

  return {
    filters,
    summary,
    rows,
    pagination,
    analytics,
    categories,
    loading,
    exporting,
    error,
    toast,
    setToast,
    updateFilter,
    refresh: () => loadData(filters),
    handleExportCsv,
  };
}
