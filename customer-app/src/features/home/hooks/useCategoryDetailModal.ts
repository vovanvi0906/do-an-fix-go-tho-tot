import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { serviceCatalogService } from '../../services/services/serviceCatalog.service';
import { useCatalogRealtime } from '../../services/hooks/useCatalogRealtime';
import type { CategoryItem } from '../types/home.types';

export function useCategoryDetailModal(category: CategoryItem | null, visible: boolean) {
  const [targets, setTargets] = useState<any[]>([]);
  const [allServices, setAllServices] = useState<any[]>([]);
  const [selectedTargetId, setSelectedTargetId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const loadData = useCallback(async (quiet = false) => {
    if (!visible || !category) return;
    try {
      if (!quiet) setLoading(true);
      const tree = await serviceCatalogService.getServicesTree(true);
      const found = tree.find((c: any) => c.id === category.id || c.slug === category.slug);
      if (!mountedRef.current) return;

      if (found) {
        setTargets(found.targets || []);
        const flat = (found.targets || []).flatMap((t: any) =>
          (t.services || []).map((s: any) => ({ ...s, targetName: t.name, targetId: t.id }))
        );
        setAllServices(flat);
      } else {
        const [tgts, svcs] = await Promise.all([
          serviceCatalogService.getTargetsByCategory(category.id),
          serviceCatalogService.getServices(category.id),
        ]);
        if (!mountedRef.current) return;
        setTargets(tgts);
        setAllServices(svcs);
      }
    } catch (err) {
      console.warn('⚠️ [useCategoryDetailModal] Lỗi tải dữ liệu dịch vụ:', err);
    } finally {
      if (!quiet && mountedRef.current) setLoading(false);
    }
  }, [category, visible]);

  useEffect(() => {
    if (!visible || !category) {
      setSearchQuery('');
      setSelectedTargetId('ALL');
      return;
    }
    void loadData(false);
  }, [category, visible, loadData]);

  useCatalogRealtime(() => {
    void loadData(true);
  }, Boolean(visible && category));

  const filteredServices = useMemo(() => {
    let list = allServices;
    if (selectedTargetId !== 'ALL') {
      list = list.filter((s) => s.targetId === selectedTargetId);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((s) => s.name?.toLowerCase().includes(q) || s.targetName?.toLowerCase().includes(q));
    }
    return list;
  }, [allServices, selectedTargetId, searchQuery]);

  return {
    targets,
    selectedTargetId,
    setSelectedTargetId,
    searchQuery,
    setSearchQuery,
    filteredServices,
    totalCount: allServices.length,
    loading,
  };
}

