import React, { useState } from 'react';
import {
  Code2,
  Copy,
  Check,
  Send,
  RefreshCw,
  Sparkles,
  Info,
  Trash2,
  Plus,
  Minus
} from 'lucide-react';
import { OrderData } from '../types';
import { CATEGORY_PRICE_MAP } from '../data/menuData';

interface OrderExtractionTicketProps {
  orderData: OrderData;
  isOrderComplete: boolean;
  onSubmitOrder: () => void;
  onResetOrder: () => void;
  lastBotReply: string;
  onUpdateOrderData?: (newOrderData: OrderData) => void;
}

export const OrderExtractionTicket: React.FC<OrderExtractionTicketProps> = ({
  orderData,
  isOrderComplete,
  onSubmitOrder,
  onResetOrder,
  lastBotReply,
  onUpdateOrderData,
}) => {
  const [showJsonCode, setShowJsonCode] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleUpdateItemQuantity = (index: number, newQty: number) => {
    if (!onUpdateOrderData) return;
    if (newQty <= 0) {
      handleRemoveItem(index);
      return;
    }
    const updatedItems = orderData.items.map((item, i) =>
      i === index ? { ...item, quantity: newQty } : item
    );
    onUpdateOrderData({
      ...orderData,
      items: updatedItems,
    });
  };

  const handleRemoveItem = (index: number) => {
    if (!onUpdateOrderData) return;
    const updatedItems = orderData.items.filter((_, i) => i !== index);
    onUpdateOrderData({
      ...orderData,
      items: updatedItems,
    });
  };

  const handleUpdateSpecialtyQuantity = (index: number, newQty: number) => {
    if (!onUpdateOrderData) return;
    if (newQty <= 0) {
      handleRemoveSpecialtyItem(index);
      return;
    }
    const currentSpecialty = orderData.specialtyItems || [];
    const updatedSpecialty = currentSpecialty.map((sp, i) =>
      i === index ? { ...sp, quantity: newQty } : sp
    );
    onUpdateOrderData({
      ...orderData,
      specialtyItems: updatedSpecialty,
    });
  };

  const handleRemoveSpecialtyItem = (index: number) => {
    if (!onUpdateOrderData) return;
    const currentSpecialty = orderData.specialtyItems || [];
    const updatedSpecialty = currentSpecialty.filter((_, i) => i !== index);
    onUpdateOrderData({
      ...orderData,
      specialtyItems: updatedSpecialty,
    });
  };

  // Calculate pricing
  const calculateTotal = () => {
    let subtotal = 0;
    orderData.items.forEach((item) => {
      const cat = (item.itemName || '').toLowerCase();
      const unitPrice = CATEGORY_PRICE_MAP[cat] || 4.00;
      subtotal += unitPrice * (item.quantity || 1);
    });
    if (orderData.specialtyItems) {
      orderData.specialtyItems.forEach((sp) => {
        subtotal += 45.00 * (sp.quantity || 1);
      });
    }
    const tax = subtotal * 0.08;
    return { subtotal, tax, total: subtotal + tax };
  };

  const { subtotal, tax, total } = calculateTotal();

  // Progress bar calculation
  const hasItems = orderData.items.length > 0 || (orderData.specialtyItems && orderData.specialtyItems.length > 0);
  const progressSteps = [
    { id: 'name', label: 'Name', isDone: Boolean(orderData.customerName?.trim()) },
    { id: 'contact', label: 'Contact', isDone: Boolean(orderData.contactInfo?.trim()) },
    { id: 'pickup', label: 'Pickup', isDone: Boolean(orderData.pickupDate?.trim()) },
    { id: 'items', label: 'Items', isDone: hasItems },
  ];
  const completedCount = progressSteps.filter((s) => s.isDone).length;
  const progressPercentage = Math.round((completedCount / progressSteps.length) * 100);

  // JSON payload structure matching strict schema
  const fullJsonPayload = {
    friendlyReply: lastBotReply || "Welcome to Vendel Bakes! How can I assist with your order?",
    orderData: {
      customerName: orderData.customerName,
      contactInfo: orderData.contactInfo,
      pickupDate: orderData.pickupDate,
      items: orderData.items.map((i) => ({
        itemName: i.itemName,
        quantity: Number(i.quantity),
        customizations: i.customizations || [],
      })),
      specialtyItems: (orderData.specialtyItems || []).map((sp) => ({
        itemName: sp.itemName,
        quantity: Number(sp.quantity),
        flavor: sp.flavor || null,
        size: sp.size || null,
        decorations: sp.decorations || null,
        designRequests: sp.designRequests || null,
      })),
    },
    isOrderComplete: isOrderComplete,
  };

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(fullJsonPayload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white border border-[#E5E2DB] shadow-xs flex flex-col h-full">
      {/* Header */}
      <div className="p-5 sm:p-6 bg-[#FAF9F6] border-b border-[#E5E2DB] flex items-center justify-between">
        <div>
          <h2 className="text-[11px] font-sans uppercase tracking-[0.3em] text-[#8C847F] font-bold">
            Order Ticket State
          </h2>
          <p className="text-xs text-[#2C2621] font-serif italic mt-0.5">
            Real-time extracted backend details
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowJsonCode(!showJsonCode)}
            className={`px-3 py-1.5 border text-[10px] font-sans uppercase tracking-wider font-semibold transition-colors flex items-center gap-1 ${
              showJsonCode
                ? 'bg-[#2C2621] text-white border-[#2C2621]'
                : 'bg-white hover:bg-[#E8D5D0]/30 text-[#2C2621] border-[#E5E2DB]'
            }`}
            title="Toggle raw JSON payload"
          >
            <Code2 className="w-3 h-3" />
            <span>{showJsonCode ? 'Ticket View' : 'Raw JSON'}</span>
          </button>

          <button
            onClick={onResetOrder}
            className="p-1.5 bg-white hover:bg-[#E8D5D0]/40 text-[#8C847F] hover:text-[#2C2621] border border-[#E5E2DB] transition-colors"
            title="Reset Order"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Visual Order Progress Bar */}
      <div className="bg-[#FAF9F6] px-5 py-3.5 border-b border-[#E5E2DB] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-sans uppercase tracking-[0.2em] text-[#8C847F] font-bold">
            Order Completion Progress
          </span>
          <span className="text-xs font-serif font-bold text-[#2C2621]">
            {completedCount} / {progressSteps.length} Details ({progressPercentage}%)
          </span>
        </div>

        {/* Dynamic Progress Track */}
        <div className="w-full h-2 bg-[#E5E2DB] overflow-hidden flex">
          <div
            className={`h-full transition-all duration-500 ease-out ${
              progressPercentage === 100 ? 'bg-emerald-600' : 'bg-[#BF6A4E]'
            }`}
            style={{ width: `${progressPercentage}%` }}
          />
        </div>

        {/* Field Step Pills */}
        <div className="grid grid-cols-4 gap-1.5 pt-1">
          {progressSteps.map((step) => (
            <div
              key={step.id}
              className={`px-1.5 py-1 text-[9px] font-sans uppercase tracking-wider font-semibold border flex items-center justify-center gap-1 transition-all ${
                step.isDone
                  ? 'bg-white text-[#2C2621] border-[#BF6A4E] shadow-2xs font-bold'
                  : 'bg-[#FAF9F6] text-[#8C847F] border-[#E5E2DB] opacity-70'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  step.isDone
                    ? progressPercentage === 100
                      ? 'bg-emerald-600'
                      : 'bg-[#BF6A4E]'
                    : 'bg-[#E5E2DB]'
                }`}
              />
              <span className="truncate">{step.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Ticket Content */}
      <div className="p-6 flex-1 overflow-y-auto space-y-6">
        {showJsonCode ? (
          /* Raw JSON Inspector */
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-sans uppercase tracking-widest text-[#8C847F] font-bold">
                Payload Inspector
              </span>
              <button
                onClick={handleCopyJson}
                className="px-2.5 py-1 bg-[#FAF9F6] hover:bg-[#E8D5D0]/50 text-[#2C2621] text-[10px] font-sans uppercase tracking-wider font-semibold border border-[#E5E2DB] transition-colors flex items-center gap-1"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-[#8C847F]" />
                    <span>Copy JSON</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 bg-[#FAF9F6] border border-[#E5E2DB] text-[11px] font-mono leading-relaxed text-[#2C2621] overflow-x-auto whitespace-pre-wrap">
              {JSON.stringify(fullJsonPayload, null, 2)}
            </pre>
          </div>
        ) : (
          /* Editorial Order Form Fields */
          <div className="space-y-6">
            {/* Field 1: Customer Name */}
            <div>
              <label className="block text-[10px] font-sans uppercase text-[#BF6A4E] tracking-widest font-bold mb-1">
                Customer Name
              </label>
              {orderData.customerName ? (
                <p className="text-2xl font-serif text-[#2C2621] font-bold">
                  {orderData.customerName}
                </p>
              ) : (
                <p className="text-xl font-serif text-[#8C847F] italic">
                  Awaiting in chat...
                </p>
              )}
            </div>

            {/* Field 2: Contact Info */}
            <div>
              <label className="block text-[10px] font-sans uppercase text-[#BF6A4E] tracking-widest font-bold mb-1">
                Contact Info
              </label>
              {orderData.contactInfo ? (
                <p className="text-xl font-serif text-[#2C2621] font-medium">
                  {orderData.contactInfo}
                </p>
              ) : (
                <p className="text-xl font-serif text-[#8C847F] italic">
                  Pending phone or email...
                </p>
              )}
            </div>

            {/* Field 3: Pickup Date */}
            <div>
              <label className="block text-[10px] font-sans uppercase text-[#BF6A4E] tracking-widest font-bold mb-1">
                Pickup Date & Time
              </label>
              {orderData.pickupDate ? (
                <p className="text-xl font-serif text-[#2C2621] font-bold">
                  {orderData.pickupDate}
                </p>
              ) : (
                <p className="text-xl font-serif text-[#8C847F] italic">
                  Pending pickup schedule...
                </p>
              )}
            </div>

            {/* Field 4: Requested Standard Items */}
            <div>
              <label className="block text-[10px] font-sans uppercase text-[#BF6A4E] tracking-widest font-bold mb-2">
                Requested Items & Customizations
              </label>

              {orderData.items.length === 0 && (!orderData.specialtyItems || orderData.specialtyItems.length === 0) ? (
                <div className="p-4 bg-[#FAF9F6] border border-dashed border-[#E5E2DB] text-center text-[#8C847F] text-xs font-serif italic">
                  No treats added yet. Ask about our daily special or tell Vendel what you'd like!
                </div>
              ) : (
                <div className="space-y-3">
                  {orderData.items.map((item, index) => {
                    const cat = (item.itemName || '').toLowerCase();
                    const unitPrice = CATEGORY_PRICE_MAP[cat] || 4.00;
                    const itemTotal = unitPrice * item.quantity;

                    return (
                      <div
                        key={index}
                        className="border-t border-dashed border-[#E5E2DB] pt-3 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {/* Quantity Stepper Controls */}
                            <div className="flex items-center border border-[#E5E2DB] bg-[#FAF9F6]">
                              <button
                                onClick={() => handleUpdateItemQuantity(index, item.quantity - 1)}
                                className="w-6 h-6 flex items-center justify-center text-[#2C2621] hover:bg-[#E8D5D0]/50 transition-colors font-bold text-xs"
                                title="Decrease quantity"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-6 text-center text-xs font-sans font-bold text-[#BF6A4E]">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => handleUpdateItemQuantity(index, item.quantity + 1)}
                                className="w-6 h-6 flex items-center justify-center text-[#2C2621] hover:bg-[#E8D5D0]/50 transition-colors font-bold text-xs"
                                title="Increase quantity"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <span className="text-base font-serif font-bold capitalize text-[#2C2621]">
                              {item.itemName}
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <span className="text-sm font-sans text-[#8C847F]">
                              ${itemTotal.toFixed(2)}
                            </span>
                            <button
                              onClick={() => handleRemoveItem(index)}
                              className="p-1 text-[#8C847F] hover:text-rose-600 transition-colors"
                              title="Remove item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {item.customizations && item.customizations.length > 0 && (
                          <div className="pl-14 flex flex-wrap gap-1">
                            {item.customizations.map((cust, cIdx) => (
                              <span
                                key={cIdx}
                                className="px-2 py-0.5 bg-[#FAF9F6] text-[#BF6A4E] text-[10px] font-sans border border-[#E5E2DB]"
                              >
                                {cust}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Specialty Items Category */}
                  {orderData.specialtyItems && orderData.specialtyItems.length > 0 && (
                    <div className="pt-2">
                      <label className="block text-[9px] font-sans uppercase text-[#BF6A4E] tracking-widest font-bold mb-1.5">
                        Specialty & Bespoke Creations
                      </label>
                      <div className="space-y-2">
                        {orderData.specialtyItems.map((sp, spIdx) => (
                          <div
                            key={spIdx}
                            className="p-3 bg-[#FAF9F6] border border-[#E5E2DB] text-xs space-y-1.5"
                          >
                            <div className="flex items-center justify-between font-serif font-bold text-[#2C2621] gap-2">
                              <div className="flex items-center gap-2">
                                {/* Quantity Stepper Controls */}
                                <div className="flex items-center border border-[#E5E2DB] bg-white">
                                  <button
                                    onClick={() => handleUpdateSpecialtyQuantity(spIdx, sp.quantity - 1)}
                                    className="w-5 h-5 flex items-center justify-center text-[#2C2621] hover:bg-[#E8D5D0]/50 transition-colors"
                                    title="Decrease quantity"
                                  >
                                    <Minus className="w-2.5 h-2.5" />
                                  </button>
                                  <span className="w-5 text-center text-xs font-sans font-bold text-[#BF6A4E]">
                                    {sp.quantity}
                                  </span>
                                  <button
                                    onClick={() => handleUpdateSpecialtyQuantity(spIdx, sp.quantity + 1)}
                                    className="w-5 h-5 flex items-center justify-center text-[#2C2621] hover:bg-[#E8D5D0]/50 transition-colors"
                                    title="Increase quantity"
                                  >
                                    <Plus className="w-2.5 h-2.5" />
                                  </button>
                                </div>
                                <span className="text-sm">{sp.itemName}</span>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="font-sans text-[#8C847F] text-xs">
                                  ${(45.00 * sp.quantity).toFixed(2)}
                                </span>
                                <button
                                  onClick={() => handleRemoveSpecialtyItem(spIdx)}
                                  className="p-1 text-[#8C847F] hover:text-rose-600 transition-colors"
                                  title="Remove item"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {sp.flavor && (
                              <p className="text-[11px] text-[#2C2621]">
                                <span className="font-sans font-semibold text-[#BF6A4E] uppercase text-[9px]">Flavor: </span>
                                {sp.flavor}
                              </p>
                            )}
                            {sp.size && (
                              <p className="text-[11px] text-[#2C2621]">
                                <span className="font-sans font-semibold text-[#BF6A4E] uppercase text-[9px]">Size / Tier: </span>
                                {sp.size}
                              </p>
                            )}
                            {sp.decorations && (
                              <p className="text-[11px] text-[#2C2621]">
                                <span className="font-sans font-semibold text-[#BF6A4E] uppercase text-[9px]">Decorations: </span>
                                {sp.decorations}
                              </p>
                            )}
                            {sp.designRequests && (
                              <p className="text-[11px] text-[#8C847F] italic">
                                <span className="font-sans font-semibold text-[#BF6A4E] uppercase text-[9px] not-italic">Design Notes: </span>
                                {sp.designRequests}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Summary Math */}
                  <div className="border-t border-[#E5E2DB] pt-3 mt-4 space-y-1 text-xs">
                    <div className="flex justify-between text-[#8C847F] font-sans">
                      <span>Subtotal</span>
                      <span>${subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-[#8C847F] font-sans">
                      <span>Est. Tax (8%)</span>
                      <span>${tax.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-serif font-bold text-base text-[#2C2621] pt-1">
                      <span>Estimated Total</span>
                      <span className="text-[#BF6A4E]">${total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* JSON Readiness Status Box */}
            <div className="bg-[#FAF9F6] p-5 border border-[#E5E2DB] mt-6">
              <div className="flex justify-between items-center mb-3">
                <span className="text-[10px] font-sans uppercase tracking-widest text-[#8C847F] font-bold">
                  JSON Extraction Readiness
                </span>
                <span
                  className={`px-2.5 py-1 text-[9px] font-bold uppercase tracking-tighter ${
                    isOrderComplete
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-[#E8D5D0] text-[#BF6A4E]'
                  }`}
                >
                  {isOrderComplete ? 'Complete' : 'Incomplete'}
                </span>
              </div>

              <pre className="text-[10px] font-mono leading-relaxed text-[#8C847F] overflow-hidden whitespace-pre-wrap border-t border-[#E5E2DB] pt-3">
                {JSON.stringify(
                  {
                    customerName: orderData.customerName,
                    contactInfo: orderData.contactInfo,
                    pickupDate: orderData.pickupDate,
                    itemsCount: orderData.items.length,
                    isOrderComplete: isOrderComplete,
                  },
                  null,
                  2
                )}
              </pre>
            </div>
          </div>
        )}
      </div>

      {/* Footer Submit Action */}
      <div className="p-5 bg-[#FAF9F6] border-t border-[#E5E2DB]">
        <button
          onClick={onSubmitOrder}
          disabled={!isOrderComplete}
          className={`w-full py-4 text-xs font-sans uppercase tracking-[0.2em] font-bold transition-colors flex items-center justify-center gap-2 shadow-2xs ${
            isOrderComplete
              ? 'bg-[#2C2621] hover:bg-[#BF6A4E] text-white cursor-pointer active:scale-98'
              : 'bg-[#E5E2DB] text-[#8C847F] cursor-not-allowed'
          }`}
          id="submit-kitchen-order-button"
        >
          <span>
            {isOrderComplete
              ? 'Submit Ticket to Kitchen'
              : 'Complete All Details to Submit'}
          </span>
          <Send className="w-3.5 h-3.5" />
        </button>

        {!isOrderComplete && (
          <p className="text-[10px] text-center text-[#8C847F] mt-2 font-sans uppercase tracking-wider flex items-center justify-center gap-1">
            <Info className="w-3 h-3 text-[#BF6A4E]" />
            Provide name, contact, date & items in chat
          </p>
        )}
      </div>
    </div>
  );
};
