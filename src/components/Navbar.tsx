import React from 'react';
import { Cake, Code2, History, Sparkles, ShieldCheck } from 'lucide-react';
import { getCurrentUser } from '../lib/firebase';

interface NavbarProps {
  onOpenMenu: () => void;
  onOpenPastOrders: () => void;
  onOpenJsonInspector: () => void;
  onOpenWorkspaceHub: () => void;
  activeOrderCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenMenu,
  onOpenPastOrders,
  onOpenJsonInspector,
  onOpenWorkspaceHub,
  activeOrderCount,
}) => {
  const adminUser = getCurrentUser();

  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#E5E2DB] px-4 lg:px-12 py-3.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand Logo & Tagline */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#E8D5D0] flex items-center justify-center text-[#BF6A4E] text-lg font-bold font-serif shadow-2xs">
            V
          </div>
          <div>
            <div className="flex items-baseline gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold font-serif tracking-tight text-[#BF6A4E]">
                VENDEL BAKES
              </h1>
            </div>
            <p className="text-[10px] tracking-[0.18em] font-sans text-[#8C847F] uppercase font-medium hidden sm:block">
              Artisanal Confectionery — Customer Ordering
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-3 font-sans text-[11px] tracking-widest uppercase">
          <button
            onClick={onOpenMenu}
            className="flex items-center gap-1.5 px-3 py-2 rounded-none bg-white hover:bg-[#E8D5D0]/40 text-[#2C2621] border border-[#E5E2DB] font-semibold transition-all hover:text-[#BF6A4E] shadow-2xs"
            id="view-bakery-menu-button"
          >
            <Cake className="w-3.5 h-3.5 text-[#BF6A4E]" />
            <span>Daily Menu</span>
          </button>

          <button
            onClick={onOpenWorkspaceHub}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-none font-semibold transition-all shadow-2xs ${
              adminUser
                ? 'bg-emerald-800 hover:bg-emerald-900 text-white'
                : 'bg-[#2C2621] hover:bg-[#BF6A4E] text-white'
            }`}
            id="admin-portal-button"
            title="Bakery Admin Portal & Workspace Management"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden md:inline">
              {adminUser ? 'Admin Portal (Active)' : 'Admin Portal'}
            </span>
          </button>

          <button
            onClick={onOpenPastOrders}
            className="flex items-center gap-1.5 px-3 py-2 rounded-none bg-white hover:bg-[#E8D5D0]/40 text-[#2C2621] border border-[#E5E2DB] font-semibold transition-all hover:text-[#BF6A4E] shadow-2xs relative"
            id="past-orders-button"
          >
            <History className="w-3.5 h-3.5 text-[#8C847F]" />
            <span className="hidden md:inline">Orders</span>
            {activeOrderCount > 0 && (
              <span className="px-1.5 py-0.2 bg-[#BF6A4E] text-white text-[9px] font-bold rounded-full ml-1">
                {activeOrderCount}
              </span>
            )}
          </button>

          <button
            onClick={onOpenJsonInspector}
            className="flex items-center gap-1.5 px-3 py-2 rounded-none bg-white hover:bg-[#E8D5D0]/40 text-[#2C2621] border border-[#E5E2DB] font-semibold transition-all shadow-2xs"
            id="json-schema-inspector-button"
            title="Inspect backend JSON schema payload"
          >
            <Code2 className="w-3.5 h-3.5 text-[#8C847F]" />
            <span className="hidden sm:inline">JSON</span>
          </button>
        </div>
      </div>
    </header>
  );
};


