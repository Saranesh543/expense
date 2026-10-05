import { Expense, Category } from '../types';

export interface DriveSpreadsheetFile {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SheetMetadata {
  spreadsheetId: string;
  title: string;
  sheets: Array<{
    sheetId: number;
    title: string;
    rowCount?: number;
    columnCount?: number;
  }>;
}

export interface SheetImportResult {
  importedExpenses: Expense[];
  skippedCount: number;
  totalParsed: number;
}

/**
 * Extracts a Google Spreadsheet ID from a full Google Sheets URL or raw ID string.
 */
export function extractSpreadsheetId(input: string): string {
  if (!input) return '';
  const trimmed = input.trim();
  // Matching https://docs.google.com/spreadsheets/d/{ID}/...
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch && urlMatch[1]) {
    return urlMatch[1];
  }
  return trimmed;
}

/**
 * Fetches recent Google Sheets from user's Google Drive.
 */
export async function listUserSpreadsheets(accessToken: string): Promise<DriveSpreadsheetFile[]> {
  const query = encodeURIComponent("mimeType='application/vnd.google-apps.spreadsheet' and trashed=false");
  const fields = encodeURIComponent("files(id,name,modifiedTime,webViewLink)");
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&orderBy=modifiedTime%20desc&pageSize=20`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to list Google Sheets from Drive: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return (data.files || []).map((file: any) => ({
    id: file.id,
    name: file.name,
    modifiedTime: file.modifiedTime,
    webViewLink: file.webViewLink,
  }));
}

/**
 * Fetches metadata for a spreadsheet, including available sheet tab names.
 * Never assumes "Sheet1" as per skill best practices.
 */
export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SheetMetadata> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${cleanId}?fields=spreadsheetId,properties.title,sheets.properties(sheetId,title,gridProperties)`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Could not read Google Sheet metadata: ${err}`);
  }

  const data = await response.json();
  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || 'Untitled Spreadsheet',
    sheets: (data.sheets || []).map((s: any) => ({
      sheetId: s.properties?.sheetId,
      title: s.properties?.title,
      rowCount: s.properties?.gridProperties?.rowCount,
      columnCount: s.properties?.gridProperties?.columnCount,
    })),
  };
}

/**
 * Creates a brand new Google Spreadsheet configured specifically for Expense Tracking.
 */
export async function createExpenseSpreadsheet(
  accessToken: string,
  title: string = `Expense Tracker - Personal Finances (${new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })})`
): Promise<{ spreadsheetId: string; spreadsheetUrl: string; sheetName: string; title: string }> {
  const sheetName = 'Expenses';
  
  const payload = {
    properties: {
      title,
    },
    sheets: [
      {
        properties: {
          title: sheetName,
          gridProperties: {
            frozenRowCount: 1,
            rowCount: 100,
            columnCount: 9,
          },
        },
      },
    ],
  };

  const response = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Failed to create Google Spreadsheet: ${err}`);
  }

  const data = await response.json();
  const spreadsheetId = data.spreadsheetId;
  const sheetId = data.sheets?.[0]?.properties?.sheetId || 0;

  // Insert standard header row and visual styles
  const headers = [
    'Date',
    'Merchant',
    'Category',
    'Amount',
    'Currency',
    'Payment Method',
    'Note',
    'ID',
    'Logged At',
  ];

  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName)}!A1:I1?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      range: `${sheetName}!A1:I1`,
      majorDimension: 'ROWS',
      values: [headers],
    }),
  });

  // Apply styling via batchUpdate: Bold header, dark slate header background, white text
  try {
    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            repeatCell: {
              range: {
                sheetId: sheetId,
                startRowIndex: 0,
                endRowIndex: 1,
                startColumnIndex: 0,
                endColumnIndex: 9,
              },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.12, green: 0.14, blue: 0.18 },
                  textFormat: {
                    bold: true,
                    foregroundColor: { red: 1.0, green: 1.0, blue: 1.0 },
                    fontSize: 10,
                  },
                  horizontalAlignment: 'LEFT',
                },
              },
              fields: 'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment)',
            },
          },
          {
            autoResizeDimensions: {
              dimensions: {
                sheetId: sheetId,
                dimension: 'COLUMNS',
                startIndex: 0,
                endIndex: 9,
              },
            },
          },
        ],
      }),
    });
  } catch (styleErr) {
    console.warn('Styling spreadsheet headers was non-fatal:', styleErr);
  }

  return {
    spreadsheetId,
    spreadsheetUrl: data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    sheetName,
    title,
  };
}

