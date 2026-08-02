import { PastOrder } from '../types';

/**
 * Creates a Google Calendar Pickup Reminder event.
 */
export async function createCalendarPickupReminder(
  accessToken: string,
  order: PastOrder
): Promise<{ eventUrl: string; htmlLink: string }> {
  const customerName = order.orderData.customerName || 'Bakery Customer';
  const pickupDateStr = order.orderData.pickupDate || 'Scheduled Date';
  
  // Format standard & specialty item details
  const standardItemsSummary = order.orderData.items
    .map((item) => `${item.quantity}x ${item.itemName}`)
    .join(', ');
  const specialtyItemsSummary = (order.orderData.specialtyItems || [])
    .map((sp) => `${sp.quantity}x ${sp.itemName}`)
    .join(', ');
  const itemsText = [standardItemsSummary, specialtyItemsSummary].filter(Boolean).join('; ');

  // Calculate start and end ISO dates (defaulting to tomorrow if unparseable)
  let startDate = new Date();
  startDate.setDate(startDate.getDate() + 1);
  startDate.setHours(10, 0, 0, 0);

  const endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // 1 hour duration

  const eventPayload = {
    summary: `🍰 Bakery Order Pickup: ${customerName}`,
    description: `Order ID: ${order.id}\nCustomer: ${customerName}\nContact: ${order.orderData.contactInfo || 'N/A'}\nPickup Request: ${pickupDateStr}\nItems: ${itemsText}\nTotal: $${order.totalAmount.toFixed(2)}`,
    start: {
      dateTime: startDate.toISOString(),
    },
    end: {
      dateTime: endDate.toISOString(),
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'popup', minutes: 60 },
        { method: 'email', minutes: 120 },
      ],
    },
  };

  const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(eventPayload),
  });

  if (!res.ok) {
    const errorText = await res.text();
    console.error('Google Calendar event creation failed:', errorText);
    throw new Error(`Failed to create Calendar reminder: ${res.statusText}`);
  }

  const data = await res.json();
  return {
    eventUrl: data.htmlLink,
    htmlLink: data.htmlLink,
  };
}

/**
 * Sends an Order Confirmation Email via Gmail API.
 */
