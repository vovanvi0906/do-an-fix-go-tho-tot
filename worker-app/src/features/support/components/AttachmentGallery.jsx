import { radius, spacing, typography } from '../../../theme/tokens';
import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, Modal } from 'react-native';
import { X } from 'lucide-react-native';
import { useSupportTheme } from '../hooks/useSupportTheme';

// URLs are short-lived signed links issued only to authorised viewers.
export function AttachmentGallery({ attachments }) {
  const { C } = useSupportTheme();
  const [preview, setPreview] = useState(null);
  if (!attachments?.length) return null;
  return (
    <View nativeID="support-ticket-attachments" style={{ gap: spacing.sm }}>
      <Text style={{ fontSize: typography.caption.fontSize, fontWeight: '700', color: C.ink }}>Hình ảnh đính kèm</Text>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {attachments.map((a, i) => (
          <TouchableOpacity key={a.id} nativeID={`support-attachment-${a.id}`} accessibilityRole="imagebutton"
            accessibilityLabel={`Xem ảnh ${i + 1}`} disabled={!a.url} onPress={() => setPreview(a.url)}>
            {a.url ? <Image source={{ uri: a.url }} style={{ width: 80, height: 80, borderRadius: radius.control, backgroundColor: C.input }} />
              : <View style={{ width: 80, height: 80, borderRadius: radius.control, backgroundColor: C.input, justifyContent: 'center', alignItems: 'center' }}><Text style={{ fontSize: typography.caption.fontSize, color: C.muted }}>Không tải được</Text></View>}
          </TouchableOpacity>
        ))}
      </View>
      <Modal visible={Boolean(preview)} transparent onRequestClose={() => setPreview(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center' }}>
          <TouchableOpacity nativeID="btn-close-attachment-preview" accessibilityLabel="Đóng ảnh" onPress={() => setPreview(null)}
            style={{ position: 'absolute', top: 48, right: 20, zIndex: 2 }}><X size={28} color="#FFFFFF" /></TouchableOpacity>
          {preview ? <Image source={{ uri: preview }} resizeMode="contain" style={{ width: '100%', height: '80%' }} /> : null}
        </View>
      </Modal>
    </View>
  );
}
