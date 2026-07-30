import React from 'react';
import { Order } from '../types';
import { Printer, X, CheckCircle2, ShieldCheck, QrCode, Banknote, CreditCard, Sparkles } from 'lucide-react';

interface StudentReceiptModalProps {
  order: Order | null;
  onClose: () => void;
}

export const getTokenColorDetails = (paymentMethod?: string, paymentStatus?: string, paidAmount: number = 0, totalAmount: number = 0) => {
  const isCashOrCounter = paymentMethod === 'cash' || paymentMethod === 'cod' || paymentStatus === 'pending_cash_payment';
  const isFullyPaid = paidAmount >= totalAmount || paymentStatus === 'paid' || paymentMethod === 'upi' || paymentMethod === 'UPI' || paymentMethod === 'online';
  
  if (isCashOrCounter) {
    return {
      type: 'counter',
      bgClass: 'bg-amber-500 text-slate-950',
      borderClass: 'border-amber-400',
      badgeBg: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800',
      pillClass: 'bg-amber-500 text-slate-950',
      label: 'CASH ON COUNTER',
      statusText: 'PENDING',
      icon: '💵',
      accentColor: '#f59e0b',
      themeBg: 'bg-gradient-to-r from-amber-500 to-orange-500'
    };
  } else if (isFullyPaid) {
    return {
      type: 'online_paid',
      bgClass: 'bg-emerald-600 text-white',
      borderClass: 'border-emerald-500',
      badgeBg: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800',
      pillClass: 'bg-emerald-600 text-white',
      label: 'PAID ONLINE (UPI)',
      statusText: 'COMPLETED',
      icon: '⚡',
      accentColor: '#10b981',
      themeBg: 'bg-gradient-to-r from-emerald-600 to-teal-600'
    };
  } else {
    return {
      type: 'advance',
      bgClass: 'bg-indigo-600 text-white',
      borderClass: 'border-indigo-400',
      badgeBg: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/80 dark:text-indigo-300 dark:border-indigo-800',
      pillClass: 'bg-indigo-600 text-white',
      label: '50% ADVANCE PAID',
      statusText: 'COMPLETED',
      icon: '💳',
      accentColor: '#6366f1',
      themeBg: 'bg-gradient-to-r from-indigo-600 to-blue-600'
    };
  }
};

