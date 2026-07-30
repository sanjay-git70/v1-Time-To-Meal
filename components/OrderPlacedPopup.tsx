import React from 'react';
import { CheckCircle2, Sparkles, QrCode, Clock, ShieldCheck, ArrowRight } from 'lucide-react';

interface OrderPlacedPopupProps {
  onClose: () => void;
  orderCode?: string;
}

const OrderPlacedPopup: React.FC<OrderPlacedPopupProps> = ({ onClose, orderCode }) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-300 p-4">
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-7 w-full max-w-sm text-center shadow-2xl border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-300 relative overflow-hidden space-y-5">
        
        {/* Animated Check Header */}
        <div className="flex justify-center pt-1">
          <div className="relative">
            <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-950/90 rounded-3xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 border-4 border-emerald-100 dark:border-emerald-800/60 shadow-lg shadow-emerald-500/10">
              <CheckCircle2 className="w-11 h-11 stroke-[2.5]" />
            </div>
            <div className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 p-2 rounded-2xl animate-pulse shadow-md">
              <Sparkles className="w-4 h-4 fill-slate-950" />
            </div>
          </div>
        </div>

        {/* Title */}
        <div>
          <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-full font-black text-[10px] uppercase tracking-widest border border-emerald-200 dark:border-emerald-800 inline-block mb-2">
            Auto-Accepted by Kitchen
          </span>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Order Confirmed!</h2>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">
            Your food token has been created and sent to the canteen kitchen.
          </p>
        </div>

        {/* Token Card */}
        {orderCode && (
          <div className="bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 text-white p-5 rounded-3xl shadow-xl shadow-emerald-600/25 space-y-1.5 relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 w-20 h-20 bg-white/10 rounded-full blur-xl pointer-events-none" />
            <div className="flex items-center justify-between px-2">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80">
                FOOD TOKEN CODE
              </span>
              <span className="flex items-center gap-1 bg-white/20 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase">
                <ShieldCheck className="w-3 h-3" /> VERIFIED
              </span>
            </div>
            <p className="text-5xl font-black tracking-tight drop-shadow-sm py-1">#{orderCode}</p>
            <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold text-emerald-100 bg-black/10 py-1 px-3 rounded-xl">
              <Clock className="w-3 h-3 text-amber-300" /> Estimated Pickup: 10 - 15 Mins
            </div>
          </div>
        )}

        {/* Button Action */}
        <button
          onClick={onClose}
          className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white py-4 rounded-2xl font-black uppercase text-xs tracking-wider shadow-xl active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
        >
          <span>View Live Order Ticket</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default OrderPlacedPopup;
