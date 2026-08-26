/**
 * Dummy placeholder — this tab is never actually navigated to.
 * The centre slot in the tab bar is reserved for the FAB on the Home screen.
 * The tab press event is intercepted in _layout.tsx to prevent navigation.
 */
import React from 'react';
import { View } from 'react-native';
import { colors } from '../../src/theme/theme';

export default function DummyQuickAdd() {
  return <View style={{ flex: 1, backgroundColor: colors.background }} />;
}
