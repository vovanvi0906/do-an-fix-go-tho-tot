import { useCallback, useRef, useState } from 'react';
import { supportService } from '../services/supportService';
import { newClientRequestId } from '../utils/clientRequestId';
import { collectTechnicalContext } from '../utils/technicalContext';
import { validateTicketForm } from '../utils/validateTicketForm';
import { useAttachmentPicker } from './useAttachmentPicker';
import { useRelatedOrders } from './useRelatedOrders';

// Form state + submit. One clientRequestId per submission attempt chain (reset only after success).
export function useCreateSupportTicket({ category: initialCategory, orderId, screen }, onCreated) {
  const [form, setForm] = useState({ category: initialCategory || '', subject: '', description: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [submitError, setSubmitError] = useState('');
  const requestId = useRef(newClientRequestId());
  const lock = useRef(false);
  const attachments = useAttachmentPicker();
  const orders = useRelatedOrders(orderId);
  const update = useCallback((key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }, []);
  const submit = useCallback(async () => {
    if (lock.current) return;
    const found = validateTicketForm(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    lock.current = true;
    setSubmitting(true);
    setSubmitError('');
    setProgress(0);
    try {
      const payload = {
        category: form.category,
        subject: form.subject.trim(),
        description: form.description.trim(),
        orderId: orders.selected?.id || undefined,
        clientRequestId: requestId.current,
        technicalContext: form.category === 'TECHNICAL' ? collectTechnicalContext(screen) : undefined,
      };
      const res = await supportService.createTicket(payload, attachments.files, setProgress);
      if (!res?.ticket?.id || !res.ticket.ticketCode) throw new Error('Máy chủ chưa xác nhận yêu cầu. Vui lòng thử lại.');
      requestId.current = newClientRequestId();
      onCreated(res.ticket);
    } catch (error) {
      setSubmitError(error.message || 'Chưa gửi được yêu cầu. Vui lòng thử lại.');
    } finally {
      lock.current = false;
      setSubmitting(false);
    }
  }, [form, orders.selected, attachments.files, screen, onCreated]);
  return { form, update, errors, submit, submitting, progress, submitError, attachments, orders };
}
