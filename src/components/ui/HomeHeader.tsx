import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../theme/theme';

type Props = {
  greeting: string;
  userName: string;
  hasSyncError?: boolean;
};

export function HomeHeader({ greeting, userName, hasSyncError = false }: Props) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: false,
    }).start();
  }, [anim]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [10, 0],
  });

  const now = new Date();
  const dateString = now.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }); // e.g., "Friday, 15 August 2025"

  return (
    <Animated.View style={[styles.header, { opacity: anim, transform: [{ translateY }] }]}>
      <View>
        <Text style={styles.greeting}>{greeting},</Text>
        <Text style={styles.userName}>{userName} 👋</Text>
        <View style={styles.dateRow}>
          <Ionicons name="calendar-outline" size={12} color={colors.mutedText} />
          <Text style={styles.dateText}>{dateString}</Text>
        </View>
      </View>
      
      <View style={styles.notificationWrapper}>
        <View style={styles.iconButton}>
          <Ionicons name="notifications-outline" size={22} color={colors.accent} />
          <View style={styles.badge}>
            <Text style={styles.badgeText}>2</Text>
          </View>
        </View>
        {hasSyncError && <View style={styles.syncErrorDot} />}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    marginBottom: spacing.md,
    zIndex: 10,
  },
  greeting: {
    color: colors.mutedText,
    ...typography.body,
    fontSize: 14,
  },
  userName: {
    color: colors.accent,
    ...typography.title,
    fontSize: 28,
    fontWeight: '700',
    marginTop: 2,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    opacity: 0.8,
  },
  dateText: {
    color: colors.mutedText,
    ...typography.caption,
    marginLeft: 4,
  },
  notificationWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glassFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: colors.accent,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: colors.background,
  },
  badgeText: {
    color: '#1A1509',
    fontSize: 10,
    fontWeight: '700',
  },
  syncErrorDot: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.danger,
    borderWidth: 2,
    borderColor: colors.background,
  }
});
