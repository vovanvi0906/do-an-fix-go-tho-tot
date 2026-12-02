import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type { CategoryItem, HomeDataState, ServiceItem, UserProfile, VoucherItem } from '../types/home.types';
import { MOCK_USER, MOCK_VOUCHERS } from '../data/homeFallbackData';
import { fetchHomeSnapshot } from '../services/homeDataLoader';
import { useCatalogRealtime } from '../../services/hooks/useCatalogRealtime';

const FOCUS_REFRESH_TTL_MS = 15000;

export interface UseHomeDataReturn {
  data: HomeDataState;
  isLoading: boolean;
  isError: boolean;
  errorMessage: string | null;
  searchQuery: string;
  selectedDistrict: string;
  selectedCategoryId: string | null;
  filteredPopularServices: ServiceItem[];
  setSearchQuery: (q: string) => void;
  setSelectedDistrict: (district: string) => void;
  setSelectedCategoryId: (catId: string | null) => void;
  claimVoucher: (voucherId: string) => void;
  refetch: (force?: boolean) => Promise<void>;
}

export function useHomeData(): UseHomeDataReturn {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isError, setIsError] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile>(MOCK_USER);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [popularServices, setPopularServices] = useState<ServiceItem[]>([]);
  const [vouchers, setVouchers] = useState<VoucherItem[]>(MOCK_VOUCHERS);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('Q. Bình Thạnh, TP.HCM');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const hasLoadedOnceRef = useRef(false);
  const lastFetchedAtRef = useRef(0);
  const inFlightRef = useRef<Promise<void> | null>(null);

  const fetchData = useCallback(async (force = false) => {
    if (inFlightRef.current) return inFlightRef.current;
    const isFresh = Date.now() - lastFetchedAtRef.current < FOCUS_REFRESH_TTL_MS;
    if (!force && hasLoadedOnceRef.current && isFresh) return;

    if (!hasLoadedOnceRef.current) setIsLoading(true);
    setIsError(false);
    setErrorMessage(null);

    const request = (async () => {
      try {
        const snapshot = await fetchHomeSnapshot();
        setUser(snapshot.user);
        setCategories(snapshot.categories);
        setPopularServices(snapshot.popularServices);
        hasLoadedOnceRef.current = true;
        lastFetchedAtRef.current = Date.now();
      } catch (err: unknown) {
        if (!hasLoadedOnceRef.current) {
          setIsError(true);
          setErrorMessage(err instanceof Error ? err.message : 'Không thể kết nối máy chủ FixGo');
        }
      } finally {
        setIsLoading(false);
        inFlightRef.current = null;
      }
    })();

    inFlightRef.current = request;
    return request;
  }, []);

  useEffect(() => { void fetchData(true); }, [fetchData]);
  useCatalogRealtime(() => { void fetchData(true); });

  const filteredPopularServices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const selectedName = selectedCategoryId ? categories.find((c) => c.id === selectedCategoryId)?.name : null;
    return popularServices.filter((svc) => {
      const matchesSearch = !query || svc.name.toLowerCase().includes(query) || svc.categoryName.toLowerCase().includes(query);
      const matchesCat = !selectedName || selectedName === svc.categoryName;
      return matchesSearch && matchesCat;
    });
  }, [popularServices, searchQuery, selectedCategoryId, categories]);

  const claimVoucher = useCallback((voucherId: string) => {
    setVouchers((prev) => prev.map((v) => (v.id === voucherId ? { ...v, isClaimed: true } : v)));
  }, []);

  const data: HomeDataState = useMemo(
    () => ({ user, categories, nearbyWorkers: [], popularServices, vouchers, unreadNotificationsCount: 1 }),
    [user, categories, popularServices, vouchers]
  );

  return {
    data, isLoading, isError, errorMessage, searchQuery, selectedDistrict, selectedCategoryId,
    filteredPopularServices, setSearchQuery, setSelectedDistrict, setSelectedCategoryId, claimVoucher,
    refetch: fetchData,
  };
}
