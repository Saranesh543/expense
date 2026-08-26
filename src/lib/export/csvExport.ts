import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';
import { LocalExpense } from '../../types/database';

export async function generateCSVReport(expenses: LocalExpense[], catMap: Map<string, string>, queryStart: Date) {
  try {
    const rows = [];
    // Date,Time,Amount,Currency,Category,Note
    rows.push(['Date', 'Time', 'Amount', 'Currency', 'Category', 'Note'].join(','));
    
    let totalAmount = 0;

    expenses.forEach(e => {
      totalAmount += e.amount;
      
      const d = new Date(e.transaction_date);
      const dateStr = d.toLocaleDateString();
      const timeStr = d.toLocaleTimeString();
      const amountStr = (e.amount / 100).toFixed(2);
      const catName = catMap.get(e.category_id) || 'Unknown';
      
      // Escape quotes and wrap in quotes to handle commas in notes/names
      const escapeCSV = (str: string) => '"' + str.replace(/"/g, '""') + '"';
      
      const noteStr = e.note ? escapeCSV(e.note) : '';
      const catSafe = escapeCSV(catName);
      
      rows.push([dateStr, timeStr, amountStr, 'INR', catSafe, noteStr].join(','));
    });
    
    const formattedTotal = (totalAmount / 100).toFixed(2);
    rows.push(['', '', formattedTotal, 'INR', '"Total"', ''].join(','));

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
    Alert.alert('Export Failed', e.message || 'An error occurred during CSV export.');
  }
}
