
import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Order, OrderStatus, User as AppUser, MenuItem, CanteenProfile } from '../types';
import SummaryDashboard from './SummaryDashboard';
import WalkInOrderView from './WalkInOrderView';
import ReportsAnalysisView from './ReportsAnalysisView';
import TVDashboard from './TVDashboard';
import MenuCatalogView from './MenuCatalogView';
import { 
  Check, Play, Printer, Plus, Search, Trash2, 
  Package, UtensilsCrossed, Settings, 
  LogOut, LayoutDashboard,
  Edit2, ShoppingCart, ArrowLeft, RotateCw, X, User as UserIcon,
  BarChart3, Store, Phone, PhoneCall, Mail, Save, ToggleLeft as Toggle,
  Clock as ClockIcon, CreditCard, Monitor, AlertCircle, ChevronRight, CheckCircle2,
  Tv2, Bell, Sun, Moon, Shield, Lock, ChevronLeft, Menu, PanelLeftClose,
  FileText, HelpCircle, Terminal, TrendingUp, QrCode, Receipt
} from 'lucide-react';

import CanteenSettingsView from './CanteenSettingsView';
import NotificationCenter from './NotificationCenter';

interface StaffViewProps {
  user: AppUser;
  orders: Order[];
  menu: MenuItem[];
  onUpdateOrders: (orders: Order[]) => void;
  onUpdateMenu: (menu: MenuItem[]) => void;
  onLogout: () => void;
}

type StaffTab = 'summary' | 'orders' | 'inventory' | 'reports' | 'profile' | 'walk-in-order' | 'tv-view';

