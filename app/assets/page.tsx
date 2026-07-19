'use client';

import { useProtectedRoute } from '@/app/hooks/useProtected';
import { useAssets, useDeleteAsset, useCategories, useProjects, useTransferCustody, useAllEmployees, useWithdrawAsset } from '@/app/hooks/useApi';
import { Card, CardHeader, CardTitle, CardBody, Button, Table, TableHead, TableBody, TableRow, TableCell, Loading, Error } from '@/app/components';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, Suspense } from 'react';
import { Eye, Trash2, Plus, FileSpreadsheet, Printer, ArrowDownToLine, ArrowUpFromLine, Edit, UserPlus, X, Minus } from 'lucide-react';
import * as XLSX from 'xlsx';

function AssetsContent() {
  const { user, isLoading: authLoading } = useProtectedRoute();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1'));
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategoryId, setSelectedCategoryId] = useState(searchParams.get('category') || '');
  const [selectedProjectId, setSelectedProjectId] = useState(searchParams.get('project') || '');
  const [selectedCondition, setSelectedCondition] = useState(searchParams.get('condition') || '');
  const [selectedAssignment, setSelectedAssignment] = useState(searchParams.get('assignment') || '');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Sync state changes to URL search parameters
  useEffect(() => {
    const params = new URLSearchParams();
    if (page > 1) params.set('page', String(page));
    if (search) params.set('search', search);
    if (selectedCategoryId) params.set('category', selectedCategoryId);
    if (selectedProjectId) params.set('project', selectedProjectId);
    if (selectedCondition) params.set('condition', selectedCondition);
    if (selectedAssignment) params.set('assignment', selectedAssignment);

    const queryString = params.toString();
    const newPath = `/assets${queryString ? `?${queryString}` : ''}`;
    
    if (typeof window !== 'undefined' && window.location.search !== (queryString ? `?${queryString}` : '')) {
      router.replace(newPath, { scroll: false });
    }
  }, [page, search, selectedCategoryId, selectedProjectId, selectedCondition, selectedAssignment, router]);

  // Sync URL search parameters back to state (e.g. on browser Back/Forward navigation)
  useEffect(() => {
    const pageVal = parseInt(searchParams.get('page') || '1');
    const searchVal = searchParams.get('search') || '';
    const categoryVal = searchParams.get('category') || '';
    const projectVal = searchParams.get('project') || '';
    const conditionVal = searchParams.get('condition') || '';
    const assignmentVal = searchParams.get('assignment') || '';

    if (page !== pageVal) setPage(pageVal);
    if (search !== searchVal) setSearch(searchVal);
    if (selectedCategoryId !== categoryVal) setSelectedCategoryId(categoryVal);
    if (selectedProjectId !== projectVal) setSelectedProjectId(projectVal);
    if (selectedCondition !== conditionVal) setSelectedCondition(conditionVal);
    if (selectedAssignment !== assignmentVal) setSelectedAssignment(assignmentVal);
  }, [searchParams]);

  const transferCustody = useTransferCustody();
  const [assigningAsset, setAssigningAsset] = useState<any>(null);
  const [toProjectId, setToProjectId] = useState('');
  const [toUserName, setToUserName] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [transferQuantity, setTransferQuantity] = useState('1');

  const withdrawAsset = useWithdrawAsset();
  const [withdrawingAsset, setWithdrawingAsset] = useState<any>(null);
  const [withdrawQuantity, setWithdrawQuantity] = useState('1');
  const [withdrawReason, setWithdrawReason] = useState('');

  const { data: employeesData } = useAllEmployees(toProjectId || undefined);
  const employees = employeesData?.data || [];

  const { data: projectsData } = useProjects(1, 100);
  const { data: assetsData, isLoading, error } = useAssets(
    selectedProjectId || undefined, 
    selectedCategoryId || undefined, 
    search || undefined, 
    selectedCondition || undefined,
    selectedAssignment || undefined,
    undefined, // custodianId
    undefined, // ids
    page, 
    20
  );
  const { data: categoriesData } = useCategories(selectedProjectId || undefined);
  const deleteAsset = useDeleteAsset();

  useEffect(() => {
    if (assigningAsset?.projectId?._id) {
      setToProjectId(assigningAsset.projectId._id);
    } else {
      setToProjectId('');
    }
    setToUserName('');
    setTransferNotes('');
    setTransferQuantity(assigningAsset ? String(assigningAsset.quantity || 1) : '1');
  }, [assigningAsset]);

  useEffect(() => {
    setWithdrawQuantity(withdrawingAsset ? String(withdrawingAsset.quantity || 1) : '1');
    setWithdrawReason('');
  }, [withdrawingAsset]);

  if (authLoading || isLoading) return <Loading />;
  if (error) return <Error message="Failed to load assets" />;

  const assets = assetsData?.data || [];
  const pagination = assetsData?.pagination || {};
  const categories = categoriesData?.data || [];
  const projects = projectsData?.data || [];

  const exportToExcel = () => {
    if (!assets || assets.length === 0) return;
    const data = assets.map((a: any) => ({
      'معرف النظام (System ID)': a.systemId,
      'اسم الأصل': a.name,
      'المشروع': a.projectId?.name || 'غير محدد',
      'الفئة': a.categoryId?.name || 'غير محدد',
      'الرقم التسلسلي': a.serialNumber || '-',
      'الحالة': a.condition === 'excellent' ? 'ممتاز' : a.condition === 'good' ? 'جيد' : a.condition === 'needs_repair' ? 'يحتاج صيانة' : 'تالف / خردة',
      'تاريخ الشراء': a.purchaseDate ? new Date(a.purchaseDate).toLocaleDateString('ar-EG') : '-',
      'تكلفة الشراء': a.purchaseCost || '-',
      'المورد': a.vendor || '-',
      'العهدة الحالية (المسؤول)': a.currentCustodianId?.fullName || a.custodianName || 'عهدة المشروع (المخزن)',
      'الرصيد': a.quantity || 1,
      'الملاحظات': a.notes || a.specifications?.['ملاحظات'] || '-',
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    
    // Auto-size columns (rough estimate)
    const colWidths = Object.keys(data[0]).map(key => ({ wch: Math.max(key.length, 15) }));
    ws['!cols'] = colWidths;
    
    // Set RTL direction for the worksheet
    if(!ws['!views']) ws['!views'] = [];
    ws['!views'].push({ rightToLeft: true });

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Assets");
    XLSX.writeFile(wb, "تقرير_الأصول.xlsx");
  };

  // Calculate statistics for the printed report
  const printStats = {
    total: assets.length,
    excellent: assets.filter((a: any) => a.condition === 'excellent').length,
    good: assets.filter((a: any) => a.condition === 'good').length,
    needs_repair: assets.filter((a: any) => a.condition === 'needs_repair').length,
    bad: assets.filter((a: any) => a.condition === 'bad' || a.condition === 'scrapped').length,
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 print:mb-4">
          <div>
            <h1 className="text-3xl print:text-2xl font-black text-slate-900 tracking-tight">سجل الأصول</h1>
            <p className="text-slate-500 mt-2 print:mt-1 font-medium flex items-center gap-2 print:text-sm">
              إجمالي السجلات المدخلة: 
              <span className="text-blue-700 font-bold bg-blue-100/50 px-3 py-0.5 rounded-lg border border-blue-200 shadow-sm print:border-none print:bg-transparent print:p-0">
                {pagination.total || 0}
              </span>
              سجل
            </p>
          </div>
            <div className="flex flex-wrap gap-3 print:hidden">
            {selectedIds.length > 0 && (
              <Button 
                variant="secondary" 
                className="flex items-center gap-2 border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100 font-bold shadow-sm"
                onClick={() => {
                  sessionStorage.setItem('printAssetIds', JSON.stringify(selectedIds));
                  router.push('/assets/print');
                }}
              >
                <Printer className="w-4 h-4" />
                طباعة {selectedIds.length} ملصق
              </Button>
            )}
              <Button 
                variant="secondary" 
                onClick={() => window.print()} 
                className="flex items-center gap-2 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-sm transition-all"
              >
                <Printer className="w-4 h-4" />
                طباعة السجل
              </Button>
              {user?.role === 'admin' && (
                <Button 
                  variant="secondary" 
                  onClick={exportToExcel}
                  className="flex items-center gap-2 border border-green-300 bg-white text-green-700 hover:bg-green-50 shadow-sm transition-all"
                >
                  <ArrowDownToLine className="w-4 h-4" />
                  تصدير إلى Excel
                </Button>
              )}
              <Link href="/assets/import">
                <Button variant="secondary" className="flex items-center gap-2 border border-blue-200 bg-white text-blue-700 hover:bg-blue-50 hover:border-blue-300 shadow-sm transition-all">
                  <FileSpreadsheet className="w-4 h-4" />
                  استيراد من ملف Excel
                </Button>
              </Link>
              <Link href="/assets/new">
                <Button variant="success" className="flex items-center gap-2 shadow-sm shadow-green-500/20 hover:shadow-green-500/40 transition-all">
                  <Plus className="w-5 h-5" />
                  إضافة أصل جديد
                </Button>
              </Link>
            </div>
        </div>

        <Card className="print:shadow-none print:border-none print:bg-transparent">
          <CardHeader className="print:hidden">
            <div className="flex flex-wrap gap-4">
              <input
                type="text"
                placeholder="البحث بالاسم أو معرف النظام..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="flex-1 min-w-[200px] px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 placeholder-slate-500 font-medium"
              />
              <select
                value={selectedProjectId}
                onChange={(e) => {
                  setSelectedProjectId(e.target.value);
                  setPage(1);
                }}
                className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white"
                disabled={projects.length === 1 && !!user?.siteId}
              >
                <option value="">جميع المشاريع</option>
                {projects.map((p: any) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                value={selectedCategoryId}
                onChange={(e) => {
                  setSelectedCategoryId(e.target.value);
                  setPage(1);
                }}
                className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white"
              >
                <option value="">جميع الفئات</option>
                {Array.from(new Map(categories.map((c: any) => [c.name, c])).values()).map((category: any) => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <select
                value={selectedCondition}
                onChange={(e) => {
                  setSelectedCondition(e.target.value);
                  setPage(1);
                }}
                className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white"
              >
                <option value="">جميع الحالات</option>
                <option value="excellent">ممتاز</option>
                <option value="good">جيد</option>
                <option value="bad">سيء</option>
                <option value="needs_repair">يحتاج صيانة</option>
                <option value="scrapped">تالف / خردة</option>
              </select>
              <select
                value={selectedAssignment}
                onChange={(e) => {
                  setSelectedAssignment(e.target.value);
                  setPage(1);
                }}
                className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white"
              >
                <option value="">التخصيص (الكل)</option>
                <option value="stock">في المخزن (متاح)</option>
                <option value="custody">في عهدة (مسلّم)</option>
              </select>
              <Button variant="primary">بحث</Button>
            </div>
          </CardHeader>
          <CardBody>
            {assets.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell header className="w-12 text-center">
                        <input 
                          type="checkbox" 
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          checked={assets.length > 0 && selectedIds.length === assets.length}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedIds(assets.map((a: any) => a._id));
                            else setSelectedIds([]);
                          }}
                        />
                      </TableCell>
                      <TableCell header className="print:hidden">معرف النظام</TableCell>
                      <TableCell header>الاسم</TableCell>
                      <TableCell header>الرصيد</TableCell>
                      <TableCell header>الحالة</TableCell>
                      <TableCell header>العهدة الحالية</TableCell>
                      <TableCell header>الملاحظات</TableCell>
                      <TableCell header className="print:hidden">الإجراءات</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {assets.map((asset: any) => (
                      <TableRow key={asset._id} className="print:border-b print:border-slate-300">
                        <TableCell className="text-center">
                          <input 
                            type="checkbox" 
                            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            checked={selectedIds.includes(asset._id)}
                            onChange={(e) => {
                              if (e.target.checked) setSelectedIds(prev => [...prev, asset._id]);
                              else setSelectedIds(prev => prev.filter(id => id !== asset._id));
                            }}
                          />
                        </TableCell>
                        <TableCell className="font-mono font-bold text-slate-900 print:hidden">{asset.systemId}</TableCell>
                        <TableCell className="font-semibold text-slate-800">{asset.name}</TableCell>
                        <TableCell>
                          <span className="font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded">
                            {asset.quantity || 1}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span
                            className={`px-3 py-1 rounded text-sm font-bold whitespace-nowrap inline-block ${
                              asset.condition === 'good'
                                ? 'bg-green-100 text-green-800'
                                : asset.condition === 'excellent'
                                ? 'bg-blue-100 text-blue-800'
                                : asset.condition === 'bad'
                                ? 'bg-yellow-100 text-yellow-800'
                                : asset.condition === 'needs_repair'
                                ? 'bg-orange-100 text-orange-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {asset.condition === 'good' ? 'جيد' : asset.condition === 'excellent' ? 'ممتاز' : asset.condition === 'bad' ? 'سيء' : asset.condition === 'needs_repair' ? 'يحتاج صيانة' : 'تالف / خردة'}
                          </span>
                        </TableCell>
                        <TableCell className="font-bold text-slate-800">
                          {asset.currentCustodianId?.fullName || asset.custodianName || 'عهدة المشروع (المخزن)'}
                        </TableCell>
                        <TableCell className="font-medium text-slate-600">
                          {asset.notes || '-'}
                        </TableCell>
                        <TableCell className="print:hidden">
                          <div className="flex gap-2">
                            <Button
                              variant="secondary"
                              className="flex items-center gap-1 font-semibold text-green-700 hover:bg-green-50 border-green-200"
                              onClick={() => setAssigningAsset(asset)}
                              title="تسليم عهدة لموظف"
                            >
                              <UserPlus className="w-4 h-4" />
                              تسليم
                            </Button>
                            {(user?.role === 'admin' || user?.role === 'site_manager') && (
                              <Button
                                variant="secondary"
                                className="flex items-center gap-1 font-semibold text-amber-700 hover:bg-amber-50 border-amber-200"
                                onClick={() => setWithdrawingAsset(asset)}
                                title="سحب من الأصل"
                              >
                                <Minus className="w-4 h-4" />
                                سحب
                              </Button>
                            )}
                            <Link href={`/assets/${asset._id}`}>
                              <Button variant="secondary" className="flex items-center gap-1 font-semibold">
                                <Eye className="w-4 h-4" />
                                عرض
                              </Button>
                            </Link>
                            <Link href={`/assets/${asset._id}/edit`}>
                              <Button variant="secondary" className="flex items-center gap-1 font-semibold text-blue-700 hover:bg-blue-50 border-blue-200">
                                <Edit className="w-4 h-4" />
                              </Button>
                            </Link>
                            <Button
                              variant="danger"
                              onClick={() => {
                                if (confirm('هل أنت متأكد من حذف هذا الأصل؟')) {
                                  deleteAsset.mutate(asset._id);
                                }
                              }}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {/* Pagination */}
                <div className="mt-6 flex justify-between items-center print:hidden">
                  <span className="text-slate-700 font-medium">
                    عرض {(page - 1) * 20 + 1} إلى {Math.min(page * 20, pagination.total)} من {pagination.total}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      disabled={page === 1}
                      onClick={() => setPage(page - 1)}
                      variant="secondary"
                    >
                      السابق
                    </Button>
                    <span className="px-4 py-2 font-medium text-slate-800">صفحة {page}</span>
                    <Button
                      disabled={page >= pagination.pages}
                      onClick={() => setPage(page + 1)}
                      variant="secondary"
                    >
                      التالي
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-slate-600 font-medium">لم يتم العثور على أصول</p>
            )}

            {/* Print Summary Statistics */}
            {assets.length > 0 && (
              <div className="hidden print:block mt-8 p-6 border-2 border-slate-800 rounded-xl" dir="rtl">
                <h3 className="text-lg font-black text-slate-900 mb-4 text-right border-b pb-2">ملخص حالات الأصول (في هذه الصفحة):</h3>
                <div className="grid grid-cols-5 gap-4 text-center">
                  <div className="p-3 border border-slate-300 rounded-lg bg-slate-100">
                    <div className="text-slate-600 text-sm font-bold mb-1">إجمالي المعروض</div>
                    <div className="text-2xl font-black text-slate-900">{printStats.total}</div>
                  </div>
                  <div className="p-3 border border-blue-200 rounded-lg bg-blue-50">
                    <div className="text-blue-700 text-sm font-bold mb-1">ممتاز</div>
                    <div className="text-2xl font-black text-blue-900">{printStats.excellent}</div>
                  </div>
                  <div className="p-3 border border-green-200 rounded-lg bg-green-50">
                    <div className="text-green-700 text-sm font-bold mb-1">جيد</div>
                    <div className="text-2xl font-black text-green-900">{printStats.good}</div>
                  </div>
                  <div className="p-3 border border-orange-200 rounded-lg bg-orange-50">
                    <div className="text-orange-700 text-sm font-bold mb-1">يحتاج صيانة</div>
                    <div className="text-2xl font-black text-orange-900">{printStats.needs_repair}</div>
                  </div>
                  <div className="p-3 border border-red-200 rounded-lg bg-red-50">
                    <div className="text-red-700 text-sm font-bold mb-1">سيء / تالف</div>
                    <div className="text-2xl font-black text-red-900">{printStats.bad}</div>
                  </div>
                </div>
                <div className="mt-4 text-left text-sm text-slate-500 font-bold">
                  إجمالي جميع السجلات في النظام لهذه الفلترة: {pagination.total} سجل
                </div>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Assign Custody Modal */}
        {assigningAsset && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4" dir="rtl">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                  <UserPlus className="w-6 h-6 text-blue-600" />
                  تسليم عهدة: {assigningAsset.name}
                </h3>
                <button onClick={() => setAssigningAsset(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await transferCustody.mutateAsync({
                      assetId: assigningAsset._id,
                      toProjectId: toProjectId || undefined,
                      toUserName,
                      notes: transferNotes || 'إسناد عهدة من سجل الأصول',
                      transferQuantity: assigningAsset.quantity > 1 ? parseInt(transferQuantity, 10) : undefined,
                    });
                    setAssigningAsset(null);
                  } catch (error) {
                    alert('فشلت عملية الإسناد');
                  }
                }} 
                className="p-6 space-y-4 text-right"
              >
                {assigningAsset.quantity > 1 && (
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">
                      الكمية المراد تسليمها (الرصيد الكلي المتاح: {assigningAsset.quantity})
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={assigningAsset.quantity}
                      value={transferQuantity}
                      onChange={(e) => {
                        const val = Math.min(assigningAsset.quantity, Math.max(1, parseInt(e.target.value) || 1));
                        setTransferQuantity(String(val));
                      }}
                      required
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-center focus:ring-2 focus:ring-blue-500 font-bold text-slate-800"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    نقل إلى مشروع (اختياري)
                  </label>
                  <select
                    value={toProjectId}
                    onChange={(e) => {
                      setToProjectId(e.target.value);
                      setToUserName('');
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-right bg-white focus:ring-2 focus:ring-blue-500 font-medium text-slate-800"
                  >
                    <option value="">نفس المشروع الحالي</option>
                    {projects.map((proj: any) => (
                      <option key={proj._id} value={proj._id}>{proj.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    اسم الموظف المستلم
                  </label>
                  <select
                    value={toUserName}
                    onChange={(e) => setToUserName(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-right bg-white focus:ring-2 focus:ring-blue-500 font-bold text-slate-800"
                  >
                    <option value="">-- اختر الموظف المستلم --</option>
                    <option value="المخزن">إرجاع إلى عهدة المشروع (المخزن)</option>
                    {employees.map((emp: any) => (
                      <option key={emp._id} value={emp.name}>
                        {emp.name} {emp.isOffice ? '(مكتب/مخزن/جهة)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    سبب التسليم / ملاحظات
                  </label>
                  <textarea
                    value={transferNotes}
                    onChange={(e) => setTransferNotes(e.target.value)}
                    placeholder="ملاحظات حول تسليم العهدة..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 text-right"
                    rows={3}
                  />
                </div>
                
                <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                  <Button type="button" variant="secondary" onClick={() => setAssigningAsset(null)}>
                    إلغاء
                  </Button>
                  <Button type="submit" variant="success" disabled={transferCustody.isPending}>
                    {transferCustody.isPending ? 'جاري الإسناد...' : 'تأكيد التسليم'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Withdraw Asset Modal */}
        {withdrawingAsset && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4" dir="rtl">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                  <Minus className="w-6 h-6 text-amber-600" />
                  سحب من الأصل: {withdrawingAsset.name}
                </h3>
                <button onClick={() => setWithdrawingAsset(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!withdrawReason.trim()) {
                    alert('الرجاء إدخال سبب السحب (حقل إجباري)');
                    return;
                  }
                  try {
                    await withdrawAsset.mutateAsync({
                      assetId: withdrawingAsset._id,
                      quantity: parseInt(withdrawQuantity, 10),
                      reason: withdrawReason.trim(),
                    });
                    setWithdrawingAsset(null);
                  } catch (error: any) {
                    alert(error.response?.data?.message || 'فشلت عملية السحب');
                  }
                }} 
                className="p-6 space-y-4 text-right"
              >
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    الكمية المراد سحبها (الرصيد الكلي المتاح: {withdrawingAsset.quantity || 1})
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={withdrawingAsset.quantity || 1}
                    value={withdrawQuantity}
                    onChange={(e) => {
                      const val = Math.min(withdrawingAsset.quantity || 1, Math.max(1, parseInt(e.target.value) || 1));
                      setWithdrawQuantity(String(val));
                    }}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-center focus:ring-2 focus:ring-blue-500 font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    سبب السحب <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={withdrawReason}
                    onChange={(e) => setWithdrawReason(e.target.value)}
                    required
                    placeholder="اكتب سبب السحب بالتفصيل (إجباري)..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 text-right"
                    rows={3}
                  />
                </div>
                
                <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                  <Button type="button" variant="secondary" onClick={() => setWithdrawingAsset(null)}>
                    إلغاء
                  </Button>
                  <Button type="submit" variant="danger" disabled={withdrawAsset.isPending}>
                    {withdrawAsset.isPending ? 'جاري السحب...' : 'تأكيد السحب'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AssetsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <AssetsContent />
    </Suspense>
  );
}
