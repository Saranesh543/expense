import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { Text } from './Text';
import { spacing, radii } from '../../theme';

interface CalendarProps {
  currentDate: Date;
  onDateChange: (date: Date) => void;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  dailyTotals: Record<string, number>; // YYYY-MM-DD -> amount in paise
  maxDailyTotal: number;
}

export function Calendar({
  currentDate,
  onDateChange,
  selectedDate,
  onSelectDate,
  dailyTotals,
  maxDailyTotal,
}: CalendarProps) {
  const { colors, isDark } = useTheme();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const handlePrevMonth = () => {
    onDateChange(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    onDateChange(new Date(year, month + 1, 1));
  };

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  const toYMD = (d: Date) => {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const selectedYMD = toYMD(selectedDate);
  const todayYMD = toYMD(new Date());

  const getHeatmapStyle = (dateStr: string) => {
    const total = dailyTotals[dateStr] || 0;
    if (total === 0) return {};

    let ratio = maxDailyTotal > 0 ? total / maxDailyTotal : 0.2;
    if (ratio > 0.6) {
      return { backgroundColor: colors.accent, borderColor: colors.accent };
    }
    if (ratio > 0.25) {
      return { backgroundColor: colors.accentSoft, borderColor: colors.accent };
    }
    return { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' };
  };

  const renderDays = () => {
    const cells = [];
    // empty cells for previous month
    for (let i = 0; i < firstDay; i++) {
      cells.push(<View key={`empty-${i}`} style={styles.dayCell} />);
    }

    // day cells
    for (let d = 1; d <= daysInMonth; d++) {
      const thisDate = new Date(year, month, d);
      const dateStr = toYMD(thisDate);
      const isSelected = dateStr === selectedYMD;
      const isToday = dateStr === todayYMD;
      const heatStyle = getHeatmapStyle(dateStr);
      const hasSpending = (dailyTotals[dateStr] || 0) > 0;

      cells.push(
        <TouchableOpacity
          key={dateStr}
          style={[
            styles.dayCell,
            styles.activeDayCell,
            heatStyle,
            isSelected && {
              borderWidth: 2,
              borderColor: colors.accent,
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.08)',
            },
          ]}
          onPress={() => onSelectDate(thisDate)}
          activeOpacity={0.7}
        >
          <Text
            variant="caption"
            weight={isSelected || isToday ? '700' : '500'}
            color={
              isSelected
                ? colors.accent
                : isToday
                ? colors.primaryText
                : hasSpending
                ? colors.primaryText
                : colors.secondaryText
            }
          >
            {d}
          </Text>
          {hasSpending && (
            <View
              style={[
                styles.dot,
                {
                  backgroundColor: isSelected ? colors.accent : colors.accent,
                },
              ]}
            />
          )}
        </TouchableOpacity>
      );
    }

    return cells;
  };

  return (
    <View style={styles.container}>
      {/* Header Month / Year & navigation */}
      <View style={styles.header}>
        <Text variant="title" weight="700" color={colors.primaryText}>
          {monthNames[month]} {year}
        </Text>
        <View style={styles.navRow}>
          <TouchableOpacity
            onPress={handlePrevMonth}
            style={[styles.navBtn, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary }]}
            hitSlop={8}
          >
            <Ionicons name="chevron-back" size={18} color={colors.primaryText} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleNextMonth}
            style={[styles.navBtn, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.surfaceSecondary }]}
            hitSlop={8}
          >
            <Ionicons name="chevron-forward" size={18} color={colors.primaryText} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Weekday headers */}
      <View style={styles.weekRow}>
        {dayNames.map((name, i) => (
          <View key={i} style={styles.weekCell}>
            <Text variant="caption" color={colors.mutedText} weight="600">
              {name}
            </Text>
          </View>
        ))}
      </View>

      {/* Calendar Grid */}
      <View style={styles.grid}>{renderDays()}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  navRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  navBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  weekCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  activeDayCell: {
    borderRadius: radii.md,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 2,
  },
});
