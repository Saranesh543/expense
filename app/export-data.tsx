import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Platform } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { useTheme } from '../src/contexts/ThemeContext';
import { spacing, radii, shadows } from '../src/theme';
import { GlassView } from '../src/components/ui/GlassView';
import { Text } from '../src/components/ui/Text';
import { AmbientBackground } from '../src/components/ui/AmbientBackground';

import { ExpenseRepository } from '../src/lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../src/lib/repositories/CategoryRepository';
import { useSession } from '../src/contexts/SessionContext';
import DateTimePicker from '@react-native-community/datetimepicker';

type ExportPeriod = 'this_month' | 'last_month' | 'custom';

export default function ExportDataScreen() {
  const { colors, isDark } = useTheme();
  const [period, setPeriod] = useState<ExportPeriod>('this_month');
  const [startDate, setStartDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [endDate, setEndDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0));
  const [showPicker, setShowPicker] = useState<'start' | 'end' | null>(null);
  
  const [isExporting, setIsExporting] = useState(false);
  const router = useRouter();
  const { userId } = useSession();

  const handleExport = useCallback(async () => {
    if (!userId) return;
    setIsExporting(true);
    try {
      const expRepo = new ExpenseRepository(userId);
      const catRepo = new CategoryRepository(userId);
      
      const now = new Date();
      let queryStart: Date, queryEnd: Date;

      if (period === 'this_month') {
        queryStart = new Date(now.getFullYear(), now.getMonth(), 1);
        queryEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      } else if (period === 'last_month') {
        queryStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        queryEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      } else {
        queryStart = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
        queryEnd = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 23, 59, 59, 999);
      }

      const expenses = expRepo.getExpensesInRange(queryStart.toISOString(), queryEnd.toISOString());
      
      const sysCats = catRepo.listSystemCategories();
      const userCats = catRepo.listUserCategories();
      const allCats = [...sysCats, ...userCats];
      const catMap = new Map<string, string>();
      allCats.forEach(c => catMap.set(c.id, c.name));

      let csvContent = 'ID,Date,Amount (INR),Category,Note\n';
      expenses.forEach(e => {
        const catName = catMap.get(e.category_id) || 'Uncategorized';
        const dateStr = new Date(e.transaction_date).toISOString().split('T')[0];
        const amountStr = (e.amount / 100).toFixed(2);
        const noteClean = (e.note || '').replace(/"/g, '""');
        csvContent += `"${e.id}","${dateStr}",${amountStr},"${catName}","${noteClean}"\n`;
      });

      const fileName = `expenses_export_${new Date().toISOString().slice(0, 10)}.csv`;
      const filePath = `${FileSystem.documentDirectory}${fileName}`;

      await FileSystem.writeAsStringAsync(filePath, csvContent, { encoding: FileSystem.EncodingType.UTF8 });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(filePath, {
          mimeType: 'text/csv',
          dialogTitle: 'Export Expenses CSV',
          UTI: 'public.comma-separated-values-text',
        });
      } else {
        Alert.alert('Sharing Unavailable', 'Export saved to local device filesystem.');
      }
    } catch (e: any) {
      console.error(e);
      Alert.alert('Export Failed', e.message || 'Could not export expense records.');
    } finally {
      setIsExporting(false);
    }
  }, [period, startDate, endDate, userId]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/settings');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackground />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Stack.Screen options={{ headerShown: false }} />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleBack}
            style={[styles.backBtn, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.surfaceSecondary }]}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color={colors.primaryText} />
          </TouchableOpacity>
          <View>
            <Text variant="h2" color={colors.primaryText}>
              Export Data
            </Text>
            <Text variant="caption" color={colors.secondaryText}>
              Download transactions as structured CSV
            </Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Time Range selection */}
          <Text variant="label" color={colors.secondaryText} style={styles.sectionLabel}>
            SELECT TIMEFRAME
          </Text>

          <GlassView style={styles.card} borderRadius={radii.xl} elevation={1}>
            {(
              [
                { key: 'this_month', label: 'This Month' },
                { key: 'last_month', label: 'Last Month' },
                { key: 'custom', label: 'Custom Range' },
              ] as const
            ).map((opt, idx) => (
              <View key={opt.key}>
                <TouchableOpacity
                  style={styles.radioRow}
                  onPress={() => setPeriod(opt.key)}
                  activeOpacity={0.7}
                >
                  <View style={styles.rowLeft}>
                    <Ionicons
                      name={period === opt.key ? 'radio-button-on' : 'radio-button-off'}
                      size={20}
                      color={period === opt.key ? colors.accent : colors.mutedText}
                      style={{ marginRight: spacing.md }}
                    />
                    <Text variant="body" weight="600" color={colors.primaryText}>
                      {opt.label}
                    </Text>
                  </View>
                </TouchableOpacity>
                {idx < 2 && <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />}
              </View>
            ))}
          </GlassView>

          {/* Custom Date Range Picker */}
          {period === 'custom' && (
            <GlassView style={[styles.card, { marginTop: spacing.md }]} borderRadius={radii.xl} elevation={1}>
              <View style={styles.customDateRow}>
                <TouchableOpacity
                  style={[styles.dateBox, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
                  onPress={() => setShowPicker('start')}
                >
                  <Text variant="caption" color={colors.mutedText}>Start Date</Text>
                  <Text variant="body" weight="600" color={colors.primaryText} style={{ marginTop: 2 }}>
                    {startDate.toLocaleDateString()}
                  </Text>
                </TouchableOpacity>

                <Ionicons name="arrow-forward" size={16} color={colors.mutedText} />

                <TouchableOpacity
                  style={[styles.dateBox, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}
                  onPress={() => setShowPicker('end')}
                >
                  <Text variant="caption" color={colors.mutedText}>End Date</Text>
                  <Text variant="body" weight="600" color={colors.primaryText} style={{ marginTop: 2 }}>
                    {endDate.toLocaleDateString()}
                  </Text>
                </TouchableOpacity>
              </View>
            </GlassView>
          )}

          {showPicker && (
            <DateTimePicker
              value={showPicker === 'start' ? startDate : endDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, date) => {
                setShowPicker(null);
                if (date) {
                  if (showPicker === 'start') setStartDate(date);
                  else setEndDate(date);
                }
              }}
            />
          )}

          {/* Export CTA Button */}
          <TouchableOpacity
            style={[
              styles.exportBtn,
              {
                backgroundColor: colors.accent,
                shadowColor: colors.accent,
                opacity: isExporting ? 0.7 : 1,
              },
              shadows.glow(colors.accentGlow),
            ]}
            onPress={handleExport}
            disabled={isExporting}
            activeOpacity={0.88}
          >
            {isExporting ? (
              <ActivityIndicator color={colors.textOnAccent} />
            ) : (
              <>
                <Ionicons name="cloud-download-outline" size={20} color={colors.textOnAccent} style={{ marginRight: 8 }} />
                <Text variant="body" weight="700" color={colors.textOnAccent}>
                  Generate & Export CSV
                </Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 40,
  },
  sectionLabel: {
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
    marginLeft: spacing.xs,
  },
  card: {
    padding: spacing.sm,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: spacing.sm,
  },
  customDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.xs,
  },
  dateBox: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  exportBtn: {
    flexDirection: 'row',
    height: 52,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xxl,
  },
});