/**
 * Pushes/Syncs all expenses to the specified Google Spreadsheet tab.
 */
export async function syncExpensesToSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  expenses: Expense[],
  categories: Category[],
  currencySymbol: string = '₹'
): Promise<{ updatedRows: number; spreadsheetUrl: string }> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  const categoryMap = new Map(categories.map(c => [c.id, c.name]));

  // Sort expenses with newest first
  const sortedExpenses = [...expenses].sort(
    (a, b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime()
  );

  const headerRow = [
    'Date',
    'Merchant',
    'Category',
    `Amount (${currencySymbol})`,
    'Currency',
    'Payment Method',
    'Note',
    'ID',
    'Logged At',
  ];

  const dataRows = sortedExpenses.map(e => [
    new Date(e.transactionDate).toLocaleDateString('en-CA'), // YYYY-MM-DD
    e.merchant || 'Expense',
    categoryMap.get(e.categoryId) || 'Other',
    (e.amount / 100).toFixed(2),
    e.currency || 'INR',
    e.paymentMethod || 'UPI',
    e.note || '',
    e.id,
    new Date(e.createdAt || e.transactionDate).toISOString(),
  ]);

  const allRows = [headerRow, ...dataRows];

  // 1. Clear existing range to avoid stale trailing records
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${cleanId}/values/${encodeURIComponent(sheetName)}!A:I:clear`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  // 2. Put updated rows
  const range = `${sheetName}!A1:I${allRows.length}`;
  const putResponse = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${cleanId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range,
        majorDimension: 'ROWS',
        values: allRows,
      }),
    }
  );

  if (!putResponse.ok) {
    const err = await putResponse.text();
    throw new Error(`Failed to write expense rows to Google Sheet: ${err}`);
  }

  return {
    updatedRows: dataRows.length,
    spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${cleanId}/edit`,
  };
}

/**
 * Appends a single newly logged expense into the connected Google Sheet.
 */
export async function appendExpenseToSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  expense: Expense,
  categoryName: string,
  currencySymbol: string = '₹'
): Promise<boolean> {
  try {
    const cleanId = extractSpreadsheetId(spreadsheetId);
    const row = [
      new Date(expense.transactionDate).toLocaleDateString('en-CA'),
      expense.merchant || 'Expense',
      categoryName || 'Other',
      (expense.amount / 100).toFixed(2),
      expense.currency || 'INR',
      expense.paymentMethod || 'UPI',
      expense.note || '',
      expense.id,
      new Date(expense.createdAt || expense.transactionDate).toISOString(),
    ];

    const range = `${sheetName}!A1:I1`;
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${cleanId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          values: [row],
        }),
      }
    );

    return res.ok;
  } catch (e) {
    console.error('Error appending expense to Google Sheet:', e);
    return false;
  }
}

/**
 * Reads values from a spreadsheet and maps rows into Expense objects.
 */
