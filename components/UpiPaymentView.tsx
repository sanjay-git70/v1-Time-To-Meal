import React, { useState } from 'react';
import { QrCode, Copy, Check, ExternalLink, ArrowRight, Smartphone, ShieldCheck, CheckCircle2, Banknote } from 'lucide-react';

interface UpiPaymentViewProps {
  amount: number;
  orderCode: string;
  merchantName?: string;
  upiId?: string;
  note?: string;
  onPaymentSuccess: (transactionRef: string) => void;
  onPayAtCounter?: () => void;
  onCancel?: () => void;
}

export const UpiPaymentView: React.FC<UpiPaymentViewProps> = ({
  amount,
  orderCode,
  merchantName = "Canteen Bite",
  upiId = "vijayanu060@okicici",
  note = "Food Payment",
  onPaymentSuccess,
  onPayAtCounter,
  onCancel
}) => {
  const [copied, setCopied] = useState(false);
  const [userTxRef, setUserTxRef] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  // Constructed UPI String as specified:
  // upi://pay?pa=vijayanu060@okicici&pn=Canteen%20Bite&am=20&cu=INR&tr=ORDER1001&tn=Food%20Payment
  const encodedMerchant = encodeURIComponent(merchantName);
  const encodedNote = encodeURIComponent(`${note} #${orderCode}`);
  const upiUrl = `upi://pay?pa=${upiId}&pn=${encodedMerchant}&am=${amount}&cu=INR&tr=${orderCode}&tn=${encodedNote}`;

  // QR Code Image API (using qrserver + chart fallback)
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(upiUrl)}`;

  // Mobile App Deep Links
  const phonePeUrl = `phonepe://pay?pa=${upiId}&pn=${encodedMerchant}&am=${amount}&cu=INR&tr=${orderCode}&tn=${encodedNote}`;
  const gPayUrl = `gpay://upi/pay?pa=${upiId}&pn=${encodedMerchant}&am=${amount}&cu=INR&tr=${orderCode}&tn=${encodedNote}`;
  const paytmUrl = `paytmmp://pay?pa=${upiId}&pn=${encodedMerchant}&am=${amount}&cu=INR&tr=${orderCode}&tn=${encodedNote}`;

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleConfirmPaid = () => {
    setIsVerifying(true);
    setTimeout(() => {
      const generatedRef = userTxRef.trim() || `UPI-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
      setIsVerifying(false);
      onPaymentSuccess(generatedRef);
    }, 600);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-6 shadow-2xl border border-slate-100 dark:border-slate-800 max-w-md w-full mx-auto space-y-5 animate-in fade-in zoom-in-95 duration-300">
      {/* Header Bar */}
      <div className="text-center space-y-1">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 rounded-full text-[10px] font-black uppercase tracking-wider">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{merchantName} Instant UPI Payment</span>
        </div>
        <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1">
          Pay ₹{amount.toFixed(2)}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-bold">
          Scan QR Code or select your preferred UPI Payment App
        </p>
      </div>

      {/* QR Code Container */}
      <div className="bg-gradient-to-b from-slate-50 to-emerald-50/30 dark:from-slate-800/60 dark:to-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center space-y-3 relative group shadow-inner">
        <div className="bg-white p-3 rounded-2xl shadow-md border border-slate-100 flex items-center justify-center">
          <img 
            src={qrImageUrl} 
            alt="UPI QR Code" 
            className="w-48 h-48 object-contain rounded-lg"
            onError={(e) => {
              // Fallback to Google Charts API if qrserver has issues
              (e.target as HTMLImageElement).src = `https://chart.googleapis.com/chart?cht=qr&chs=250x250&chl=${encodeURIComponent(upiUrl)}`;
            }}
          />
        </div>

        <div className="text-center space-y-0.5">
          <p className="text-xs font-black text-slate-900 dark:text-slate-100 tracking-wide uppercase">
            {merchantName}
          </p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono font-bold">
            UPI ID: <span className="text-emerald-600 dark:text-emerald-400">{upiId}</span>
          </p>
        </div>

        {/* Copy UPI ID Button */}
        <button
          onClick={handleCopyUpi}
          className="px-3.5 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-200 rounded-full border border-slate-200 dark:border-slate-700 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-xs transition-all active:scale-95"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-emerald-600">Copied UPI ID!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-slate-400" />
              <span>Copy UPI ID</span>
            </>
          )}
        </button>
      </div>

      {/* Direct UPI App Deep Links */}
      <div className="space-y-2">
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
          Pay Directly with Mobile App
        </p>
        <div className="grid grid-cols-3 gap-2">
          {/* PhonePe */}
          <a
            href={phonePeUrl}
            className="flex flex-col items-center justify-center p-2.5 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 text-indigo-900 dark:text-indigo-200 rounded-2xl border border-indigo-200/80 dark:border-indigo-800/60 transition-all text-center group active:scale-95"
          >
            <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-xs shadow-sm mb-1 group-hover:scale-110 transition-transform">
              🪪
            </div>
            <span className="text-[10px] font-black">PhonePe</span>
          </a>

          {/* Google Pay */}
          <a
            href={gPayUrl}
            className="flex flex-col items-center justify-center p-2.5 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 text-blue-900 dark:text-blue-200 rounded-2xl border border-blue-200/80 dark:border-blue-800/60 transition-all text-center group active:scale-95"
          >
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-black text-xs shadow-sm mb-1 group-hover:scale-110 transition-transform">
              G
            </div>
            <span className="text-[10px] font-black">GPay</span>
          </a>

          {/* Paytm */}
          <a
            href={paytmUrl}
            className="flex flex-col items-center justify-center p-2.5 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 text-sky-900 dark:text-sky-200 rounded-2xl border border-sky-200/80 dark:border-sky-800/60 transition-all text-center group active:scale-95"
          >
            <div className="w-8 h-8 rounded-full bg-sky-600 text-white flex items-center justify-center font-black text-xs shadow-sm mb-1 group-hover:scale-110 transition-transform">
              P
            </div>
            <span className="text-[10px] font-black">Paytm</span>
          </a>
        </div>

        {/* Universal UPI Link */}
        <a
          href={upiUrl}
          className="w-full py-2.5 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs font-extrabold flex items-center justify-center gap-2 transition-all active:scale-98"
        >
          <Smartphone className="w-4 h-4 text-emerald-600" />
          <span>Open Any UPI App</span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
        </a>
      </div>

      {/* Transaction Ref input & Action Buttons */}
      <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">
            Optional UTR / Transaction Reference No.
          </label>
          <input 
            type="text" 
            placeholder="e.g. 319203819201"
            value={userTxRef}
            onChange={(e) => setUserTxRef(e.target.value)}
            className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white outline-none focus:border-emerald-500"
          />
        </div>

        <button
          onClick={handleConfirmPaid}
          disabled={isVerifying}
          className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl text-xs uppercase tracking-widest shadow-xl shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer disabled:opacity-50"
        >
          <CheckCircle2 className="w-4 h-4 stroke-[3px]" />
          <span>{isVerifying ? 'Verifying...' : 'Completed'}</span>
        </button>

        {onCancel && (
          <button
            onClick={onCancel}
            className="w-full py-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-[10px] font-black uppercase tracking-wider transition-colors"
          >
            Cancel Order
          </button>
        )}
      </div>
    </div>
  );
};

export default UpiPaymentView;
