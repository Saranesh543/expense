import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';
import { LocalExpense } from '../../types/database';

export async function generatePDFReport(
  expenses: LocalExpense[], 
  catMap: Map<string, string>, 
  queryStart: Date, 
  queryEnd: Date
) {
  try {
    let totalAmount = 0;
    let highestExpense = 0;
    const catTotals: Record<string, number> = {};

    expenses.forEach(e => {
      totalAmount += e.amount;
      if (e.amount > highestExpense) highestExpense = e.amount;
      const catName = catMap.get(e.category_id) || 'Unknown';
      catTotals[catName] = (catTotals[catName] || 0) + e.amount;
    });

    const formattedTotal = (totalAmount / 100).toFixed(2);
    const avgExpense = expenses.length > 0 ? (totalAmount / 100 / expenses.length).toFixed(2) : '0.00';
    const highestFormatted = (highestExpense / 100).toFixed(2);

    let html = `
      <html>
        <head>
          <style>
            body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 20px; color: #333; }
            h1 { text-align: center; color: #111; margin-bottom: 5px; }
            .subtitle { text-align: center; color: #666; margin-top: 0; margin-bottom: 30px; }
            
            .stats-container { display: flex; justify-content: space-between; margin-bottom: 30px; background: #f9f9f9; padding: 15px; border-radius: 8px; }
            .stat-box { text-align: center; }
            .stat-value { font-size: 18px; font-weight: bold; color: #111; }
            .stat-label { font-size: 12px; color: #666; text-transform: uppercase; }

            h2 { font-size: 18px; border-bottom: 1px solid #ddd; padding-bottom: 5px; margin-top: 20px; }
            
            table { width: 100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 30px; }
            th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
            th { background-color: #f4f4f4; font-weight: bold; }
            .total-row { font-weight: bold; background-color: #eee; }
            .text-right { text-align: right; }
          </style>
        </head>
        <body>
          <h1>Expense Tracker</h1>
          <p class="subtitle">Report Period: ${queryStart.toLocaleDateString()} - ${queryEnd.toLocaleDateString()}<br/>Currency: INR</p>
          
          <div class="stats-container">
            <div class="stat-box">
              <div class="stat-value">${formattedTotal}</div>
              <div class="stat-label">Total Spending</div>
            </div>
            <div class="stat-box">
              <div class="stat-value">${expenses.length}</div>
              <div class="stat-label">Transactions</div>
            </div>
            <div class="stat-box">
              <div class="stat-value">${avgExpense}</div>
              <div class="stat-label">Average</div>
            </div>
            <div class="stat-box">
              <div class="stat-value">${highestFormatted}</div>
              <div class="stat-label">Highest</div>
            </div>
          </div>

          <h2>Category Breakdown</h2>
          <table>
            <tr>
              <th>Category</th>
              <th class="text-right">Amount</th>
              <th class="text-right">%</th>
            </tr>
    `;

    Object.entries(catTotals).sort((a, b) => b[1] - a[1]).forEach(([name, amt]) => {
      const percentage = totalAmount > 0 ? ((amt / totalAmount) * 100).toFixed(1) : '0.0';
      html += `<tr><td>${name}</td><td class="text-right">${(amt / 100).toFixed(2)}</td><td class="text-right">${percentage}%</td></tr>`;
    });

    html += `
          </table>

          <h2>Transactions</h2>
          <table>
            <tr>
              <th>Date</th>
              <th>Time</th>
              <th>Category</th>
              <th>Note</th>
              <th class="text-right">Amount</th>
            </tr>
    `;

    expenses.forEach(e => {
      const d = new Date(e.transaction_date);
      const amt = (e.amount / 100).toFixed(2);
      const cat = catMap.get(e.category_id) || 'Unknown';
      const note = e.note || '';
      html += `<tr><td>${d.toLocaleDateString()}</td><td>${d.toLocaleTimeString()}</td><td>${cat}</td><td>${note}</td><td class="text-right">${amt}</td></tr>`;
    });

    html += `
            <tr class="total-row">
              <td colspan="4" class="text-right">Total:</td>
              <td class="text-right">${formattedTotal}</td>
            </tr>
          </table>
          <p style="text-align: center; color: #888; font-size: 10px;">Generated on ${new Date().toLocaleString()}</p>
        </body>
      </html>
    `;

    const { uri } = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf', dialogTitle: 'Export PDF' });
    } else {
      Alert.alert('Sharing Unavailable', 'File sharing is not available on this device.');
    }
  } catch (e: any) {
    Alert.alert('Export Failed', e.message || 'An error occurred during PDF export.');
  }
}
