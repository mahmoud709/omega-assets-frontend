'use client';

import { useProtectedRoute } from '@/app/hooks/useProtected';
import {
  useTransactions,
  useProjects,
  useAllProjects,
  useCategories,
  useAllEmployees,
  useAssets,
  useCreateSupplyOrder,
  useCreateIssueOrder,
  useCreateTransferOrder,
} from '@/app/hooks/useApi';
import { Card, CardHeader, CardTitle, CardBody, Button, Table, TableHead, TableBody, TableRow, TableCell, Loading } from '@/app/components';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeftRight,
  ArrowDownToLine,
  ArrowUpFromLine,
  Truck,
  Plus,
  Printer,
  X,
  Trash2,
  CheckCircle,
  Building,
  UserCheck,
  FileText,
  Calendar,
} from 'lucide-react';

export default function TransactionsPage() {
  const { user, isLoading: authLoading } = useProtectedRoute();
  const [activeTab, setActiveTab] = useState<string>('all');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [page, setPage] = useState<number>(1);

  const { data: transactionsData, isLoading: transLoading, refetch } = useTransactions(
    selectedProjectId || undefined,
    activeTab === 'all' ? undefined : activeTab,
    undefined,
    page,
    20
  );

  const { data: projectsData } = useProjects(1, 100);
  const { data: allProjectsData } = useAllProjects();
  const { data: categoriesData } = useCategories(selectedProjectId);
  const { data: employeesData } = useAllEmployees(selectedProjectId);

  const projects = Array.isArray(projectsData) ? projectsData : (projectsData?.data || []);
  const allProjectsRaw = Array.isArray(allProjectsData) ? allProjectsData : (allProjectsData?.data || []);
  const allProjects = allProjectsRaw.length > 0 ? allProjectsRaw : projects;
  const categoriesRaw = Array.isArray(categoriesData) ? categoriesData : (categoriesData?.data || categoriesData?.categories || []);
  // Deduplicate by name to avoid showing the same category from multiple projects
  const seen = new Set<string>();
  const categories = categoriesRaw.filter((c: any) => {
    const key = (c.name || '').trim().toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const employees = Array.isArray(employeesData) ? employeesData : (employeesData?.data || []);
  const transactions = Array.isArray(transactionsData) ? transactionsData : (transactionsData?.data || []);

  // Modals state
  const [showSupplyModal, setShowSupplyModal] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  // Supply Order Form State
  const createSupplyMutation = useCreateSupplyOrder();
  const [supplyForm, setSupplyForm] = useState({
    projectId: '',
    vendorOrSupplier: '',
    invoiceNumber: '',
    notes: '',
    items: [{ name: '', categoryId: '', quantity: 1, unit: 'عدد', unitCost: '', condition: 'good', notes: '' }],
  });

  // Issue Order Form State
  const createIssueMutation = useCreateIssueOrder();
  const [issueForm, setIssueForm] = useState({
    projectId: '',
    targetProjectId: '',
    recipientName: '',
    recipientEmployeeId: '',
    notes: '',
    items: [{ assetId: '', quantity: 1, notes: '' }],
  });

  // Transfer Order Form State
  const createTransferMutation = useCreateTransferOrder();
  const [transferForm, setTransferForm] = useState({
    projectId: '',
    targetProjectId: '',
    notes: '',
    items: [{ assetId: '', quantity: 1, notes: '' }],
  });

  // Assets — must come after form states so we can use their projectId values
  const activeProjectId = supplyForm.projectId || issueForm.projectId || transferForm.projectId || selectedProjectId || undefined;
  const { data: assetsData } = useAssets(activeProjectId, undefined, undefined, undefined, undefined, undefined, undefined, 1, 500);
  const assets = Array.isArray(assetsData) ? assetsData : (assetsData?.data || []);

  // Auto-select default project for storekeeper (only one project assigned)
  useEffect(() => {
    if (projects.length === 1) {
      const defaultId = projects[0]._id;
      setSelectedProjectId((prev: string) => prev || defaultId);
      setSupplyForm(prev => prev.projectId ? prev : { ...prev, projectId: defaultId });
      setIssueForm(prev => prev.projectId ? prev : { ...prev, projectId: defaultId });
      setTransferForm(prev => prev.projectId ? prev : { ...prev, projectId: defaultId });
    }
  }, [projects]);

  if (authLoading || transLoading) return <Loading />;

  // Handlers for Supply Items
  const addSupplyItem = () => {
    setSupplyForm({
      ...supplyForm,
      items: [...supplyForm.items, { name: '', categoryId: '', quantity: 1, unit: 'عدد', unitCost: '', condition: 'good', notes: '' }],
    });
  };

  const removeSupplyItem = (index: number) => {
    if (supplyForm.items.length <= 1) return;
    setSupplyForm({
      ...supplyForm,
      items: supplyForm.items.filter((_, i) => i !== index),
    });
  };

  const handleSupplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplyForm.projectId) {
      alert('يرجى اختيار المشروع');
      return;
    }
    try {
      await createSupplyMutation.mutateAsync(supplyForm);
      setShowSupplyModal(false);
      setSupplyForm({
        projectId: '',
        vendorOrSupplier: '',
        invoiceNumber: '',
        notes: '',
        items: [{ name: '', categoryId: '', quantity: 1, unit: 'عدد', unitCost: '', condition: 'good', notes: '' }],
      });
      refetch();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'فشل إضافة أمر التوريد');
    }
  };

  // Handlers for Issue Items
  const addIssueItem = () => {
    setIssueForm({
      ...issueForm,
      items: [...issueForm.items, { assetId: '', quantity: 1, notes: '' }],
    });
  };

  const removeIssueItem = (index: number) => {
    if (issueForm.items.length <= 1) return;
    setIssueForm({
      ...issueForm,
      items: issueForm.items.filter((_, i) => i !== index),
    });
  };

  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueForm.projectId) {
      alert('يرجى اختيار المشروع');
      return;
    }
    try {
      await createIssueMutation.mutateAsync(issueForm);
      setShowIssueModal(false);
      setIssueForm({
        projectId: '',
        targetProjectId: '',
        recipientName: '',
        recipientEmployeeId: '',
        notes: '',
        items: [{ assetId: '', quantity: 1, notes: '' }],
      });
      refetch();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'فشل إضافة أمر الصرف');
    }
  };

  // Handlers for Transfer Items
  const addTransferItem = () => {
    setTransferForm({
      ...transferForm,
      items: [...transferForm.items, { assetId: '', quantity: 1, notes: '' }],
    });
  };

  const removeTransferItem = (index: number) => {
    if (transferForm.items.length <= 1) return;
    setTransferForm({
      ...transferForm,
      items: transferForm.items.filter((_, i) => i !== index),
    });
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferForm.projectId || !transferForm.targetProjectId) {
      alert('يرجى اختيار المشروع المصدر والمشروع المستهدف');
      return;
    }
    try {
      await createTransferMutation.mutateAsync(transferForm);
      setShowTransferModal(false);
      setTransferForm({
        projectId: '',
        targetProjectId: '',
        notes: '',
        items: [{ assetId: '', quantity: 1, notes: '' }],
      });
      refetch();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'فشل إذن النقل');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-right dir-rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-slate-900 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-md shadow-blue-600/30">
                <ArrowLeftRight className="w-6 h-6" />
              </div>
              أوامر وحركات المخزن
            </h1>
            <p className="text-slate-600 mt-1 font-bold text-sm">
              إدارة وتسجيل أذونات التوريد، الصرف، والنقل بين مشاريع الشركة بحسابات دقيقة وقابلة للطباعة A4
            </p>
          </div>

          {/* Action Buttons */}
          {(user?.role === 'admin' || user?.role === 'site_manager' || user?.role === 'storekeeper') && (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="success"
                onClick={() => setShowSupplyModal(true)}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md shadow-emerald-600/20 px-4 py-2.5 rounded-xl cursor-pointer"
              >
                <ArrowDownToLine className="w-4 h-4" />
                أمر توريد (إضافة)
              </Button>
              <Button
                variant="primary"
                onClick={() => setShowIssueModal(true)}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md shadow-blue-600/20 px-4 py-2.5 rounded-xl cursor-pointer"
              >
                <ArrowUpFromLine className="w-4 h-4" />
                أمر صرف (خروج)
              </Button>
              <Button
                variant="secondary"
                onClick={() => setShowTransferModal(true)}
                className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white font-bold shadow-md shadow-amber-500/20 px-4 py-2.5 rounded-xl border-none cursor-pointer"
              >
                <Truck className="w-4 h-4" />
                أمر نقل بين المشاريع
              </Button>
            </div>
          )}
        </div>

        {/* Filter Bar */}
        <Card className="mb-6 p-4 bg-white shadow-sm border border-slate-200">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            
            {/* Tabs */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => { setActiveTab('all'); setPage(1); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'all'
                    ? 'bg-slate-900 text-white shadow-md'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                الكل
              </button>
              <button
                onClick={() => { setActiveTab('inward_supply'); setPage(1); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'inward_supply'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                }`}
              >
                أوامر التوريد (إضافة)
              </button>
              <button
                onClick={() => { setActiveTab('outward_issue'); setPage(1); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'outward_issue'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200'
                }`}
              >
                أوامر الصرف (خروج)
              </button>
              <button
                onClick={() => { setActiveTab('project_transfer'); setPage(1); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'project_transfer'
                    ? 'bg-amber-600 text-white shadow-md'
                    : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                }`}
              >
                أوامر النقل
              </button>
            </div>

            {/* Project Filter */}
            <div className="w-full md:w-64">
              <select
                value={selectedProjectId}
                onChange={(e) => { setSelectedProjectId(e.target.value); setPage(1); }}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="">جميع المشاريع والمخازن</option>
                {projects.map((p: any) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

          </div>
        </Card>

        {/* Transactions Table */}
        <Card className="shadow-md border border-slate-200">
          <CardBody className="p-0">
            {transactions.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHead>
                    <TableRow className="bg-slate-100 text-right">
                      <TableCell header>رقم الإذن / الحركة</TableCell>
                      <TableCell header>نوع الحركة</TableCell>
                      <TableCell header>تاريخ الإذن</TableCell>
                      <TableCell header>المشروع / المخزن</TableCell>
                      <TableCell header>المورد / المستلم / الوجهة</TableCell>
                      <TableCell header>عدد البنود</TableCell>
                      <TableCell header>المسؤول (أمين المخزن)</TableCell>
                      <TableCell header className="text-center">طباعة السند الرسمية</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {transactions.map((tx: any) => (
                      <TableRow key={tx._id} className="hover:bg-slate-50 text-right transition">
                        <TableCell className="font-mono text-xs font-black text-slate-900">
                          {tx.transactionNumber}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-black inline-flex items-center gap-1.5 ${
                              tx.type === 'inward_supply'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : tx.type === 'outward_issue'
                                ? 'bg-blue-100 text-blue-800 border border-blue-300'
                                : 'bg-amber-100 text-amber-800 border border-amber-300'
                            }`}
                          >
                            {tx.type === 'inward_supply' ? (
                              <>
                                <ArrowDownToLine className="w-3.5 h-3.5" />
                                أمر توريد
                              </>
                            ) : tx.type === 'outward_issue' ? (
                              <>
                                <ArrowUpFromLine className="w-3.5 h-3.5" />
                                أمر صرف
                              </>
                            ) : (
                              <>
                                <Truck className="w-3.5 h-3.5" />
                                أمر نقل
                              </>
                            )}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs font-bold text-slate-700 font-mono">
                          {new Date(tx.createdAt).toLocaleDateString('ar-EG', { year: 'numeric', month: 'numeric', day: 'numeric' })}
                        </TableCell>
                        <TableCell className="font-bold text-slate-800 text-xs">
                          {tx.projectId?.name || 'مشروع عام'}
                        </TableCell>
                        <TableCell className="text-xs font-bold text-slate-700">
                          {tx.type === 'inward_supply' ? (
                            <span className="text-emerald-700">المورد: {tx.vendorOrSupplier || 'غير محدد'}</span>
                          ) : tx.type === 'outward_issue' ? (
                            <span className="text-blue-700">المستلم: {tx.recipientName || tx.recipientEmployeeId?.name || 'غير محدد'}</span>
                          ) : (
                            <span className="text-amber-700">إلى: {tx.targetProjectId?.name || 'مشروع آخر'}</span>
                          )}
                        </TableCell>
                        <TableCell className="font-mono text-xs font-black text-slate-900">
                          {tx.items?.length || 0} صنف
                        </TableCell>
                        <TableCell className="text-xs text-slate-600 font-medium">
                          {tx.createdByName || tx.createdBy?.fullName || 'أمين المخزن'}
                        </TableCell>
                        <TableCell className="text-center">
                          <Link href={`/transactions/${tx.transactionNumber}/print`}>
                            <Button
                              variant="secondary"
                              className="px-3 py-1 text-xs font-bold border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 flex items-center gap-1.5 mx-auto cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5 text-blue-600" />
                              عرض وتوقيع السند A4
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-16 text-slate-500 font-bold">
                لا توجد أذونات أو أوامر مخزنية مسجلة حالياً
              </div>
            )}
          </CardBody>
        </Card>

        {/* Modal: New Supply Order */}
        {showSupplyModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[96vh] flex flex-col shadow-2xl border border-slate-100 text-right dir-rtl">
              <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-emerald-50/50 rounded-t-2xl">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                    <ArrowDownToLine className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-lg text-slate-900">إضافة أمر توريد جديد للمخزن</h3>
                    <p className="text-xs text-slate-500 font-bold">تسجيل الشحنات والمواد الموردة للمشروع</p>
                  </div>
                </div>
                <button onClick={() => setShowSupplyModal(false)} className="p-1 rounded-lg hover:bg-slate-200">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <form onSubmit={handleSupplySubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">المشروع / المخزن *</label>
                    <select
                      required
                      value={supplyForm.projectId}
                      onChange={(e) => setSupplyForm({ ...supplyForm, projectId: e.target.value })}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 bg-slate-50"
                    >
                      <option value="">-- اختر المشروع --</option>
                      {projects.map((p: any) => (
                        <option key={p._id} value={p._id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">اسم المورد / الشركة</label>
                    <input
                      type="text"
                      placeholder="مثال: شركة النيل للمعدات"
                      value={supplyForm.vendorOrSupplier}
                      onChange={(e) => setSupplyForm({ ...supplyForm, vendorOrSupplier: e.target.value })}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">رقم الفاتورة / إذن التسليم</label>
                    <input
                      type="text"
                      placeholder="INV-99218"
                      value={supplyForm.invoiceNumber}
                      onChange={(e) => setSupplyForm({ ...supplyForm, invoiceNumber: e.target.value })}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 bg-slate-50"
                    />
                  </div>
                </div>

                {/* Items List */}
                <div className="pt-4 border-t border-slate-200">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-bold text-sm text-slate-800">قائمة الأصناف والمواد الموردة *</h4>
                    <Button type="button" variant="secondary" onClick={addSupplyItem} className="text-xs py-1 px-3 font-bold flex items-center gap-1 bg-emerald-100 text-emerald-800">
                      <Plus className="w-3.5 h-3.5" /> إضافة صنف آخر
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {supplyForm.items.map((item, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                        {/* Quick Selection Dropdown */}
                        <div className="flex justify-between items-center gap-2 mb-1">
                          <span className="text-[11px] font-bold text-slate-500">البند #{idx + 1}</span>
                          <select
                            className="text-xs p-1.5 border border-emerald-300 rounded-lg bg-emerald-50/70 text-emerald-900 font-bold focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                            onChange={(e) => {
                              if (!e.target.value) return;
                              const selectedAsset = assets.find((a: any) => a._id === e.target.value);
                              if (selectedAsset) {
                                const newItems = [...supplyForm.items];
                                newItems[idx].name = selectedAsset.name;
                                if (selectedAsset.categoryId) {
                                  newItems[idx].categoryId = typeof selectedAsset.categoryId === 'object' ? selectedAsset.categoryId._id : selectedAsset.categoryId;
                                }
                                if (selectedAsset.unit) {
                                  newItems[idx].unit = selectedAsset.unit;
                                }
                                setSupplyForm({ ...supplyForm, items: newItems });
                              }
                            }}
                            value=""
                          >
                            <option value="">🔍 اختر من الأصول المسجلة بالمخزن للتعبئة التلقائية...</option>
                            {assets.map((ast: any) => (
                              <option key={ast._id} value={ast._id}>
                                {ast.name} {ast.categoryId?.name ? `(${ast.categoryId.name})` : ''} - المتاح: {ast.quantity || 1}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                          <div className="md:col-span-2">
                            <input
                              type="text"
                              required
                              list="existing-assets-datalist"
                              placeholder="اسم الصنف / الأصل (ابحث أو اكتب جديداً) *"
                              value={item.name}
                              onChange={(e) => {
                                const val = e.target.value;
                                const newItems = [...supplyForm.items];
                                newItems[idx].name = val;
                                
                                // Auto match category & unit if typed name matches an existing asset
                                const matched = assets.find((a: any) => a.name === val);
                                if (matched) {
                                  if (matched.categoryId) {
                                    newItems[idx].categoryId = typeof matched.categoryId === 'object' ? matched.categoryId._id : matched.categoryId;
                                  }
                                  if (matched.unit) {
                                    newItems[idx].unit = matched.unit;
                                  }
                                }
                                setSupplyForm({ ...supplyForm, items: newItems });
                              }}
                              className="w-full p-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500"
                            />
                            <datalist id="existing-assets-datalist">
                              {assets.map((ast: any) => (
                                <option key={ast._id} value={ast.name}>
                                  {ast.categoryId?.name ? `${ast.name} - ${ast.categoryId.name}` : ast.name}
                                </option>
                              ))}
                            </datalist>
                          </div>
                          <div>
                            <select
                              value={item.categoryId}
                              onChange={(e) => {
                                const newItems = [...supplyForm.items];
                                newItems[idx].categoryId = e.target.value;
                                setSupplyForm({ ...supplyForm, items: newItems });
                              }}
                              className="w-full p-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-900"
                            >
                              <option value="">الفئة (اختياري)</option>
                              {(Array.isArray(categories) ? categories : []).map((c: any) => (
                                <option key={c._id} value={c._id}>{c.name}</option>
                              ))}
                            </select>
                          </div>
                          <div className="flex gap-1 items-center">
                            <input
                              type="number"
                              min="1"
                              required
                              placeholder="الكمية"
                              value={item.quantity}
                              onChange={(e) => {
                                const newItems = [...supplyForm.items];
                                newItems[idx].quantity = Number(e.target.value);
                                setSupplyForm({ ...supplyForm, items: newItems });
                              }}
                              className="w-20 p-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-900"
                            />
                            <input
                              type="text"
                              placeholder="الوحدة (عدد/متر)"
                              value={item.unit}
                              onChange={(e) => {
                                const newItems = [...supplyForm.items];
                                newItems[idx].unit = e.target.value;
                                setSupplyForm({ ...supplyForm, items: newItems });
                              }}
                              className="w-24 p-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-900"
                            />
                            {supplyForm.items.length > 1 && (
                              <button type="button" onClick={() => removeSupplyItem(idx)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات والتفاصيل</label>
                  <textarea
                    rows={2}
                    placeholder="أي ملاحظات إضافية حول التوريد..."
                    value={supplyForm.notes}
                    onChange={(e) => setSupplyForm({ ...supplyForm, notes: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 bg-slate-50"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                  <Button type="button" variant="secondary" onClick={() => setShowSupplyModal(false)}>إلغاء</Button>
                  <Button type="submit" variant="success" disabled={createSupplyMutation.isPending} className="bg-emerald-600 font-bold px-6">
                    {createSupplyMutation.isPending ? 'جاري الحفظ...' : 'حفظ وإصدار أمر التوريد'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: New Issue Order */}
        {showIssueModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[96vh] flex flex-col shadow-2xl border border-slate-100 text-right dir-rtl">
              <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-blue-50/50 rounded-t-2xl">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
                    <ArrowUpFromLine className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-lg text-slate-900">إضافة أمر صرف (خروج) مخزني</h3>
                    <p className="text-xs text-slate-500 font-bold">صرف معدات وأصول لموظف أو عهدة فرعية</p>
                  </div>
                </div>
                <button onClick={() => setShowIssueModal(false)} className="p-1 rounded-lg hover:bg-slate-200">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <form onSubmit={handleIssueSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">المشروع المصدر (المخزن) *</label>
                    <select
                      required
                      value={issueForm.projectId}
                      onChange={(e) => setIssueForm({ ...issueForm, projectId: e.target.value })}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 bg-slate-50"
                    >
                      <option value="">-- اختر المشروع المصدر --</option>
                      {projects.map((p: any) => (
                        <option key={p._id} value={p._id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">المشروع المستهدف (المستلم)</label>
                    <select
                      value={issueForm.targetProjectId}
                      onChange={(e) => setIssueForm({ ...issueForm, targetProjectId: e.target.value })}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 bg-slate-50"
                    >
                      <option value="">-- اختر المشروع المستهدف (اختياري) --</option>
                      {allProjects
                        .filter((p: any) => p._id !== issueForm.projectId)
                        .map((p: any) => (
                          <option key={p._id} value={p._id}>{p.name}</option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">اختر الموظف المستلم</label>
                    <select
                      value={issueForm.recipientEmployeeId}
                      onChange={(e) => {
                        const emp = employees.find((empItem: any) => empItem._id === e.target.value);
                        setIssueForm({
                          ...issueForm,
                          recipientEmployeeId: e.target.value,
                          recipientName: emp ? emp.name : issueForm.recipientName,
                        });
                      }}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 bg-slate-50"
                    >
                      <option value="">-- اختر من قائمة الموظفين --</option>
                      {employees.map((empItem: any) => (
                        <option key={empItem._id} value={empItem._id}>{empItem.name} ({empItem.position || 'موظف'})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">أو كتابة اسم المستلم / مقاول الباطن يدوياً</label>
                  <input
                    type="text"
                    placeholder="اسم المستلم"
                    value={issueForm.recipientName}
                    onChange={(e) => setIssueForm({ ...issueForm, recipientName: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 bg-slate-50"
                  />
                </div>

                {/* Items List */}
                <div className="pt-4 border-t border-slate-200">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-bold text-sm text-slate-800">الأصول والمعدات المراد صرفها *</h4>
                    <Button type="button" variant="secondary" onClick={addIssueItem} className="text-xs py-1 px-3 font-bold flex items-center gap-1 bg-blue-100 text-blue-800">
                      <Plus className="w-3.5 h-3.5" /> إضافة صنف آخر
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {issueForm.items.map((item, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                          <div className="md:col-span-3">
                            <select
                              required
                              value={item.assetId}
                              onChange={(e) => {
                                const newItems = [...issueForm.items];
                                newItems[idx].assetId = e.target.value;
                                setIssueForm({ ...issueForm, items: newItems });
                              }}
                              className="w-full p-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-900"
                            >
                              <option value="">-- اختر الأصل المتاح في المخزن --</option>
                              {assets.map((ast: any) => (
                                <option key={ast._id} value={ast._id}>
                                  {ast.name} ({ast.systemId}) - المتاح: {ast.quantity || 1} {ast.unit || 'عدد'}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="flex gap-1 items-center">
                            <input
                              type="number"
                              min="1"
                              required
                              placeholder="الكمية"
                              value={item.quantity}
                              onChange={(e) => {
                                const newItems = [...issueForm.items];
                                newItems[idx].quantity = Number(e.target.value);
                                setIssueForm({ ...issueForm, items: newItems });
                              }}
                              className="w-full p-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-900"
                            />
                            {issueForm.items.length > 1 && (
                              <button type="button" onClick={() => removeIssueItem(idx)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات وغرض الصرف</label>
                  <textarea
                    rows={2}
                    placeholder="سبب أو غرض الصرف..."
                    value={issueForm.notes}
                    onChange={(e) => setIssueForm({ ...issueForm, notes: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 bg-slate-50"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                  <Button type="button" variant="secondary" onClick={() => setShowIssueModal(false)}>إلغاء</Button>
                  <Button type="submit" variant="primary" disabled={createIssueMutation.isPending} className="bg-blue-600 font-bold px-6">
                    {createIssueMutation.isPending ? 'جاري الحفظ...' : 'حفظ وإصدار أمر الصرف'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: New Transfer Order */}
        {showTransferModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[96vh] flex flex-col shadow-2xl border border-slate-100 text-right dir-rtl">
              <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-amber-50/50 rounded-t-2xl">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-lg text-slate-900">إضافة إذن نقل بين مشاريع الشركة</h3>
                    <p className="text-xs text-slate-500 font-bold">تحويل معدات وأصول من مشروع إلى مشروع آخر</p>
                  </div>
                </div>
                <button onClick={() => setShowTransferModal(false)} className="p-1 rounded-lg hover:bg-slate-200">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              <form onSubmit={handleTransferSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">من المشروع (المصدر) *</label>
                    <select
                      required
                      value={transferForm.projectId}
                      onChange={(e) => setTransferForm({ ...transferForm, projectId: e.target.value })}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 bg-slate-50"
                    >
                      <option value="">-- اختر مشروع المصدر --</option>
                      {projects.map((p: any) => (
                        <option key={p._id} value={p._id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">إلى المشروع (المستهدف) *</label>
                    <select
                      required
                      value={transferForm.targetProjectId}
                      onChange={(e) => setTransferForm({ ...transferForm, targetProjectId: e.target.value })}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 bg-slate-50"
                    >
                      <option value="">-- اختر المشروع المستهدف --</option>
                      {allProjects.filter((p: any) => p._id !== transferForm.projectId).map((p: any) => (
                        <option key={p._id} value={p._id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Items List */}
                <div className="pt-4 border-t border-slate-200">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-bold text-sm text-slate-800">الأصول والعدَد المراد نقلها *</h4>
                    <Button type="button" variant="secondary" onClick={addTransferItem} className="text-xs py-1 px-3 font-bold flex items-center gap-1 bg-amber-100 text-amber-800">
                      <Plus className="w-3.5 h-3.5" /> إضافة صنف آخر
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {transferForm.items.map((item, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                          <div className="md:col-span-3">
                            <select
                              required
                              value={item.assetId}
                              onChange={(e) => {
                                const newItems = [...transferForm.items];
                                newItems[idx].assetId = e.target.value;
                                setTransferForm({ ...transferForm, items: newItems });
                              }}
                              className="w-full p-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-900"
                            >
                              <option value="">-- اختر الأصل من المشروع --</option>
                              {assets.map((ast: any) => (
                                <option key={ast._id} value={ast._id}>
                                  {ast.name} ({ast.systemId}) - المتاح: {ast.quantity || 1} {ast.unit || 'عدد'}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="flex gap-1 items-center">
                            <input
                              type="number"
                              min="1"
                              required
                              placeholder="الكمية"
                              value={item.quantity}
                              onChange={(e) => {
                                const newItems = [...transferForm.items];
                                newItems[idx].quantity = Number(e.target.value);
                                setTransferForm({ ...transferForm, items: newItems });
                              }}
                              className="w-full p-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-900"
                            />
                            {transferForm.items.length > 1 && (
                              <button type="button" onClick={() => removeTransferItem(idx)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات عملية النقل</label>
                  <textarea
                    rows={2}
                    placeholder="ملاحظات تفصيلية أو اسم وسيلة النقل السائق..."
                    value={transferForm.notes}
                    onChange={(e) => setTransferForm({ ...transferForm, notes: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 bg-slate-50"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                  <Button type="button" variant="secondary" onClick={() => setShowTransferModal(false)}>إلغاء</Button>
                  <Button type="submit" variant="primary" disabled={createTransferMutation.isPending} className="bg-amber-600 hover:bg-amber-700 font-bold px-6">
                    {createTransferMutation.isPending ? 'جاري الحفظ...' : 'حفظ وإصدار إذن النقل'}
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
