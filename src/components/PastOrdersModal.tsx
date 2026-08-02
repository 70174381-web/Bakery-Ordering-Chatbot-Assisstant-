import React from 'react';
import { X, Calendar, ShoppingBag, Trash2 } from 'lucide-react';
import { PastOrder } from '../types';

interface PastOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: PastOrder[];
  onClearHistory: () => void;
  onSelectOrderToView: (order: PastOrder) => void;
}

export const PastOrdersModal: React.FC<PastOrdersModalProps> = ({
  isOpen,
  onClose,
  orders,
  onClearHistory,
  onSelectOrderToView,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#2C2621]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
      <div className="bg-[#FAF9F6] max-w-xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-[#E5E2DB] overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-[#FAF9F6] border-b border-[#E5E2DB] flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-bold font-serif text-[#BF6A4E]">
              ORDER HISTORY
            </h3>
            <p className="text-[10px] font-sans uppercase tracking-[0.2em] text-[#8C847F]">
              Submitted Confectionery Tickets
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 bg-white hover:bg-[#E8D5D0]/50 text-[#2C2621] border border-[#E5E2DB] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex-1 overflow-y-auto space-y-3">
          {orders.length === 0 ? (
            <div className="p-8 text-center text-[#8C847F] space-y-2 font-serif italic">
              <p className="text-3xl">🍪</p>
              <p className="font-bold text-[#2C2621] text-base not-italic">No past orders found.</p>
              <p className="text-xs">
                Your submitted kitchen orders will automatically be archived here.
              </p>
            </div>
          ) : (
            orders.map((ord) => (
              <div
                key={ord.id}
                onClick={() => onSelectOrderToView(ord)}
                className="p-4 bg-white border border-[#E5E2DB] hover:border-[#BF6A4E] transition-all cursor-pointer space-y-2 shadow-2xs group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[10px] px-2 py-0.5 bg-[#FAF9F6] border border-[#E5E2DB] text-[#2C2621]">
                      {ord.id}
                    </span>
                    <span className="text-base font-bold text-[#2C2621] font-serif">
                      {ord.orderData.customerName || 'Customer'}
                    </span>
                  </div>

                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-bold uppercase tracking-wider">
                    {ord.status}
                  </span>
                </div>

                <div className="text-xs text-[#2C2621] space-y-1 font-serif">
                  <div className="flex items-center gap-1.5 text-xs text-[#8C847F]">
                    <Calendar className="w-3.5 h-3.5 text-[#BF6A4E]" />
                    <span>Pickup: {ord.orderData.pickupDate || 'Not specified'}</span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-[#2C2621]">
                    <ShoppingBag className="w-3.5 h-3.5 text-[#8C847F]" />
                    <span>
                      Items:{' '}
                      {ord.orderData.items
                        .map((i) => `${i.quantity}x ${i.itemName}`)
                        .join(', ')}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E5E2DB] flex justify-between items-center text-xs">
                  <span className="text-[10px] text-[#8C847F] font-sans">{ord.createdAt}</span>
                  <span className="font-bold text-[#BF6A4E] text-base font-serif">
                    ${ord.totalAmount.toFixed(2)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {orders.length > 0 && (
          <div className="p-4 bg-[#FAF9F6] border-t border-[#E5E2DB] flex justify-between items-center">
            <button
              onClick={onClearHistory}
              className="text-[10px] font-sans uppercase tracking-widest text-rose-700 hover:text-rose-900 font-semibold flex items-center gap-1 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear History</span>
            </button>

            <button
              onClick={onClose}
              className="px-5 py-2.5 bg-[#2C2621] text-white text-[10px] font-sans uppercase tracking-widest font-bold hover:bg-[#BF6A4E] transition-colors"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
