import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { User, Order, MenuItem, OrderItem, StudentProfile, PaymentMethod } from '../types';
import { 
  ShoppingCart, CheckCircle, Utensils, LogOut, 
  User as UserIcon, ShoppingBag, Bell, X, 
  Clock, ArrowLeft, Mail, Phone, Hash, Key, 
  ChevronRight, MapPin, Search, Info, ShieldCheck, 
  CreditCard, Smartphone, QrCode, Copy, ExternalLink,
  ChevronLeft, ArrowRight, Home, Star, Plus as PlusIcon, Minus, AlertCircle, ShoppingCart as CartIcon, Check,
  Settings, Camera, SlidersHorizontal, Printer, AlertTriangle, Sparkles, Filter,
  LayoutGrid, Coffee, SunMedium, ChevronDown, CupSoda, ChevronUp, Store,
  Sun, Moon, Laptop, Shield
} from 'lucide-react';
import { CANCEL_WINDOW_MS } from '../constants';
import OrderPlacedPopup from './OrderPlacedPopup';
import { useOrderNotifications } from '../hooks/useOrderNotifications';
import { useTheme } from '../hooks/useTheme';
import { CameraCaptureModal } from './CameraCaptureModal';
import { OrderPipelineStepper } from './OrderPipelineStepper';
import { NotificationBell } from './NotificationBell';
import { SettingsModal } from './SettingsModal';
import { StudentReceiptModal, getTokenColorDetails } from './StudentReceiptModal';
import { CancelOrderModal } from './CancelOrderModal';
import { UpiPaymentView } from './UpiPaymentView';
import { MilkshakesBanner } from './MilkshakesBanner';

// Quick check if constants didn't export some icons, we import them from lucide-react safely
import { Plus, ListFilter, Trash2, CheckCircle2, RotateCw, XCircle } from 'lucide-react';

interface StudentViewProps {
  user: User;
  orders: Order[];
  menu: MenuItem[];
  onUpdateOrders: (orders: Order[]) => void;
  onLogout: () => void;
  onUpdateProfile: (profile: StudentProfile) => void;
}

type StudentTab = 'home' | 'orders' | 'history' | 'cart' | 'profile' | 'settings' | 'search';
type CheckoutStep = 'basket' | 'billing' | 'payment';

