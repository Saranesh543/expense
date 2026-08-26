import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert, Platform } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { colors, spacing, typography, radii } from '../src/theme/theme';
import { GlassView } from '../src/components/ui/GlassView';

import { ExpenseRepository } from '../src/lib/repositories/ExpenseRepository';
import { CategoryRepository } from '../src/lib/repositories/CategoryRepository';
import { useSession } from '../src/contexts/SessionContext';
import { LocalExpense } from '../src/types/database';
import DateTimePicker from '@react-native-community/datetimepicker';

type ExportPeriod = 'this_month' | 'last_month' | 'custom';

export default function ExportDataScreen() {
  const [period, setPeriod] = useState<ExportPeriod>('this_month');
  const [startDate, setStartDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [endDate, setEndDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0));
  const [showPicker, setShowPicker] = useState<'start' | 'end' | null>(null);
  
  const [format] = useState<'csv' | 'pdf'>('csv');
  const [isExporting, setIsExporting] = useState(false);
  const router = useRouter();
  const { userId } = useSession();

  const handleExport = useCallback(async () => {
    setIsExporting(true);
    try {
      if (format === 'pdf') {
        Alert.alert('Not Supported', 'PDF export requires additional dependencies. Only CSV is currently supported.');
        setIsExporting(false);
        return;
      }

      const expRepo = new ExpenseRepository(userId);
      const catRepo = new CategoryRepository(userId);
      
      const now = new Date();
      let queryStart, queryEnd;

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
      const catMap = new Map([...sysCats, ...userCats].map(c => [c.id, c.name]));

      // Build CSV
      const rows = [];
      rows.push(['Date', 'Time', 'Amount', 'Category', 'Note'].join(','));
      
      expenses.forEach(e => {
        const d = new Date(e.transaction_date);
        const dateStr = d.toLocaleDateString();
        const timeStr = d.toLocaleTimeString();
        const amountStr = (e.amount / 100).toFixed(2);
        const catName = catMap.get(e.category_id) || 'Unknown';
        
        // Escape quotes and wrap in quotes to handle commas in notes/names
        const escapeCSV = (str: string) => `"${str.replace(/"/g, '""')}"`;
        
        const noteStr = e.note ? escapeCSV(e.note) : '';
        const catSafe = escapeCSV(catName);
        
        rows.push([dateStr, timeStr, amountStr, catSafe, noteStr].join(','));
      });

      const csvContent = rows.join('\n');
      
      const fileName = `ExpenseReport_${queryStart.getTime()}.csv`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      await FileSystem.writeAsStringAsync(fileUri, csvContent, { encoding: FileSystem.EncodingType.UTF8 });
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, { mimeType: 'text/csv', dialogTitle: 'Export Expenses' });
      } else {
        Alert.alert('Sharing Unavailable', 'File sharing is not available on this device.');
      }
    } catch (e: any) {
      Alert.alert('Export Failed', e.message || 'An error occurred during export.');
    } finally {
      setIsExporting(false);
    }
  }, [period, startDate, endDate, format, userId]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} style={styles.backBtn} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={colors.accent} />
        </Pressable>
        <Text style={styles.title}>Export Data</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionLabel}>Period</Text>
        <GlassView radius={radii.lg} style={styles.card}>
          <Pressable style={[styles.row, styles.rowDivider]} onPress={() => setPeriod('this_month')}>
            <Text style={styles.rowLabel}>This month</Text>
            {period === 'this_month' && <Ionicons name="checkmark" size={20} color={colors.accent} />}
          </Pressable>
          <Pressable style={[styles.row, styles.rowDivider]} onPress={() => setPeriod('last_month')}>
            <Text style={styles.rowLabel}>Last month</Text>
            {period === 'last_month' && <Ionicons name="checkmark" size={20} color={colors.accent} />}
          </Pressable>
          <Pressable style={styles.row} onPress={() => setPeriod('custom')}>
            <Text style={styles.rowLabel}>Custom range</Text>
            {period === 'custom' && <Ionicons name="checkmark" size={20} color={colors.accent} />}
          </Pressable>
        </GlassView>

        {period === 'custom' && (
          <View style={styles.customDateRow}>
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <Text style={styles.sectionLabel}>Start Date</Text>
              <Pressable style={styles.datePickerBtn} onPress={() => setShowPicker('start')}>
                <Text style={styles.datePickerText}>{startDate.toLocaleDateString()}</Text>
              </Pressable>
            </View>
            <View style={{ flex: 1, marginLeft: spacing.sm }}>
              <Text style={styles.sectionLabel}>End Date</Text>
              <Pressable style={styles.datePickerBtn} onPress={() => setShowPicker('end')}>
                <Text style={styles.datePickerText}>{endDate.toLocaleDateString()}</Text>
              </Pressable>
            </View>
          </View>
        )}

        {showPicker && (
          <DateTimePicker
            value={showPicker === 'start' ? startDate : endDate}
            mode="date"
            display="default"
            onChange={(event, date) => {
              const currentPicker = showPicker;
              setShowPicker(Platform.OS === 'ios' ? showPicker : null);
              if (date) {
                if (currentPicker === 'start') setStartDate(date);
                else setEndDate(date);
              }
            }}
          />
        )}

        <Text style={[styles.sectionLabel, { marginTop: spacing.xl }]}>Format</Text>
        <GlassView radius={radii.lg} style={styles.card}>
          <View style={[styles.row, styles.rowDivider]}>
            <Text style={styles.rowLabel}>CSV (Spreadsheet)</Text>
            {format === 'csv' && <Ionicons name="checkmark" size={20} color={colors.accent} />}
          </View>
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { opacity: 0.5 }]}>PDF (Coming soon)</Text>
          </View>
        </GlassView>

        <Pressable
          onPress={handleExport}
          disabled={isExporting}
          style={({ pressed }) => [
            styles.exportBtn,
            pressed && { opacity: 0.8 },
            isExporting && { opacity: 0.6 }
          ]}
        >
          {isExporting ? (
            <ActivityIndicator color="#1A1509" />
          ) : (
            <Text style={styles.exportBtnText}>Generate Export</Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    marginBottom: spacing.xl,
  },
  backBtn: {
    marginRight: spacing.lg,
  },
  title: {
    color: colors.accent,
    ...typography.display,
    fontSize: 24,
  },
  content: { paddingBottom: spacing.xxxl },
  sectionLabel: {
    color: colors.mutedText,
    ...typography.label,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.sm,
  },
  card: {
    marginHorizontal: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 52,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.glassBorder,
  },
  rowLabel: {
    color: colors.accent,
    ...typography.body,
  },
  customDateRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.xl,
    marginTop: spacing.md,
  },
  datePickerBtn: {
    backgroundColor: colors.glassFill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    borderRadius: radii.md,
    height: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  datePickerText: {
    color: colors.accent,
    ...typography.body,
  },
  exportBtn: {
    backgroundColor: colors.accent,
    borderRadius: radii.lg,
    marginHorizontal: spacing.xl,
    marginTop: spacing.xxxl,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportBtnText: {
    color: '#1A1509',
    fontSize: 16,
    fontWeight: '600',
  }
});
