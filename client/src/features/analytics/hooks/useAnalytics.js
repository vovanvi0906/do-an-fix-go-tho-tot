import { useCallback, useEffect, useState } from 'react';
import { analyticsService } from '../services/analytics.service';

export default function useAnalytics() {
  const [timeRange, setTimeRange] = useState('month');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [overview, setOverview] = useState(null);
  const [revenueData, setRevenueData] = useState({ points: [], totalRevenue: 0, totalOrders: 0 });
  const [distribution, setDistribution] = useState([]);
  const [topWorkers, setTopWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const query = dateFrom || dateTo ? { timeRange: 'all', dateFrom, dateTo } : { timeRange };
    try {
      const [ov, rev, dist, workers] = await Promise.all([
        analyticsService.getOverview(query),
        analyticsService.getRevenue(query),
        analyticsService.getServicesDistribution(query),
        analyticsService.getTopWorkers(),
      ]);
      setOverview(ov);
      setRevenueData(rev || { points: [], totalRevenue: 0, totalOrders: 0 });
      setDistribution(Array.isArray(dist) ? dist : []);
      setTopWorkers(Array.isArray(workers) ? workers : []);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Không thể tải dữ liệu báo cáo & thống kê.');
    } finally {
      setLoading(false);
    }
  }, [timeRange, dateFrom, dateTo]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleExport = useCallback(async () => {
    setExporting(true);
    try {
      const query = dateFrom || dateTo ? { timeRange: 'all', dateFrom, dateTo } : { timeRange };
      await analyticsService.exportReport(query);
      setToast({ type: 'success', message: 'Đã xuất file báo cáo CSV.' });
    } catch (err) {
      setToast({ type: 'error', message: err?.message || 'Xuất báo cáo thất bại.' });
    } finally {
      setExporting(false);
    }
  }, [timeRange, dateFrom, dateTo]);

  return {
    timeRange, setTimeRange, dateFrom, setDateFrom, dateTo, setDateTo,
    overview, revenueData, distribution, topWorkers,
    loading, exporting, error, toast, setToast, refresh: load, handleExport,
  };
}