const CancellationTimer = ({ createdAt }: { createdAt: string }) => {
  const getRemaining = useCallback(() => {
    const created = new Date(createdAt).getTime();
    const now = Date.now();
    const diff = CANCEL_WINDOW_MS - (now - created);
    return Math.max(0, diff);
  }, [createdAt]);

  const [timeLeft, setTimeLeft] = useState(getRemaining());

  useEffect(() => {
    if (timeLeft <= 0) return;
    const interval = setInterval(() => {
      const next = getRemaining();
      setTimeLeft(next);
      if (next <= 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [getRemaining, timeLeft]);

  if (timeLeft <= 0) {
    return (
      <div className="flex items-center gap-1 px-2.5 py-1 bg-gray-100 dark:bg-slate-800 text-gray-400 rounded-full border border-gray-200 dark:border-slate-700">
        <Clock className="w-3 h-3" />
        <span className="text-[11px] font-bold">Cancel : Expired</span>
      </div>
    );
  }

  const mins = Math.floor(timeLeft / 60000);
  const secs = Math.floor((timeLeft % 60000) / 1000);

  return (
    <div className="flex items-center gap-1.5 px-3 py-1 bg-rose-50 text-rose-600 dark:bg-rose-950/80 dark:text-rose-300 rounded-full border border-rose-200 dark:border-rose-800/80 animate-pulse">
      <Clock className="w-3.5 h-3.5 text-rose-500" />
      <span className="text-xs font-black tracking-wider">
        Cancel : {mins.toString().padStart(2, '0')}:{secs.toString().padStart(2, '0')}
      </span>
    </div>
  );
};

interface OrderQrModalProps {
  order: Order;
  onClose: () => void;
  qrError: boolean;
  setQrError: (val: boolean) => void;
  qrRetryCount: number;
  onRetry: () => void;
}

const OrderQrModal: React.FC<OrderQrModalProps> = ({
  order,
  onClose,
  qrError,
  setQrError,
  qrRetryCount,
  onRetry
}) => {
  const [activeTab, setActiveTab] = useState<'camera' | 'code'>('camera');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera device access not supported in this browser.');
      }
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
        audio: false
      });
      streamRef.current = mediaStream;
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play().catch(e => console.log('Camera play:', e));
      }
    } catch (err: any) {
      console.error('Camera access error:', err);
      setCameraError(err?.message || 'Camera permission required.');
    }
  }, [facingMode]);

  useEffect(() => {
    if (activeTab === 'camera') {
      startCamera();
    } else {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    }
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    };
  }, [activeTab, facingMode, startCamera]);

  return (
    <div className="fixed inset-0 z-[9999] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 max-w-sm w-full rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 p-6 space-y-4 text-center relative overflow-hidden">
        <button 
          onClick={() => {
            if (streamRef.current) {
              streamRef.current.getTracks().forEach(t => t.stop());
            }
            onClose();
          }}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-full transition-colors cursor-pointer z-10"
        >
          <X className="w-4 h-4" />
        </button>

        <div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-2 font-black">
            <QrCode className="w-6 h-6 stroke-[2.5]" />
          </div>
          <h3 className="text-base font-black text-slate-900 dark:text-white">QR Code Reader & Token</h3>
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Order #{order.order_code} • Scan or show at counter</p>
        </div>

        <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setActiveTab('camera')}
            className={`py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'camera'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Camera Reader</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('code')}
            className={`py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'code'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Order Token</span>
          </button>
        </div>

        {activeTab === 'camera' && (
          <div className="space-y-3">
            <div className="relative aspect-square w-full bg-slate-950 rounded-[1.75rem] overflow-hidden flex items-center justify-center border-2 border-emerald-500/50 shadow-inner">
              {cameraError ? (
                <div className="p-4 text-center text-white flex flex-col items-center justify-center gap-2">
                  <AlertTriangle className="w-8 h-8 text-amber-400" />
                  <p className="text-xs text-slate-300 font-medium">{cameraError}</p>
                  <button
                    onClick={startCamera}
                    className="mt-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase rounded-xl flex items-center gap-1"
                  >
                    <RotateCw className="w-3 h-3" /> Enable Camera
                  </button>
                </div>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-8 border-2 border-emerald-400/80 rounded-2xl pointer-events-none flex items-center justify-center">
                    <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-pulse shadow-lg shadow-emerald-400/80" />
                  </div>
                  <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur-md px-2.5 py-1 rounded-full text-[9px] font-black text-emerald-400 flex items-center gap-1 uppercase tracking-wider">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" /> Live Camera
                  </div>
                  <button
                    type="button"
                    onClick={() => setFacingMode(prev => prev === 'environment' ? 'user' : 'environment')}
                    className="absolute top-3 right-3 p-2 bg-slate-900/80 text-white rounded-full backdrop-blur-md hover:bg-slate-900 cursor-pointer"
                    title="Switch Front/Back Camera"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">
              Position counter QR code inside frame for scanner verification
            </p>
          </div>
        )}

        {activeTab === 'code' && (
          <div className="space-y-3">
            {qrError ? (
              <div className="p-4 bg-rose-50 dark:bg-rose-950/40 rounded-2xl border border-rose-200 dark:border-rose-900/60 space-y-3 text-center">
                <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto" />
                <p className="text-xs text-rose-700 dark:text-rose-300 font-bold">Failed to load QR code image.</p>
                <button 
                  onClick={onRetry}
                  className="w-full py-2.5 bg-rose-600 text-white font-extrabold rounded-xl text-xs uppercase flex items-center justify-center gap-1"
                >
                  <RotateCw className="w-3.5 h-3.5" /> Retry Token
                </button>
              </div>
            ) : (
              <div className="p-3 bg-white rounded-2xl border-2 border-emerald-500 inline-block shadow-md">
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`TOKEN:${order.order_code}|AMOUNT:${order.total_amount}`)}&r=${qrRetryCount}`}
                  alt="Token QR Code"
                  onError={() => setQrError(true)}
                  className="w-48 h-48 mx-auto object-contain bg-white p-1 rounded-lg"
                />
              </div>
            )}
            <div className="bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-2xl border border-slate-100 dark:border-slate-800">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Verified Token Code</span>
              <p className="text-lg font-mono font-black text-emerald-600 dark:text-emerald-400">#{order.order_code}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const StudentView: React.FC<StudentViewProps> = ({ user, orders, menu, onUpdateOrders, onLogout, onUpdateProfile }) => {
  const [activeTab, setActiveTab] = useState<StudentTab>('home');
  const [tabHistory, setTabHistory] = useState<StudentTab[]>([]);
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [checkoutStep, setCheckoutStep] = useState<CheckoutStep>('basket');
  
  // Filtering & Sorting State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [dietaryFilter, setDietaryFilter] = useState<'all' | 'veg' | 'non-veg'>(() => {
    return (localStorage.getItem('hb_veg_preference') as any) || 'all';
  });
  const [maxPrice, setMaxPrice] = useState<number>(300);
  const [sortBy, setSortBy] = useState<'recommended' | 'price-low' | 'price-high'>('recommended');
  const [showFilterBar, setShowFilterBar] = useState(false);

  // Modals & UI Controls State
  const { theme, setTheme } = useTheme();
  const [qrModalOrder, setQrModalOrder] = useState<Order | null>(null);
  const [qrError, setQrError] = useState(false);
  const [qrRetryCount, setQrRetryCount] = useState(0);
  const [showPlacedPopup, setShowPlacedPopup] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState<MenuItem | null>(null);
  const [selectedMealQty, setSelectedMealQty] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<string>('upi'); // upi only
  const [paymentRatio, setPaymentRatio] = useState<'half' | 'full'>('full'); // Enforce 100% full payment
  
  const [selectedCanteenName, setSelectedCanteenName] = useState<string>('TimeToMeal Main Canteen');
  const ordersScrollRef = useRef<HTMLDivElement>(null);

  const scrollToTopOrders = () => {
    if (ordersScrollRef.current) {
      ordersScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToBottomOrders = () => {
    if (ordersScrollRef.current) {
      ordersScrollRef.current.scrollTo({ 
        top: ordersScrollRef.current.scrollHeight, 
        behavior: 'smooth' 
      });
    } else {
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    }
  };

  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<Order | null>(null);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const [selectedDetailsOrderId, setSelectedDetailsOrderId] = useState<string | null>(null);

  const [cancellingPageOrderId, setCancellingPageOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('Changed my mind');
  const [cancelComment, setCancelComment] = useState<string>('');
  const [cancelSuccessData, setCancelSuccessData] = useState<{ referenceNumber: string } | null>(null);
  const [canteenRatings, setCanteenRatings] = useState<Record<string, number>>({});
  const [ratingModalOrder, setRatingModalOrder] = useState<Order | null>(null);
  const [ratingStars, setRatingStars] = useState<number>(5);
  const [ratingComment, setRatingComment] = useState<string>('');
  const [showThankYouPopup, setShowThankYouPopup] = useState<boolean>(false);

  const [paymentScreenOrderId, setPaymentScreenOrderId] = useState<string | null>(null);
  const [paymentStep, setPaymentStep] = useState<'options' | 'qr' | 'upi_id' | 'more' | 'success' | 'failed'>('options');
  const [paymentResultData, setPaymentResultData] = useState<{ paymentId: string; txId: string; amount: number } | null>(null);

  // Browser Notification API Hook
  const {
    notifications,
    permission,
    requestNotificationPermission,
    markAllAsRead,
    clearNotifications,
    markAsRead
  } = useOrderNotifications(orders, user.id);

  // UPI Payment State
  const [upiId, setUpiId] = useState('canteen@upi');
  const [payeeName, setPayeeName] = useState('TimeToMeal Canteen');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'submitted'>('pending');

  const studentProfile = user.profile as StudentProfile;
  const isProfileIncomplete = !studentProfile?.register_number || !studentProfile?.hostel_name;

  const myActiveOrders = useMemo(() => {
    return orders.filter(order => order.student_id === user.id && ['pending', 'preparing', 'ready'].includes(order.order_status));
  }, [orders, user.id]);

  const myPastOrders = useMemo(() => {
    return orders.filter(order => order.student_id === user.id && ['delivered', 'cancelled'].includes(order.order_status));
  }, [orders, user.id]);

  useEffect(() => {
    if (orders.length === 0) {
      const seedPastOrders: Order[] = [
        {
          id: 'past-1',
          student_id: user.id,
          canteen_id: 's1',
          total_amount: 85,
          paid_amount: 43,
          order_status: 'delivered',
          order_type: 'online',
          order_code: '5214',
          created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
          order_items: [
            { menu_item_id: 'm1', item_name: 'Masala Dosa', price: 45, quantity: 1 },
            { menu_item_id: 'm4', item_name: 'Cold Coffee', price: 40, quantity: 1 }
          ],
          student_details: studentProfile
        },
        {
          id: 'past-2',
          student_id: user.id,
          canteen_id: 's1',
          total_amount: 120,
          paid_amount: 0,
          order_status: 'delivered',
          order_type: 'online',
          order_code: '9420',
          created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          order_items: [
            { menu_item_id: 'm2', item_name: 'Veg Thali', price: 85, quantity: 1 },
            { menu_item_id: 'm3', item_name: 'Vegetable Sandwich', price: 35, quantity: 1 }
          ],
          student_details: studentProfile
        },
        {
          id: 'past-3',
          student_id: user.id,
          canteen_id: 's1',
          total_amount: 40,
          paid_amount: 20,
          order_status: 'cancelled',
          order_type: 'online',
          order_code: '3104',
          created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          order_items: [
            { menu_item_id: 'm4', item_name: 'Cold Coffee', price: 40, quantity: 1 }
          ],
          student_details: studentProfile
        }
      ];
      onUpdateOrders(seedPastOrders);
    }
  }, [orders.length, onUpdateOrders, user.id, studentProfile]);

  const handleReorder = (orderItems: OrderItem[]) => {
    let addedCount = 0;
    const unavailableItems: string[] = [];

    setCart(prev => {
      const newCart = [...prev];
      orderItems.forEach(item => {
        const menuItem = menu.find(m => m.id === item.menu_item_id);
        if (menuItem && menuItem.availability) {
          const existingIdx = newCart.findIndex(c => c.menu_item_id === item.menu_item_id);
          if (existingIdx > -1) {
            newCart[existingIdx].quantity += item.quantity;
          } else {
            newCart.push({
              menu_item_id: item.menu_item_id,
              item_name: item.item_name,
              price: item.price,
              quantity: item.quantity
            });
          }
          addedCount++;
        } else {
          unavailableItems.push(item.item_name);
        }
      });
      return newCart;
    });

    if (addedCount > 0) {
      alert(`Selected meals from past order have been added to your Cart!`);
      navigateTo('cart');
    }
    if (unavailableItems.length > 0) {
      alert(`Some items from this past order are currently unavailable: ${unavailableItems.join(', ')}`);
    }
  };

  const navigateTo = useCallback((tab: StudentTab) => {
    setIsSettingsOpen(false);
    if (tab === 'cart') setCheckoutStep('basket');
    if (tab === activeTab) return;
    setTabHistory(prev => [...prev, activeTab]);
    setActiveTab(tab);
  }, [activeTab]);

  const goBack = useCallback(() => {
    if (activeTab === 'cart' && checkoutStep !== 'basket') {
      if (checkoutStep === 'payment') setCheckoutStep('billing');
      else setCheckoutStep('basket');
      return;
    }
    if (tabHistory.length === 0) return;
    const previous = tabHistory[tabHistory.length - 1];
    setTabHistory(prev => prev.slice(0, -1));
    setActiveTab(previous);
  }, [tabHistory, activeTab, checkoutStep]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') goBack();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goBack]);

  const [profileForm, setProfileForm] = useState({
    full_name: studentProfile?.full_name || '',
    register_number: studentProfile?.register_number || '',
    hostel_name: studentProfile?.hostel_name || '',
    room_number: studentProfile?.room_number || '',
    phone_number: studentProfile?.phone_number || ''
  });

  const total = useMemo(() => cart.reduce((sum, i) => sum + (i.price * i.quantity), 0), [cart]);
  const upfront = paymentRatio === 'full' ? total : Math.round(total * 0.5);

  const handleConfirmCancelOrder = (orderId: string, reason: string, comment?: string) => {
    const fullReason = comment && comment.trim() ? `${reason} (${comment.trim()})` : reason;
    const updatedOrders = orders.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          order_status: 'cancelled' as const,
          cancellation_reason: fullReason
        };
      }
      return o;
    });
    onUpdateOrders(updatedOrders);
  };

  const handleCameraPhotoCapture = (dataUrl: string) => {
    onUpdateProfile({
      ...studentProfile,
      photo_url: dataUrl
    });
  };

  const toggleCartItem = (item: MenuItem, qty = 1) => {
    setCart(prev => {
      const exists = prev.find(i => i.menu_item_id === item.id);
      if (exists) {
        // If already exists, we toggle/remove if no qty is passed or update quantity
        return prev.filter(i => i.menu_item_id !== item.id);
      }
      return [...prev, { menu_item_id: item.id, item_name: item.item_name, price: item.price, quantity: qty }];
    });
  };

  const updateCartQty = (menuItemId: string, change: number) => {
    setCart(prev => prev.map(item => {
      if (item.menu_item_id === menuItemId) {
        const nextQty = Math.max(1, item.quantity + change);
        return { ...item, quantity: nextQty };
      }
      return item;
    }));
  };

  const removeCartItem = (menuItemId: string) => {
    setCart(prev => prev.filter(item => item.menu_item_id !== menuItemId));
  };

  const handlePayRemaining = (orderId: string) => {
    const updated = orders.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          paid_amount: o.total_amount,
          payment_status: 'paid' as const
        };
      }
      return o;
    });
    onUpdateOrders(updated);
    alert('Remaining balance paid successfully! Order payment status is now Paid.');
  };

  const handleChangePaymentMethod = (orderId: string, newMethod: string, newRatio: 'half' | 'full') => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    if (order.order_status !== 'pending') {
      alert('Payment method can only be changed while order status is Pending.');
      return;
    }
    const isFull = newRatio === 'full' || newMethod === 'Razorpay' || newMethod === 'UPI';
    const paid = newMethod === 'cod' ? 0 : (isFull ? order.total_amount : Math.round(order.total_amount * 0.5));
    const status = newMethod === 'cod' ? 'pending_cash_payment' as const : (isFull ? 'paid' as const : 'advance_paid' as const);
    
    const updated = orders.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          payment_method: newMethod === 'cod' ? 'cash' : newMethod,
          paid_amount: paid,
          payment_status: status
        };
      }
      return o;
    });
    onUpdateOrders(updated);
    alert('Payment method updated successfully.');
  };

  const handleRazorpayCheckoutForExistingOrder = (orderId: string, amountDue: number) => {
    const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_TJCR2oIU69Zu0j';
    const existingOrder = orders.find(o => o.id === orderId);
    if (!existingOrder) return;
    
    const processSuccessfulPayment = (paymentId: string) => {
      const updatedOrders = orders.map(order => {
        if (order.id === orderId) {
          const prevPaid = order.paid_amount || 0;
          const newPaid = prevPaid + amountDue;
          const isFullyPaid = newPaid >= order.total_amount;
          return {
            ...order,
            paid_amount: newPaid,
            payment_status: isFullyPaid ? 'paid' : 'advance_paid',
            payments: [
              ...(order.payments || []),
              {
                order_id: orderId,
                payment_method: 'Razorpay',
                payment_status: 'completed',
                transaction_reference: paymentId,
                paid_amount: amountDue
              }
            ]
          };
        }
        return order;
      });
      onUpdateOrders(updatedOrders);
      alert('Payment successful!');
      setPaymentScreenOrderId(null);
    };

    if (typeof window !== 'undefined' && window.Razorpay) {
      try {
        const options = {
          key: razorpayKey,
          amount: Math.round(amountDue * 100), // in paise
          currency: 'INR',
          name: 'TimeToMeal Campus Canteen',
          description: `Pending Payment for Order #${existingOrder.order_code}`,
          image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=200',
          handler: function (response: any) {
            const paymentId = response.razorpay_payment_id || `pay_${Math.random().toString(36).substr(2, 9)}`;
            processSuccessfulPayment(paymentId);
          },
          prefill: {
            name: studentProfile?.full_name || 'Student User',
            email: user.email || 'student@campus.edu',
            contact: studentProfile?.phone_number || '9876543210'
          },
          theme: {
            color: '#059669' // Emerald theme
          },
          modal: {
            ondismiss: function() {
              console.log('Payment checkout cancelled');
            }
          }
        };
        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', function (response: any) {
          alert('Payment failed: ' + response.error.description);
        });
        rzp.open();
      } catch (err) {
        console.error('Razorpay initialization failed', err);
        processSuccessfulPayment(`pay_mock_${Math.random().toString(36).substr(2, 9)}`);
      }
    } else {
      processSuccessfulPayment(`pay_mock_${Math.random().toString(36).substr(2, 9)}`);
    }
  };

  const handleRazorpayCheckout = () => {
    if (cart.length === 0) return;
    const canteenId = menu.length > 0 ? menu[0].canteen_id : 'canteen-1';
    const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_TJCR2oIU69Zu0j';
    const orderCode = Math.floor(1000 + Math.random() * 9000).toString();

    const processSuccessfulPayment = (paymentId: string) => {
      setTransactionRef(paymentId);
      const newOrder: Order = {
        id: Math.random().toString(36).substr(2, 9),
        student_id: user.id,
        canteen_id: canteenId,
        total_amount: total,
        paid_amount: upfront,
        payment_method: 'Razorpay',
        payment_status: paymentRatio === 'full' ? 'paid' : 'advance_paid',
        order_status: 'pending',
        order_type: 'online',
        order_code: orderCode,
        created_at: new Date().toISOString(),
        order_items: [...cart],
        student_details: studentProfile,
        payments: [{
          order_id: '',
          payment_method: 'Razorpay',
          payment_status: 'completed',
          transaction_reference: paymentId,
          paid_amount: upfront
        }]
      };

      onUpdateOrders([newOrder, ...orders]);
      setShowPlacedPopup(true);
      setCart([]);
      setCheckoutStep('basket');
      navigateTo('orders');
    };

    if (typeof window !== 'undefined' && window.Razorpay) {
      try {
        const options = {
          key: razorpayKey,
          amount: Math.round(upfront * 100), // Upfront reservation in paise
          currency: 'INR',
          name: 'TimeToMeal Campus Canteen',
          description: `Meal Reservation Upfront Payment (Ref: #${orderCode})`,
          image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=200',
          handler: function (response: any) {
            const paymentId = response.razorpay_payment_id || `pay_${Math.random().toString(36).substr(2, 9)}`;
            processSuccessfulPayment(paymentId);
          },
          prefill: {
            name: studentProfile?.full_name || 'Student User',
            email: user.email || 'student@campus.edu',
            contact: studentProfile?.phone_number || '9876543210'
          },
          notes: {
            student_id: user.id,
            register_number: studentProfile?.register_number || 'REG-USER',
            hostel: studentProfile?.hostel_name || 'Hostel',
            order_code: orderCode
          },
          theme: {
            color: '#059669' // Emerald theme
          },
          modal: {
            ondismiss: function() {
              console.log('Razorpay modal closed');
            }
          }
        };

        const rzp = new window.Razorpay(options);
        rzp.open();
      } catch (err) {
        console.error('Razorpay invocation error:', err);
        const fallbackPaymentId = `pay_rzp_${Math.random().toString(36).substr(2, 9)}`;
        processSuccessfulPayment(fallbackPaymentId);
      }
    } else {
      const fallbackPaymentId = `pay_rzp_${Math.random().toString(36).substr(2, 9)}`;
      processSuccessfulPayment(fallbackPaymentId);
    }
  };

  const finalizeOrder = () => {
    if (paymentMethod === 'razorpay') {
      handleRazorpayCheckout();
      return;
    }

    const canteenId = menu.length > 0 ? menu[0].canteen_id : 'canteen-1';
    const tr = 'TM-' + Math.random().toString(36).substr(2, 9).toUpperCase();
    setTransactionRef(tr);
    
    const isFull = paymentRatio === 'full' || paymentMethod === 'upi';
    const paid = paymentMethod === 'cod' ? 0 : upfront;
    const pStatus = paymentMethod === 'cod' ? 'pending_cash_payment' : (isFull ? 'paid' : 'advance_paid');

    const isAutoAccept = localStorage.getItem('hb_auto_accept_orders') !== 'false';

    const newOrder: Order = {
      id: Math.random().toString(36).substr(2, 9),
      student_id: user.id,
      canteen_id: canteenId,
      total_amount: total,
      paid_amount: paid,
      payment_method: paymentMethod === 'cod' ? 'cash' : 'UPI',
      payment_status: pStatus,
      order_status: isAutoAccept ? 'preparing' : 'pending',
      order_type: 'online',
      order_code: Math.floor(1000 + Math.random() * 9000).toString(),
      created_at: new Date().toISOString(),
      order_items: [...cart],
      student_details: studentProfile,
    };
    onUpdateOrders([newOrder, ...orders]);
    setShowPlacedPopup(true);
    setCart([]);
    setCheckoutStep('basket');
    navigateTo('orders');
  };

  const handleConfirmPayment = () => {
    setPaymentStatus('submitted');
    setShowPlacedPopup(true);
    setCart([]); // Clear cart upon successful submission
  };

  const handlePopupClose = () => {
    setShowPlacedPopup(false);
    navigateTo('orders');
  };

  const filteredMenu = useMemo(() => {
    return menu.filter(m => {
      const matchesSearch = m.item_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            m.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || m.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchesDietary = dietaryFilter === 'all' || 
                             (dietaryFilter === 'veg' && m.is_veg !== false) ||
                             (dietaryFilter === 'non-veg' && m.is_veg === false);
      const matchesPrice = m.price <= maxPrice;
      return matchesSearch && matchesCategory && matchesDietary && matchesPrice;
    }).sort((a, b) => {
      if (sortBy === 'price-low') return a.price - b.price;
      if (sortBy === 'price-high') return b.price - a.price;
      return 0;
    });
  }, [menu, searchTerm, selectedCategory, dietaryFilter, maxPrice, sortBy]);

  const categories = useMemo(() => {
    const cats = new Set(menu.map(m => m.category));
    return ['all', ...Array.from(cats)];
  }, [menu]);

  // Handle detailed view action
  const handleOpenMealDetail = (item: MenuItem) => {
    setSelectedMeal(item);
    const existing = cart.find(c => c.menu_item_id === item.id);
    setSelectedMealQty(existing ? existing.quantity : 1);
  };

  const handleAddFromDetail = () => {
    if (!selectedMeal) return;
    setCart(prev => {
      const exists = prev.find(i => i.menu_item_id === selectedMeal.id);
      if (exists) {
        return prev.map(i => i.menu_item_id === selectedMeal.id ? { ...i, quantity: selectedMealQty } : i);
      }
      return [...prev, { menu_item_id: selectedMeal.id, item_name: selectedMeal.item_name, price: selectedMeal.price, quantity: selectedMealQty }];
    });
    setSelectedMeal(null);
  };

  // Slider Button for Slide to Confirm
  const SlideButton = ({ onConfirm }: { onConfirm: () => void }) => {
    const [sliderValue, setSliderValue] = useState(0);
    const [isConfirmed, setIsConfirmed] = useState(false);
    const sliderRef = useRef<HTMLDivElement>(null);

    const updateSlider = (clientX: number) => {
      if (!sliderRef.current) return;
      const rect = sliderRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const percent = Math.min(Math.max(0, (x / rect.width) * 100), 100);
      setSliderValue(percent);
      if (percent >= 90) {
        setIsConfirmed(true);
        setSliderValue(100);
        setTimeout(onConfirm, 400);
      }
    };

    return (
      <div 
        ref={sliderRef}
        onClick={() => {
          if (!isConfirmed) {
            setIsConfirmed(true);
            setSliderValue(100);
            setTimeout(onConfirm, 300);
          }
        }}
        className="relative h-14 bg-emerald-600 hover:bg-emerald-700 rounded-[12px] overflow-hidden flex items-center justify-center p-1 select-none cursor-pointer shadow-sm w-full touch-none transition-all"
        onTouchMove={(e) => !isConfirmed && updateSlider(e.touches[0].clientX)}
        onMouseMove={(e) => !isConfirmed && e.buttons === 1 && updateSlider(e.clientX)}
        onMouseUp={() => !isConfirmed && setSliderValue(0)}
        onTouchEnd={() => !isConfirmed && setSliderValue(0)}
      >
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
            {isConfirmed ? 'Generating Token...' : 'Swipe or Tap to Generate Food Token'}
          </span>
        </div>
        <div 
          className="absolute left-1 h-12 w-16 bg-white text-emerald-600 rounded-[10px] shadow-sm flex items-center justify-center transition-transform"
          style={{ transform: `translateX(${(sliderValue / 100) * (sliderRef.current?.offsetWidth ? sliderRef.current.offsetWidth - 72 : 0)}px)` }}
        >
          <ArrowRight className="w-5 h-5 font-bold" />
        </div>
      </div>
    );
  };

  return (
    <div className={`bg-[#F8FAF9] dark:bg-slate-950 text-gray-900 dark:text-slate-100 font-sans transition-colors duration-300 ${(activeTab === 'cart' || activeTab === 'orders' || activeTab === 'history') ? 'h-screen h-[100dvh] overflow-hidden flex flex-col' : 'min-h-screen pb-32'}`}>
      {/* Upper header - Clean human-crafted layout */}
      {activeTab === 'home' && (
      <header className="sticky top-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-slate-100 dark:border-slate-800 px-5 py-3 flex justify-between items-center z-40 transition-colors duration-300 shrink-0">
        <div className="flex items-center gap-3">
          {activeTab !== 'home' ? (
            <button 
              onClick={() => navigateTo('home')}
              className="flex items-center gap-1.5 text-slate-800 dark:text-white font-extrabold hover:text-emerald-600 transition-colors py-1.5 px-3.5 -ml-2 rounded-full bg-slate-100/90 dark:bg-slate-800/90"
              title="Go back to Home"
            >
              <ChevronLeft className="w-5 h-5 text-emerald-600 stroke-[3px]" />
              <span className="text-xs uppercase tracking-wider font-extrabold">Done</span>
            </button>
          ) : (
            <div 
              onClick={() => navigateTo('profile')}
              className="cursor-pointer group flex items-center gap-2"
              title="Click to view profile"
            >
              <div>
                <p className="text-xs text-slate-400 dark:text-slate-400 font-semibold flex items-center gap-1 leading-none">
                  Hello, Welcome! <span className="text-sm">👋</span>
                </p>
                <h2 className="text-base font-black text-slate-900 dark:text-white mt-1 tracking-tight group-hover:text-emerald-600 transition-colors">
                  {studentProfile?.full_name || 'Sanjay Kumar'}
                </h2>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {isProfileIncomplete && (
            <button 
              onClick={() => navigateTo('profile')}
              className="bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[8px] font-black px-2.5 py-1 rounded-full uppercase tracking-widest border border-amber-200 dark:border-amber-800 animate-pulse hidden sm:block"
            >
              Complete Profile
            </button>
          )}

          {/* Circular Bell Button */}
          <div className="w-10 h-10 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-full shadow-sm flex items-center justify-center">
            <NotificationBell 
              notifications={notifications}
              permission={permission}
              onRequestPermission={requestNotificationPermission}
              onMarkAllAsRead={markAllAsRead}
              onClearNotifications={clearNotifications}
              onMarkAsRead={markAsRead}
              onNotificationClick={(orderId) => {
                setSelectedDetailsOrderId(orderId);
                setActiveTab('orders');
              }}
            />
          </div>

          {/* Report Issue Form Link */}
          <a
            href="https://forms.gle/5GrbTt79HG7HBq7g9"
            target="_blank"
            rel="noopener noreferrer"
            className="w-10 h-10 bg-emerald-50 dark:bg-emerald-950/80 hover:bg-emerald-100 dark:hover:bg-emerald-900/80 text-emerald-700 dark:text-emerald-300 rounded-full flex items-center justify-center transition-colors border border-emerald-200 dark:border-emerald-800 shadow-sm shrink-0"
            title="Report Issue / Feedback Form"
          >
            <AlertCircle className="w-4.5 h-4.5" />
          </a>

          {/* Profile Icon Button */}
          <button 
            onClick={() => navigateTo('profile')}
            className="w-10 h-10 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-full flex items-center justify-center transition-colors border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden"
            title="Student Profile"
          >
            <img 
              src={studentProfile?.photo_url || "https://res.cloudinary.com/qtgefn7x/image/upload/v1785337791/wallpaperflare.com_wallpaper_zygdkh.jpg"} 
              alt="Profile" 
              className="w-full h-full object-cover" 
            />
          </button>
        </div>
      </header>
      )}

      {/* Main Tab Renderers */}
      <main className={`max-w-2xl mx-auto w-full ${(activeTab === 'cart' || activeTab === 'orders' || activeTab === 'history') ? 'flex-1 flex flex-col min-h-0' : ''}`}>
        {/* DEDICATED FULL SEARCH PAGE VIEW */}
        {activeTab === 'search' && (
          <div className="px-5 pt-3 space-y-4 animate-in fade-in duration-300 pb-24">
            {/* Integrated Search Bar with Right-Side Veg Switch Dropdown Pill */}
            <div className="relative flex items-center bg-white dark:bg-slate-900 rounded-full border border-slate-200/90 dark:border-slate-800 shadow-sm px-4 py-2">
              <Search className="w-5 h-5 text-slate-400 shrink-0 mr-2.5" />
              <input 
                type="text" 
                placeholder="Search pizza, sandwich, meals..." 
                className="w-full bg-transparent border-none outline-none font-semibold text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 py-1"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                autoFocus
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')}
                  className="p-1 text-slate-400 hover:text-slate-600 mr-1.5"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              <div className="w-[1px] h-5 bg-slate-200 dark:bg-slate-800 mx-1.5 shrink-0" />

              {/* Veg & Non-Veg Toggle Buttons */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-full border border-slate-200/80 dark:border-slate-700/80 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const next = dietaryFilter === 'veg' ? 'all' : 'veg';
                    setDietaryFilter(next);
                    localStorage.setItem('hb_veg_preference', next);
                  }}
                  className={`px-2.5 py-1 rounded-full font-black text-[9px] tracking-tight uppercase transition-all shadow-xs flex items-center gap-1 ${
                    dietaryFilter === 'veg' 
                      ? 'bg-emerald-600 text-white shadow-sm' 
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                  title="Filter Veg Items"
                >
                  🌱 VEG
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = dietaryFilter === 'non-veg' ? 'all' : 'non-veg';
                    setDietaryFilter(next);
                    localStorage.setItem('hb_veg_preference', next);
                  }}
                  className={`px-2.5 py-1 rounded-full font-black text-[9px] tracking-tight uppercase transition-all shadow-xs flex items-center gap-1 ${
                    dietaryFilter === 'non-veg' 
                      ? 'bg-rose-600 text-white shadow-sm' 
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                  title="Filter Non-Veg Items"
                >
                  🍗 NON-VEG
                </button>
              </div>
            </div>

            {/* Milkshakes & Specials Banner */}
            <MilkshakesBanner 
              onAddToCart={(item, qty) => addToCart(item, qty)}
              onOpenDetail={(item) => handleOpenMealDetail(item)}
              cartItems={cart}
            />

            {/* Quick Popular Searches Tags */}
            <div className="space-y-2">
              <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Popular Searches</span>
              <div className="flex flex-wrap gap-2">
                {['Pizza 🍕', 'Sandwich 🥪', 'Cold Coffee ☕', 'Veg Thali 🍱', 'Burger 🍔', 'Dosa 🥞', 'Fries 🍟'].map(tag => (
                  <button
                    key={tag}
                    onClick={() => setSearchTerm(tag.split(' ')[0])}
                    className="px-3.5 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[10px] font-extrabold text-slate-700 dark:text-slate-200 hover:border-emerald-500 hover:text-emerald-600 transition-colors shadow-sm"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Search Results */}
            <section className="space-y-3 pt-2">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-black text-slate-400 dark:text-slate-400 uppercase tracking-widest">
                  {searchTerm ? `Search Results for "${searchTerm}"` : 'All Food Items'}
                </h3>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{filteredMenu.length} items available</span>
              </div>

              {filteredMenu.length === 0 ? (
                <div className="py-16 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl flex flex-col items-center justify-center gap-3">
                  <Utensils className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                  <p className="text-xs font-black text-slate-600 dark:text-slate-300 uppercase tracking-wider">No food items found matching "{searchTerm}"</p>
                  <button 
                    onClick={() => setSearchTerm('')} 
                    className="text-xs font-black text-emerald-600 hover:underline uppercase"
                  >
                    Clear Search
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3.5">
                  {filteredMenu.map(item => {
                    const inCart = cart.find(i => i.menu_item_id === item.id);
                    const qty = inCart ? inCart.quantity : 0;
                    
                    const hostelName = item.canteen_id === 's2' ? 'Hostel Block B Mess' : 'Hostel Block A Canteen';
                    const isVeg = item.is_veg !== false;
                    const stockRemaining = item.stock_online || 15;

                    return (
                      <div 
                        key={item.id} 
                        onClick={() => handleOpenMealDetail(item)}
                        className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[1.75rem] p-3 shadow-xs hover:shadow-md transition-all cursor-pointer relative flex flex-col justify-between group"
                      >
                        <div>
                          {/* Image Box */}
                          <div className="w-full h-32 rounded-[1.25rem] overflow-hidden bg-slate-100 dark:bg-slate-800 relative">
                            <img 
                              src={item.imageUrl} 
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                              referrerPolicy="no-referrer" 
                            />
                            {/* Veg / Non-veg Badge on Top-Left */}
                            <div className="absolute top-2 left-2 z-10">
                              {isVeg ? (
                                <span className="bg-emerald-600 text-white font-extrabold text-[8px] px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm flex items-center gap-0.5">
                                  🌱 VEG
                                </span>
                              ) : (
                                <span className="bg-rose-600 text-white font-extrabold text-[8px] px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm flex items-center gap-0.5">
                                  🍗 NON-VEG
                                </span>
                              )}
                            </div>
                            {/* Category Badge on Bottom-Left */}
                            <div className="absolute bottom-2 left-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md text-slate-800 dark:text-slate-200 text-[8px] font-extrabold px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1 border border-slate-200/50 dark:border-slate-800">
                              🧁 {item.category.toLowerCase()}
                            </div>
                          </div>
                          
                          {/* Food Title */}
                          <h4 className="text-xs font-black text-slate-900 dark:text-white mt-2.5 line-clamp-1">{item.item_name}</h4>

                          {/* Location Pin & Hostel Name */}
                          <p className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 truncate flex items-center gap-1 mt-1">
                            <span className="text-rose-500">📍</span> {hostelName}
                          </p>
                          
                          {/* Status & Stock Badges */}
                          <div className="flex items-center gap-1.5 mt-1.5 text-[9px] font-extrabold">
                            <span className="text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/80 px-2 py-0.5 rounded-full flex items-center gap-1 border border-emerald-100 dark:border-emerald-900">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              Active
                            </span>
                            <span className="text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/80 px-2 py-0.5 rounded-full border border-amber-200/70 dark:border-amber-900/60 flex items-center gap-0.5">
                              🔥 {stockRemaining} left
                            </span>
                          </div>
                        </div>

                        {/* Price & Counter Stepper Row */}
                        <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                          <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">₹{item.price}</span>
                          
                          {qty > 0 ? (
                            <div 
                              onClick={(e) => e.stopPropagation()}
                              className="bg-emerald-50 dark:bg-emerald-950/90 border border-emerald-200 dark:border-emerald-800/80 rounded-full px-2 py-0.5 flex items-center justify-between gap-1.5 shadow-xs transition-all"
                            >
                              <button 
                                type="button"
                                onClick={() => updateCartQty(item.id, -1)}
                                className="w-5 h-5 rounded-full text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200/70 dark:hover:bg-emerald-900/80 flex items-center justify-center font-black text-xs active:scale-90 transition-all"
                                title="Decrease quantity"
                              >
                                -
                              </button>
                              <span className="text-xs font-black text-emerald-900 dark:text-emerald-100 min-w-[14px] text-center">{qty}</span>
                              <button 
                                type="button"
                                onClick={() => updateCartQty(item.id, 1)}
                                className="w-5 h-5 bg-emerald-600 text-white rounded-full flex items-center justify-center font-black text-xs hover:bg-emerald-700 shadow-xs active:scale-90 transition-all"
                                title="Increase quantity"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleCartItem(item, 1);
                              }}
                              className="w-8 h-8 rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-90 text-white flex items-center justify-center font-black shadow-md shadow-emerald-600/25 transition-all"
                              title="Add item to cart"
                            >
                              <Plus className="w-4 h-4 stroke-[3px]" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* HOME TAB VIEW */}
        {activeTab === 'home' && (
          <div className="space-y-4 pt-2 animate-in fade-in duration-500">
            {/* Clean White Search Bar Container */}
            <div className="px-5">
              <div 
                onClick={() => navigateTo('search')}
                className="relative flex items-center bg-white dark:bg-slate-900 rounded-full border border-slate-100 dark:border-slate-800 shadow-sm px-4 py-2.5 transition-all focus-within:ring-2 focus-within:ring-emerald-500 cursor-pointer"
              >
                <Search className="w-5 h-5 text-slate-400 shrink-0 mr-2.5" />
                <input 
                  type="text" 
                  placeholder="Search pizza, sandwich, meals..." 
                  className="w-full bg-transparent border-none outline-none font-semibold text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 py-1 cursor-pointer"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onClick={() => navigateTo('search')}
                  onFocus={() => navigateTo('search')}
                  readOnly
                />

                <div className="w-[1px] h-5 bg-slate-200 dark:bg-slate-800 mx-1.5 shrink-0" />

                {/* Veg & Non-Veg Toggle Buttons */}
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-full border border-slate-200/80 dark:border-slate-700/80 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const next = dietaryFilter === 'veg' ? 'all' : 'veg';
                      setDietaryFilter(next);
                      localStorage.setItem('hb_veg_preference', next);
                    }}
                    className={`px-2.5 py-1 rounded-full font-black text-[9px] tracking-tight uppercase transition-all shadow-xs flex items-center gap-1 ${
                      dietaryFilter === 'veg' 
                        ? 'bg-emerald-600 text-white shadow-sm' 
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                    title="Filter Veg Items"
                  >
                    🌱 VEG
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const next = dietaryFilter === 'non-veg' ? 'all' : 'non-veg';
                      setDietaryFilter(next);
                      localStorage.setItem('hb_veg_preference', next);
                    }}
                    className={`px-2.5 py-1 rounded-full font-black text-[9px] tracking-tight uppercase transition-all shadow-xs flex items-center gap-1 ${
                      dietaryFilter === 'non-veg' 
                        ? 'bg-rose-600 text-white shadow-sm' 
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                    title="Filter Non-Veg Items"
                  >
                    🍗 NON-VEG
                  </button>
                </div>
              </div>
            </div>

            {/* Top 40% Section: Categories & Preorder Banner */}
            <div className="space-y-4">
              {/* Categories Section - Exactly like Reference UI */}
              <section className="space-y-2.5">
                <div className="px-5 flex justify-between items-center">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">Categories</h3>
                  <button 
                    onClick={() => navigateTo('search')}
                    className="text-xs font-black text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-0.5"
                  >
                    View all <ChevronRight className="w-3.5 h-3.5 stroke-[3px]" />
                  </button>
                </div>

                {/* Horizontal Category Cards */}
                <div className="flex gap-2.5 overflow-x-auto px-5 pb-1 no-scrollbar scroll-smooth">
                  {[
                    { cat: 'all', label: 'All', icon: <LayoutGrid className="w-4 h-4 text-emerald-600" /> },
                    { cat: 'Breakfast', label: 'Breakfast', icon: <Coffee className="w-4 h-4 text-amber-500" /> },
                    { cat: 'Lunch', label: 'Lunch', icon: <SunMedium className="w-4 h-4 text-amber-500" /> },
                    { cat: 'Snacks', label: 'Snacks', icon: <Utensils className="w-4 h-4 text-amber-500" /> },
                    { cat: 'milkshakes', label: 'Milkshakes 🧋', icon: <CupSoda className="w-4 h-4 text-pink-500" /> }
                  ].map(item => {
                    const isSelected = selectedCategory === item.cat;
                    return (
                      <button
                        key={item.cat}
                        onClick={() => setSelectedCategory(item.cat)}
                        className={`px-4 py-2 rounded-2xl text-xs font-black flex items-center gap-2 whitespace-nowrap transition-all shadow-xs ${
                          isSelected 
                            ? 'bg-emerald-50 dark:bg-emerald-950 border-2 border-emerald-500 text-emerald-700 dark:text-emerald-300' 
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-100 dark:border-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Campus Cafe Promo Banner - Compact Top 40% height */}
              <div className="px-5">
                <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 rounded-3xl p-4 text-white relative overflow-hidden shadow-md shadow-emerald-500/15">
                  <div className="relative z-10 max-w-[70%]">
                    <span className="bg-[#FEF08A] text-slate-900 font-black text-[8px] px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-flex items-center gap-1 shadow-xs">
                      ☕ CAMPUS CAFE
                    </span>
                    <h3 className="text-base font-black tracking-tight mt-1.5 leading-tight text-white">Preorder Meals, Bypass Queue</h3>
                    <p className="text-[10px] text-emerald-100/90 font-medium mt-1 leading-snug">Instant digital reservation for Hostel blocks.</p>
                    
                    <button 
                      onClick={() => navigateTo('search')}
                      className="bg-white text-emerald-800 text-[10px] font-black px-3.5 py-1.5 rounded-full shadow-xs hover:bg-emerald-50 transition-all inline-flex items-center gap-1.5 mt-2.5 cursor-pointer"
                    >
                      <span>Preorder Now</span>
                      <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center">
                        <ArrowRight className="w-2.5 h-2.5 stroke-[3px]" />
                      </div>
                    </button>
                  </div>

                  {/* Right side illustration graphic */}
                  <div className="absolute -right-1 bottom-0 w-24 h-24 opacity-20 flex items-center justify-center">
                    <Utensils className="w-full h-full text-white" />
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom 60% Section: Today's Selection Menu Grid */}
            <section className="px-5 space-y-3 pb-24 pt-1">
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/80 pb-2">
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                    Today's Selection
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  </h3>
                  <p className="text-[10px] font-bold text-slate-400">Available fresh at Hostel & Campus canteens</p>
                </div>
                <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-100 dark:border-emerald-900">
                  {filteredMenu.length} items available
                </span>
              </div>

              {filteredMenu.length === 0 ? (
                <div className="py-12 text-center bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl flex flex-col items-center justify-center gap-3">
                  <Utensils className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                  <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">No matching items found</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3.5">
                  {filteredMenu.map(item => {
                    const inCart = cart.find(i => i.menu_item_id === item.id);
                    const qty = inCart ? inCart.quantity : 0;
                    
                    // Hostel Block & Food Status Metadata
                    const hostelName = item.canteen_id === 's2' ? 'Hostel Block B Mess' : 'Hostel Block A Canteen';
                    const isVeg = item.is_veg !== false;
                    const stockRemaining = item.stock_online || 15;

                    return (
                      <div 
                        key={item.id} 
                        onClick={() => handleOpenMealDetail(item)}
                        className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[1.75rem] p-3 shadow-xs hover:shadow-md transition-all cursor-pointer relative flex flex-col justify-between group"
                      >
                        <div>
                          {/* Image Box */}
                          <div className="w-full h-32 rounded-[1.25rem] overflow-hidden bg-slate-100 dark:bg-slate-800 relative">
                            <img 
                              src={item.imageUrl} 
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                              referrerPolicy="no-referrer" 
                            />
                            {/* Top Left Veg/Non-Veg Badge */}
                            <div className="absolute top-2 left-2 z-10">
                              {isVeg ? (
                                <span className="bg-emerald-600 text-white font-extrabold text-[8px] px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm flex items-center gap-0.5">
                                  🌱 VEG
                                </span>
                              ) : (
                                <span className="bg-rose-600 text-white font-extrabold text-[8px] px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm flex items-center gap-0.5">
                                  🍗 NON-VEG
                                </span>
                              )}
                            </div>
                            {/* Bottom Left Category Badge */}
                            <div className="absolute bottom-2 left-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md text-slate-800 dark:text-slate-200 text-[8px] font-extrabold px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1 border border-slate-200/50 dark:border-slate-800">
                              🧁 {item.category.toLowerCase()}
                            </div>
                          </div>

                          {/* Food Title */}
                          <h4 className="text-xs font-black text-slate-900 dark:text-white mt-2.5 line-clamp-1">{item.item_name}</h4>

                          {/* Location Pin & Hostel Name */}
                          <p className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 truncate flex items-center gap-1 mt-1">
                            <span className="text-rose-500">📍</span> {hostelName}
                          </p>
                          
                          {/* Status & Stock Badges */}
                          <div className="flex items-center gap-1.5 mt-1.5 text-[9px] font-extrabold">
                            <span className="text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/80 px-2 py-0.5 rounded-full flex items-center gap-1 border border-emerald-100 dark:border-emerald-900">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              Active
                            </span>
                            <span className="text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/80 px-2 py-0.5 rounded-full border border-amber-200/70 dark:border-amber-900/60 flex items-center gap-0.5">
                              🔥 {stockRemaining} left
                            </span>
                          </div>
                        </div>

                        {/* Price & Counter Stepper Row */}
                        <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                          <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">₹{item.price}</span>

                          {qty > 0 ? (
                            <div 
                              onClick={(e) => e.stopPropagation()}
                              className="bg-emerald-50 dark:bg-emerald-950/90 border border-emerald-200 dark:border-emerald-800/80 rounded-full px-2 py-0.5 flex items-center justify-between gap-1.5 shadow-xs transition-all"
                            >
                              <button 
                                type="button"
                                onClick={() => updateCartQty(item.id, -1)}
                                className="w-5 h-5 rounded-full text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200/70 dark:hover:bg-emerald-900/80 flex items-center justify-center font-black text-xs active:scale-90 transition-all"
                                title="Decrease quantity"
                              >
                                -
                              </button>
                              <span className="text-xs font-black text-emerald-900 dark:text-emerald-100 min-w-[14px] text-center">{qty}</span>
                              <button 
                                type="button"
                                onClick={() => updateCartQty(item.id, 1)}
                                className="w-5 h-5 bg-emerald-600 text-white rounded-full flex items-center justify-center font-black text-xs hover:bg-emerald-700 shadow-xs active:scale-90 transition-all"
                                title="Increase quantity"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleCartItem(item, 1);
                              }}
                              className="w-8 h-8 rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-90 text-white flex items-center justify-center font-black shadow-md shadow-emerald-600/25 transition-all"
                              title="Add item to cart"
                            >
                              <Plus className="w-4 h-4 stroke-[3px]" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ACTIVE TICKETS VIEW */}
        {(activeTab === 'orders' || activeTab === 'history') && (
          <div className="flex-1 flex flex-col min-h-0 bg-gray-50 dark:bg-slate-950 w-full animate-in slide-in-from-right-4 duration-300">
            {cancellingPageOrderId ? (
              /* CANCEL ORDER PAGE */
              (() => {
                const cancelOrder = orders.find(o => o.id === cancellingPageOrderId);
                if (cancelSuccessData) {
                  return (
                    <div className="flex-1 overflow-y-auto px-4 pt-4 pb-24 max-w-xl mx-auto w-full">
                       <div className="bg-white dark:bg-slate-900 rounded-[12px] p-6 shadow-sm border border-gray-100 dark:border-slate-800 text-center space-y-4">
                        <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                          <Check className="w-8 h-8" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Order Cancelled</h3>
                        <p className="text-sm text-gray-500">Your order #{cancelOrder?.order_code} has been cancelled.</p>
                        <div className="bg-gray-50 dark:bg-slate-800/50 rounded-lg p-4 text-left space-y-3 mt-4">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Refund Status</span>
                            <span className="font-semibold text-emerald-600">Processed (3-5 Days)</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Reference No.</span>
                            <span className="font-semibold text-slate-900 dark:text-white">{cancelSuccessData.referenceNumber}</span>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setCancellingPageOrderId(null);
                            setSelectedDetailsOrderId(null);
                            setCancelSuccessData(null);
                            navigateTo('home');
                          }}
                          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-[12px] transition-all"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="flex-1 flex flex-col min-h-0">
                    <div className="px-4 py-3 bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 flex items-center shadow-sm shrink-0 sticky top-0 z-10">
                      <button 
                        onClick={() => setCancellingPageOrderId(null)}
                        className="text-slate-900 dark:text-white font-bold text-sm flex items-center gap-2 hover:text-emerald-600 transition-colors"
                      >
                        <ChevronLeft className="w-5 h-5" /> Back
                      </button>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-36 max-w-xl mx-auto w-full touch-pan-y">
                      <div className="bg-white dark:bg-slate-900 p-4 rounded-[12px] shadow-sm border border-gray-100 dark:border-slate-800">
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">Token #{cancelOrder?.order_code}</span>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">₹{cancelOrder?.total_amount}</span>
                        </div>
                        <p className="text-sm text-gray-500 truncate">
                          {cancelOrder?.order_items?.[0]?.item_name} {cancelOrder?.order_items && cancelOrder.order_items.length > 1 ? `+ ${cancelOrder.order_items.length - 1} more` : ''}
                        </p>
                      </div>

                      <div className="bg-white dark:bg-slate-900 p-4 rounded-[12px] shadow-sm border border-gray-100 dark:border-slate-800">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Reason for Cancellation</p>
                        <div className="space-y-3">
                          {['Ordered by mistake', 'Changed my mind', 'Long waiting time', 'Payment issue', 'Other'].map(reason => (
                            <label key={reason} className="flex items-center gap-3 cursor-pointer group">
                              <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${cancelReason === reason ? 'border-emerald-600' : 'border-gray-300 dark:border-slate-600 group-hover:border-emerald-500'}`}>
                                {cancelReason === reason && <div className="w-2.5 h-2.5 bg-emerald-600 rounded-full" />}
                              </div>
                              <input
                                type="radio"
                                className="hidden"
                                checked={cancelReason === reason}
                                onChange={() => setCancelReason(reason)}
                              />
                              <span className="text-sm font-medium text-slate-900 dark:text-slate-200">{reason}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="bg-white dark:bg-slate-900 p-4 rounded-[12px] shadow-sm border border-gray-100 dark:border-slate-800">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Additional Comments</p>
                        <textarea
                          value={cancelComment}
                          onChange={(e) => setCancelComment(e.target.value)}
                          placeholder="Tell us more..."
                          className="w-full p-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-[8px] text-sm text-slate-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 resize-none h-24 transition-all"
                        />
                      </div>

                      <button
                        onClick={() => {
                          const refNum = `REF-${Math.floor(100000 + Math.random() * 900000)}`;
                          handleConfirmCancelOrder(cancelOrder!.id, cancelReason, cancelComment);
                          setCancelSuccessData({ referenceNumber: refNum });
                        }}
                        className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3.5 rounded-[12px] shadow-sm transition-all active:scale-[0.98] mt-2"
                      >
                        Submit Cancellation
                      </button>
                    </div>
                  </div>
                );
              })()
            ) : paymentScreenOrderId ? (
              /* DYNAMIC QR PAYMENT PAGE FROM ACTIVE ORDERS (REMAINING PAYMENT OR CASH PAYMENT) */
              (() => {
                  const payOrder = orders.find(o => o.id === paymentScreenOrderId);
                  const amountDue = payOrder?.total_amount! - payOrder?.paid_amount!;
                  return (
                    <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-slate-950">
                      <div className="px-4 py-3 bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 flex items-center shadow-sm shrink-0 sticky top-0 z-10">
                        <button 
                          onClick={() => {
                            setPaymentScreenOrderId(null);
                            setPaymentStep('options');
                          }}
                          className="text-slate-900 dark:text-white font-bold text-sm flex items-center gap-2 hover:text-emerald-600 transition-colors"
                        >
                          <ChevronLeft className="w-5 h-5" /> Back
                        </button>
                      </div>

                      <div className="flex-1 overflow-y-auto px-4 py-6 max-w-md mx-auto w-full pb-36 touch-pan-y">
                        <div className="text-center mb-6">
                           <p className="text-sm text-gray-500 font-medium">Amount Due</p>
                           <h2 className="text-4xl font-black text-slate-900 dark:text-white mt-1">₹{amountDue}</h2>
                        </div>

                        {paymentStep === 'options' && (
                          <div className="space-y-4">
                            <div className="bg-gray-50 dark:bg-slate-900 p-4 rounded-[12px] border border-gray-100 dark:border-slate-800">
                               <p className="text-sm font-semibold text-gray-700 dark:text-slate-300 mb-3">Pay securely with Razorpay</p>
                               <button
                                 onClick={() => {
                                    handleRazorpayCheckoutForExistingOrder(payOrder!.id, amountDue);
                                 }}
                                 className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-[12px] shadow-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] text-sm"
                               >
                                 <CreditCard className="w-5 h-5" /> Pay Now
                               </button>
                               <p className="text-xs text-center text-gray-500 mt-3">Cards, UPI, Netbanking, Wallets supported</p>
                            </div>
                          </div>
                        )}
                        
                        {paymentStep === 'success' && paymentResultData && (
                          <div className="text-center space-y-4 animate-in zoom-in-95 mt-4">
                            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border-4 border-emerald-100">
                              <CheckCircle className="w-8 h-8" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Payment Successful</h3>
                            <div className="bg-gray-50 dark:bg-slate-800 rounded-[12px] p-4 text-left space-y-2 mt-4 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-500">Paid</span>
                                <span className="font-bold text-slate-900 dark:text-white">₹{paymentResultData.amount}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Payment ID</span>
                                <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white">{paymentResultData.paymentId}</span>
                              </div>
                            </div>
                            <button
                              onClick={() => {
                                setPaymentScreenOrderId(null);
                                setPaymentStep('options');
                              }}
                              className="w-full bg-emerald-600 text-white font-bold py-3.5 rounded-[12px] mt-4 shadow-sm"
                            >
                              Done
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
              })()
            ) : selectedDetailsOrderId ? (
              /* ORDER DETAILS PAGE */
              (() => {
                const order = orders.find(o => o.id === selectedDetailsOrderId);
                if (!order) return null;
                
                const timeDiff = new Date(order.created_at).getTime() + 20 * 60000 - Date.now();
                const canCancel = timeDiff > 0 && order.order_status === 'pending';
                const isFullyPaid = order.paid_amount >= order.total_amount;
                
                return (
                  <div className="flex-1 flex flex-col min-h-0 bg-gray-50 dark:bg-slate-950">
                    <div className="px-4 py-3 bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 flex items-center shadow-sm shrink-0 sticky top-0 z-10">
                      <button 
                        onClick={() => setSelectedDetailsOrderId(null)}
                        className="text-slate-900 dark:text-white font-bold text-sm flex items-center gap-2 hover:text-emerald-600 transition-colors"
                      >
                        <ChevronLeft className="w-5 h-5" /> Back
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-36 max-w-xl mx-auto w-full touch-pan-y">
                      <div className="bg-white dark:bg-slate-900 rounded-[12px] p-4 shadow-sm border border-gray-100 dark:border-slate-800 space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-1">Order Information</p>
                            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">#{order.order_code}</h2>
                          </div>
                          <span className={`px-3 py-1 text-xs font-bold rounded-full border ${
                              order.order_status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800' :
                              order.order_status === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800' :
                              order.order_status === 'preparing' ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800' :
                              order.order_status === 'ready' ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800' :
                              'bg-gray-50 text-gray-700 border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                            }`}>
                              {order.order_status.charAt(0).toUpperCase() + order.order_status.slice(1)}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
                          <div>
                            <p className="text-[11px] text-gray-500 font-medium">Date & Time</p>
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-200">{new Date(order.created_at).toLocaleString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, month: 'short', day: 'numeric' })}</p>
                          </div>
                          <div>
                            <p className="text-[11px] text-gray-500 font-medium">Estimated Cancel Time</p>
                            <div className="mt-1">
                              <CancellationTimer createdAt={order.created_at} />
                            </div>
                          </div>
                          <div>
                            <p className="text-[11px] text-gray-500 font-medium">Canteen Name</p>
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-200">{order.canteen_id === 's2' ? 'Hostel Block B Mess' : selectedCanteenName}</p>
                          </div>
                          <div>
                            <p className="text-[11px] text-gray-500 font-medium">Order Type</p>
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-200 capitalize">{order.order_type.replace('_', ' ')}</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white dark:bg-slate-900 rounded-[12px] p-4 shadow-sm border border-gray-100 dark:border-slate-800">
                        <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-3">Ordered Items</p>
                        <div className="space-y-3">
                          {order.order_items.map((item, idx) => {
                            const menuItem = menu.find(m => m.id === item.menu_item_id);
                            return (
                              <div key={idx} className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-lg bg-gray-100 dark:bg-slate-800 overflow-hidden shrink-0">
                                   <img src={menuItem?.imageUrl} className="w-full h-full object-cover" alt={item.item_name} referrerPolicy="no-referrer" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{item.item_name}</p>
                                  <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                                </div>
                                <span className="font-bold text-sm text-slate-900 dark:text-white">₹{item.price * item.quantity}</span>
                              </div>
                            );
                          })}
                        </div>
                        <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-between items-center">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-200">Total Amount</span>
                          <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">₹{order.total_amount}</span>
                        </div>
                      </div>

                      <div className="bg-white dark:bg-slate-900 rounded-[12px] p-4 shadow-sm border border-gray-100 dark:border-slate-800 space-y-3">
                        <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-2">Payment Information</p>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600 dark:text-slate-300">Method</span>
                          <span className="text-sm font-semibold text-slate-900 dark:text-white capitalize">UPI Digital Token</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600 dark:text-slate-300">Status</span>
                          <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                            Fully Paid
                          </span>
                        </div>
                      </div>

                      {/* Action Row: Left = Cancel Button, Right = Scan Button */}
                      <div className="pt-2 grid grid-cols-2 gap-3">
                        {order.order_status === 'cancelled' ? (
                          <div className="bg-slate-100 dark:bg-slate-800 text-slate-400 font-bold py-3.5 rounded-2xl text-xs flex items-center justify-center gap-1.5 cursor-not-allowed border border-slate-200 dark:border-slate-700">
                            <XCircle className="w-4 h-4" />
                            <span>Cancelled</span>
                          </div>
                        ) : order.order_status === 'delivered' || order.order_status === 'completed' ? (
                          <div className="bg-slate-100 dark:bg-slate-800 text-slate-400 font-bold py-3.5 rounded-2xl text-xs flex items-center justify-center gap-1.5 cursor-not-allowed border border-slate-200 dark:border-slate-700">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            <span>Delivered</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => setCancellingOrderId(order.id)}
                            className="bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 font-extrabold py-3.5 rounded-2xl text-xs transition-all border border-rose-200 dark:border-rose-900/60 active:scale-[0.98] flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Cancel Order</span>
                          </button>
                        )}

                        <button 
                          onClick={() => {
                            setQrError(false);
                            setQrModalOrder(order);
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 rounded-2xl text-xs transition-all shadow-md active:scale-[0.98] flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <QrCode className="w-4 h-4 stroke-[2.5]" />
                          <span>Scan QR Code</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              /* ACTIVE ORDERS LIST (TRACKING VIEW) */
              <div className="flex-1 flex flex-col min-h-0 bg-gray-50 dark:bg-slate-950 relative">
                <div className="px-4 py-3 bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between shadow-sm shrink-0 sticky top-0 z-10">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                    <span className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Active Orders</span>
                    <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800 flex items-center gap-1 w-fit">
                      <Store className="w-3 h-3 text-emerald-600 shrink-0" />
                      {selectedCanteenName}
                    </span>
                  </div>
                </div>
                
                <div 
                  ref={ordersScrollRef}
                  className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-44 max-w-xl mx-auto w-full scroll-smooth touch-pan-y"
                >
                  {orders.length === 0 ? (
                    <div className="text-center mt-20 p-6 bg-white dark:bg-slate-900 rounded-[12px] border border-gray-100 dark:border-slate-800 shadow-sm">
                      <div className="w-16 h-16 bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-500 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Utensils className="w-8 h-8" />
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">No active orders</h3>
                      <p className="text-sm text-gray-500 mt-1">Your recent food orders will appear here.</p>
                      <button 
                        onClick={() => setActiveTab('home')}
                        className="mt-6 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-[12px] transition-all shadow-sm active:scale-95"
                      >
                        Order Food
                      </button>
                    </div>
                  ) : (
                    orders.filter(o => o.order_status !== 'delivered' && o.order_status !== 'cancelled').map(order => {
                      const userRating = canteenRatings[order.id];

                      return (
                        <div key={order.id} className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 space-y-3.5">
                          {/* Top Row: Token Number in H1 font size on Top Left, Total Price on Top Right */}
                          <div className="flex justify-between items-start pb-3 border-b border-gray-100 dark:border-slate-800">
                            <div>
                              <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-0.5">Token Number</span>
                              <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-none">
                                #{order.order_code}
                              </h1>
                              <p className="text-xs font-extrabold text-slate-500 dark:text-slate-400 mt-2 flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-slate-400" />
                                {new Date(order.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })}
                              </p>
                            </div>
                            
                            {/* Order Total Price on Right */}
                            <div className="text-right">
                              <p className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Total Price</p>
                              <p className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
                                ₹{order.total_amount}
                              </p>
                            </div>
                          </div>

                          {/* Bottom Action Row: Left = Rating Button, Right = View Order Details */}
                          <div className="grid grid-cols-2 gap-2 pt-1">
                            {/* Left Side: Rating Button */}
                            <button
                              onClick={() => {
                                setRatingStars(userRating || 5);
                                setRatingModalOrder(order);
                              }}
                              className="w-full bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/80 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800 font-bold py-3 rounded-2xl text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shadow-xs"
                            >
                              <Star className={`w-4 h-4 ${userRating ? 'fill-amber-400 text-amber-500' : 'text-amber-500'}`} />
                              <span>{userRating ? `${userRating}⭐ Rated` : 'Rate Canteen'}</span>
                            </button>

                            {/* Right Side: View Order Details */}
                            <button
                              onClick={() => setSelectedDetailsOrderId(order.id)}
                              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-2xl text-xs transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                            >
                              <Utensils className="w-3.5 h-3.5" />
                              <span>View Order Details</span>
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}

                  {orders.some(o => o.order_status === 'delivered' || o.order_status === 'cancelled') && (
                    <div className="pt-6">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight mb-4 px-2">Past Orders</h4>
                      <div className="space-y-3">
                        {orders.filter(o => o.order_status === 'delivered' || o.order_status === 'cancelled').map(order => (
                          <div key={order.id} className="bg-white dark:bg-slate-900 p-4 rounded-[12px] shadow-sm border border-gray-100 dark:border-slate-800 opacity-75 hover:opacity-100 transition-opacity">
                            <div className="flex justify-between items-start mb-3">
                              <div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-white">#{order.order_code}</h3>
                                <p className="text-xs text-gray-500 font-medium mt-0.5">{new Date(order.created_at).toLocaleDateString()}</p>
                              </div>
                              <span className={`px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full border ${
                                order.order_status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'
                              }`}>
                                {order.order_status}
                              </span>
                            </div>
                            <button
                              onClick={() => setSelectedDetailsOrderId(order.id)}
                              className="w-full bg-gray-50 hover:bg-gray-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold py-2.5 rounded-[12px] text-xs transition-all border border-gray-200 dark:border-slate-700 mt-2"
                            >
                              View Order Details
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
        {/* BASKET / CHECKOUT WIZARD VIEW */}
        {activeTab === 'cart' && (
          <div className="flex-1 flex flex-col min-h-0 px-4 pt-4 max-w-2xl mx-auto w-full animate-in duration-500 overflow-hidden bg-gray-50 dark:bg-slate-950">
            <div className="flex-1 flex flex-col min-h-0 space-y-3 animate-in slide-in-from-bottom-4">
                <div className="flex justify-between items-center shrink-0 pb-2">
                  <div className="flex items-center gap-2">
                    <button onClick={() => setActiveTab('home')} className="w-8 h-8 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center text-slate-700 dark:text-slate-200 shadow-sm border border-gray-100 dark:border-slate-800">
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <div>
                      <h3 className="text-xl font-bold text-gray-950 dark:text-white tracking-tight leading-none">Cart</h3>
                      <p className="text-xs text-gray-500 dark:text-slate-400 font-medium mt-1">{cart.length} {cart.length === 1 ? 'Item' : 'Items'}</p>
                    </div>
                  </div>
                  {cart.length > 0 && (
                    <button 
                      onClick={() => setCart([])}
                      className="text-[10px] font-bold uppercase text-red-500 hover:text-red-700 tracking-wider flex items-center gap-1 bg-red-50 dark:bg-red-950/30 px-3 py-1.5 rounded-full"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Clear
                    </button>
                  )}
                </div>

                {cart.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-6 my-auto">
                    <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 text-slate-300 dark:text-slate-600 rounded-full flex items-center justify-center mb-4">
                      <ShoppingCart className="w-8 h-8" />
                    </div>
                    <p className="text-sm font-bold text-gray-900 dark:text-slate-200">Your Cart is Empty</p>
                    <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">Looks like you haven't added anything yet.</p>
                    <button
                      onClick={() => setActiveTab('home')}
                      className="mt-6 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-[12px] text-sm font-bold shadow-md transition-all active:scale-95"
                    >
                      Browse Menu
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex-1 overflow-y-auto min-h-0 scroll-smooth pr-1 pb-2 space-y-3 touch-pan-y">
                      {cart.map(item => {
                        const menuItem = menu.find(m => m.id === item.menu_item_id);
                        return (
                          <div key={item.menu_item_id} className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl shadow-xs flex items-center justify-between gap-3 relative border border-slate-200/80 dark:border-slate-800">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden shrink-0 border border-slate-100 dark:border-slate-800">
                                <img src={menuItem?.imageUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" alt={item.item_name} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <h4 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm truncate">{item.item_name}</h4>
                                <p className="text-slate-500 dark:text-slate-400 font-semibold text-xs mt-0.5">₹{item.price} each</p>
                                <p className="text-emerald-600 dark:text-emerald-400 font-bold text-xs mt-1">Item total: ₹{item.price * item.quantity}</p>
                              </div>
                            </div>

                            <div className="flex flex-col items-end justify-between h-full py-0.5 gap-2 shrink-0">
                              <button 
                                onClick={() => removeCartItem(item.menu_item_id)}
                                className="text-slate-400 hover:text-rose-500 transition-colors p-1"
                                title="Remove item"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                              
                              <div className="flex items-center bg-slate-50 dark:bg-slate-800/80 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                                <button 
                                  onClick={() => updateCartQty(item.menu_item_id, -1)}
                                  className="w-8 h-8 text-slate-700 dark:text-slate-300 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition-all font-bold"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-6 text-center text-xs font-bold text-slate-900 dark:text-white">{item.quantity}</span>
                                <button 
                                  onClick={() => updateCartQty(item.menu_item_id, 1)}
                                  className="w-8 h-8 text-emerald-700 dark:text-emerald-400 flex items-center justify-center hover:bg-emerald-100 dark:hover:bg-emerald-900/50 active:scale-95 transition-all font-bold"
                                >
                                  <PlusIcon className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Bottom Summary & Swipe to Generate Food Token */}
                    <div className="shrink-0 pt-2 pb-36 space-y-3 bg-gray-50 dark:bg-slate-950">
                      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-xs border border-slate-200/80 dark:border-slate-800 space-y-2">
                        <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400 font-medium">
                          <span>Items Subtotal</span>
                          <span>₹{total}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400 font-medium">
                          <span>Canteen Service Charge</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">FREE</span>
                        </div>
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">Total Amount</span>
                          <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">₹{total}</span>
                        </div>
                      </div>
                      
                      <SlideButton onConfirm={finalizeOrder} />
                    </div>
                  </>
                )}
              </div>
          </div>
        )}

        {/* PROFILE SCREEN VIEW */}
        {activeTab === 'profile' && (
          <div className="px-4 sm:px-6 pt-4 space-y-6 animate-in fade-in duration-500 pb-36 max-w-2xl mx-auto touch-pan-y">
            
            {/* Personal info Form Box */}
            <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-6 shadow-sm">
              
              {/* Header row with Title & Actions */}
              <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-5">
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Personal info</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">Update your photo and personal details here.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('home')}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateProfile({
                        student_id: studentProfile?.student_id || 'S-' + Date.now().toString().slice(-6),
                        full_name: profileForm.full_name,
                        register_number: profileForm.register_number,
                        hostel_name: profileForm.hostel_name,
                        room_number: profileForm.room_number,
                        phone_number: profileForm.phone_number
                      });
                      alert('Profile updated successfully!');
                    }}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors shadow-sm"
                  >
                    Save
                  </button>
                </div>
              </div>

              {/* Name Row */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  Name <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="First name"
                    value={profileForm.full_name.split(' ')[0] || ''}
                    onChange={(e) => {
                      const lastName = profileForm.full_name.split(' ').slice(1).join(' ');
                      setProfileForm({ ...profileForm, full_name: `${e.target.value} ${lastName}`.trim() });
                    }}
                    className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    placeholder="Last name"
                    value={profileForm.full_name.split(' ').slice(1).join(' ') || ''}
                    onChange={(e) => {
                      const firstName = profileForm.full_name.split(' ')[0] || '';
                      setProfileForm({ ...profileForm, full_name: `${firstName} ${e.target.value}`.trim() });
                    }}
                    className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Email Address Row */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  Email address <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    required
                    placeholder="student@campus.edu"
                    value={user?.email || 'sanjay.student@campus.edu'}
                    readOnly
                    className="w-full pl-10 pr-3 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-xs text-slate-700 dark:text-slate-300 outline-none"
                  />
                </div>
              </div>

              {/* Photo Upload Row (Reference UI Box) */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  Your photo <span className="text-rose-500">*</span>
                  <span className="text-slate-400 text-[10px] font-normal ml-1">This will be displayed on your profile.</span>
                </label>
                <div className="flex items-center gap-4 pt-1">
                  <div className="w-16 h-16 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                    <img 
                      src={studentProfile?.photo_url || "https://res.cloudinary.com/qtgefn7x/image/upload/v1785337791/wallpaperflare.com_wallpaper_zygdkh.jpg"} 
                      alt="Profile" 
                      className="w-full h-full object-cover" 
                    />
                  </div>

                  <div 
                    onClick={() => setIsCameraOpen(true)}
                    className="flex-1 border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-2xl p-4 text-center cursor-pointer transition-colors bg-slate-50/50 dark:bg-slate-800/30 group"
                  >
                    <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center mx-auto mb-2 text-slate-500 group-hover:text-emerald-600 transition-colors">
                      <Camera className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      <span className="text-emerald-600 dark:text-emerald-400 hover:underline">Click to capture / upload photo</span> or drag and drop
                    </p>
                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">SVG, PNG, JPG or GIF (max. 800×400px)</p>
                  </div>
                </div>
              </div>

              {/* Registration / Roll Number Row */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  Campus Reg / Roll No. <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. STU-2026-99"
                  value={profileForm.register_number}
                  onChange={(e) => setProfileForm({ ...profileForm, register_number: e.target.value })}
                  className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-slate-900 dark:text-white"
                />
              </div>

              {/* Hostel Block & Room Number Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Hostel Block</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Block A"
                    value={profileForm.hostel_name}
                    onChange={(e) => setProfileForm({ ...profileForm, hostel_name: e.target.value })}
                    className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-slate-900 dark:text-white"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Room Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Room 304"
                    value={profileForm.room_number}
                    onChange={(e) => setProfileForm({ ...profileForm, room_number: e.target.value })}
                    className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Phone Number Row */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Phone number</label>
                <div className="flex items-center gap-2">
                  <div className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-3 text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1 shrink-0">
                    <span>🇮🇳 +91</span>
                    <ChevronRight className="w-3.5 h-3.5 rotate-90 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="9876543210"
                    value={profileForm.phone_number.replace(/^\+91\s?/, '')}
                    onChange={(e) => setProfileForm({ ...profileForm, phone_number: `+91 ${e.target.value}` })}
                    className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Footer Save button */}
              <div className="pt-2 flex gap-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveTab('home')}
                  className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateProfile({
                      student_id: studentProfile?.student_id || 'S-' + Date.now().toString().slice(-6),
                      full_name: profileForm.full_name,
                      register_number: profileForm.register_number,
                      hostel_name: profileForm.hostel_name,
                      room_number: profileForm.room_number,
                      phone_number: profileForm.phone_number
                    });
                    alert('Profile updated successfully!');
                  }}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors shadow-sm"
                >
                  Save Changes
                </button>
              </div>

            </div>

            {/* 1. Login System Status Card */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900 dark:text-white">Login & Authentication System</h4>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Session & security metadata</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-extrabold text-[10px] rounded-full border border-emerald-200 dark:border-emerald-800 uppercase tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Active
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Logged In Account</span>
                  <p className="font-black text-slate-900 dark:text-white truncate">{user.email || 'student@campus.edu'}</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Portal Role</span>
                  <p className="font-black text-emerald-600 dark:text-emerald-400 uppercase">{user.role}</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Campus ID</span>
                  <p className="font-mono font-bold text-slate-900 dark:text-white">{profileForm.register_number || 'STU-2026-99'}</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Security Level</span>
                  <p className="font-black text-indigo-600 dark:text-indigo-400">Encrypted Token</p>
                </div>
              </div>
            </div>

            {/* 2. UPI System Status Card */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900 dark:text-white">UPI Payment System</h4>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Instant QR payment gateway</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-extrabold text-[10px] rounded-full border border-emerald-200 dark:border-emerald-800 uppercase tracking-wider">
                  Full Payment Only
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Merchant UPI VPA</span>
                    <p className="font-mono font-black text-slate-900 dark:text-white text-xs">vijayanu060@okicici</p>
                  </div>
                  <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                    VERIFIED
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Payee Name</span>
                    <span className="font-black text-slate-800 dark:text-slate-200 text-[11px]">Canteen Bite</span>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Supported Apps</span>
                    <span className="font-black text-slate-800 dark:text-slate-200 text-[11px]">GPay, PhonePe, Paytm</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Theme Switcher Card */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center font-black">
                    <Sun className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900 dark:text-white">Appearance & Theme</h4>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Customize interface color mode</p>
                  </div>
                </div>
                <span className="text-xs font-black text-amber-600 dark:text-amber-400 capitalize">
                  {theme}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`py-3 px-2 rounded-2xl font-black text-xs flex flex-col items-center justify-center gap-1.5 transition-all border ${
                    theme === 'light'
                      ? 'bg-amber-50 border-amber-500 text-amber-900 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Sun className="w-4 h-4 text-amber-500" />
                  <span>Light</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`py-3 px-2 rounded-2xl font-black text-xs flex flex-col items-center justify-center gap-1.5 transition-all border ${
                    theme === 'dark'
                      ? 'bg-indigo-950 border-indigo-500 text-indigo-200 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Moon className="w-4 h-4 text-indigo-400" />
                  <span>Dark</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme('system')}
                  className={`py-3 px-2 rounded-2xl font-black text-xs flex flex-col items-center justify-center gap-1.5 transition-all border ${
                    theme === 'system'
                      ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-500 text-emerald-800 dark:text-emerald-200 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Laptop className="w-4 h-4 text-emerald-500" />
                  <span>System</span>
                </button>
              </div>
            </div>

            {/* App & Account Settings Entry Tile */}
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="w-full p-5 bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl shadow-md flex items-center justify-between transition-all hover:scale-[1.01] active:scale-[0.99]"
            >
              <div className="flex items-center gap-3.5">
                <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-xl text-white">
                  <Settings className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-bold tracking-tight">App & Account Settings</p>
                  <p className="text-[10px] font-medium text-emerald-100">Veg Mode, Theme, Payment Methods & Notifications</p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-white" />
            </button>

            {/* Logout button */}
             <button 
               onClick={onLogout}
               className="w-full py-4 bg-red-50 hover:bg-red-100 border border-red-100 text-red-600 font-black rounded-2xl text-[9px] uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
             >
               <LogOut className="w-4 h-4" /> End Security Session
             </button>
          </div>
        )}
      </main>

      {/* Floating Detailed View Overlay Modal - Recreates the pizza details design screen in the reference! */}
      {selectedMeal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-300 overflow-y-auto">
          <div 
            className="w-full max-w-lg max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-t-[3rem] sm:rounded-[3rem] overflow-hidden shadow-2xl animate-in slide-in-from-bottom-12 duration-500 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header image box */}
            <div className="h-48 sm:h-64 relative bg-gray-100 dark:bg-slate-800 shrink-0">
              <img src={selectedMeal.imageUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              <button 
                onClick={() => setSelectedMeal(null)}
                className="absolute top-5 right-5 w-10 h-10 bg-black/45 backdrop-blur-md text-white rounded-full flex items-center justify-center hover:bg-black/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-5 left-5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-1.5 rounded-xl text-[10px] font-black text-slate-950 dark:text-white shadow-sm flex items-center gap-1.5">
                <Star className="w-4 h-4 fill-yellow-400 stroke-yellow-400" /> 4.9 (180+ reviews)
              </div>
            </div>

            {/* Details info */}
            <div className="p-6 sm:p-8 space-y-6 overflow-y-auto flex-1 touch-pan-y">
              <div className="flex justify-between items-start gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-black text-slate-900 leading-tight">{selectedMeal.item_name}</h3>
                    {selectedMeal.is_veg === false ? (
                      <span className="bg-red-600 text-white text-[8px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider shrink-0">Non-Veg</span>
                    ) : (
                      <span className="bg-emerald-600 text-white text-[8px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider shrink-0">Veg</span>
                    )}
                  </div>
                  <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mt-1">Available Fresh • Block A</p>
                </div>
                <p className="text-2xl font-black text-slate-950 leading-none">₹{selectedMeal.price}</p>
              </div>

              <div className="space-y-2">
                <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Description</h4>
                <p className="text-xs font-bold text-slate-500 leading-relaxed">
                  {selectedMeal.description || 'Preorder this chef-made campus specialty! Prepared with fresh premium ingredients on location in our hygiene-certified canteen stalls.'}
                </p>
              </div>

              {/* Prep stats indicators */}
              <div className="grid grid-cols-2 gap-3.5 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-slate-600 shadow-sm">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest leading-none">Prep Time</p>
                    <p className="text-[11px] font-black text-slate-900 mt-1">15 mins</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-slate-600 shadow-sm">
                    <Utensils className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest leading-none">Category</p>
                    <p className="text-[11px] font-black text-slate-900 mt-1 capitalize">{selectedMeal.category}</p>
                  </div>
                </div>
              </div>

              {/* Quantity Picker & Confirm Add */}
              <div className="flex items-center gap-4 pt-4 border-t border-slate-50">
                <div className="flex items-center bg-slate-100 rounded-2xl border border-slate-200/50 p-1.5">
                  <button 
                    onClick={() => setSelectedMealQty(prev => Math.max(1, prev - 1))}
                    className="w-10 h-10 bg-white text-slate-700 rounded-xl flex items-center justify-center hover:bg-slate-50 active:scale-90 shadow-sm"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-5 font-black text-sm text-slate-950">{selectedMealQty}</span>
                  <button 
                    onClick={() => setSelectedMealQty(prev => prev + 1)}
                    className="w-10 h-10 bg-white text-slate-700 rounded-xl flex items-center justify-center hover:bg-slate-50 active:scale-90 shadow-sm"
                  >
                    <PlusIcon className="w-4 h-4" />
                  </button>
                </div>

                <button
                  onClick={handleAddFromDetail}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-emerald-200/50 uppercase tracking-[0.2em] text-[10px] active:scale-[0.98] transition-all"
                >
                  Confirm & Add (₹{selectedMeal.price * selectedMealQty})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Zomato-style Floating Bottom Cart Bar */}
      {cart.length > 0 && activeTab === 'home' && (
        <div className="fixed bottom-[4.5rem] left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-xl bg-slate-900 text-white rounded-3xl p-3 shadow-2xl z-40 flex items-center justify-between animate-in slide-in-from-bottom-5 border border-slate-800">
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 font-black flex items-center justify-center text-xs">
              {cart.reduce((sum, item) => sum + item.quantity, 0)}
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                {cart.reduce((sum, item) => sum + item.quantity, 0)} {cart.reduce((sum, item) => sum + item.quantity, 0) === 1 ? 'Item' : 'Items'} Added
              </span>
              <span className="text-sm font-black text-white tracking-tight">₹{total}</span>
            </div>
          </div>

          <button
            onClick={() => setActiveTab('cart')}
            className="bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-black px-6 py-3 rounded-2xl text-[11px] uppercase tracking-wider transition-all flex items-center gap-2 shadow-lg shadow-amber-500/20"
          >
            Confirm Order <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Floating Bottom Navigation Bar - Displayed on all tabs including Settings */}
      <nav className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[92%] max-w-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 rounded-full py-2 px-3 shadow-xl flex items-center justify-around z-[60] transition-colors duration-300">
        {[
          { tab: 'home', icon: <Home className="w-5 h-5" />, label: 'Home' },
          { tab: 'orders', icon: <Utensils className="w-5 h-5" />, label: 'Order' },
          { tab: 'cart', icon: <ShoppingCart className="w-5 h-5" />, label: 'Cart' },
          { tab: 'settings', icon: <Settings className="w-5 h-5" />, label: 'Settings' }
        ].map((item) => {
          const isActive = activeTab === item.tab || (item.tab === 'orders' && activeTab === 'history') || (item.tab === 'settings' && isSettingsOpen);
          const totalCartItems = cart.reduce((sum, i) => sum + i.quantity, 0);

          if (isActive) {
            return (
              <button
                key={item.tab}
                onClick={() => navigateTo(item.tab as StudentTab)}
                className="bg-emerald-100/90 dark:bg-emerald-950/90 text-emerald-700 dark:text-emerald-300 font-extrabold px-4 py-2 rounded-full flex items-center gap-2 transition-all shadow-sm"
              >
                <div className="relative">
                  {item.icon}
                  {item.tab === 'cart' && totalCartItems > 0 && (
                    <span className="absolute -top-1.5 -right-2 bg-emerald-600 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                      {totalCartItems}
                    </span>
                  )}
                </div>
                <span className="text-xs font-black capitalize tracking-tight">{item.label}</span>
              </button>
            );
          }

          return (
            <button
              key={item.tab}
              onClick={() => navigateTo(item.tab as StudentTab)}
              className="flex flex-col items-center justify-center gap-0.5 relative py-1 px-3 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
            >
              <div className="relative">
                {item.icon}
                {item.tab === 'cart' && totalCartItems > 0 && (
                  <span className="absolute -top-1.5 -right-2 bg-emerald-600 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-sm">
                    {totalCartItems}
                  </span>
                )}
              </div>
              <span className="text-[9px] font-bold tracking-tight capitalize mt-0.5">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Popups and Modals */}
      {showPlacedPopup && (
        <OrderPlacedPopup 
          onClose={handlePopupClose} 
          orderCode={orders[0]?.order_code || '9999'} 
        />
      )}

      {/* Profile Camera Photo Capture Modal */}
      <CameraCaptureModal 
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={handleCameraPhotoCapture}
      />

      {/* App Settings Modal (Full Screen Page) */}
      <SettingsModal 
        isOpen={isSettingsOpen || activeTab === 'settings'}
        onClose={() => {
          setIsSettingsOpen(false);
          if (activeTab === 'settings') {
            setActiveTab('home');
          }
        }}
        user={user}
        menu={menu}
        onOpenCamera={() => setIsCameraOpen(true)}
        permission={permission}
        onRequestPermission={requestNotificationPermission}
        studentProfile={studentProfile}
        onUpdateProfile={onUpdateProfile}
        onLogout={onLogout}
        onNavigateToTab={(tab) => setActiveTab(tab as StudentTab)}
        vegPreference={dietaryFilter}
        onUpdateVegPreference={(pref) => setDietaryFilter(pref)}
      />

      {/* Printable Receipt Modal */}
      <StudentReceiptModal 
        order={selectedReceiptOrder}
        onClose={() => setSelectedReceiptOrder(null)}
      />

      {/* Cancel Order Confirmation Modal */}
      <CancelOrderModal 
        isOpen={!!cancellingOrderId}
        order={orders.find(o => o.id === cancellingOrderId) || null}
        onClose={() => setCancellingOrderId(null)}
        onConfirmCancel={handleConfirmCancelOrder}
      />

      {/* Scan QR Code Modal with Camera & Token options */}
      {qrModalOrder && (
        <OrderQrModal
          order={qrModalOrder}
          onClose={() => setQrModalOrder(null)}
          qrError={qrError}
          setQrError={setQrError}
          qrRetryCount={qrRetryCount}
          onRetry={() => {
            setQrError(false);
            setQrRetryCount(prev => prev + 1);
          }}
        />
      )}

      {/* Dedicated Rate Canteen Modal Page ("What is your rating?") */}
      {ratingModalOrder && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 max-w-sm w-full rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 p-6 space-y-5 text-center relative">
            <button 
              onClick={() => setRatingModalOrder(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-full transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/80 text-amber-500 flex items-center justify-center mx-auto shadow-inner">
              <Star className="w-8 h-8 fill-amber-400 text-amber-500" />
            </div>

            <div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white">What is your rating?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
                How was your food and experience for Token #{ratingModalOrder.order_code}?
              </p>
            </div>

            {/* 5 Stars Selector */}
            <div className="flex items-center justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingStars(star)}
                  className="p-1.5 hover:scale-125 transition-all cursor-pointer focus:outline-none"
                >
                  <Star 
                    className={`w-8 h-8 ${
                      ratingStars >= star 
                        ? 'text-amber-400 fill-amber-400 drop-shadow-sm' 
                        : 'text-slate-200 dark:text-slate-700'
                    }`} 
                  />
                </button>
              ))}
            </div>

            {/* Optional Comments Field */}
            <div className="text-left space-y-1">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Comments <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <textarea
                value={ratingComment}
                onChange={(e) => setRatingComment(e.target.value)}
                placeholder="Write your feedback or suggestions..."
                rows={3}
                className="w-full px-3 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setRatingModalOrder(null)}
                className="flex-1 py-3 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setCanteenRatings(prev => ({ ...prev, [ratingModalOrder.id]: ratingStars }));
                  setRatingModalOrder(null);
                  setShowThankYouPopup(true);
                  setRatingComment('');
                }}
                className="flex-1 py-3 rounded-xl text-xs font-black bg-amber-500 hover:bg-amber-600 text-white shadow-md shadow-amber-500/25 transition-all cursor-pointer active:scale-95"
              >
                Submit Rating ⭐
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Thank You Notes Notification Popup Screen */}
      {showThankYouPopup && (
        <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in zoom-in-95 duration-200">
          <div className="bg-white dark:bg-slate-900 max-w-sm w-full rounded-3xl shadow-2xl border border-emerald-100 dark:border-emerald-900/40 p-6 space-y-4 text-center relative">
            <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <Sparkles className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white">Thank You! 🎉</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-1.5 leading-relaxed">
                Thank you for rating your canteen experience! Your feedback helps us maintain high quality and fast service.
              </p>
            </div>
            <button
              onClick={() => setShowThankYouPopup(false)}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all shadow-md shadow-emerald-600/20 cursor-pointer active:scale-95"
            >
              Close Notification
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentView;
