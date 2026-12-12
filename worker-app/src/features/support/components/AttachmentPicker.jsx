import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import { ImagePlus, Camera, X } from 'lucide-react-native';
import { SUPPORT_LIMITS } from '../constants/statuses';
import { useSupportTheme } from '../hooks/useSupportTheme';

function AddButton({ icon: Icon, label, onPress, disabled, id, C }) {
  return (
    <TouchableOpacity nativeID={id} accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm, minHeight: componentSize.touch, borderRadius: radius.control,
        borderWidth: 1, borderStyle: 'dashed', borderColor: C.green, opacity: disabled ? 0.45 : 1 }}>
      <Icon size={18} color={C.green} />
      <Text style={{ fontSize: typography.caption.fontSize, fontWeight: '600', color: C.green }}>{label}</Text>
    </TouchableOpacity>
  );
}

export function AttachmentPicker({ attachments, disabled }) {
  const { C } = useSupportTheme();
  const full = attachments.files.length >= SUPPORT_LIMITS.attachmentMax;
  return (
    <View nativeID="support-attachment-picker" style={{ gap: spacing.sm }}>
      {attachments.files.length ? (
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          {attachments.files.map((file, i) => (
            <View key={file.uri} nativeID={`support-attachment-preview-${i}`} style={{ width: 88, height: 88 }}>
              <Image source={{ uri: file.uri }} accessibilityLabel={`Ảnh đính kèm ${i + 1}`} style={{ width: 88, height: 88, borderRadius: radius.control, backgroundColor: C.input }} />
              {!disabled ? (
                <TouchableOpacity nativeID={`btn-remove-attachment-${i}`} accessibilityLabel={`Xóa ảnh ${i + 1}`} onPress={() => attachments.remove(file.uri)}
                  style={{ position: 'absolute', top: -8, right: -8, width: 28, height: 28, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', backgroundColor: C.ink }}>
                  <X size={16} color={C.paper} />
                </TouchableOpacity>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <AddButton C={C} id="btn-add-attachment-library" icon={ImagePlus} label="Thêm hình ảnh" disabled={disabled || full} onPress={() => attachments.pick('library')} />
        <AddButton C={C} id="btn-add-attachment-camera" icon={Camera} label="Chụp ảnh" disabled={disabled || full} onPress={() => attachments.pick('camera')} />
      </View>
      {attachments.error ? <Text accessibilityRole="alert" style={{ fontSize: typography.caption.fontSize, color: C.error }}>{attachments.error}</Text> : null}
    </View>
  );
}