export async function sendGmailOrderConfirmation(
  accessToken: string,
  recipientEmail: string,
  order: PastOrder
): Promise<{ messageId: string }> {
  const customerName = order.orderData.customerName || 'Valued Customer';
  const subject = `🍰 Order Confirmation - Vendel Bakes (#${order.id.slice(-6)})`;

  const standardItemsRows = order.orderData.items
    .map(
      (item) => `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #E5E2DB;"><strong>${item.quantity}x</strong> ${item.itemName}</td>
        <td style="padding: 8px; border-bottom: 1px solid #E5E2DB; text-align: right;">${item.customizations?.join(', ') || '-'}</td>
      </tr>`
    )
    .join('');

  const specialtyItemsRows = (order.orderData.specialtyItems || [])
    .map(
      (sp) => `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #E5E2DB;"><strong>${sp.quantity}x</strong> ${sp.itemName} (Specialty)</td>
        <td style="padding: 8px; border-bottom: 1px solid #E5E2DB; text-align: right;">${[sp.flavor, sp.size, sp.decorations].filter(Boolean).join(', ')}</td>
      </tr>`
    )
    .join('');

  const htmlBody = `
    <div style="font-family: Georgia, serif; color: #2C2621; max-width: 600px; margin: 0 auto; border: 1px solid #E5E2DB; padding: 24px; background-color: #FAF9F6;">
      <h2 style="color: #BF6A4E; margin-top: 0; text-transform: uppercase; letter-spacing: 2px;">Vendel Bakes</h2>
      <p style="font-size: 16px;">Dear <strong>${customerName}</strong>,</p>
      <p>Thank you for your order! We have received your order details and our kitchen is preparing everything with care.</p>
      
      <div style="background: #ffffff; border: 1px solid #E5E2DB; padding: 16px; margin: 20px 0;">
        <h3 style="margin-top: 0; border-bottom: 1px solid #E5E2DB; padding-bottom: 8px;">Order Summary (#${order.id.slice(-6)})</h3>
        <p style="margin: 4px 0;"><strong>Pickup Requested:</strong> ${order.orderData.pickupDate || 'To be confirmed'}</p>
        <p style="margin: 4px 0;"><strong>Contact Info:</strong> ${order.orderData.contactInfo || 'N/A'}</p>
        
        <table style="width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 14px;">
          <thead>
            <tr style="background: #FAF9F6; text-align: left;">
              <th style="padding: 8px; border-bottom: 2px solid #E5E2DB;">Item</th>
              <th style="padding: 8px; border-bottom: 2px solid #E5E2DB; text-align: right;">Details</th>
            </tr>
          </thead>
          <tbody>
            ${standardItemsRows}
            ${specialtyItemsRows}
          </tbody>
        </table>
        
        <div style="text-align: right; margin-top: 16px; font-size: 16px;">
          <p style="margin: 4px 0; color: #BF6A4E; font-weight: bold;">Total Amount: $${order.totalAmount.toFixed(2)}</p>
        </div>
      </div>
      
      <p style="font-size: 12px; color: #8C847F;">If you need to make changes to your pickup time or customization, please contact Vendel Bakes directly.</p>
    </div>
  `;

  const rawMessage = [
    `To: ${recipientEmail}`,
    `Subject: ${subject}`,
    'Content-Type: text/html; charset=utf-8',
    'MIME-Version: 1.0',
    '',
    htmlBody,
  ].join('\r\n');

  // Base64url encoding
  const encodedMessage = btoa(unescape(encodeURIComponent(rawMessage)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      raw: encodedMessage,
    }),
  });

  if (!res.ok) {
    const errorText = await res.text();
    console.error('Gmail send message failed:', errorText);
    throw new Error(`Failed to send email via Gmail: ${res.statusText}`);
  }

  const data = await res.json();
  return { messageId: data.id };
}

/**
 * Creates a kitchen prep task in Google Tasks.
 */
export async function createGoogleKitchenTask(
  accessToken: string,
  order: PastOrder
): Promise<{ taskId: string }> {
  const customerName = order.orderData.customerName || 'Customer';
  const pickupDateStr = order.orderData.pickupDate || 'Upcoming';

  const itemsList = order.orderData.items
    .map((item) => `• ${item.quantity}x ${item.itemName} (${item.customizations?.join(', ') || 'Standard'})`)
    .join('\n');

  const specialtyList = (order.orderData.specialtyItems || [])
    .map((sp) => `• [SPECIALTY] ${sp.quantity}x ${sp.itemName} - ${sp.flavor || 'Custom'} (${sp.decorations || 'Standard design'})`)
    .join('\n');

  const notes = `KITCHEN PREP TICKET\n------------------\nOrder ID: ${order.id}\nCustomer: ${customerName}\nContact: ${order.orderData.contactInfo || 'N/A'}\nPickup Request: ${pickupDateStr}\n\nITEMS TO BAKE:\n${itemsList}\n${specialtyList}\n\nTOTAL VALUE: $${order.totalAmount.toFixed(2)}`;

  // Set due timestamp for tomorrow
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 1);

  const taskPayload = {
    title: `👩‍🍳 Kitchen Prep: ${customerName} (${pickupDateStr})`,
    notes: notes,
    due: dueDate.toISOString(),
  };

  const res = await fetch('https://tasks.googleapis.com/tasks/v1/lists/@default/tasks', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(taskPayload),
  });

  if (!res.ok) {
    const errorText = await res.text();
    console.error('Google Tasks creation failed:', errorText);
    throw new Error(`Failed to create Google Task: ${res.statusText}`);
  }

  const data = await res.json();
  return { taskId: data.id };
}
