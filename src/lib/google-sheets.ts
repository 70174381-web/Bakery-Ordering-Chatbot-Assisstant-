import { OrderData, PastOrder } from '../types';

const SPREADSHEET_TITLE = 'Vendel Bakes - Master Order Log';

interface ExportResult {
  spreadsheetId: string;
  spreadsheetUrl: string;
  isNew: boolean;
}

/**
  Finds an existing Google Spreadsheet titled "Vendel Bakes - Master Order Log" or creates a new one.
 */
async function getOrCreateSpreadsheet(accessToken: string): Promise<ExportResult> {
  // Search Drive API for existing file
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=name='${encodeURIComponent(
    SPREADSHEET_TITLE
  )}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`;

  const searchRes = await fetch(searchUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!searchRes.ok) {
    const errText = await searchRes.text();
    console.error('Drive search failed:', errText);
    throw new Error(`Failed to search Google Drive: ${searchRes.statusText}`);
  }

  const searchData = await searchRes.json();
  if (searchData.files && searchData.files.length > 0) {
    const fileId = searchData.files[0].id;
    return {
      spreadsheetId: fileId,
      spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${fileId}`,
      isNew: false,
    };
  }

  // Create new spreadsheet
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        title: SPREADSHEET_TITLE,
      },
      sheets: [
        {
          properties: {
            title: 'Orders',
            gridProperties: {
              frozenRowCount: 1,
            },
          },
        },
      ],
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    console.error('Spreadsheet creation failed:', errText);
    throw new Error(`Failed to create Google Spreadsheet: ${createRes.statusText}`);
  }

  const createData = await createRes.json();
  const spreadsheetId = createData.spreadsheetId;
  const spreadsheetUrl = createData.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;

  // Initialize Header Row
  const headerValues = [
    [
      'Order ID',
      'Timestamp',
      'Customer Name',
      'Contact Info',
      'Pickup Date',
      'Standard Items',
      'Specialty Items',
      'Subtotal ($)',
      'Tax ($)',
      'Total Amount ($)',
      'Status',
    ],
  ];

  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Orders!A1:K1?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: headerValues,
      }),
    }
  );

  return {
    spreadsheetId,
    spreadsheetUrl,
    isNew: true,
  };
}

/**
 * Appends a bakery order row to the Google Spreadsheet.
 */
export async function appendOrderToGoogleSheet(
  accessToken: string,
  order: PastOrder
): Promise<{ spreadsheetUrl: string; isNewSheet: boolean }> {
  const { spreadsheetId, spreadsheetUrl, isNew } = await getOrCreateSpreadsheet(accessToken);

  const standardItemsSummary = order.orderData.items
    .map(
      (item) =>
        `${item.quantity}x ${item.itemName}${
          item.customizations && item.customizations.length > 0
            ? ` (${item.customizations.join(', ')})`
            : ''
        }`
    )
    .join('; ');

  const specialtyItemsSummary = (order.orderData.specialtyItems || [])
    .map((sp) => {
      const details = [sp.flavor, sp.size, sp.decorations, sp.designRequests]
        .filter(Boolean)
        .join(', ');
      return `${sp.quantity}x ${sp.itemName}${details ? ` [${details}]` : ''}`;
    })
    .join('; ');

  const subtotal = order.totalAmount / 1.08;
  const tax = order.totalAmount - subtotal;

  const rowValues = [
    [
      order.id,
      order.createdAt,
      order.orderData.customerName || 'N/A',
      order.orderData.contactInfo || 'N/A',
      order.orderData.pickupDate || 'N/A',
      standardItemsSummary || 'None',
      specialtyItemsSummary || 'None',
      subtotal.toFixed(2),
      tax.toFixed(2),
      order.totalAmount.toFixed(2),
      order.status || 'Confirmed',
    ],
  ];

  const appendRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Orders!A1:append?valueInputOption=USER_ENTERED`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: rowValues,
      }),
    }
  );

  if (!appendRes.ok) {
    const errText = await appendRes.text();
    console.error('Row append failed:', errText);
    throw new Error(`Failed to append row to Google Sheet: ${appendRes.statusText}`);
  }

  return {
    spreadsheetUrl,
    isNewSheet: isNew,
  };
}

/**
 * Exports all past orders batch to Google Spreadsheet.
 */
export async function exportAllOrdersToGoogleSheet(
  accessToken: string,
  pastOrders: PastOrder[]
): Promise<{ spreadsheetUrl: string; totalExported: number }> {
  const { spreadsheetId, spreadsheetUrl } = await getOrCreateSpreadsheet(accessToken);

  const rows = pastOrders.map((order) => {
    const standardItemsSummary = order.orderData.items
      .map(
        (item) =>
          `${item.quantity}x ${item.itemName}${
            item.customizations && item.customizations.length > 0
              ? ` (${item.customizations.join(', ')})`
              : ''
          }`
      )
      .join('; ');

    const specialtyItemsSummary = (order.orderData.specialtyItems || [])
      .map((sp) => {
        const details = [sp.flavor, sp.size, sp.decorations, sp.designRequests]
          .filter(Boolean)
          .join(', ');
        return `${sp.quantity}x ${sp.itemName}${details ? ` [${details}]` : ''}`;
      })
      .join('; ');

    const subtotal = order.totalAmount / 1.08;
    const tax = order.totalAmount - subtotal;

    return [
      order.id,
      order.createdAt,
      order.orderData.customerName || 'N/A',
      order.orderData.contactInfo || 'N/A',
      order.orderData.pickupDate || 'N/A',
      standardItemsSummary || 'None',
      specialtyItemsSummary || 'None',
      subtotal.toFixed(2),
      tax.toFixed(2),
      order.totalAmount.toFixed(2),
      order.status || 'Confirmed',
    ];
  });

  if (rows.length > 0) {
    const appendRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Orders!A1:append?valueInputOption=USER_ENTERED`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          values: rows,
        }),
      }
    );

    if (!appendRes.ok) {
      const errText = await appendRes.text();
      console.error('Batch append failed:', errText);
      throw new Error(`Failed to batch append orders to Google Sheet: ${appendRes.statusText}`);
    }
  }

  return {
    spreadsheetUrl,
    totalExported: rows.length,
  };
}
