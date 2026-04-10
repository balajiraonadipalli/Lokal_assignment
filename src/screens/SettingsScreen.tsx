import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius } from '../theme';

interface SettingRowProps {
  icon: string;
  label: string;
  subtitle?: string;
  onPress?: () => void;
  right?: React.ReactNode;
}

const SettingRow: React.FC<SettingRowProps> = ({ icon, label, subtitle, onPress, right }) => (
  <TouchableOpacity style={settingStyles.row} onPress={onPress} activeOpacity={onPress ? 0.7 : 1}>
    <View style={settingStyles.iconWrap}>
      <Ionicons name={icon as any} size={20} color={Colors.primary} />
    </View>
    <View style={settingStyles.info}>
      <Text style={settingStyles.label}>{label}</Text>
      {subtitle && <Text style={settingStyles.subtitle}>{subtitle}</Text>}
    </View>
    {right || <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />}
  </TouchableOpacity>
);

export default function SettingsScreen() {
  const [highQuality, setHighQuality] = React.useState(true);
  const [notifications, setNotifications] = React.useState(false);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Ionicons name="settings" size={24} color={Colors.primary} />
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Audio Quality */}
        <Text style={styles.sectionLabel}>Playback</Text>
        <View style={styles.card}>
          <SettingRow
            icon="musical-notes-outline"
            label="High Quality Audio"
            subtitle="Stream at 160kbps"
            right={
              <Switch
                value={highQuality}
                onValueChange={setHighQuality}
                trackColor={{ true: Colors.primary, false: Colors.border }}
                thumbColor={Colors.white}
              />
            }
          />
          <View style={styles.divider} />
          <SettingRow
            icon="phone-portrait-outline"
            label="Background Playback"
            subtitle="Continues when app minimized"
            right={<Text style={styles.badge}>On</Text>}
          />
        </View>

        {/* Storage */}
        <Text style={styles.sectionLabel}>Storage</Text>
        <View style={styles.card}>
          <SettingRow
            icon="download-outline"
            label="Downloaded Songs"
            subtitle="Manage offline files"
          />
        </View>

        {/* Notifications */}
        <Text style={styles.sectionLabel}>Notifications</Text>
        <View style={styles.card}>
          <SettingRow
            icon="notifications-outline"
            label="Now Playing Notification"
            right={
              <Switch
                value={notifications}
                onValueChange={setNotifications}
                trackColor={{ true: Colors.primary, false: Colors.border }}
                thumbColor={Colors.white}
              />
            }
          />
        </View>

        {/* About */}
        <Text style={styles.sectionLabel}>About</Text>
        <View style={styles.card}>
          <SettingRow
            icon="information-circle-outline"
            label="App Version"
            subtitle="Mume v1.0.0"
            right={<View />}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="code-slash-outline"
            label="Built with"
            subtitle="React Native (Expo) + JioSaavn API"
            right={<View />}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: Colors.text },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 0.8,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.sm,
    textTransform: 'uppercase',
  },
  card: {
    backgroundColor: Colors.white,
    marginHorizontal: Spacing.lg,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  divider: { height: 1, backgroundColor: Colors.divider, marginLeft: 56 },
  badge: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
    backgroundColor: Colors.primaryLight + '50',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
});

const settingStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primaryLight + '33',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1 },
  label: { fontSize: 15, fontWeight: '600', color: Colors.text },
  subtitle: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
});
