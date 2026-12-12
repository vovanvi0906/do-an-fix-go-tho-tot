import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Briefcase } from 'lucide-react-native';
import { useWorkerUI } from './useWorkerUI';
import { componentSize, iconSize, radius, spacing, typography } from '../../theme/tokens';
import { Card } from './Card';
import { Button } from '../../components/ui/Button';

export function Empty({
  icon: Icon = Briefcase,
  title,
  description,
  action,
  onPress,
}) {
  const { C, u } = useWorkerUI();
  return (
    <Card style={{ alignItems: "center", paddingVertical: 32, gap: spacing.md }}>
      <View style={[u.icon, { width: spacing.spacious, height: spacing.spacious, borderRadius: radius.card }]}>
        <Icon size={28} color={C.green} />
      </View>
      <Text style={[u.section, { textAlign: "center" }]}>{title}</Text>
      <Text style={[u.body, { textAlign: "center", maxWidth: 280 }]}>
        {description}
      </Text>
      {action ? (
        <Button onPress={onPress} secondary>
          {action}
        </Button>
      ) : null}
    </Card>
  );
}