export async function readExpensesFromSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  categories: Category[],
  defaultCurrency: string = 'INR'
): Promise<SheetImportResult> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  const range = `${sheetName}!A1:Z500`;

  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${cleanId}/values/${encodeURIComponent(range)}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    }
  );

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Failed to read sheet data: ${err}`);
  }

  const data = await response.json();
  const rows: any[][] = data.values || [];

  if (rows.length < 2) {
    return { importedExpenses: [], skippedCount: 0, totalParsed: 0 };
  }

  // Detect column mapping from header row
  const rawHeaders = rows[0].map((h: any) => String(h || '').trim().toLowerCase());
  
  const getColIndex = (names: string[]): number => {
    for (const name of names) {
      const idx = rawHeaders.findIndex(h => h.includes(name));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const dateIdx = getColIndex(['date', 'day', 'time']);
  const merchantIdx = getColIndex(['merchant', 'payee', 'title', 'vendor', 'name', 'item', 'description']);
  const categoryIdx = getColIndex(['category', 'type', 'group']);
  const amountIdx = getColIndex(['amount', 'cost', 'price', 'total', 'spent']);
  const currencyIdx = getColIndex(['currency']);
  const paymentIdx = getColIndex(['payment', 'method', 'mode', 'source']);
  const noteIdx = getColIndex(['note', 'notes', 'memo', 'comment']);
  const idIdx = getColIndex(['id', 'uuid']);

  const categoryLookup = new Map<string, string>();
  categories.forEach(c => {
    categoryLookup.set(c.name.toLowerCase(), c.id);
  });
  const defaultCategory = categories[0]?.id || 'cat_food';

  const importedExpenses: Expense[] = [];
  let skippedCount = 0;

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0 || row.every((c: any) => !c || String(c).trim() === '')) {
      continue;
    }

    // Parse amount
    let rawAmount = amountIdx !== -1 && row[amountIdx] !== undefined ? String(row[amountIdx]) : '';
    // Strip currency symbols, commas, spaces
    const cleanAmountStr = rawAmount.replace(/[^0-9.-]/g, '');
    const numAmount = parseFloat(cleanAmountStr);

    if (isNaN(numAmount) || numAmount <= 0) {
      skippedCount++;
      continue;
    }

    const amountInPaise = Math.round(numAmount * 100);

    // Parse date
    let rawDate = dateIdx !== -1 && row[dateIdx] ? String(row[dateIdx]).trim() : '';
    let parsedDate = new Date();
    if (rawDate) {
      const d = new Date(rawDate);
      if (!isNaN(d.getTime())) {
        parsedDate = d;
      }
    }

    // Merchant
    const merchant = (merchantIdx !== -1 && row[merchantIdx]) 
      ? String(row[merchantIdx]).trim() 
      : 'Imported Expense';

    // Category
    const rawCategory = (categoryIdx !== -1 && row[categoryIdx]) 
      ? String(row[categoryIdx]).trim().toLowerCase() 
      : '';
    const categoryId = categoryLookup.get(rawCategory) || defaultCategory;

    // Currency
    const currency = (currencyIdx !== -1 && row[currencyIdx]) 
      ? String(row[currencyIdx]).trim().toUpperCase() 
      : defaultCurrency;

    // Payment method
    let paymentMethod: Expense['paymentMethod'] = 'UPI';
    const rawMethod = paymentIdx !== -1 && row[paymentIdx] ? String(row[paymentIdx]).trim() : '';
    if (rawMethod.match(/credit/i)) paymentMethod = 'Credit Card';
    else if (rawMethod.match(/debit/i)) paymentMethod = 'Debit Card';
    else if (rawMethod.match(/cash/i)) paymentMethod = 'Cash';
    else if (rawMethod.match(/net|bank/i)) paymentMethod = 'Net Banking';
    else if (rawMethod.match(/other/i)) paymentMethod = 'Other';

    // Note
    const note = (noteIdx !== -1 && row[noteIdx]) ? String(row[noteIdx]).trim() : undefined;

    // ID
    const explicitId = idIdx !== -1 && row[idIdx] ? String(row[idIdx]).trim() : '';
    const id = explicitId || `exp_gsheet_${Date.now()}_${i}_${Math.random().toString(36).substr(2, 4)}`;

    importedExpenses.push({
      id,
      amount: amountInPaise,
      currency,
      categoryId,
      merchant,
      paymentMethod,
      note,
      transactionDate: parsedDate.toISOString(),
      createdAt: new Date().toISOString(),
    });
  }

  return {
    importedExpenses,
    skippedCount,
    totalParsed: rows.length - 1,
  };
}
