'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../context/auth';
import { 
  Menu, 
  X, 
  LogOut, 
  Home, 
  Package, 
  FolderOpen, 
  Users, 
  Tags, 
  FileText, 
  Wrench, 
  ShieldCheck,
  ChevronRight,
  Layers,
  QrCode,
  ClipboardList,
  ArrowLeftRight,
  Bell
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useTransactions } from '../hooks/useApi';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  // Auto-close sidebar when route changes
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  const isCompanyPage = pathname === '/company' || pathname.startsWith('/company/');
  const { data: transData } = useTransactions(
    user?.role !== 'admin' ? user?.siteId : undefined,
    'project_transfer',
    'pending',
    1,
    100,
    Boolean(user) && !isCompanyPage
  );

  // Hide Navbar completely for unauthenticated visitors (e.g. public QR scans)
  if (!user) return null;

  // Hide Navbar on the public company/QR landing page
  if (isCompanyPage) return null;
  
  const pendingCount = (transData?.data || []).filter(
    (tx: any) => tx.transferStatus === 'pending_approval' && 
    (user?.role === 'admin' || tx.targetProjectId?._id === user?.siteId || tx.targetProjectId === user?.siteId)
  ).length;

  const navItems = [
    { href: '/dashboard', label: 'الرئيسية', icon: Home, roles: ['admin', 'site_manager', 'storekeeper', 'viewer'] },
    { href: '/assets', label: 'الأصول والمخزون', icon: Package, roles: ['admin', 'site_manager', 'storekeeper', 'viewer'] },
    { href: '/transactions', label: 'أوامر وحركات المخزن', icon: ArrowLeftRight, roles: ['admin', 'site_manager', 'storekeeper', 'viewer'] },
    { href: '/forms/return-form', label: 'ورقة العهدة', icon: ClipboardList, roles: ['admin', 'site_manager', 'storekeeper'] },
    { href: '/reports/matrix', label: 'حصر شامل لكل المشاريع (Matrix)', icon: Layers, roles: ['admin', 'site_manager'] },
    { href: '/projects', label: 'المشاريع', icon: FolderOpen, roles: ['admin', 'site_manager', 'storekeeper', 'viewer'] },
    { href: '/employees', label: 'الموظفين', icon: Users, roles: ['admin', 'site_manager', 'storekeeper', 'viewer'] },
    { href: '/categories', label: 'الفئات', icon: Tags, roles: ['admin'] },
    { href: '/reports', label: 'التقارير والتحليلات', icon: FileText, roles: ['admin'] },
    { href: '/maintenance', label: 'طلبات الصيانة', icon: Wrench, roles: ['admin'] },
    { href: '/users', label: 'المستخدمين', icon: ShieldCheck, roles: ['admin'] },
    { href: '/settings/qrcode', label: 'إعدادات QR Code', icon: QrCode, roles: ['admin'] },
  ];

  const allowedNavItems = navItems.filter(item => item.roles.includes(user.role));

  return (
    <>
      {/* Top Bar with Sidebar Toggle Button */}
      <header className="bg-slate-900 text-white shadow-md print:hidden sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            
            {/* Right side: Hamburger button + Logo + Quick Matrix Link */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsOpen(true)}
                className="p-2.5 rounded-xl bg-slate-800 text-slate-200 hover:text-white hover:bg-slate-700 transition-all flex items-center gap-2 border border-slate-700/60 font-medium cursor-pointer"
                aria-label="فتح القائمة الجانبية"
              >
                <Menu className="w-5 h-5 text-blue-400" />
                <span className="hidden sm:inline text-sm font-bold">القائمة</span>
              </button>

              <Link href="/dashboard" className="text-xl font-bold flex items-center gap-2 pr-2 text-white hover:opacity-90 transition">
                <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                  <Package className="w-5 h-5" />
                </div>
                <span className="tracking-wide">نظام العهد</span>
              </Link>

              {/* Quick Matrix Action Button */}
              {user.role === 'admin' && (
                <Link
                  href="/reports/matrix"
                  className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-black shadow-md shadow-blue-900/30 border border-blue-400/30 transition transform hover:-translate-y-0.5"
                >
                  <Layers className="w-3.5 h-3.5 text-blue-200" />
                  <span>حصر شامل للمشاريع (Matrix)</span>
                </Link>
              )}
            </div>

            {/* Left side: User status & Logout */}
            <div className="flex items-center gap-4">
              {/* Notification Bell */}
              <Link href="/transactions" className="relative p-2 rounded-full hover:bg-slate-800 transition-colors">
                <Bell className="w-5 h-5 text-slate-300" />
                {pendingCount > 0 && (
                  <span className="absolute top-0 right-0 -mr-1 -mt-1 flex h-4 w-4">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500 text-[9px] font-bold text-white items-center justify-center">
                      {pendingCount}
                    </span>
                  </span>
                )}
              </Link>

              <div className="hidden sm:flex flex-col text-left">
                <span className="text-sm font-bold text-slate-100">{user.fullName}</span>
                <span className="text-xs text-blue-400 font-medium">
                  {user.role === 'admin' ? 'مدير النظام' : user.role === 'site_manager' ? 'مدير مشروع' : 'مستخدم'}
                </span>
              </div>

              <button
                onClick={logout}
                className="flex items-center gap-2 bg-red-600/90 hover:bg-red-600 text-white px-3.5 py-2 rounded-xl text-sm font-bold transition-all shadow-sm shadow-red-600/20 cursor-pointer"
                title="تسجيل الخروج"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">تسجيل الخروج</span>
              </button>
            </div>

          </div>
        </div>
      </header>

      {/* Backdrop Overlay */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs transition-opacity print:hidden"
        />
      )}

      {/* Right Sidebar Drawer */}
      <aside
        className={`fixed top-0 right-0 bottom-0 z-50 w-72 bg-slate-900 text-slate-100 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out print:hidden border-l border-slate-800 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        dir="rtl"
      >
        {/* Sidebar Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-md shadow-blue-600/30">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-bold text-base text-white">إدارة العهد والأصول</h2>
              <p className="text-xs text-slate-400 font-medium">القائمة الرئيسية</p>
            </div>
          </div>

          <button
            onClick={() => setIsOpen(false)}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
            aria-label="إغلاق القائمة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Info Card inside Sidebar */}
        <div className="p-4 mx-4 mt-4 bg-slate-800/60 border border-slate-700/50 rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-sm shrink-0 border border-blue-500/30">
              {user.fullName?.charAt(0) || 'U'}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-white truncate">{user.fullName}</p>
              <p className="text-xs text-blue-400 truncate">
                {user.role === 'admin' ? 'مدير النظام' : user.role === 'site_manager' ? 'مدير مشروع' : 'مستخدم'}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          <p className="px-3 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">التنقل السريع</p>
          
          {allowedNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={`flex items-center justify-between px-3.5 py-3 rounded-xl font-bold text-sm transition-all group ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'}`} />
                  <span>{item.label}</span>
                </div>
                <ChevronRight className={`w-4 h-4 transition-transform ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-hover:-translate-x-1'}`} />
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40">
          <button
            onClick={() => {
              setIsOpen(false);
              logout();
            }}
            className="w-full flex items-center justify-center gap-2 bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-600/30 py-2.5 rounded-xl font-bold text-sm transition-all"
          >
            <LogOut className="w-4 h-4" />
            تسجيل الخروج
          </button>
        </div>
      </aside>
    </>
  );
}
