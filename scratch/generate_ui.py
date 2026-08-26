import os

base_dir = r"c:\Users\saran\OneDrive\Desktop\expense\src\components\ui"
if not os.path.exists(base_dir):
    os.makedirs(base_dir)

files = {}

files["AmbientBackground.tsx"] = """import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';

export function AmbientBackground() {
  const { colors } = useTheme();
  return <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} pointerEvents="none" />;
}
"""

files["BudgetProgress.tsx"] = """import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, radii } from '../../theme/theme';
import { formatPaiseToRupees } from '../../lib/utils/money';

export function BudgetProgress({ budget, spent }: { budget: number; spent: number }) {
  const { colors } = useTheme();
  const percentage = Math.min(100, Math.max(0, (spent / budget) * 100));
  
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.label, { color: colors.secondaryText }]}>Monthly Budget</Text>
        <Text style={[styles.amount, { color: colors.primaryText }]}>{formatPaiseToRupees(spent)} / {formatPaiseToRupees(budget)}</Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.surfaceSecondary }]}>
        <View style={[styles.fill, { width: `${percentage}%`, backgroundColor: percentage >= 90 ? colors.danger : colors.success }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: spacing.xl, paddingVertical: spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  label: { fontSize: 14 },
  amount: { fontSize: 14, fontWeight: '600' },
  track: { height: 8, borderRadius: radii.full, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radii.full },
});
"""

files["Calendar.tsx"] = """import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';

export function Calendar() {
  return <View><Text>Calendar</Text></View>;
}
"""

files["CategoryChip.tsx"] = """import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, radii } from '../../theme/theme';

export function CategoryChip({ id, name, icon, selected, onPress }: { id: string; name: string; icon?: string; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: selected ? colors.accent : colors.surface },
        !selected && { borderColor: colors.border, borderWidth: 1 }
      ]}
    >
      {icon && <Text style={styles.icon}>{icon}</Text>}
      <Text style={[styles.name, { color: selected ? '#000' : colors.primaryText }]}>{name}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radii.full, marginRight: spacing.sm },
  icon: { marginRight: spacing.xs, fontSize: 16 },
  name: { fontSize: 14, fontWeight: '500' },
});
"""

files["CategoryDetailsSheet.tsx"] = """import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';

export function CategoryDetailsSheet() {
  return <View><Text>CategoryDetailsSheet</Text></View>;
}
"""

files["CategoryDonut.tsx"] = """import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/theme';
import { formatPaiseToRupees } from '../../lib/utils/money';

export type CategorySlice = {
  category_id: string;
  categoryName: string;
  categoryIcon?: string;
  total: number;
  color: string;
};

export function CategoryDonut({ data, size = 150, strokeWidth = 20, onCategoryPress }: { data: CategorySlice[]; size?: number; strokeWidth?: number; onCategoryPress?: (id: string) => void }) {
  const { colors } = useTheme();
  
  return (
    <View style={styles.container}>
      <View style={styles.list}>
        {data.map((item) => (
          <Pressable key={item.category_id} onPress={() => onCategoryPress?.(item.category_id)} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: item.color }]} />
            <Text style={[styles.name, { color: colors.primaryText }]} numberOfLines={1}>{item.categoryIcon} {item.categoryName}</Text>
            <Text style={[styles.amount, { color: colors.primaryText }]}>{formatPaiseToRupees(item.total)}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md },
  list: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6, marginRight: spacing.sm },
  name: { flex: 1, fontSize: 14 },
  amount: { fontSize: 14, fontWeight: '600' },
});
"""

files["DonutChart.tsx"] = """import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';

export function DonutChart() {
  return <View><Text>DonutChart</Text></View>;
}
"""

files["EmptyState.tsx"] = """import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, radii } from '../../theme/theme';

export function EmptyState({ ctaLabel, onCta }: { ctaLabel?: string; onCta?: () => void }) {
  const { colors } = useTheme();
  
  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.primaryText }]}>Nothing to see here</Text>
      <Text style={[styles.desc, { color: colors.secondaryText }]}>No data available for the selected period.</Text>
      {ctaLabel && onCta && (
        <Pressable onPress={onCta} style={[styles.btn, { backgroundColor: colors.accent }]}>
          <Text style={styles.btnText}>{ctaLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.xxxl, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '600', marginBottom: spacing.xs },
  desc: { fontSize: 14, textAlign: 'center', marginBottom: spacing.lg },
  btn: { paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radii.full },
  btnText: { color: '#000', fontWeight: '600', fontSize: 16 },
});
"""

