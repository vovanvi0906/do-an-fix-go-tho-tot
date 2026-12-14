import React, { useCallback } from 'react';
import { TextInput} from 'react-native';
import { AppAlert as Alert } from '../../../src/components/feedback/appAlert';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WorkerUI from '../../../src/features/workbench/WorkerUI';
import { SUPPORT_LIMITS } from '../../../src/features/support/constants/statuses';
import { useCreateSupportTicket } from '../../../src/features/support/hooks/useCreateSupportTicket';
import { useSupportTheme } from '../../../src/features/support/hooks/useSupportTheme';
import { SupportScreen, InlineError } from '../../../src/features/support/components/SupportScreen';
import { FormField, inputStyle } from '../../../src/features/support/components/FormField';
import { CategorySelector } from '../../../src/features/support/components/CategorySelector';
import { RelatedOrderSelector } from '../../../src/features/support/components/RelatedOrderSelector';
import { AttachmentPicker } from '../../../src/features/support/components/AttachmentPicker';
import { UploadProgress } from '../../../src/features/support/components/UploadProgress';
import { TechnicalNotice } from '../../../src/features/support/components/TechnicalNotice';
import { EmergencyNotice } from '../../../src/features/support/components/EmergencyNotice';

const one = (v) => (Array.isArray(v) ? v[0] : v);

// HELP-08/09/10/18: create a real ticket. Success is only shown after the backend returns its code.
export default function CreateSupportTicketScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { C } = useSupportTheme();
  const orderId = one(params.orderId);
  const onCreated = useCallback((ticket) => {
    Alert.alert('Đã gửi yêu cầu hỗ trợ', `Mã yêu cầu: ${ticket.ticketCode}\nTrạng thái: Chờ tiếp nhận`);
    router.replace(`/(worker)/support/${ticket.id}`);
  }, [router]);
  const f = useCreateSupportTicket({ category: one(params.category), orderId, screen: one(params.source) }, onCreated);
  const busy = f.submitting;

  return (
    <SupportScreen title="Gửi yêu cầu hỗ trợ" nativeID="support-create-screen"
      footer={<WorkerUI.Button disabled={busy} onPress={f.submit}>{busy ? 'Đang gửi…' : 'Gửi yêu cầu hỗ trợ'}</WorkerUI.Button>}>
      <FormField label="Loại vấn đề" required error={f.errors.category}>
        <CategorySelector value={f.form.category} onChange={(v) => f.update('category', v)} disabled={busy} />
      </FormField>
      {f.form.category === 'SAFETY' ? <EmergencyNotice /> : null}
      <FormField label="Công việc liên quan" hint={orderId ? 'Đã tự động gắn đơn bạn đang xem.' : 'Không bắt buộc. Chỉ hiển thị công việc của bạn.'}>
        <RelatedOrderSelector orders={f.orders} locked={Boolean(orderId)} disabled={busy} />
      </FormField>
      <FormField label="Tiêu đề" required error={f.errors.subject} hint={`${f.form.subject.trim().length}/${SUPPORT_LIMITS.subjectMax}`}>
        <TextInput nativeID="input-support-subject" value={f.form.subject} onChangeText={(v) => f.update('subject', v)} editable={!busy}
          maxLength={SUPPORT_LIMITS.subjectMax} placeholder="Ví dụ: Chưa nhận được thu nhập đơn hôm qua" placeholderTextColor={C.muted}
          style={inputStyle(C, f.errors.subject)} />
      </FormField>
      <FormField label="Mô tả chi tiết" required error={f.errors.description} hint={`${f.form.description.trim().length}/${SUPPORT_LIMITS.descriptionMax}`}>
        <TextInput nativeID="input-support-description" value={f.form.description} onChangeText={(v) => f.update('description', v)} editable={!busy}
          multiline maxLength={SUPPORT_LIMITS.descriptionMax} placeholder="Mô tả vấn đề, thời điểm xảy ra và những gì bạn đã thử…"
          placeholderTextColor={C.muted} style={inputStyle(C, f.errors.description, true)} />
      </FormField>
      {f.form.category === 'TECHNICAL' ? <TechnicalNotice /> : null}
      <FormField label="Hình ảnh đính kèm" hint="Tối đa 3 ảnh JPG/PNG/WebP, mỗi ảnh dưới 5MB. Không gửi ảnh giấy tờ, thẻ ngân hàng hoặc mã OTP.">
        <AttachmentPicker attachments={f.attachments} disabled={busy} />
      </FormField>
      <UploadProgress visible={busy && f.attachments.files.length > 0} progress={f.progress} />
      <InlineError message={f.submitError} />
    </SupportScreen>
  );
}
