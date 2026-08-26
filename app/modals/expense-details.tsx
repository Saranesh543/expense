import React from 'react';
import { View, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ExpenseDetailsSheet } from '../../src/components/ui/ExpenseDetailsSheet';

export default function ExpenseDetailsModal() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <View style={styles.container}>
      <ExpenseDetailsSheet
        expenseId={id || null}
        onClose={handleClose}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