files["ExpenseDetailsSheet.tsx"] = """import React from 'react';
import { View, Modal, StyleSheet, Pressable } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, radii } from '../../theme/theme';

export function ExpenseDetailsSheet({ visible, expenseId, onClose, onSaved, onDeleted }: { visible: boolean; expenseId: string; onClose: () => void; onSaved: () => void; onDeleted: () => void }) {
  const { colors } = useTheme();
  
  if (!visible) return null;
  
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <Text style={[styles.title, { color: colors.primaryText }]}>Expense Details</Text>
          <Text style={{ color: colors.secondaryText }}>ID: {expenseId}</Text>
          <Pressable style={[styles.btn, { backgroundColor: colors.accent }]} onPress={onClose}>
            <Text style={{ color: '#000', textAlign: 'center' }}>Close</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { padding: spacing.xxl, borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: spacing.md },
  btn: { marginTop: spacing.xl, padding: spacing.md, borderRadius: radii.md },
});
"""

files["ExpenseRow.tsx"] = """import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/theme';

export type ExpenseRowData = {
  id: string;
  categoryName: string;
  categoryIcon?: string;
  note?: string;
  timeLabel: string;
  amountLabel: string;
};

export function ExpenseRow({ item, showDivider, index, onPress }: { item: ExpenseRowData; showDivider?: boolean; index?: number; onPress?: (id: string) => void }) {
  const { colors } = useTheme();
  
  return (
    <Pressable onPress={() => onPress?.(item.id)} style={[styles.container, showDivider && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
      <View style={[styles.iconContainer, { backgroundColor: colors.surfaceSecondary }]}>
        <Text style={styles.icon}>{item.categoryIcon || '💸'}</Text>
      </View>
      <View style={styles.details}>
        <Text style={[styles.category, { color: colors.primaryText }]}>{item.categoryName}</Text>
        <Text style={[styles.note, { color: colors.secondaryText }]} numberOfLines={1}>{item.note || item.timeLabel}</Text>
      </View>
      <Text style={[styles.amount, { color: colors.primaryText }]}>{item.amountLabel}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md },
  iconContainer: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  icon: { fontSize: 20 },
  details: { flex: 1 },
  category: { fontSize: 16, fontWeight: '500', marginBottom: 2 },
  note: { fontSize: 13 },
  amount: { fontSize: 16, fontWeight: '600' },
});
"""

files["FAB.tsx"] = """import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/theme';

export function FAB({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  
  return (
    <Pressable style={[styles.fab, { backgroundColor: colors.accent }]} onPress={onPress}>
      <Ionicons name="add" size={32} color="#000" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
});
"""

files["FilterSheet.tsx"] = """import React from 'react';
import { View, Modal, StyleSheet, Pressable } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, radii } from '../../theme/theme';

export type FilterOptions = {
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  categoryId?: string;
  startDate?: Date;
  endDate?: Date;
};

export function FilterSheet({ visible, onClose, onApply, currentFilters, categories }: any) {
  const { colors } = useTheme();
  
  if (!visible) return null;
  
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <Text style={[styles.title, { color: colors.primaryText }]}>Filters</Text>
          <Pressable style={[styles.btn, { backgroundColor: colors.accent }]} onPress={onClose}>
            <Text style={{ color: '#000', textAlign: 'center' }}>Close</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { padding: spacing.xxl, borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: spacing.md },
  btn: { marginTop: spacing.xl, padding: spacing.md, borderRadius: radii.md },
});
"""

files["GlassView.tsx"] = """import React from 'react';
import { View, ViewProps, StyleSheet } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';

interface GlassViewProps extends ViewProps {
  radius?: number;
  intensity?: number;
}

export function GlassView({ radius = 16, intensity = 10, style, ...props }: GlassViewProps) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          borderRadius: radius,
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
        },
        style,
      ]}
      {...props}
    />
  );
}
"""

files["HomeHeader.tsx"] = """import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/theme';

export function HomeHeader({ greeting, userName }: { greeting: string; userName: string }) {
  const { colors } = useTheme();
  const router = useRouter();
  
  return (
    <View style={styles.container}>
      <View>
        <Text style={[styles.greeting, { color: colors.secondaryText }]}>{greeting}</Text>
        <Text style={[styles.name, { color: colors.primaryText }]}>{userName}</Text>
      </View>
      <Pressable onPress={() => router.push('/(tabs)/settings')} style={[styles.avatar, { backgroundColor: colors.surfaceSecondary }]}>
        <Ionicons name="person" size={24} color={colors.primaryText} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: spacing.lg },
  greeting: { fontSize: 14, marginBottom: 2 },
  name: { fontSize: 24, fontWeight: 'bold' },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
"""

files["LineChart.tsx"] = """import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';

export function LineChart() {
  return <View><Text>LineChart</Text></View>;
}
"""

files["MetricCard.tsx"] = """import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';

export function MetricCard() {
  return <View><Text>MetricCard</Text></View>;
}
"""

