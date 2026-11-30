import React, { useCallback } from 'react';
import { View, Text, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { CloudOff, SearchX } from 'lucide-react-native';
import * as WorkerUI from '../../../src/features/workbench/WorkerUI';
import { useServiceRegistration } from '../../../src/features/my-services/hooks/useServiceRegistration';
import { ServiceScreen } from '../../../src/features/my-services/components/ServiceScreen';
import { ServiceSearchInput } from '../../../src/features/my-services/components/ServiceSearchInput';
import { ChipBar } from '../../../src/features/my-services/components/ChipBar';
import { ServiceSelector } from '../../../src/features/my-services/components/ServiceSelector';

// SVC-03..06: additive registration. Success is only shown after the backend confirms.
export default function ServiceRegistrationScreen() {
  const router = useRouter();
  const { C } = WorkerUI.useWorkerUI();
  const onSubmitted = useCallback((res) => {
    Alert.alert('Đã gửi đăng ký', `${res.requestedCount} dịch vụ đang chờ quản trị viên xét duyệt.`);
    router.back();
  }, [router]);
  const r = useServiceRegistration(onSubmitted);
  const chips = [{ key: null, label: 'Tất cả' }, ...r.categories.map((c) => ({ key: c.id, label: c.name }))];
  const footer = r.canRequest ? (
    <View style={{ gap: 8 }}>
      <Text nativeID="service-selected-summary" style={{ fontSize: 13, color: C.muted, textAlign: 'center' }}>
        {r.selected.length ? `Đã chọn ${r.selected.length} dịch vụ` : 'Chọn ít nhất 1 dịch vụ để gửi đăng ký'}
      </Text>
      <WorkerUI.Button disabled={!r.selected.length || r.submitting} onPress={r.submit}>
        {r.submitting ? 'Đang gửi…' : 'Gửi đăng ký'}
      </WorkerUI.Button>
    </View>
  ) : null;
  return (
    <ServiceScreen title="Đăng ký dịch vụ" nativeID="service-registration-screen" footer={footer}>
      {r.loading && !r.data ? <WorkerUI.LoadingCards /> : r.error && !r.data ? (
        <WorkerUI.Empty icon={CloudOff} title="Không thể tải dịch vụ" description={r.error} action="Thử lại" onPress={r.reload} />
      ) : !r.canRequest ? (
        <WorkerUI.Empty title="Chưa thể đăng ký thêm" description="Hồ sơ đối tác cần được duyệt trước khi đăng ký thêm dịch vụ." />
      ) : (
        <>
          <ServiceSearchInput value={r.query} onChange={r.setQuery} />
          <ChipBar items={chips} value={r.categoryId} onChange={r.setCategoryId} idPrefix="service-category" />
          <Text style={{ fontSize: 13, color: C.muted }}>Dịch vụ mới cần quản trị viên duyệt trước khi bạn nhận việc. Dịch vụ đang hoạt động hoặc chờ duyệt không thể chọn lại.</Text>
          {r.submitError ? <Text accessibilityRole="alert" style={{ fontSize: 14, color: C.error }}>{r.submitError}</Text> : null}
          {r.visible.length ? (
            <ServiceSelector services={r.visible} selected={r.selected} onToggle={r.toggle} disabled={r.submitting}
              idPrefix="register-service" expandAll={Boolean(r.query.trim())} />
          ) : <WorkerUI.Empty icon={SearchX} title="Không tìm thấy dịch vụ" description="Thử từ khóa hoặc danh mục khác." />}
        </>
      )}
    </ServiceScreen>
  );
}
