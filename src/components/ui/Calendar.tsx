import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, typography, radii } from '../../theme/theme';

interface CalendarProps {
  currentDate: Date;
  onDateChange: (date: Date) => void;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  dailyTotals: Record<string, number>; // YYYY-MM-DD -> amount in paise
  maxDailyTotal: number;
}

export function Calendar({ currentDate, onDateChange, selectedDate, onSelectDate, dailyTotals, maxDailyTotal }: CalendarProps) {
  const { colors } = useTheme();
  const styles = React.useMemo(() => getStyles(colors), [colors]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const handlePrevMonth = () => {
    onDateChange(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    onDateChange(new Date(year, month + 1, 1));
  };

  // Generate days
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const dayNames = ["S", "M", "T", "W", "T", "F", "S"];

  const getHeatmapStyle = (dateStr: string) => {
    const total = dailyTotals[dateStr] || 0;
    if (total === 0) return {};

    // 4 levels of heat: low, medium, high, max
    // Wait, requirement: "No spending -> neutral, Low spending -> subtle highlight, Medium -> stronger, High -> strongest"
    let intensity = 0;
    if (maxDailyTotal > 0) {
      const ratio = total / maxDailyTotal;
      if (ratio > 0.6) intensity = 3;
      else if (ratio > 0.3) intensity = 2;
      else intensity = 1;
    } else {
      intensity = 1;
    }

    if (intensity === 1) return { backgroundColor: 'rgba(245, 197, 66, 0.2)' }; // Gold faint
    if (intensity === 2) return { backgroundColor: 'rgba(245, 197, 66, 0.5)' }; // Gold medium
    if (intensity === 3) return { backgroundColor: 'rgba(245, 197, 66, 0.85)' }; // Gold strong
    
    return {};
  };

  const toYMD = (d: Date) => {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const selectedYMD = toYMD(selectedDate);
  const todayYMD = toYMD(new Date());

  const renderDays = () => {
    const cells = [];
    // empty cells for previous month
    for (let i = 0; i < firstDay; i++) {
      cells.push(<View key={`empty-${i}`} style={styles.dayCell} />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      const dStr = toYMD(d);
      const isSelected = dStr === selectedYMD;
      const isToday = dStr === todayYMD;

      const heatStyle = getHeatmapStyle(dStr);

      cells.push(
        <Pressable 
          key={dStr} 
          style={[
            styles.dayCell, 
            heatStyle,
            isSelected && styles.dayCellSelected,
            isToday && !isSelected && styles.dayCellToday,
          ]}
          onPress={() => onSelectDate(d)}
        >
          <Text style={[
            styles.dayText,
            isSelected && styles.dayTextSelected,
            isToday && !isSelected && styles.dayTextToday,
            dailyTotals[dStr] > 0 && !isSelected && { color: colors.accent }
          ]}>
            {day}
          </Text>
        </Pressable>
      );
    }

    return cells;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={handlePrevMonth} style={styles.navBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.accent} />
        </Pressable>
        <Text style={styles.monthText}>{monthNames[month]} {year}</Text>
        <Pressable onPress={handleNextMonth} style={styles.navBtn}>
          <Ionicons name="chevron-forward" size={24} color={colors.accent} />
        </Pressable>
      </View>

      <View style={styles.weekRow}>
        {dayNames.map((n, idx) => (
          <Text key={idx} style={styles.weekDayText}>{n}</Text>
        ))}
      </View>

      <View style={styles.grid}>
        {renderDays()}
      </View>
    </View>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  container: {
    padding: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.sm,
  },
  navBtn: {
    padding: spacing.xs,
  },
  monthText: {
    color: colors.accent,
    ...typography.title,
    fontSize: 18,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  weekDayText: {
    flex: 1,
    textAlign: 'center',
    color: colors.mutedText,
    ...typography.caption,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  dayCellSelected: {
    borderColor: colors.accent,
    borderWidth: 2,
    backgroundColor: 'transparent', // Clear the heatmap to show the selection ring clearly
  },
  dayCellToday: {
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  dayText: {
    color: colors.mutedText,
    ...typography.body,
  },
  dayTextSelected: {
    color: colors.accent,
    fontWeight: '700',
  },
  dayTextToday: {
    color: colors.accent,
    fontWeight: '600',
  },
});
