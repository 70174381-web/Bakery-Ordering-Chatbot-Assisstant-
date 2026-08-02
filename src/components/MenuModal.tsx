import React from 'react';
import { X, ShoppingBag, Sparkles, Star } from 'lucide-react';
import { MENU_ITEMS, CURRENT_DAILY_SPECIAL } from '../data/menuData';

interface MenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectQuickOrder: (promptText: string) => void;
}

export const MenuModal: React.FC<MenuModalProps> = ({
  isOpen,
  onClose,
  onSelectQuickOrder,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#2C2621]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
      <div className="bg-[#FAF9F6] max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-[#E5E2DB] overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-[#FAF9F6] border-b border-[#E5E2DB] flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold font-serif text-[#BF6A4E]">
              VENDEL SIGNATURE MENU
            </h2>
            <p className="text-[10px] font-sans uppercase tracking-[0.2em] text-[#8C847F]">
              Freshly Baked Artisanal Confectionery — Click to order directly
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 bg-white hover:bg-[#E8D5D0]/50 text-[#2C2621] border border-[#E5E2DB] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Menu Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {/* Daily Special Spotlight Hero Banner */}
          <div className="bg-[#2C2621] text-white p-5 border border-[#E5E2DB] flex flex-col sm:flex-row gap-5 items-center justify-between shadow-xs">
            <div className="relative w-full sm:w-44 h-32 overflow-hidden border border-white/20 shrink-0">
              <img
                src={CURRENT_DAILY_SPECIAL.image}
                alt={CURRENT_DAILY_SPECIAL.name}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute top-2 left-2 px-2 py-0.5 bg-[#BF6A4E] text-white text-[9px] font-sans uppercase tracking-widest font-bold">
                {CURRENT_DAILY_SPECIAL.badge}
              </div>
            </div>

            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-1.5 text-[#BF6A4E] text-[10px] font-sans uppercase tracking-widest font-bold">
                <Star className="w-3.5 h-3.5 fill-[#BF6A4E]" />
                <span>Configurable Daily Special</span>
              </div>
              <h3 className="text-xl font-serif font-bold text-white leading-tight">
                {CURRENT_DAILY_SPECIAL.name}
              </h3>
              <p className="text-xs font-serif italic text-white/80">
                {CURRENT_DAILY_SPECIAL.description}
              </p>
              <p className="text-xs font-sans text-white/60">
                Flavor: <span className="text-white font-medium">{CURRENT_DAILY_SPECIAL.flavor}</span>
              </p>
            </div>

            <div className="w-full sm:w-auto flex flex-col items-end justify-center gap-2 border-t sm:border-t-0 sm:border-l border-white/10 pt-3 sm:pt-0 sm:pl-5">
              <span className="text-2xl font-serif font-bold text-[#BF6A4E]">
                ${CURRENT_DAILY_SPECIAL.price.toFixed(2)}
              </span>
              <button
                onClick={() => {
                  onSelectQuickOrder(`I would like to order today's Daily Special: ${CURRENT_DAILY_SPECIAL.name} ($${CURRENT_DAILY_SPECIAL.price.toFixed(2)})`);
                  onClose();
                }}
                className="w-full sm:w-auto px-4 py-2.5 bg-[#BF6A4E] hover:bg-white hover:text-[#2C2621] text-white text-[10px] font-sans uppercase tracking-widest font-bold transition-all flex items-center justify-center gap-1.5"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Order Daily Special</span>
              </button>
            </div>
          </div>

          {/* Cards List Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {MENU_ITEMS.map((item) => (
              <div
                key={item.id}
                className="bg-white p-4 sm:p-5 border border-[#E5E2DB] hover:border-[#BF6A4E] transition-all flex flex-col justify-between group shadow-2xs"
              >
                <div>
                  <div className="relative h-36 overflow-hidden mb-3.5 border border-[#E5E2DB]">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-2 right-2 px-2.5 py-1 bg-[#2C2621] text-white text-[10px] font-sans uppercase tracking-widest font-semibold">
                      ${item.price.toFixed(2)} {item.unit}
                    </div>
                    {item.badge && (
                      <div className="absolute bottom-2 left-2 px-2 py-0.5 bg-[#BF6A4E] text-white text-[9px] font-sans uppercase tracking-widest font-bold">
                        {item.badge}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xl">{item.icon}</span>
                    <h3 className="font-bold text-[#2C2621] font-serif text-lg">
                      {item.name}
                    </h3>
                  </div>

                  <p className="text-xs font-serif text-[#8C847F] mb-3 leading-relaxed italic">
                    {item.description}
                  </p>

                  <div className="mb-4">
                    <p className="text-[9px] font-sans font-bold text-[#BF6A4E] uppercase tracking-widest mb-1.5">
                      Popular Flavors:
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {item.popularFlavors.map((flavor) => (
                        <span
                          key={flavor}
                          className="px-2 py-0.5 bg-[#FAF9F6] text-[#2C2621] text-[10px] font-sans uppercase border border-[#E5E2DB]"
                        >
                          {flavor}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E5E2DB] flex gap-2">
                  <button
                    onClick={() => {
                      onSelectQuickOrder(`I'd like to order 6 ${item.category}`);
                      onClose();
                    }}
                    className="flex-1 py-2.5 px-3 bg-white hover:bg-[#E8D5D0]/40 text-[#2C2621] border border-[#E5E2DB] text-[10px] font-sans uppercase tracking-wider font-semibold transition-all flex items-center justify-center"
                  >
                    <span>Order 6x</span>
                  </button>
                  <button
                    onClick={() => {
                      onSelectQuickOrder(`I want to order 2 ${item.category}`);
                      onClose();
                    }}
                    className="py-2.5 px-4 bg-[#2C2621] hover:bg-[#BF6A4E] text-white text-[10px] font-sans uppercase tracking-widest font-bold transition-all flex items-center justify-center gap-1.5 shadow-2xs"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Order 2x</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#FAF9F6] border-t border-[#E5E2DB] flex items-center justify-between text-xs text-[#2C2621]">
          <div className="flex items-center gap-2 font-serif italic text-[#8C847F]">
            <Sparkles className="w-4 h-4 text-[#BF6A4E]" />
            <span>Have custom dietary requirements? Ask in the chat assistant.</span>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-[#2C2621] text-white text-[10px] font-sans uppercase tracking-widest font-bold hover:bg-[#BF6A4E] transition-colors"
          >
            Close Menu
          </button>
        </div>
      </div>
    </div>
  );
};
