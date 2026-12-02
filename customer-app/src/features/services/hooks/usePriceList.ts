import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { serviceCatalogService } from '../services/serviceCatalog.service';
import { useCatalogRealtime } from './useCatalogRealtime';

export function usePriceList() {
  const [tree, setTree] = useState<any[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<string>('');
  const [expandedTargetIds, setExpandedTargetIds] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const selectedCatIdRef = useRef(selectedCatId);
  selectedCatIdRef.current = selectedCatId;

  const loadData = useCallback(async (mode: 'initial' | 'refresh' | 'quiet' = 'initial') => {
    try {
      if (mode === 'refresh') setRefreshing(true);
      else if (mode === 'initial') setLoading(true);

      const data = await serviceCatalogService.getServicesTree(true);
      setTree(data);
      const current = selectedCatIdRef.current;
      if (data.length > 0 && (!current || !data.some((c: any) => c.id === current))) {
        setSelectedCatId(data[0].id);
        if (data[0].targets?.length > 0) {
          setExpandedTargetIds({ [data[0].targets[0].id]: true });
        }
      }
    } catch (err) {
      console.warn('⚠️ [usePriceList] Lỗi tải dữ liệu bảng giá:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData('initial');
  }, [loadData]);

  useCatalogRealtime(() => {
    void loadData('quiet');
  });

  const toggleTarget = (targetId: string) => {
    setExpandedTargetIds((prev) => ({
      ...prev,
      [targetId]: !prev[targetId],
    }));
  };

  const currentCategory = useMemo(() => {
    return tree.find((c) => c.id === selectedCatId) || tree[0];
  }, [tree, selectedCatId]);

  const filteredTargets = useMemo(() => {
    if (!currentCategory) return [];
    if (!searchQuery.trim()) return currentCategory.targets || [];

    const q = searchQuery.toLowerCase();
    return (currentCategory.targets || [])
      .map((t: any) => {
        const matchesTarget = t.name.toLowerCase().includes(q);
        const matchedServices = (t.services || []).filter((s: any) =>
          s.name.toLowerCase().includes(q)
        );
        if (matchesTarget || matchedServices.length > 0) {
          return { ...t, services: matchedServices.length > 0 ? matchedServices : t.services };
        }
        return null;
      })
      .filter(Boolean);
  }, [currentCategory, searchQuery]);

  return {
    tree,
    currentCategory,
    selectedCatId,
    setSelectedCatId,
    expandedTargetIds,
    toggleTarget,
    searchQuery,
    setSearchQuery,
    filteredTargets,
    loading,
    refreshing,
    onRefresh: () => loadData('refresh'),
    refreshQuietly: () => loadData('quiet'),
  };
}

export default usePriceList;
