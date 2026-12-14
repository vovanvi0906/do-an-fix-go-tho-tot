import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { AppAlert as Alert } from '../../components/feedback/appAlert';
import { useFocusEffect } from 'expo-router';
import { cancelWalletRequest, fetchWalletSummary, prepareWalletPayload, submitIdempotentRequest, subscribeWalletRealtime } from './walletApi';
import { detectWalletTransition, extractWalletBanks, resolveActiveRequest, triggerWalletHaptic } from './walletTransition';

export function useWorkerWallet() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [focused, setFocused] = useState(false);
  const [page, setPage] = useState(1);
  const [kind, setKind] = useState('DEPOSIT');
  const [amount, setAmount] = useState('');
  const [bankId, setBankId] = useState('');
  const [pending, setPending] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [reqFocus, setReqFocus] = useState({ selectedId: null, fallback: null, dismissedId: null });
  const [liveNotice, setLiveNotice] = useState(null);
  const lock = useRef(false);
  const retryKey = useRef(null);
  const generation = useRef(0);
  const prevDataRef = useRef(null);

  const load = useCallback(async (quiet = false) => {
    const current = ++generation.current;
    if (!quiet) setError('');
    try {
      const next = await fetchWalletSummary(page);
      if (current !== generation.current) return;
      const transition = detectWalletTransition(prevDataRef.current, next);
      prevDataRef.current = next;
      setData(next);
      if (transition) { setLiveNotice(transition); triggerWalletHaptic(transition.tone); }
    } catch (err) {
      if (current === generation.current && !quiet) { setData(null); setError(err.message); }
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }, [page]);

  const banks = useMemo(() => extractWalletBanks(data, kind), [data, kind]);
  const hasPending = useMemo(() => Boolean(data?.requests?.some((r) => r.status === 'PENDING')), [data?.requests]);
  const created = useMemo(
    () => resolveActiveRequest({ requests: data?.requests, selectedId: reqFocus.selectedId, createdFallback: reqFocus.fallback, dismissedId: reqFocus.dismissedId }),
    [data?.requests, reqFocus],
  );

  useEffect(() => {
    if (!banks.length && bankId) setBankId('');
    else if (banks.length && !banks.some((b) => b.id === bankId)) setBankId(banks[0].id);
  }, [banks, bankId]);

  useFocusEffect(useCallback(() => {
    setFocused(true); setLoading(true); void load(false);
    return () => { generation.current++; setFocused(false); };
  }, [load]));

  useEffect(() => {
    if (!focused) return undefined;
    return subscribeWalletRealtime(() => void load(true), hasPending ? 5000 : 30000);
  }, [focused, hasPending, load]);

  const setCreated = useCallback((nextReq) => {
    setReqFocus((prev) => nextReq
      ? { selectedId: nextReq.id, fallback: nextReq, dismissedId: null }
      : { selectedId: null, fallback: null, dismissedId: created?.id || prev.dismissedId });
  }, [created?.id]);

  const submit = async () => {
    if (lock.current) return;
    const prepared = prepareWalletPayload(kind, amount, bankId);
    if (prepared.errorTitle) return Alert.alert(prepared.errorTitle, prepared.errorMessage);
    lock.current = true; setPending(true);
    try {
      setCreated(await submitIdempotentRequest(prepared.payload, retryKey));
      setAmount('');
      await load(true);
    } catch (err) { Alert.alert('Chưa gửi được yêu cầu', err.message); }
    finally { lock.current = false; setPending(false); }
  };

  const cancelRequest = async (req) => {
    if (!req?.id || cancellingId) return;
    setCancellingId(req.id);
    try { setCreated(await cancelWalletRequest(req.id)); await load(true); }
    catch (err) { Alert.alert('Chưa hủy được yêu cầu', err.message); }
    finally { setCancellingId(null); }
  };

  return {
    data, error, loading, page, setPage, kind, setKind, amount, setAmount, bankId, setBankId,
    banks, pending, cancellingId, created, setCreated, liveNotice, dismissNotice: () => setLiveNotice(null), load, submit, cancelRequest,
  };
}