export const StudentReceiptModal: React.FC<StudentReceiptModalProps> = ({
  order,
  onClose
}) => {
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  const remainingAtCounter = Math.max(0, order.total_amount - (order.paid_amount || 0));
  const tokenStyle = getTokenColorDetails(order.payment_method, order.payment_status, order.paid_amount, order.total_amount);

  // Dynamic QR Code URL for counter token scanning
  const qrData = `TOKEN:${order.order_code}|AMOUNT:${order.total_amount}|STATUS:${order.order_status}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrData)}`;

  return (
    <div className="fixed inset-0 z-[9999] bg-slate-950/90 backdrop-blur-xl flex flex-col p-3 sm:p-6 md:p-8 animate-in fade-in duration-300 h-screen w-screen overflow-y-auto touch-pan-y">
      {/* Top Fullscreen Header Navigation Bar */}
      <div className="flex justify-between items-center bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-5 py-3.5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xl max-w-3xl w-full mx-auto shrink-0 print-hidden mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-xl text-white shadow-md ${tokenStyle.bgClass}`}>
            {tokenStyle.icon}
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Official Student Ticket</p>
            <h2 className="text-base font-black text-slate-900 dark:text-white tracking-tight">Canteen Bite Receipt</h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-2xl shadow-md flex items-center gap-1.5 transition-all active:scale-95"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Print Receipt</span>
          </button>
          <button 
            onClick={onClose}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-full transition-all"
            title="Close Full Screen"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Main Fullscreen Printable Card Container */}
      <div className="flex-1 flex items-center justify-center py-2 w-full">
        <div className="bg-white max-w-lg w-full rounded-[2.5rem] shadow-2xl p-6 sm:p-8 border border-slate-100 relative my-auto shrink-0 print-area space-y-5">
          
          <div className="space-y-5">
            {/* Canteen Header */}
            <div className="text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-full text-[10px] font-black uppercase tracking-widest text-slate-700">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Canteen Bite • Hostel Dining</span>
              </div>
              <h1 className="text-xl font-black text-slate-950 uppercase tracking-tight">Canteen Bite</h1>
              <p className="text-[10px] font-bold text-slate-400">Hostel Block Canteen Pre-Order Ticket</p>
            </div>

            {/* COLOR CODED TOKEN BOX */}
            <div className={`p-5 rounded-3xl text-center space-y-2 border-2 shadow-lg ${tokenStyle.bgClass} ${tokenStyle.borderClass}`}>
              <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-90 block">
                {tokenStyle.label}
              </span>
              <p className="text-5xl font-black tracking-tight leading-none drop-shadow-sm">
                #{order.order_code}
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <div className="inline-block px-3 py-1 bg-black/20 rounded-full text-[9px] font-black uppercase tracking-widest text-white/90">
                  ORDER: {order.order_status.toUpperCase()}
                </div>
                <div className="inline-block px-3 py-1 bg-black/20 rounded-full text-[9px] font-black uppercase tracking-widest text-white/90">
                  PAYMENT: {tokenStyle.statusText}
                </div>
              </div>
            </div>

            {/* Token QR Code for Counter Scan */}
            <div className="bg-slate-50 rounded-3xl p-4 border border-slate-200/80 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Token QR Code</p>
                <p className="text-xs font-bold text-slate-800">Scan at counter for instant pickup</p>
                <p className="text-[10px] font-mono text-emerald-600 font-bold">Ref: #{order.order_code}</p>
              </div>
              <img 
                src={qrImageUrl} 
                alt="Token QR" 
                className="w-20 h-20 bg-white p-1 rounded-2xl border border-slate-200 shadow-sm shrink-0" 
              />
            </div>

            {/* Order Meta Info */}
            <div className="bg-slate-50/80 rounded-2xl p-4 text-xs font-bold text-slate-700 space-y-2 border border-slate-100">
              <div className="flex justify-between">
                <span className="text-slate-400 uppercase text-[10px]">Date & Time</span>
                <span className="text-slate-900 font-extrabold">{new Date(order.created_at).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 uppercase text-[10px]">Student Name</span>
                <span className="text-slate-900 font-extrabold">{order.student_details?.full_name || 'Student User'}</span>
              </div>
              {order.student_details?.register_number && (
                <div className="flex justify-between">
                  <span className="text-slate-400 uppercase text-[10px]">Reg No / Roll</span>
                  <span className="text-slate-900 font-extrabold">{order.student_details.register_number}</span>
                </div>
              )}
              {order.student_details?.hostel_name && (
                <div className="flex justify-between">
                  <span className="text-slate-400 uppercase text-[10px]">Hostel & Room</span>
                  <span className="text-slate-900 font-extrabold">{order.student_details.hostel_name} - {order.student_details.room_number || ''}</span>
                </div>
              )}
            </div>

            {/* Items Breakdown Table */}
            <div className="space-y-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Order Items</p>
              <div className="divide-y divide-slate-100 bg-slate-50/50 rounded-2xl p-3 border border-slate-100">
                {order.order_items?.map((item, idx) => (
                  <div key={idx} className="py-2 flex justify-between items-center text-xs">
                    <div>
                      <p className="font-black text-slate-900">{item.item_name}</p>
                      <p className="text-[10px] font-bold text-slate-400">{item.quantity} x ₹{item.price}</p>
                    </div>
                    <span className="font-black text-slate-900">₹{item.price * item.quantity}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Summary */}
            <div className="bg-slate-900 text-white rounded-3xl p-5 space-y-2.5">
              <div className="flex justify-between text-xs font-bold text-slate-400">
                <span>Total Amount</span>
                <span className="text-white">₹{order.total_amount}</span>
              </div>
              <div className="flex justify-between text-xs font-bold text-emerald-400">
                <span>Paid Online / Advance</span>
                <span>₹{order.paid_amount || 0}</span>
              </div>
              <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
                <span className="text-xs font-black uppercase tracking-wider text-slate-300">Collect at Counter</span>
                <span className="text-xl font-black text-amber-400">₹{remainingAtCounter}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action Footer */}
      <div className="max-w-3xl w-full mx-auto flex gap-3 pt-2 print-hidden shrink-0">
        <button
          onClick={handlePrint}
          className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl text-xs uppercase tracking-widest shadow-xl flex items-center justify-center gap-2 transition-all active:scale-95"
        >
          <Printer className="w-4 h-4" />
          <span>Print / Save Receipt</span>
        </button>
        <button
          onClick={onClose}
          className="py-4 px-6 bg-slate-800 hover:bg-slate-700 text-white font-black rounded-2xl text-xs uppercase tracking-widest transition-all"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default StudentReceiptModal;
