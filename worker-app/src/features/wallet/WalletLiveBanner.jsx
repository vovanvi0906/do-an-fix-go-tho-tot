import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react-native';
import { money, useWorkerUI } from '../workbench/WorkerUI';

export function WalletLiveBanner({ notice, onDismiss }) {
  const { C } = useWorkerUI();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!notice?.id) return;
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 7, tension: 70 }).start();
  }, [notice?.id, anim]);

  if (!notice) return null;
  const isError = notice.tone === 'error';
  const accent = isError ? C.error : C.green;
  const bg = isError ? C.errorBg : C.mint;

  return (
    <Animated.View
      nativeID="wallet-live-feedback-banner"
      style={[
        s.wrap,
        { backgroundColor: bg, borderColor: accent },
        { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }] },
      ]}
    >
      <View style={[s.iconBox, { backgroundColor: C.paper }]}>
        {isError ? <AlertTriangle size={20} color={accent} /> : <CheckCircle2 size={20} color={accent} />}
      </View>
      <View style={s.body}>
        <View style={s.titleRow}>
          <Text style={[s.title, { color: C.ink }]}>{notice.title}</Text>
          {notice.delta > 0 ? (
            <View style={[s.deltaBadge, { backgroundColor: C.primary }]}>
              <Text style={[s.deltaText, { color: C.onPrimary }]}>+{money(notice.delta)}</Text>
            </View>
          ) : null}
        </View>
        <Text style={[s.subtitle, { color: C.muted }]}>{notice.subtitle}</Text>
      </View>
      {onDismiss ? (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Đóng thông báo ví" onPress={onDismiss} style={s.close}>
          <X size={16} color={C.muted} />
        </TouchableOpacity>
      ) : null}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, borderWidth: 1 },
  iconBox: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  title: { fontSize: 14.5, fontWeight: '800' },
  deltaBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  deltaText: { fontSize: 11.5, fontWeight: '800' },
  subtitle: { fontSize: 12.5, lineHeight: 18 },
  close: { padding: 6 },
});
