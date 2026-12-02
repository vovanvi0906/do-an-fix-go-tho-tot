import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { serviceCatalogService } from '../services/serviceCatalog.service';
import { useCatalogRealtime } from './useCatalogRealtime';

export function useSelectServiceWizard() {
  const router = useRouter();
  const [tree, setTree] = useState<any[]>([]);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const [selectedTgtId, setSelectedTgtId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadTree = useCallback(async (quiet = false) => {
    try {
      if (!quiet) setLoading(true);
      const data = await serviceCatalogService.getServicesTree(true);
      setTree(data);
    } catch (err) {
      console.warn('⚠️ [useSelectServiceWizard] Lỗi tải dữ liệu dịch vụ:', err);
    } finally {
      if (!quiet) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTree(false);
  }, [loadTree]);

  useCatalogRealtime(() => {
    void loadTree(true);
  });

  const selectedCategory = useMemo(
    () => tree.find((c) => c.id === selectedCatId) || null,
    [tree, selectedCatId],
  );

  const selectedTarget = useMemo(
    () => selectedCategory?.targets?.find((t: any) => t.id === selectedTgtId) || null,
    [selectedCategory, selectedTgtId],
  );

  const handleSelectCategory = (cat: any) => {
    setSelectedCatId(cat?.id || null);
    setSelectedTgtId(null);
    setStep(2);
  };

  const handleSelectTarget = (tgt: any) => {
    setSelectedTgtId(tgt?.id || null);
    setStep(3);
  };

  const handleSelectService = (service: any) => {
    router.push({
      pathname: '/(user)/booking/create-booking',
      params: {
        serviceId: service.id,
        serviceName: service.name,
        categoryId: selectedCategory?.id || '',
        categoryName: selectedCategory?.name || '',
        targetId: selectedTarget?.id || '',
        targetName: selectedTarget?.name || '',
        basePrice: service.basePrice != null ? String(service.basePrice) : '',
      },
    });
  };

  const handleBackStep = () => {
    if (step === 3) setStep(2);
    else if (step === 2) setStep(1);
    else router.back();
  };

  return {
    step,
    tree,
    selectedCategory,
    selectedTarget,
    loading,
    handleSelectCategory,
    handleSelectTarget,
    handleSelectService,
    handleBackStep,
    refreshQuietly: () => loadTree(true),
  };
}

export default useSelectServiceWizard;