const StaffView: React.FC<StaffViewProps> = ({ user, orders, menu, onUpdateOrders, onUpdateMenu, onLogout }) => {
  const [activeTab, setActiveTab] = useState<StaffTab>('orders');
  const [tabHistory, setTabHistory] = useState<StaffTab[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showToast, setShowToast] = useState<string | null>(null);
  const [isOnlineStatus, setIsOnlineStatus] = useState(true);
  const [isNotificationCenterOpen, setIsNotificationCenterOpen] = useState(false);
  const [selectedOrderConfirm, setSelectedOrderConfirm] = useState<Order | null>(null);
  const [activeConfirmTab, setActiveConfirmTab] = useState<'bill' | 'qr'>('bill');

  // Inventory Edit State
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [showDevSupportModal, setShowDevSupportModal] = useState(false);
  const [newItem, setNewItem] = useState<Partial<MenuItem>>({
    item_name: '',
    price: 0,
    category: 'breakfast',
    availability: true,
    is_veg: true,
    stock_offline: 100,
    stock_online: 50,
    imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=400'
  });

  const canteenProfile = user.profile as CanteenProfile;

  const navigateTo = useCallback((tab: StaffTab) => {
    if (tab === activeTab) return;
    setTabHistory(prev => [...prev, activeTab]);
    setActiveTab(tab);
  }, [activeTab]);

  const goBack = useCallback(() => {
    if (tabHistory.length === 0) return;
    const previous = tabHistory[tabHistory.length - 1];
    setTabHistory(prev => prev.slice(0, -1));
    setActiveTab(previous);
  }, [tabHistory]);

  const triggerToast = (msg: string) => {
    setShowToast(msg);
    setTimeout(() => setShowToast(null), 3000);
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;
      if (e.key === 'Tab') { e.preventDefault(); navigateTo('walk-in-order'); }
      if (e.key === 'Escape') { e.preventDefault(); goBack(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); setIsSidebarOpen(prev => !prev); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goBack, navigateTo]);

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    const updated = orders.map(o => o.id === orderId ? { ...o, order_status: status } : o);
    onUpdateOrders(updated);
  };

  const toggleAvailability = (itemId: string) => {
    const updated = menu.map(m => m.id === itemId ? { ...m, availability: !m.availability } : m);
    onUpdateMenu(updated);
  };

  const deleteMenuItem = (itemId: string) => {
    if (confirm('Permanently delete this item?')) {
      onUpdateMenu(menu.filter(m => m.id !== itemId));
    }
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const createdItem: MenuItem = {
      ...newItem,
      id: Math.random().toString(36).substr(2, 9),
      canteen_id: 's1', 
      low_stock_threshold: 10
    } as MenuItem;
    onUpdateMenu([...menu, createdItem]);
    setIsAddingItem(false);
    setNewItem({ item_name: '', price: 0, category: 'breakfast', availability: true, is_veg: true, stock_offline: 100, stock_online: 50, imageUrl: newItem.imageUrl, description: '' });
  };

  const filteredOrders = useMemo(() => {
    return orders.filter(o => 
      o.order_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.student_details?.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [orders, searchTerm]);

  const filteredInventory = useMemo(() => {
    return menu.filter(m => m.item_name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [menu, searchTerm]);

  if (activeTab === 'tv-view') {
    return <TVDashboard orders={orders} onBack={goBack} />;
  }

  const navItems = [
    { id: 'inventory', icon: UtensilsCrossed, label: 'Menu Catalog & Add Items' },
    { id: 'orders', icon: CheckCircle2, label: 'Order Confirm' },
    { id: 'walk-in-order', icon: Receipt, label: 'New Bill System' },
    { id: 'profile', icon: Settings, label: 'Canteen Settings' }
  ];

  return (
    <div key={refreshKey} className={`h-screen max-h-screen w-full overflow-hidden flex bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300 font-sans ${isDarkMode ? 'dark' : ''}`}>
      
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed top-5 right-5 z-[200] bg-emerald-600 text-white font-bold text-xs px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-2 animate-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-4 h-4" /> {showToast}
        </div>
      )}

      {/* Mobile Overlay Backdrop */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-30 lg:hidden transition-opacity duration-300"
        />
      )}

      {/* White Fixed Sidebar with Smooth Collapsible Open/Close Mechanism */}
      <aside 
        className={`bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-200 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between shrink-0 transition-all duration-300 ease-in-out z-40 fixed top-0 bottom-0 left-0 h-screen overflow-y-auto overflow-x-hidden ${
          isSidebarOpen 
            ? 'w-64 translate-x-0 shadow-2xl' 
            : '-translate-x-full lg:translate-x-0 lg:w-16'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className={`p-4 border-b border-slate-200 dark:border-slate-800 flex items-center overflow-hidden transition-all duration-300 ${isSidebarOpen ? 'gap-3' : 'justify-center p-2'}`}>
            <div className="w-10 h-10 rounded-full bg-emerald-500 text-white font-black flex items-center justify-center text-lg shrink-0 shadow-lg shadow-emerald-500/20">
              T
            </div>
            <div className={`flex flex-col whitespace-nowrap transition-all duration-300 ${isSidebarOpen ? 'opacity-100 max-w-[140px]' : 'opacity-0 max-w-0 hidden lg:hidden'}`}>
              <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white leading-none">TimeToMeal</span>
              <span className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mt-1">CANTEEN PORTAL</span>
            </div>
          </div>

          {/* Main Navigation Items */}
          <nav className="p-3 space-y-1 mt-2">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    navigateTo(item.id as StaffTab);
                    if (window.innerWidth < 1024) setIsSidebarOpen(false);
                  }}
                  title={!isSidebarOpen ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl font-bold text-xs transition-all group cursor-pointer ${
                    isActive 
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 shadow-sm' 
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
                  } ${!isSidebarOpen ? 'lg:justify-center lg:px-0' : ''}`}
                >
                  <Icon className={`w-5 h-5 shrink-0 transition-colors ${isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 group-hover:text-emerald-500'}`} />
                  <span className={`truncate whitespace-nowrap transition-all duration-300 ${isSidebarOpen ? 'opacity-100 max-w-[140px]' : 'opacity-0 max-w-0 hidden lg:hidden'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Developer Support Section */}
          <div className="px-3 pt-6">
            <p className={`px-3 text-[10px] font-black text-emerald-600 dark:text-emerald-500 uppercase tracking-widest mb-2 transition-all duration-300 overflow-hidden whitespace-nowrap ${isSidebarOpen ? 'opacity-100 max-h-6' : 'opacity-0 max-h-0 hidden lg:hidden'}`}>
              HELP & SUPPORT
            </p>
            <div className="space-y-1">
              <button 
                onClick={() => {
                  setShowDevSupportModal(true);
                  if (window.innerWidth < 1024) setIsSidebarOpen(false);
                }}
                title={!isSidebarOpen ? 'Developer Help & Support' : undefined}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer ${!isSidebarOpen ? 'lg:justify-center lg:px-0' : ''}`}
              >
                <HelpCircle className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                <span className={`truncate whitespace-nowrap transition-all duration-300 ${isSidebarOpen ? 'opacity-100 max-w-[140px]' : 'opacity-0 max-w-0 hidden lg:hidden'}`}>
                  Help & Support
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Staff Account Info at Bottom */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800">
          <div className={`p-2.5 bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-between border border-slate-100 dark:border-slate-700 transition-all duration-300 ${!isSidebarOpen ? 'lg:justify-center lg:p-2' : ''}`}>
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-9 h-9 rounded-full bg-emerald-600 text-white font-black flex items-center justify-center text-sm shrink-0">
                S
              </div>
              <div className={`overflow-hidden transition-all duration-300 ${isSidebarOpen ? 'opacity-100 max-w-[130px]' : 'opacity-0 max-w-0 hidden lg:hidden'}`}>
                <p className="font-extrabold text-xs text-slate-900 dark:text-white truncate leading-tight">Staff Account</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
              </div>
            </div>
            {isSidebarOpen && (
              <button onClick={onLogout} title="Sign Out" className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-all shrink-0 cursor-pointer">
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Right Content Panel */}
      <div className={`flex-1 flex flex-col h-screen overflow-y-auto min-w-0 transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'lg:ml-64' : 'lg:ml-16'
      }`}>
        
        {/* Top Header Navigation Bar */}
        <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-5 py-3 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
          <div className="flex items-center gap-3">
            {/* Open/Close Sidebar Toggle button for mobile / desktop */}
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all cursor-pointer"
              title="Toggle Sidebar Menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            {tabHistory.length > 0 && (
              <button 
                onClick={goBack} 
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer"
                title="Go Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}

            <div>
              <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
                {activeTab === 'inventory' ? 'Menu Catalog & Add Items' : 
                 activeTab === 'orders' ? 'Order Confirm & Live Queue' : 
                 'Canteen Settings'}
              </h1>
              <p className="text-[11px] text-slate-500 font-medium">
                {canteenProfile?.canteen_name || 'Hostel Canteen'}
              </p>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsOnlineStatus(!isOnlineStatus)}
              className={`px-3 py-1.5 rounded-full font-bold text-[10px] uppercase tracking-wider transition-all border flex items-center gap-2 cursor-pointer ${
                isOnlineStatus 
                  ? 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-400' 
                  : 'bg-red-50 text-red-600 border-red-200 dark:bg-red-900/30 dark:border-red-800 dark:text-red-400'
              }`}
              title="Toggle Online/Offline Status"
            >
              {isOnlineStatus ? 'Taking Orders' : 'Not Taking Orders'}
              <div className={`w-8 h-4 rounded-full p-0.5 transition-colors relative ${isOnlineStatus ? 'bg-emerald-500' : 'bg-red-500'}`}>
                <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-all duration-300 ${isOnlineStatus ? 'translate-x-4' : 'translate-x-0'}`} />
              </div>
            </button>

            <button 
              onClick={() => setIsNotificationCenterOpen(true)}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all relative cursor-pointer"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-600 text-white font-bold text-[9px] flex items-center justify-center">
                3
              </span>
            </button>

            <button 
              onClick={() => setIsDarkMode(!isDarkMode)} 
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all cursor-pointer"
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Content Views */}
        <main key={activeTab} className="p-4 lg:p-5 space-y-4 flex-1 animate-in fade-in duration-200 ease-out">
          {activeTab === 'summary' && (
            <SummaryDashboard 
              orders={orders} 
              onNewWalkIn={() => navigateTo('walk-in-order')} 
              menu={menu} 
              onUpdateOrders={onUpdateOrders} 
              onUpdateMenu={onUpdateMenu} 
              user={user} 
            />
          )}

          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <input 
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none text-xs font-bold"
                    placeholder="Search Token ID or Name..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {filteredOrders.length === 0 ? (
                  <div className="py-24 text-center text-slate-400 flex flex-col items-center gap-3">
                    <Package className="w-12 h-12 opacity-20" />
                    <p className="font-bold text-xs">No active orders found in queue</p>
                  </div>
                ) : (
                  filteredOrders.map(order => (
                    <div key={order.id} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row justify-between gap-6">
                      <div className="flex-1 space-y-4">
                        <div className="flex items-center gap-4">
                          <div className="px-4 py-2 bg-slate-950 text-emerald-400 rounded-2xl font-black text-xl">
                            #{order.order_code}
                          </div>
                          <div>
                            <h4 className="font-bold text-base text-slate-900 dark:text-white">{order.student_details?.full_name || 'Walk-in Counter Guest'}</h4>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1.5 mt-0.5">
                              <ClockIcon className="w-3 h-3" /> {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                        </div>
                        <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl grid grid-cols-1 md:grid-cols-2 gap-2 border border-slate-100 dark:border-slate-800">
                          {order.order_items?.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-xs font-bold py-1 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                              <span className="text-slate-700 dark:text-slate-300">{item.quantity}x {item.item_name}</span>
                              <span className="text-slate-400">₹{item.price * item.quantity}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col justify-between items-end gap-4 min-w-[200px]">
                        <div className="text-right">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Billable</p>
                          <p className="text-3xl font-black text-slate-900 dark:text-white">₹{order.total_amount}</p>
                          <span className={`inline-block mt-1 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                            order.order_status === 'ready' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {order.order_status}
                          </span>
                        </div>

                        <div className="flex gap-2 w-full justify-end flex-wrap">
                          <button
                            onClick={() => setSelectedOrderConfirm(order)}
                            className="px-4 py-3 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
                          >
                            <QrCode className="w-4 h-4" /> Order Confirm & QR Bill
                          </button>

                          {order.order_status === 'pending' && (
                            <button onClick={() => updateOrderStatus(order.id, 'preparing')} className="px-6 py-3 bg-blue-600 text-white rounded-2xl text-xs font-bold flex items-center gap-2 hover:bg-blue-700 transition-all cursor-pointer">
                              <Play className="w-4 h-4 fill-current" /> Prepare
                            </button>
                          )}
                          {order.order_status === 'preparing' && (
                            <button onClick={() => updateOrderStatus(order.id, 'ready')} className="px-6 py-3 bg-emerald-600 text-white rounded-2xl text-xs font-bold flex items-center gap-2 hover:bg-emerald-700 transition-all cursor-pointer">
                              <Check className="w-4 h-4" /> Mark Ready
                            </button>
                          )}
                          {order.order_status === 'ready' && (
                            <button onClick={() => updateOrderStatus(order.id, 'delivered')} className="px-6 py-3 bg-slate-950 text-white rounded-2xl text-xs font-bold flex items-center gap-2 hover:bg-black transition-all cursor-pointer">
                              <Package className="w-4 h-4" /> Handover
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'inventory' && (
            <MenuCatalogView 
              menu={menu} 
              orders={orders} 
              onUpdateMenu={onUpdateMenu} 
            />
          )}

          {activeTab === 'reports' && <ReportsAnalysisView orders={orders} menu={menu} onNewWalkIn={() => navigateTo('walk-in-order')} />}
          {activeTab === 'walk-in-order' && <WalkInOrderView user={user} menu={menu} onBack={goBack} onPlaceOrder={(o) => onUpdateOrders([o, ...orders])} />}
          {/* CANTEEN SETTINGS PAGE */}
          {activeTab === 'profile' && (
             <CanteenSettingsView user={user} onLogout={onLogout} />
          )}
        </main>
      </div>

      {/* Add New Item Modal */}
      {isAddingItem && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-6">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-xl">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Add New Menu Item</h3>
                  <p className="text-xs text-slate-400 font-medium">Add a new dish to Canteen Menu Catalog</p>
                </div>
              </div>
              <button 
                onClick={() => setIsAddingItem(false)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddItem} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Dish Name</label>
                <input 
                  type="text" 
                  required 
                  value={newItem.item_name || ''} 
                  onChange={e => setNewItem({ ...newItem, item_name: e.target.value })}
                  placeholder="e.g. Masala Dosa, Paneer Butter Masala..." 
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 outline-none" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Price (₹)</label>
                  <input 
                    type="number" 
                    required 
                    min="1"
                    value={newItem.price || ''} 
                    onChange={e => setNewItem({ ...newItem, price: Number(e.target.value) })}
                    placeholder="75" 
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 outline-none" 
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Category</label>
                  <select 
                    value={newItem.category || 'breakfast'} 
                    onChange={e => setNewItem({ ...newItem, category: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 outline-none"
                  >
                    <option value="breakfast">Breakfast</option>
                    <option value="lunch">Lunch</option>
                    <option value="dinner">Dinner</option>
                    <option value="beverage">Beverages</option>
                    <option value="snacks">Snacks & Fast Food</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Counter Stock</label>
                  <input 
                    type="number" 
                    value={newItem.stock_offline || 100} 
                    onChange={e => setNewItem({ ...newItem, stock_offline: Number(e.target.value) })}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 outline-none" 
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Online Stock</label>
                  <input 
                    type="number" 
                    value={newItem.stock_online || 50} 
                    onChange={e => setNewItem({ ...newItem, stock_online: Number(e.target.value) })}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 outline-none" 
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Dish Image URL</label>
                <input 
                  type="url" 
                  value={newItem.imageUrl || ''} 
                  onChange={e => setNewItem({ ...newItem, imageUrl: e.target.value })}
                  placeholder="https://images.unsplash.com/..." 
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 outline-none" 
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
                  <input 
                    type="checkbox" 
                    checked={newItem.is_veg !== false} 
                    onChange={e => setNewItem({ ...newItem, is_veg: e.target.checked })}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500" 
                  />
                  Vegetarian Dish
                </label>
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button" 
                  onClick={() => setIsAddingItem(false)}
                  className="flex-1 py-3.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-2xl font-bold text-xs transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-600/30 transition-all"
                >
                  Save Item to Catalog
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Developer Support Modal */}
      {showDevSupportModal && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 max-w-sm w-full rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 p-6 space-y-5 text-center relative animate-in zoom-in-95 duration-200">
            <button 
              onClick={() => setShowDevSupportModal(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-full transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-2 font-black">
              <HelpCircle className="w-7 h-7 stroke-[2.5]" />
            </div>

            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">Developer Help & Support</h3>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">Get instant assistance from system developer</p>
            </div>

            <div className="space-y-3 pt-1 text-left">
              <a 
                href="tel:9894709708" 
                className="flex items-center gap-3.5 p-4 bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 border border-slate-200 dark:border-slate-700/80 rounded-2xl transition-all group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 font-bold">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Developer Contact Number</span>
                  <p className="text-sm font-black text-slate-900 dark:text-white group-hover:text-emerald-600 transition-colors">+91 9894709708</p>
                </div>
              </a>

              <a 
                href="mailto:sanjay150724@gmail.com" 
                className="flex items-center gap-3.5 p-4 bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 border border-slate-200 dark:border-slate-700/80 rounded-2xl transition-all group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 font-bold">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Developer Support Email</span>
                  <p className="text-xs font-black text-slate-900 dark:text-white group-hover:text-indigo-600 transition-colors truncate">sanjay150724@gmail.com</p>
                </div>
              </a>
            </div>

            <button 
              onClick={() => setShowDevSupportModal(false)}
              className="w-full py-3.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-extrabold rounded-2xl text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Close Support
            </button>
          </div>
        </div>
      )}

      {/* Order Confirm & QR Bill Modal */}
      {selectedOrderConfirm && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-0 md:p-4 z-[9999] animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 md:max-w-md w-full h-full md:h-auto rounded-none md:rounded-[2.5rem] shadow-2xl p-6 border-0 md:border border-slate-200 dark:border-slate-800 relative flex flex-col max-h-screen md:max-h-[90vh]">
            
            {/* Top Left Back Button (Mobile only) */}
            <button 
              onClick={() => setSelectedOrderConfirm(null)}
              className="absolute top-4 left-4 p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 rounded-full transition-all cursor-pointer md:hidden z-10"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mt-8 md:mt-0">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 bg-slate-950 text-emerald-400 rounded-xl font-black text-sm">
                    Token #{selectedOrderConfirm.order_code}
                  </span>
                  <span className="text-[10px] font-black uppercase px-2.5 py-0.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 rounded-full">
                    {selectedOrderConfirm.order_type === 'online' ? 'App Order' : 'POS Walk-in'}
                  </span>
                </div>
                <h3 className="font-extrabold text-lg text-slate-900 dark:text-white pt-1">
                  {selectedOrderConfirm.student_details?.full_name || 'Walk-in Guest'}
                </h3>
                <p className="text-[11px] text-slate-400 font-medium">
                  Created: {new Date(selectedOrderConfirm.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>

              <button 
                onClick={() => setSelectedOrderConfirm(null)}
                className="hidden md:flex p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 rounded-full transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tab Selector */}
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl my-4">
              <button
                onClick={() => setActiveConfirmTab('bill')}
                className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  activeConfirmTab === 'bill' 
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' 
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Receipt className="w-4 h-4 text-emerald-600" /> Food Bill
              </button>
              <button
                onClick={() => setActiveConfirmTab('qr')}
                className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  activeConfirmTab === 'qr' 
                    ? 'bg-emerald-600 text-white shadow-xs' 
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <QrCode className="w-4 h-4" /> Scan QR to Pay
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 space-y-4">
              {activeConfirmTab === 'bill' ? (
                <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-3 text-xs">
                  <div className="text-center pb-2 border-b border-dashed border-slate-300 dark:border-slate-800">
                    <p className="font-extrabold text-sm text-slate-900 dark:text-white">CANTEEN FOOD COURT RECEIPT</p>
                    <p className="text-[10px] text-slate-500">Official Order Token & Bill</p>
                  </div>

                  <div className="space-y-2 py-1">
                    <p className="text-[10px] font-black uppercase text-slate-400">Items Ordered</p>
                    {selectedOrderConfirm.order_items?.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center text-slate-800 dark:text-slate-200 font-bold">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-[10px]">
                            {item.quantity}x
                          </span>
                          <span>{item.item_name}</span>
                        </div>
                        <span className="text-slate-900 dark:text-white">₹{item.price * item.quantity}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-dashed border-slate-300 dark:border-slate-800 space-y-1">
                    <div className="flex justify-between font-bold text-sm text-slate-900 dark:text-white">
                      <span>Total Amount:</span>
                      <span className="text-emerald-600">₹{selectedOrderConfirm.total_amount}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-center space-y-3">
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600 bg-emerald-50 dark:bg-emerald-950 px-3 py-1 rounded-full inline-block">
                    Scan Student Pay QR Code
                  </span>

                  <div className="flex justify-center py-2">
                    <div className="p-3 bg-white rounded-2xl shadow-lg border-2 border-emerald-500 inline-block">
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=upi://pay?pa=vijayanu060@okicici&pn=CampusCanteen&am=${selectedOrderConfirm.total_amount}&tn=Token_${selectedOrderConfirm.order_code}`} 
                        alt="Payment QR Code"
                        className="w-44 h-44 object-contain rounded-lg"
                      />
                    </div>
                  </div>

                  <p className="text-sm font-black text-slate-900 dark:text-white">
                    Scan to Pay ₹{selectedOrderConfirm.total_amount}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Use Google Pay, PhonePe, or Paytm for Token #{selectedOrderConfirm.order_code}
                  </p>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2 mt-2">
              <button 
                onClick={() => {
                  updateOrderStatus(selectedOrderConfirm.id, 'delivered');
                  setSelectedOrderConfirm(null);
                }}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Pay to Complete Order</span>
              </button>

              <div className="flex gap-2">
                <button 
                  onClick={() => window.print()}
                  className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> Print Bill
                </button>
                <button 
                  onClick={() => setSelectedOrderConfirm(null)}
                  className="py-2.5 px-5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <NotificationCenter isOpen={isNotificationCenterOpen} onClose={() => setIsNotificationCenterOpen(false)} />
    </div>
  );
};

export default StaffView;

