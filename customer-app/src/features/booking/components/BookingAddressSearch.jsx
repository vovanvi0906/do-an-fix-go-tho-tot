import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';
import { spacing, radius, componentSize, typography } from '../../../theme/tokens';
import { searchBookingAddresses, resolveBookingAddress } from '../services/addressSearchService';

export default function BookingAddressSearch({ query, focus, active, onSelect }) {
  const { colors: C } = useAppTheme();
  const generation = useRef(0),
    request = useRef(null),
    lock = useRef(false);
  const [results, setResults] = useState([]),
    [provider, setProvider] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [searched, setSearched] = useState(false);
  useEffect(() => {
    ++generation.current;
    request.current?.abort();
    lock.current = false;
    setBusy(false);
    setError('');
    setResults([]);
    setSearched(false);
    return () => {
      ++generation.current;
      request.current?.abort();
    };
  }, [query, active, focus?.lat, focus?.lng]);
  const run = async (task) => {
    if (lock.current) return;
    lock.current = true;
    const version = ++generation.current;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError('');
    try {
      await task(controller.signal, () => version === generation.current);
    } catch (failure) {
      if (version === generation.current && !controller.signal.aborted)
        setError(failure.message || 'Chưa tìm được địa chỉ. Hãy thử lại.');
    } finally {
      if (version === generation.current) {
        lock.current = false;
        setBusy(false);
      }
    }
  };
  return (
    <View style={s.wrap}>
      <Pressable
        accessibilityRole="button"
        disabled={!active || busy || query.trim().length < 3}
        style={[
          s.search,
          {
            backgroundColor: C.brandTint,
            borderColor: C.border,
            opacity: busy || query.trim().length < 3 ? 0.5 : 1,
          },
        ]}
        onPress={() =>
          run(async (signal, current) => {
            setResults([]);
            setSearched(false);
            const data = await searchBookingAddresses(query, focus, signal);
            if (!current()) return;
            setResults(data.results || []);
            setProvider(data.provider);
            setSearched(true);
          })
        }
      >
        <Ionicons name="search-outline" size={17} color={C.brand} />
        <Text style={[s.label, { color: C.brand }]}>
          {busy ? 'Đang tra địa chỉ…' : 'Tìm địa chỉ này trên bản đồ'}
        </Text>
      </Pressable>
      {!!error && (
        <Text accessibilityRole="alert" style={[s.caption, { color: C.warning }]}>
          {error}
        </Text>
      )}
      {searched && !results.length && (
        <Text style={[s.caption, { color: C.textMuted }]}>
          Chưa tìm thấy. Thêm tên phường / khu vực và thành phố, hoặc đặt ghim thủ công.
        </Text>
      )}
      {!!results.length && (
        <>
          <Text style={[s.label, { color: C.textSecondary }]}>Chọn kết quả để đặt ghim</Text>
          {provider === 'device' && (
            <Text style={[s.caption, { color: C.warning }]}>
              Kết quả theo dịch vụ thiết bị; chưa xác minh đúng số nhà.
            </Text>
          )}
          {results.map((row, index) => (
            <Pressable
              key={row.referenceId || index}
              accessibilityRole="button"
              accessibilityLabel={`Đặt ghim tại ${row.label}`}
              disabled={busy}
              style={[s.result, { borderColor: C.border, backgroundColor: C.canvas }]}
              onPress={() =>
                run(async (signal, current) => {
                  const place = await resolveBookingAddress(row, signal);
                  if (current()) onSelect(place);
                })
              }
            >
              <Ionicons name="location-outline" size={18} color={C.brand} />
              <View style={{ flex: 1, gap: spacing.xs }}>
                <Text style={[s.label, { color: C.text }]}>{row.label}</Text>
                {!!row.legacyLabel && row.legacyLabel !== row.label && (
                  <Text style={[s.caption, { color: C.textMuted }]}>{row.legacyLabel}</Text>
                )}
                {row.distanceMeters != null && (
                  <Text
                    style={[
                      s.caption,
                      { color: row.distanceMeters > 5000 ? C.warning : C.textMuted },
                    ]}
                  >
                    Cách ghim hiện tại{' '}
                    {row.distanceMeters >= 1000
                      ? `${(row.distanceMeters / 1000).toFixed(1)} km`
                      : `${row.distanceMeters} m`}
                    {row.distanceMeters > 5000 ? ' · kiểm tra đúng khu vực' : ''}
                  </Text>
                )}
                {row.houseNumberMatched === false && (
                  <Text style={[s.caption, { color: C.warning }]}>
                    Chưa khớp số nhà bạn nhập · cần kiểm tra ghim
                  </Text>
                )}
              </View>
              <Ionicons name="chevron-forward" size={16} color={C.textMuted} />
            </Pressable>
          ))}
          <Text style={[s.caption, { color: C.textMuted }]}>
            {provider === 'vietmap' ? '© VIETMAP' : 'Dịch vụ địa chỉ của thiết bị'}
          </Text>
        </>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  wrap: { gap: spacing.sm },
  search: {
    minHeight: componentSize.touch,
    borderWidth: 1,
    borderRadius: radius.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
  },
  result: {
    minHeight: componentSize.touch,
    borderWidth: 1,
    borderRadius: radius.control,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  label: { ...typography.caption, fontWeight: '600' },
  caption: { ...typography.caption },
});
