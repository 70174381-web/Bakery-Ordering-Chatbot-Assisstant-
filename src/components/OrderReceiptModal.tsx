import React, { useState } from 'react';
import { X, Printer, Sparkles, CheckCircle2, FileSpreadsheet, ExternalLink, Loader2, Calendar, Mail, CheckSquare, ShieldCheck, Lock } from 'lucide-react';
import { PastOrder } from '../types';
import { CATEGORY_PRICE_MAP } from '../data/menuData';
import { getCachedAccessToken, signInWithGoogle, getCurrentUser } from '../lib/firebase';
import { appendOrderToGoogleSheet } from '../lib/google-sheets';
import { createCalendarPickupReminder, sendGmailOrderConfirmation, createGoogleKitchenTask } from '../lib/google-workspace';

interface OrderReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: PastOrder | null;
  onNewOrder: () => void;
}

export const OrderReceiptModal: React.FC<OrderReceiptModalProps> = ({
  isOpen,
  onClose,
  order,
  onNewOrder,
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccessUrl, setExportSuccessUrl] = useState<string | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const currentUser = getCurrentUser();

  if (!isOpen || !order) return null;

  const handlePrint = () => {
    window.print();
  };

  const getAuthorizedToken = async () => {
    let token = getCachedAccessToken();
    if (!token) {
      setExportMessage('Authenticating as Bakery Admin via Google...');
      const res = await signInWithGoogle();
      token = res.accessToken;
    }
    return token;
  };

  const handleExportToSheets = async () => {
    setIsExporting(true);
    setExportError(null);
    setExportMessage(null);
    try {
      const token = await getAuthorizedToken();
      const res = await appendOrderToGoogleSheet(token, order);
      setExportSuccessUrl(res.spreadsheetUrl);
      setExportMessage('Logged to Master Order Log on Google Sheets!');
    } catch (err: any) {
      console.error("Sheets export error:", err);
      setExportError(err.message || 'Failed to sync order to Google Sheets.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleAddToCalendar = async () => {
    setIsExporting(true);
    setExportError(null);
    setExportMessage(null);
    try {
      const token = await getAuthorizedToken();
      const res = await createCalendarPickupReminder(token, order);
      setExportSuccessUrl(res.eventUrl);
      setExportMessage('Added pickup reminder to Google Calendar!');
    } catch (err: any) {
      setExportError(err.message || 'Failed to add Calendar reminder.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSendGmail = async () => {
    setIsExporting(true);
    setExportError(null);
    setExportMessage(null);
    try {
      const token = await getAuthorizedToken();
      const user = getCurrentUser();
      const recipient = user?.email || order.orderData.contactInfo || 'bakery@example.com';
      await sendGmailOrderConfirmation(token, recipient, order);
      setExportMessage(`Confirmation email sent to ${recipient} via Gmail!`);
    } catch (err: any) {
      setExportError(err.message || 'Failed to send Gmail confirmation.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCreateTask = async () => {
    setIsExporting(true);
    setExportError(null);
    setExportMessage(null);
    try {
      const token = await getAuthorizedToken();
      await createGoogleKitchenTask(token, order);
      setExportMessage('Kitchen baking task added to Google Tasks!');
    } catch (err: any) {
      setExportError(err.message || 'Failed to create Google Task.');
    } finally {
      setIsExporting(false);
    }
  };


  return (
    <div className="fixed inset-0 z-50 bg-[#2C2621]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
      <div className="bg-[#FAF9F6] max-w-lg w-full shadow-2xl border border-[#E5E2DB] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 bg-[#FAF9F6] border-b border-[#E5E2DB] text-[#2C2621] relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 bg-white hover:bg-[#E8D5D0]/50 text-[#2C2621] border border-[#E5E2DB] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="text-center">
            <h2 className="text-2xl font-bold font-serif text-[#BF6A4E]">
              ORDER CONFIRMED
            </h2>
            <p className="text-[10px] font-sans uppercase tracking-[0.2em] text-[#8C847F] mt-1">
              Ticket ID: <span className="font-mono font-bold text-[#2C2621]">{order.id}</span>
            </p>
          </div>
        </div>

        {/* Receipt Ticket Body */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[70vh]">
          {/* Status Banner */}
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-xs text-emerald-950 font-serif">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            <div>
              <p className="font-bold text-sm">Order Queued in Kitchen</p>
              <p className="text-xs text-emerald-800 italic">
                Our bakers have logged your details and will prepare your treats for pickup.
              </p>
            </div>
          </div>

          {/* Customer Details Ticket */}
          <div className="bg-white p-5 border border-[#E5E2DB] space-y-3 text-xs shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#E5E2DB] pb-2 text-[#2C2621] font-bold font-serif">
              <span className="text-base">Pickup Details</span>
              <span className="text-[10px] text-[#8C847F] font-sans font-normal uppercase">{order.createdAt}</span>
            </div>

            <div className="space-y-2 text-[#2C2621] font-serif text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#8C847F] font-sans text-[10px] uppercase tracking-wider">Customer:</span>
                <span className="font-bold">{order.orderData.customerName || 'N/A'}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#8C847F] font-sans text-[10px] uppercase tracking-wider">Contact:</span>
                <span className="font-bold">{order.orderData.contactInfo || 'N/A'}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#8C847F] font-sans text-[10px] uppercase tracking-wider">Pickup Schedule:</span>
                <span className="font-bold text-[#BF6A4E]">{order.orderData.pickupDate || 'N/A'}</span>
              </div>
            </div>
          </div>

          {/* Items Breakdown */}
          <div className="bg-white p-5 border border-[#E5E2DB] space-y-3 text-xs shadow-2xs">
            <h4 className="font-bold text-[#2C2621] font-serif text-base border-b border-[#E5E2DB] pb-2">
              Item Summary
            </h4>

            <div className="divide-y divide-[#E5E2DB]">
              {order.orderData.items.map((item, idx) => {
                const cat = (item.itemName || '').toLowerCase();
                const unitPrice = CATEGORY_PRICE_MAP[cat] || 4.00;
                const total = unitPrice * item.quantity;

                return (
                  <div key={idx} className="py-2.5 text-[#2C2621] font-serif text-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold capitalize">{item.itemName}</p>
                        <p className="text-xs text-[#8C847F] font-sans">
                          {item.quantity} x ${unitPrice.toFixed(2)}
                        </p>
                      </div>
                      <p className="font-bold">${total.toFixed(2)}</p>
                    </div>

                    {item.customizations && item.customizations.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {item.customizations.map((c, cIdx) => (
                          <span
                            key={cIdx}
                            className="px-1.5 py-0.5 bg-[#FAF9F6] text-[#BF6A4E] text-[10px] font-sans border border-[#E5E2DB]"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {order.orderData.specialtyItems && order.orderData.specialtyItems.map((sp, spIdx) => (
                <div key={`sp-${spIdx}`} className="py-2.5 text-[#2C2621] font-serif text-sm">
                  <div className="flex items-center justify-between font-bold">
                    <span>{sp.quantity}x {sp.itemName}</span>
                    <span>${(45.00 * sp.quantity).toFixed(2)}</span>
                  </div>
                  {sp.flavor && <p className="text-xs text-[#8C847F]">Flavor: {sp.flavor}</p>}
                  {sp.size && <p className="text-xs text-[#8C847F]">Size: {sp.size}</p>}
                  {sp.decorations && <p className="text-xs text-[#8C847F]">Decorations: {sp.decorations}</p>}
                  {sp.designRequests && <p className="text-xs text-[#8C847F] italic">Notes: {sp.designRequests}</p>}
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#E5E2DB] flex items-center justify-between font-bold text-base text-[#2C2621]">
              <span className="font-serif">Total Due at Pickup</span>
              <span className="text-[#BF6A4E] font-serif text-xl">${order.totalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Feedback Messages */}
        {exportMessage && (
          <div className="mx-6 mb-2 p-3 bg-emerald-50 text-emerald-800 text-xs border border-emerald-200 flex items-center justify-between">
            <span className="font-serif italic">{exportMessage}</span>
            {exportSuccessUrl && (
              <a
                href={exportSuccessUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-sans font-bold text-emerald-950 underline flex items-center gap-1 shrink-0 ml-2"
              >
                <span>Open Link</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}
        {exportError && (
          <div className="mx-6 mb-2 p-3 bg-rose-50 text-rose-800 text-xs border border-rose-200">
            {exportError}
          </div>
        )}

        {/* Actions */}
        <div className="p-4 bg-[#FAF9F6] border-t border-[#E5E2DB] flex flex-col gap-3">
          {/* Admin Workspace Quick Tools Section */}
          <div className="p-2.5 bg-white border border-[#E5E2DB] space-y-2">
            <div className="flex items-center justify-between text-[10px] font-sans uppercase font-bold tracking-wider text-[#8C847F]">
              <span className="flex items-center gap-1 text-[#2C2621]">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                <span>Bakery Admin Tools (Google Auth)</span>
              </span>
              {currentUser ? (
                <span className="text-emerald-700 font-semibold">Admin Active</span>
              ) : (
                <span className="text-amber-700 font-semibold">Admin Auth Required</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleAddToCalendar}
                disabled={isExporting}
                className="py-1.5 px-2.5 bg-[#FAF9F6] hover:bg-[#E8D5D0]/40 text-[#2C2621] font-sans text-[10px] uppercase tracking-widest font-bold border border-[#E5E2DB] flex items-center justify-center gap-1.5 transition-colors shadow-2xs disabled:opacity-50"
                title="Admin tool: Add pickup reminder to Google Calendar"
              >
                <Calendar className="w-3.5 h-3.5 text-[#BF6A4E]" />
                <span>Calendar</span>
              </button>

              <button
                onClick={handleSendGmail}
                disabled={isExporting}
                className="py-1.5 px-2.5 bg-[#FAF9F6] hover:bg-[#E8D5D0]/40 text-[#2C2621] font-sans text-[10px] uppercase tracking-widest font-bold border border-[#E5E2DB] flex items-center justify-center gap-1.5 transition-colors shadow-2xs disabled:opacity-50"
                title="Admin tool: Send order receipt via Gmail"
              >
                <Mail className="w-3.5 h-3.5 text-[#BF6A4E]" />
                <span>Gmail</span>
              </button>

              <button
                onClick={handleCreateTask}
                disabled={isExporting}
                className="py-1.5 px-2.5 bg-[#FAF9F6] hover:bg-[#E8D5D0]/40 text-[#2C2621] font-sans text-[10px] uppercase tracking-widest font-bold border border-[#E5E2DB] flex items-center justify-center gap-1.5 transition-colors shadow-2xs disabled:opacity-50"
                title="Admin tool: Add kitchen baking task to Google Tasks"
              >
                <CheckSquare className="w-3.5 h-3.5 text-[#BF6A4E]" />
                <span>Google Tasks</span>
              </button>

              <button
                onClick={handleExportToSheets}
                disabled={isExporting}
                className="py-1.5 px-2.5 bg-emerald-800 hover:bg-emerald-900 text-white font-sans text-[10px] uppercase tracking-widest font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs disabled:opacity-50"
                title="Admin tool: Export order line items to Google Sheets"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-200" />
                <span>Google Sheets</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="py-2.5 px-4 bg-white hover:bg-[#E8D5D0]/40 text-[#2C2621] font-sans text-[10px] uppercase tracking-widest font-bold border border-[#E5E2DB] flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5 text-[#8C847F]" />
              <span>Print Receipt</span>
            </button>

            <button
              onClick={() => {
                onClose();
                onNewOrder();
              }}
              className="flex-1 py-2.5 px-4 bg-[#2C2621] hover:bg-[#BF6A4E] text-white font-sans text-[10px] uppercase tracking-widest font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>New Order</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