files["MonthlyHero.tsx"] = """import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, radii } from '../../theme/theme';

export function MonthlyHero({ amountLabel, comparisonLabel, comparisonDirection, budgetTotal, spentTotal, onEditBudget }: any) {
  const { colors } = useTheme();
  
  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.secondaryText }]}>Total spent this month</Text>
      <Text style={[styles.amount, { color: colors.primaryText }]}>{amountLabel}</Text>
      <Text style={[styles.comparison, { color: comparisonDirection === 'up' ? colors.danger : colors.success }]}>{comparisonLabel}</Text>
      {onEditBudget && (
        <Pressable onPress={onEditBudget} style={styles.btn}>
          <Text style={[styles.btnText, { color: colors.accent }]}>Set Budget</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: spacing.xl, paddingHorizontal: spacing.xl },
  label: { fontSize: 14, marginBottom: spacing.sm },
  amount: { fontSize: 40, fontWeight: 'bold', marginBottom: spacing.xs },
  comparison: { fontSize: 14, fontWeight: '500' },
  btn: { marginTop: spacing.md },
  btnText: { fontSize: 14, fontWeight: '600' },
});
"""

files["QuickAddButton.tsx"] = """import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';

export function QuickAddButton() {
  return <View><Text>QuickAddButton</Text></View>;
}
"""

files["QuickAddSheet.tsx"] = """import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';

export function QuickAddSheet() {
  return <View><Text>QuickAddSheet</Text></View>;
}
"""

files["SetBudgetSheet.tsx"] = """import React from 'react';
import { View, Modal, StyleSheet, Pressable } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, radii } from '../../theme/theme';

export function SetBudgetSheet({ visible, onClose, onSaved, currentBudget }: any) {
  const { colors } = useTheme();
  
  if (!visible) return null;
  
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <Text style={[styles.title, { color: colors.primaryText }]}>Set Budget</Text>
          <Text style={{ color: colors.secondaryText }}>Current Budget: {currentBudget}</Text>
          <Pressable style={[styles.btn, { backgroundColor: colors.accent }]} onPress={onClose}>
            <Text style={{ color: '#000', textAlign: 'center' }}>Close</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { padding: spacing.xxl, borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: spacing.md },
  btn: { marginTop: spacing.xl, padding: spacing.md, borderRadius: radii.md },
});
"""

files["SmoothLineGraph.tsx"] = """import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';

export function SmoothLineGraph() {
  return <View><Text>SmoothLineGraph</Text></View>;
}
"""

files["SpendingGraph.tsx"] = """import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';

export function SpendingGraph() {
  return <View><Text>SpendingGraph</Text></View>;
}
"""

files["SpendingInsightCard.tsx"] = """import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';

export function SpendingInsightCard() {
  return <View><Text>SpendingInsightCard</Text></View>;
}
"""

files["SpendingTrendCard.tsx"] = """import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';

export function SpendingTrendCard() {
  return <View><Text>SpendingTrendCard</Text></View>;
}
"""

files["syncindicator.tsx"] = """import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';

export function SyncIndicator() {
  return <View><Text>SyncIndicator</Text></View>;
}
"""

files["Text.tsx"] = """import React from 'react';
import { Text as RNText, TextProps, StyleSheet } from 'react-native';
import { typography } from '../../theme/theme';
import { useTheme } from '../../contexts/ThemeContext';

interface AppTextProps extends TextProps {
  variant?: keyof typeof typography;
  size?: number;
  weight?: 'normal' | 'bold' | '500' | '600' | '700';
}

export function Text({ style, variant = 'body', size, weight, ...props }: AppTextProps) {
  const { colors } = useTheme();
  
  return (
    <RNText
      style={[
        { color: colors.primaryText },
        typography[variant],
        size ? { fontSize: size } : undefined,
        weight ? { fontWeight: weight } : undefined,
        style,
      ]}
      {...props}
    />
  );
}
"""

files["TodaySpendingCard.tsx"] = """import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, radii } from '../../theme/theme';

export function TodaySpendingCard({ amountLabel, expenses }: any) {
  const { colors } = useTheme();
  
  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <Text style={[styles.label, { color: colors.secondaryText }]}>Today's Spending</Text>
      <Text style={[styles.amount, { color: colors.primaryText }]}>{amountLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginHorizontal: spacing.xl, padding: spacing.xl, borderRadius: radii.lg, marginTop: spacing.md },
  label: { fontSize: 14, marginBottom: spacing.xs },
  amount: { fontSize: 24, fontWeight: 'bold' },
});
"""

for basename, content in files.items():
    filepath = os.path.join(base_dir, basename)
    print(f"Writing {filepath}")
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
