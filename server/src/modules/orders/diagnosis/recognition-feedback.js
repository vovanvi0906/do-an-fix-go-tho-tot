/** Allowlisted quality feedback only; never echo arbitrary model notes to customers. */
const qualityMessages = {
  IMAGE_TOO_DARK: 'Ảnh quá tối. Tăng ánh sáng rồi chụp lại, hoặc chọn đối tượng thủ công.',
  IMAGE_TOO_BLURRY: 'Ảnh chưa rõ nét. Giữ máy ổn định, lấy nét vào đối tượng rồi chụp lại.',
  IMAGE_DIMENSIONS_INVALID: 'Ảnh quá nhỏ hoặc quá lớn. Chọn ảnh khác có đối tượng rõ hơn.',
  IMAGE_FORMAT_INVALID: 'Định dạng ảnh chưa được hỗ trợ. Chọn ảnh JPEG, PNG hoặc WebP.',
  IMAGE_MIME_MISMATCH: 'Định dạng ảnh chưa hợp lệ. Chụp lại hoặc chọn ảnh khác.',
  IMAGE_SIZE_INVALID: 'Dung lượng ảnh chưa hợp lệ. Chụp lại hoặc chọn ảnh khác.',
};
export function recognitionFeedback(ai) {
  const code = ai.recognitionStatus === 'INVALID_IMAGE' && Object.hasOwn(qualityMessages, ai.notes) ? ai.notes : null;
  return code ? { message: qualityMessages[code], reasonCodes: [code] } : {};
}
