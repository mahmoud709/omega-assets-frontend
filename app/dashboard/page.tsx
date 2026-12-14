'use client';

import { useProtectedRoute } from '@/app/hooks/useProtected';
import { useProjects, useAssets, useDueMaintenance, useDashboardStats, useMaintenanceStats } from '@/app/hooks/useApi';
import { Card, CardHeader, CardTitle, CardBody, Button, Loading, Error } from '@/app/components';
import Link from 'next/link';
import { Package, FolderOpen, AlertCircle, CheckCircle, Printer, ArrowLeftRight } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function DashboardPage() {
  const { user, isLoading: authLoading } = useProtectedRoute();
  const { data: projectsData, isLoading: projectsLoading } = useProjects(1, 5);
  const { data: assetsData, isLoading: assetsLoading } = useAssets(undefined, undefined, undefined, undefined, undefined, undefined, undefined, 1, 5);
  const { data: maintenanceData, isLoading: maintenanceLoading } = useDueMaintenance();
  const { data: statsData, isLoading: statsLoading } = useDashboardStats();

  const { data: maintenanceStatsData, isLoading: mStatsLoading } = useMaintenanceStats();

  const printSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    document.body.classList.add('printing-section');
    el.classList.add('printable-section-active');
    window.print();
    document.body.classList.remove('printing-section');
    el.classList.remove('printable-section-active');
  };

  if (authLoading || projectsLoading || assetsLoading || maintenanceLoading || statsLoading || mStatsLoading) {
    return <Loading />;
  }

  const projects = projectsData?.data || [];
  const assets = assetsData?.data || [];
  const dueMaintenance = maintenanceData?.data || [];
  
  const stats = statsData?.data || {};
  const maintenanceStats = maintenanceStatsData?.data || { monthlyCost: 0, mostBroken: [] };
  
  // Map backend status format to user-friendly Arabic labels
  const statusLabels: Record<string, string> = {
    'available': 'متاح بالمخزن',
    'assigned': 'معار / بحوزة شخص',
    'transferred': 'تم النقل بين المشاريع',
    'needs_maintenance': 'بحاجة إلى صيانة',
    'scrapped': 'تكهين / تالف',
  };

  const statusColors: Record<string, string> = {
    'available': '#10B981', // emerald-500
    'assigned': '#3B82F6', // blue-500
    'transferred': '#F59E0B', // amber-500
    'needs_maintenance': '#EF4444', // red-500
    'scrapped': '#6B7280', // gray-500
  };

  interface PieEntry { name: string; value: number; color: string; }
  const pieData: PieEntry[] = (stats.byStatus || []).map((item: any) => ({
    name: statusLabels[item._id] || item._id,
    value: item.count,
    color: statusColors[item._id] || '#8B5CF6',
  }));

  const renderPieLabel = ({ name, percent }: any) => {
    return `${name} (${(percent * 100).toFixed(0)}%)`;
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold text-slate-900">مرحباً، {user?.fullName}!</h1>
            <p className="text-slate-600 mt-2 font-medium">إدارة الأصول والمشاريع وتتبع العهد وحركات المخازن</p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3">
            <Link href="/transactions">
              <Button
                variant="primary"
                className="px-5 py-2 font-bold flex items-center gap-2 bg-gradient-to-r from-blue-700 to-indigo-800 text-white shadow-md shadow-blue-600/20 cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4" />
                أوامر وحركات المخزن
              </Button>
            </Link>
            <Button
              variant="secondary"
              onClick={() => window.print()}
              className="px-4 py-2 border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 font-bold flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-600" />
              طباعة لوحة التحكم بالكامل
            </Button>
            {(user?.role === 'admin' || user?.role === 'site_manager' || user?.role === 'storekeeper') && (
              <>
                <Link href="/assets/new">
                  <Button variant="success" className="px-5 shadow-md shadow-green-500/20 font-bold flex items-center gap-2 cursor-pointer">
                    <Package className="w-5 h-5" />
                    إضافة أصل جديد
                  </Button>
                </Link>
                {user?.role === 'admin' && (
                  <>
                    <Link href="/projects/new">
                      <Button variant="success" className="px-5 shadow-md shadow-green-500/20 font-bold flex items-center gap-2 cursor-pointer">
                        <FolderOpen className="w-5 h-5" />
                        إنشاء مشروع
                      </Button>
                    </Link>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Stats Overview */}
        <div id="stats-overview-section" className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 relative group">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">إجمالي الأصول</p>
                <p className="text-3xl font-bold text-gray-900">{assetsData?.pagination?.total || 0}</p>
              </div>
              <Package className="w-12 h-12 text-blue-500" />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">المشاريع النشطة</p>
                <p className="text-3xl font-bold text-gray-900">{projectsData?.pagination?.total || 0}</p>
              </div>
              <FolderOpen className="w-12 h-12 text-green-500" />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">الصيانة المستحقة</p>
                <p className="text-3xl font-bold text-gray-900">{dueMaintenance.length}</p>
              </div>
              <AlertCircle className="w-12 h-12 text-red-500" />
            </div>
          </Card>
        </div>

        {/* Chart Section */}
        {pieData.length > 0 && (
          <div id="assets-chart-section" className="mb-8">
            <Card>
              <CardHeader className="flex justify-between items-center">
                <CardTitle>حالة الأصول</CardTitle>
                <button
                  onClick={() => printSection('assets-chart-section')}
                  className="no-print text-xs text-slate-500 hover:text-slate-800 font-bold flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                  title="طباعة هذا القسم فقط"
                >
                  <Printer className="w-3.5 h-3.5" />
                  طباعة القسم
                </button>
              </CardHeader>
              <CardBody className="h-80 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      innerRadius={60}
                      paddingAngle={5}
                      labelLine={false}
                      label={renderPieLabel}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend 
                      verticalAlign="bottom" 
                      height={36}
                      content={(props) => {
                        const { payload } = props;
                        return (
                          <ul className="flex flex-wrap justify-center gap-6 mt-4">
                            {payload?.map((entry, index) => (
                              <li key={`item-${index}`} className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-sm" style={{ backgroundColor: entry.color }} />
                                <span className="text-sm font-medium text-slate-700">{entry.value}</span>
                              </li>
                            ))}
                          </ul>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </CardBody>
            </Card>
          </div>
        )}

        {/* Maintenance Analytics */}
        <div id="maintenance-analytics-section" className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-lg shadow-red-500/30">
            <CardBody className="p-6 flex flex-col justify-center items-center text-center h-full">
              <AlertCircle className="w-12 h-12 mb-4 opacity-80" />
              <h3 className="text-xl font-bold mb-2 text-red-50">تكلفة الصيانة هذا الشهر</h3>
              <p className="text-4xl font-black">{maintenanceStats.monthlyCost || 0} ج.م</p>
            </CardBody>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader className="flex justify-between items-center">
              <CardTitle className="text-red-600 flex items-center gap-2">
                <AlertCircle className="w-5 h-5" />
                أكثر الأصول تعطلاً وتكلفةً
              </CardTitle>
              <button
                onClick={() => printSection('maintenance-analytics-section')}
                className="no-print text-xs text-slate-500 hover:text-slate-800 font-bold flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                title="طباعة هذا القسم فقط"
              >
                <Printer className="w-3.5 h-3.5" />
                طباعة القسم
              </button>
            </CardHeader>
            <CardBody>
              {maintenanceStats.mostBroken?.length > 0 ? (
                <div className="space-y-3">
                  {maintenanceStats.mostBroken.slice(0, 5).map((broken: any, index: number) => (
                    <div key={broken._id} className="flex justify-between items-center p-3 bg-slate-50 border border-slate-100 rounded-xl transition-all hover:bg-slate-100">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-sm shadow-sm">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{broken.assetName}</p>
                          <p className="text-xs font-mono text-slate-500">{broken.systemId}</p>
                        </div>
                      </div>
                      <div className="text-left" dir="ltr">
                        <p className="font-black text-red-600">{broken.totalCost} ج.م</p>
                        <p className="text-xs text-slate-500 font-bold text-right" dir="rtl">{broken.taskCount} بلاغات صيانة</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 text-center py-8 font-bold text-lg">لا توجد أصول متعطلة بتكلفة صيانة! سجل نظيف 👏</p>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Recent Assets */}
          <Card>
            <CardHeader>
              <CardTitle>أحدث الأصول</CardTitle>
            </CardHeader>
            <CardBody>
              {assets.length > 0 ? (
                <div className="space-y-2">
                  {assets.slice(0, 5).map((asset: any) => (
                    <div key={asset._id} className="p-2 hover:bg-slate-50 rounded flex justify-between items-center">
                      <div>
                        <p className="font-bold text-slate-900">{asset.name}</p>
                        <p className="text-sm font-medium text-slate-600">{asset.systemId}</p>
                      </div>
                      <Link href={`/assets/${asset._id}`}>
                        <Button variant="secondary" className="font-semibold">عرض</Button>
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-600 font-medium">لا توجد أصول حتى الآن</p>
              )}
              <Link href="/assets" className="mt-4 block">
                <Button variant="primary" className="w-full font-bold">
                  عرض كل الأصول
                </Button>
              </Link>
            </CardBody>
          </Card>

          {/* Recent Projects */}
          <Card>
            <CardHeader>
              <CardTitle>أحدث المشاريع</CardTitle>
            </CardHeader>
            <CardBody>
              {projects.length > 0 ? (
                <div className="space-y-2">
                  {projects.slice(0, 5).map((project: any) => (
                    <div key={project._id} className="p-2 hover:bg-slate-50 rounded flex justify-between items-center">
                      <div>
                        <p className="font-bold text-slate-900">{project.name}</p>
                        <p className="text-sm font-medium text-slate-600">{project.location}</p>
                      </div>
                      <Link href={`/projects/${project._id}`}>
                        <Button variant="secondary" className="font-semibold">عرض</Button>
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-600 font-medium">لا توجد مشاريع حتى الآن</p>
              )}
              <Link href="/projects" className="mt-4 block">
                <Button variant="primary" className="w-full font-bold">
                  عرض كل المشاريع
                </Button>
              </Link>
            </CardBody>
          </Card>

          {/* Due Maintenance */}
          {dueMaintenance.length > 0 && (
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-red-500" />
                  مهام الصيانة المستحقة
                </CardTitle>
              </CardHeader>
              <CardBody>
                <div className="space-y-2">
                  {dueMaintenance.slice(0, 5).map((task: any) => (
                    <div key={task._id} className="p-3 bg-red-50 border border-red-100 rounded-xl">
                      <p className="font-bold text-slate-900">{task.description}</p>
                      <p className="text-sm font-medium text-slate-700">الأصل: {task.assetId?.name}</p>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          )}
        </div>

      </div>
    </div>
  );
}
