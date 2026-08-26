import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Animated,
  ScrollView,
  Pressable,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing, typography, radii, motion } from '../../theme/theme';
import { GlassView } from './GlassView';
import { LocalCategory } from '../../types/database';
import DateTimePicker from '@react-native-community/datetimepicker';

export interface FilterOptions {
  categoryId?: string;
  sortBy: 'date' | 'amount';
  sortOrder: 'asc' | 'desc';
  startDate?: Date;
  endDate?: Date;
}

interface FilterSheetProps {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: FilterOptions) => void;
  currentFilters: FilterOptions;
  categories: LocalCategory[];
}

export const FilterSheet: React.FC<FilterSheetProps> = ({ visible, onClose, onApply, currentFilters, categories }) => {
  const { colors } = useTheme();
  const styles = React.useMemo(() => getStyles(colors), [colors]);

  const translateY = useRef(new Animated.Value(600)).current;

  const [localFilters, setLocalFilters] = useState<FilterOptions>(currentFilters);
  const [showDatePicker, setShowDatePicker] = useState<'start' | 'end' | null>(null);

  useEffect(() => {
    if (visible) {
      setLocalFilters(currentFilters);
      Animated.timing(translateY, {
        toValue: 0,
        duration: motion.base,
        useNativeDriver: false,
      }).start();
    } else {
      translateY.setValue(600);
    }
  }, [visible, currentFilters]);

  const handleClose = () => {
    Animated.timing(translateY, {
      toValue: 600,
      duration: motion.base,
      useNativeDriver: false,
    }).start(() => {
      onClose();
    });
  };

  const handleApply = () => {
    onApply(localFilters);
    handleClose();
  };

  const toggleSort = (by: 'date' | 'amount') => {
    if (localFilters.sortBy === by) {
      setLocalFilters({ ...localFilters, sortOrder: localFilters.sortOrder === 'asc' ? 'desc' : 'asc' });
    } else {
      setLocalFilters({ ...localFilters, sortBy: by, sortOrder: 'desc' });
    }
  };

  const clearFilters = () => {
    setLocalFilters({
      sortBy: 'date',
      sortOrder: 'desc',
    });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <Pressable style={styles.scrim} onPress={handleClose} />
      <View style={styles.sheetWrap} pointerEvents="box-none">
        <Animated.View style={[{ transform: [{ translateY }] }, styles.animatedSheetWrap]}>
          <GlassView variant="strong" radius={radii.xl} intensity={100} style={styles.sheet}>
            <View style={styles.handle} />
            <View style={styles.headerRow}>
              <Text style={styles.headerTitle}>Filter & Sort</Text>
              <Pressable onPress={clearFilters} hitSlop={10}>
                <Text style={styles.clearText}>Clear</Text>
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
              
              <Text style={styles.sectionLabel}>Sort By</Text>
              <View style={styles.sortRow}>
                <Pressable 
                  style={[styles.sortBtn, localFilters.sortBy === 'date' && styles.sortBtnActive]}
                  onPress={() => toggleSort('date')}
                >
                  <Text style={[styles.sortBtnText, localFilters.sortBy === 'date' && styles.sortBtnTextActive]}>
                    Date {localFilters.sortBy === 'date' ? (localFilters.sortOrder === 'desc' ? '↓' : '↑') : ''}
                  </Text>
                </Pressable>
                <Pressable 
                  style={[styles.sortBtn, localFilters.sortBy === 'amount' && styles.sortBtnActive]}
                  onPress={() => toggleSort('amount')}
                >
                  <Text style={[styles.sortBtnText, localFilters.sortBy === 'amount' && styles.sortBtnTextActive]}>
                    Amount {localFilters.sortBy === 'amount' ? (localFilters.sortOrder === 'desc' ? '↓' : '↑') : ''}
                  </Text>
                </Pressable>
              </View>

              <Text style={styles.sectionLabel}>Date Range</Text>
              <View style={styles.dateRow}>
                <Pressable style={styles.dateBtn} onPress={() => setShowDatePicker('start')}>
                  <Text style={styles.dateBtnText}>
                    {localFilters.startDate ? localFilters.startDate.toLocaleDateString() : 'Start Date'}
                  </Text>
                </Pressable>
                <Text style={{color: colors.mutedText, marginHorizontal: spacing.sm}}>to</Text>
                <Pressable style={styles.dateBtn} onPress={() => setShowDatePicker('end')}>
                  <Text style={styles.dateBtnText}>
                    {localFilters.endDate ? localFilters.endDate.toLocaleDateString() : 'End Date'}
                  </Text>
                </Pressable>
              </View>

              {showDatePicker && (
                <DateTimePicker
                  value={
                    showDatePicker === 'start' 
                      ? (localFilters.startDate || new Date()) 
                      : (localFilters.endDate || new Date())
                  }
                  mode="date"
                  display="default"
                  maximumDate={new Date()}
                  onChange={(event, selectedDate) => {
                    const currentPicker = showDatePicker;
                    setShowDatePicker(Platform.OS === 'ios' ? currentPicker : null);
                    if (event.type === 'set' && selectedDate) {
                      if (currentPicker === 'start') {
                        setLocalFilters({ ...localFilters, startDate: selectedDate });
                      } else {
                        setLocalFilters({ ...localFilters, endDate: selectedDate });
                      }
                    }
                  }}
                />
              )}

              <Text style={styles.sectionLabel}>Category</Text>
              <View style={styles.categoryGrid}>
                {categories.map(c => (
                  <Pressable
                    key={c.id}
                    style={[
                      styles.categoryChip,
                      localFilters.categoryId === c.id && styles.categoryChipActive
                    ]}
                    onPress={() => setLocalFilters({
                      ...localFilters,
                      categoryId: localFilters.categoryId === c.id ? undefined : c.id
                    })}
                  >
                    <Text style={[
                      styles.categoryChipText,
                      localFilters.categoryId === c.id && styles.categoryChipTextActive
                    ]}>
                      {c.icon ? `${c.icon} ` : ''}{c.name}
                    </Text>
                  </Pressable>
                ))}
              </View>

            </ScrollView>

            <Pressable style={styles.applyBtn} onPress={handleApply}>
              <Text style={styles.applyBtnText}>Apply Filters</Text>
            </Pressable>
          </GlassView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const getStyles = (colors: any) => StyleSheet.create({
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheetWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  animatedSheetWrap: {
    flexShrink: 1,
  },
  sheet: {
    backgroundColor: colors.surface || '#121212',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.glassBorder,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
  },
  headerTitle: {
    color: colors.accent,
    fontSize: 18,
    fontWeight: '600',
  },
  clearText: {
    color: colors.accent,
    ...typography.label,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  sectionLabel: {
    color: colors.mutedText,
    ...typography.label,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  sortRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  sortBtn: {
    flex: 1,
    paddingVertical: spacing.md,
    backgroundColor: colors.glassFill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    borderRadius: radii.md,
    alignItems: 'center',
  },
  sortBtnActive: {
    backgroundColor: 'rgba(245, 197, 66, 0.1)',
    borderColor: colors.accent,
  },
  sortBtnText: {
    color: colors.accent,
    ...typography.body,
  },
  sortBtnTextActive: {
    color: colors.accent,
    fontWeight: '600',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  dateBtn: {
    flex: 1,
    paddingVertical: spacing.md,
    backgroundColor: colors.glassFill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    borderRadius: radii.md,
    alignItems: 'center',
  },
  dateBtnText: {
    color: colors.accent,
    ...typography.body,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.glassFill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    borderRadius: radii.pill,
  },
  categoryChipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  categoryChipText: {
    color: colors.accent,
    ...typography.body,
  },
  categoryChipTextActive: {
    color: '#1A1509',
    fontWeight: '600',
  },
  applyBtn: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.lg,
    borderRadius: radii.lg,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  applyBtnText: {
    color: '#1A1509',
    ...typography.label,
    fontWeight: '600',
    fontSize: 16,
  },
});
