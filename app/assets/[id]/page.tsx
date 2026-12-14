'use client';

import { useAuth } from '@/app/context/auth';
import { useAsset, useCustodyHistory, useTransferCustody, useAllEmployees, useProjects, useReportIssue, useMaintenanceTasks, useWithdrawAsset } from '@/app/hooks/useApi';
import { Card, CardHeader, CardTitle, CardBody, Button, Table, TableHead, TableBody, TableRow, TableCell, Loading, Error } from '@/app/components';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { ArrowLeft, Send, AlertTriangle, X, Hammer, Minus } from 'lucide-react';
import QRCode from 'react-qr-code';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/app/lib/api';

export default function AssetDetailPage() {
  const { user } = useAuth();
  const isAuthenticated = !!user;
  const params = useParams();
  const router = useRouter();
  const assetId = params.id as string;

  const { data: assetData, isLoading: assetLoading } = useAsset(assetId);
  const { data: historyData, isLoading: historyLoading } = useCustodyHistory(assetId);
  const { data: mTasksData } = useMaintenanceTasks(assetId);
  const transferCustody = useTransferCustody();

  const asset = assetData?.asset;
  const [returnQuantity, setReturnQuantity] = useState('');
  const [returnMessage, setReturnMessage] = useState('');
  const [returnPending, setReturnPending] = useState(false);
  const [returnStockId, setReturnStockId] = useState('');
  const queryClient = useQueryClient();
  const { data: returnCandidates } = useQuery({ queryKey: ['return-candidates', asset?.projectId?._id || asset?.projectId], enabled: !!asset && !asset.stockAssetId && !!(asset.custodianName || asset.currentCustodianId), queryFn: async () => (await api.get('/assets', { params: { projectId: asset.projectId?._id || asset.projectId, assignment: 'stock', limit: 100 } })).data.data });
  const history = historyData?.data || [];
  const maintenanceTasks = mTasksData?.data || [];

  const [toProjectId, setToProjectId] = useState('');
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [withdrawQuantity, setWithdrawQuantity] = useState('1');
  const [withdrawReason, setWithdrawReason] = useState('');
  const withdrawAssetMutation = useWithdrawAsset();
  
  useEffect(() => {
    if (asset?.projectId?._id) {
      setToProjectId(asset.projectId._id);
    }
    if (asset) {
      setWithdrawQuantity(String(asset.quantity || 1));
    }
  }, [asset]);

  const { data: projectsData, isLoading: projectsLoading } = useProjects(1, 100);
  const projects = projectsData?.data || [];

  const { data: employeesData, isLoading: employeesLoading } = useAllEmployees();
  const employees = employeesData?.data || [];

  const [showTransfer, setShowTransfer] = useState(false);
  const [toUserName, setToUserName] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [showOtherEmployees, setShowOtherEmployees] = useState(false);

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportDescription, setReportDescription] = useState('');
  const [isImageOpen, setIsImageOpen] = useState(false);
  const reportIssueMutation = useReportIssue();

  const { data: maintenanceData } = useMaintenanceTasks(asset?._id || 'SKIP');
  const activeTask = maintenanceData?.data?.find((t: any) => t.status === 'pending' || t.status === 'in_progress');

  if (assetLoading || historyLoading) return <Loading />;
  if (isAuthenticated && (employeesLoading || projectsLoading)) return <Loading />;

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await transferCustody.mutateAsync({
        assetId,
        toProjectId,
        toUserName,
        notes: transferNotes,
      });
      setShowTransfer(false);
      setToUserName('');
      setTransferNotes('');
    } catch (error) {
      alert('Transfer failed');
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!withdrawReason.trim()) {
      alert('الرجاء إدخال سبب السحب (حقل إجباري)');
      return;
    }
    try {
      await withdrawAssetMutation.mutateAsync({
        assetId,
        quantity: parseFloat(withdrawQuantity),
        reason: withdrawReason.trim(),
      });
      setShowWithdraw(false);
      setWithdrawReason('');
      alert('تم سحب الكمية بنجاح من الأصل');
    } catch (error: any) {
      alert(error.response?.data?.message || 'فشلت عملية السحب');
    }
  };

  const handleReportIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportDescription.trim()) return;
    try {
      await reportIssueMutation.mutateAsync({
        assetId: asset.systemId || asset._id,
        description: reportDescription
      });
      setShowReportModal(false);
      setReportDescription('');
      alert('تم إرسال البلاغ بنجاح للإدارة');
    } catch(err) {
      alert('فشل إرسال البلاغ');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {isAuthenticated && asset && <div className="max-w-6xl mx-auto p-4 text-right" dir="rtl">
        <Link href={`/assets/${asset._id}/stock-card`} className="text-blue-700 font-bold">{"\u0643\u0627\u0631\u062a \u062d\u0631\u0643\u0629 \u0627\u0644\u0635\u0646\u0641"}</Link>
        {(asset.stockAssetId || asset.custodianName || asset.currentCustodianId) && <form className="flex flex-wrap gap-2 mt-3" onSubmit={async e => { e.preventDefault(); if (returnPending) return; setReturnPending(true); try { const api = (await import('@/app/lib/api')).default; await api.post('/transactions/return', { custodyAssetId: asset._id, stockAssetId: returnStockId || undefined, quantity: Number(returnQuantity) }); setReturnMessage('\u062a\u0645 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u0645\u0631\u062a\u062c\u0639'); setReturnQuantity(''); await queryClient.invalidateQueries({ queryKey: ['asset', assetId] }); } catch (err: any) { setReturnMessage(err?.response?.data?.message || 'Return failed'); } finally { setReturnPending(false); } }}>
          {!asset.stockAssetId && <select required value={returnStockId} onChange={e => setReturnStockId(e.target.value)} className="border p-2 rounded">
            <option value="">{'\u0627\u062e\u062a\u0631 \u0635\u0646\u0641 \u0627\u0644\u0645\u062e\u0632\u0646 \u0627\u0644\u0623\u0635\u0644\u064a'}</option>
            {(returnCandidates || []).filter((a: any) => a._id !== asset._id && a.name === asset.name && (a.categoryId?._id || a.categoryId) === (asset.categoryId?._id || asset.categoryId) && a.unit === asset.unit).map((a: any) => <option key={a._id} value={a._id}>{a.name} ? {a.systemId}</option>)}
          </select>}
          <input type="number" min="0.000001" step="any" required value={returnQuantity} onChange={e => setReturnQuantity(e.target.value)} className="border p-2 rounded" aria-label="Return quantity" />
          <span>{asset.unit}</span><button className="bg-blue-700 text-white p-2 rounded disabled:opacity-50" disabled={returnPending} type="submit">{"\u062a\u0633\u062c\u064a\u0644 \u0645\u0631\u062a\u062c\u0639"}</button><span>{returnMessage}</span>
        </form>}
      </div>}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-800 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          العودة
        </button>

        {asset && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Asset Info */}
            <div className="lg:col-span-2">
              {!asset.isActive && (
                <div className="mb-6 bg-amber-100 border-2 border-amber-500 text-amber-800 px-6 py-4 rounded-xl shadow-sm" dir="rtl">
                  <div className="flex items-center gap-4">
                    <Minus className="w-10 h-10 text-amber-600 shrink-0" />
                    <div>
                      <h3 className="font-bold text-xl">تنبيه: هذا الأصل غير نشط (مستهلك/مسحوب بالكامل)</h3>
                      <p className="font-medium mt-1 text-amber-700">لقد تم سحب كامل الكمية الخاصة بهذا الأصل من النظام.</p>
                    </div>
                  </div>
                </div>
              )}
              {asset.condition === 'needs_repair' && (
                <div className="mb-6 bg-red-100 border-2 border-red-500 text-red-800 px-6 py-4 rounded-xl shadow-sm" dir="rtl">
                  <div className="flex items-center gap-4 mb-3">
                    <AlertTriangle className="w-10 h-10 text-red-600 shrink-0" />
                    <div>
                      <h3 className="font-bold text-xl">تحذير: هذا الأصل مُعطل حالياً!</h3>
                      <p className="font-medium mt-1 text-red-700">هذه العهدة تحت الصيانة، يرجى عدم استخدامها.</p>
                    </div>
                  </div>
                  
                  {activeTask && (
                    <div className="bg-white/60 p-4 rounded-lg border border-red-200 mt-2 flex justify-between items-center">
                      <div>
                        <p className="text-sm text-red-900 font-bold mb-1">تفاصيل العطل:</p>
                        <p className="text-red-800 font-medium">{activeTask.description}</p>
                      </div>
                      <div className="text-center bg-red-50 px-4 py-2 rounded-lg border border-red-200">
                        <p className="text-xs text-red-600 font-bold mb-1">حالة البلاغ</p>
                        <p className="font-bold text-red-800">
                          {activeTask.status === 'in_progress' ? 'جاري العمل 🔨' : 'قيد الانتظار ⏳'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
              <Card>
                <CardHeader>
                  <CardTitle>{asset.name}</CardTitle>
                </CardHeader>
                <CardBody className="space-y-4 text-right">
                  {asset.image && (
                    <div className="mb-6 flex justify-center lg:justify-start">
                      <img 
                        src={asset.image} 
                        alt={asset.name} 
                        onClick={() => setIsImageOpen(true)}
                        className="max-h-64 rounded-2xl object-cover border border-slate-200 shadow-md cursor-pointer hover:opacity-90 transition-opacity"
                      />
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-slate-500 font-medium mb-1">المشروع الحالي</p>
                      <p className="text-lg font-bold text-blue-700">{asset.projectId?.name || 'غير محدد'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 font-medium mb-1">الفئة / التصنيف</p>
                      <p className="text-lg font-bold text-slate-900">{asset.categoryId?.name || 'غير محدد'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 font-medium mb-1">معرف النظام (System ID)</p>
                      <p className="text-lg font-bold font-mono text-slate-900">{asset.systemId}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 font-medium mb-1">الحالة</p>
                      <p className="text-lg font-bold text-slate-900 capitalize">
                        {asset.condition === 'excellent' ? 'ممتاز' :
                         asset.condition === 'good' ? 'جيد' :
                         asset.condition === 'bad' ? 'سيء' :
                         asset.condition === 'needs_repair' ? 'يحتاج صيانة' :
                         asset.condition === 'scrapped' ? 'تالف / خردة' : asset.condition}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 font-medium mb-1">الرقم التسلسلي</p>
                      <p className="text-lg font-bold text-slate-900">{asset.serialNumber || 'غير متوفر'}</p>
                    </div>
                    {isAuthenticated && (
                      <>
                        <div>
                          <p className="text-sm text-slate-500 font-medium mb-1">تكلفة الشراء</p>
                          <p className="text-lg font-bold text-slate-900">EGP {asset.purchaseCost?.toFixed(2) || '0.00'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-slate-500 font-medium mb-1">المورد</p>
                          <p className="text-lg font-bold text-slate-900">{asset.vendor || 'غير متوفر'}</p>
                        </div>
                        {asset.purchaseDate && (
                          <div>
                            <p className="text-sm text-slate-500 font-medium mb-1">تاريخ الشراء</p>
                            <p className="text-lg font-bold text-slate-900">
                              {new Date(asset.purchaseDate).toLocaleDateString('ar-EG')}
                            </p>
                          </div>
                        )}
                      </>
                    )}
                    <div>
                      <p className="text-sm text-slate-500 font-medium mb-1">العهدة الحالية (المسؤول)</p>
                      <div className="text-lg font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                        <span>{asset.currentCustodianId?.fullName || asset.custodianName || 'عهدة المشروع (المخزن)'}</span>
                        {asset.custodianName && employees.find((emp: any) => emp.name === asset.custodianName)?.department && (
                          <span className="text-sm text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full font-medium">
                            {employees.find((emp: any) => emp.name === asset.custodianName).department}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {asset.notes && (
                    <div className="border-t border-slate-200 pt-4 mt-6">
                      <p className="font-bold text-slate-900 mb-2">الملاحظات</p>
                      <p className="text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-lg border border-slate-100">{asset.notes}</p>
                    </div>
                  )}

                  {asset.specifications && Object.keys(asset.specifications).length > 0 && (
                    <div className="border-t border-slate-200 pt-4 mt-6">
                      <p className="font-bold text-slate-900 mb-2">المواصفات</p>
                      <div className="space-y-1 text-sm">
                        {Object.entries(asset.specifications).map(([key, value]) => (
                          <p key={key} className="text-slate-900 font-medium">
                            <span className="text-slate-500">{key}:</span> {String(value)}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </CardBody>
              </Card>

              {/* Custody History */}
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle className="text-right" >سجل العهدة والتنقلات</CardTitle>
                </CardHeader>
                <CardBody>
                  {history.length > 0 ? (
                    <Table>
                      <TableHead>
                        <TableRow className="text-right" >
                          <TableCell header>المشروع المستلم</TableCell>
                          <TableCell header>من موظف</TableCell>
                          <TableCell header>إلى موظف</TableCell>
                          <TableCell header>التاريخ</TableCell>
                          <TableCell header>ملاحظات</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {history.map((log: any) => (
                          <TableRow key={log._id} className="text-right" >
                            <TableCell className="font-bold text-blue-700">{log.toProjectId?.name || '-'}</TableCell>
                            <TableCell>{log.fromUserId?.fullName || log.fromUserName || 'عهدة المشروع (المخزن)'}</TableCell>
                            <TableCell>{log.toUserId?.fullName || log.toUserName || 'عهدة المشروع (المخزن)'}</TableCell>
                            <TableCell>
                              {new Date(log.transferredAt).toLocaleDateString('ar-EG')}
                            </TableCell>
                            <TableCell>{log.notes || '-'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <p className="text-gray-600 text-right" dir="rtl">لا يوجد سجل تنقلات لهذا الأصل</p>
                  )}
                </CardBody>
              </Card>
            </div>

            {/* QR Code & Transfer & Report */}
            <div className="space-y-6">
              {isAuthenticated && (
                <>
                  {/* Report Issue Button */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-orange-600 flex items-center gap-2" dir="rtl">
                        <AlertTriangle className="w-5 h-5" /> الإبلاغ عن مشكلة
                      </CardTitle>
                    </CardHeader>
                    <CardBody>
                      <p className="text-sm text-slate-500 text-right mb-4" dir="rtl">
                        هل يوجد عطل أو تلف في هذا الأصل؟ يمكنك الإبلاغ عنه فوراً ليصل للإدارة.
                      </p>
                      <button
                        onClick={() => setShowReportModal(true)}
                        className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl transition-colors shadow-md shadow-orange-500/30"
                      >
                        تقديم بلاغ صيانة
                      </button>
                    </CardBody>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-right" >رمز الاستجابة السريعة (QR)</CardTitle>
                    </CardHeader>
                    <CardBody className="flex justify-center bg-white p-4 rounded-xl border border-slate-100">
                      {asset && (
                        <QRCode 
                          value={`${typeof window !== 'undefined' ? window.location.origin : ''}/assets/${asset._id}`} 
                          size={200} 
                          level="H" 
                        />
                      )}
                    </CardBody>
                  </Card>
                </>
              )}

              {isAuthenticated && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-right" >أمر نقل (عهدة / مشروع)</CardTitle>
                  </CardHeader>
                  <CardBody>
                    {!showTransfer ? (
                      <Button
                        variant="success"
                        onClick={() => setShowTransfer(true)}
                        className="w-full flex items-center justify-center gap-2"
                      >
                        <Send className="w-4 h-4" />
                        إصدار أمر نقل
                      </Button>
                    ) : (
                      <form onSubmit={handleTransfer} className="space-y-4 text-right" dir="rtl">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            نقل إلى مشروع (اختياري)
                          </label>
                          <select
                            value={toProjectId}
                            onChange={(e) => {
                               setToProjectId(e.target.value);
                               setToUserName(''); // Reset employee when project changes
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded text-right bg-white focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="">نفس المشروع الحالي</option>
                            {projects.map((proj: any) => (
                              <option key={proj._id} value={proj._id}>{proj.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            اسم الموظف المستلم (اختياري)
                          </label>
                          <select
                            value={toUserName}
                            onChange={(e) => setToUserName(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-right bg-white focus:ring-2 focus:ring-blue-500 font-bold text-slate-800"
                          >
                            <option value="">عهدة المشروع (المخزن)</option>
                            {toProjectId ? (
                              <>
                                <optgroup label="── موظفو المشروع المحدد ──">
                                  {employees.filter((emp: any) => 
                                    (emp.projectId?._id || emp.projectId) === toProjectId ||
                                    (emp.projectIds && emp.projectIds.some((p: any) => (p._id || p) === toProjectId))
                                  ).map((emp: any) => (
                                    <option key={emp._id} value={emp.name}>
                                      👤 {emp.name} {emp.isOffice ? '(مكتب/مخزن/جهة)' : ''}
                                    </option>
                                  ))}
                                </optgroup>
                                {showOtherEmployees && (
                                  <optgroup label="── موظفو المشاريع الأخرى ──">
                                    {employees.filter((emp: any) => 
                                      (emp.projectId?._id || emp.projectId) !== toProjectId &&
                                      (!emp.projectIds || !emp.projectIds.some((p: any) => (p._id || p) === toProjectId))
                                    ).map((emp: any) => (
                                      <option key={emp._id} value={emp.name}>
                                        👤 {emp.name} ({emp.projectId?.name || 'مشروع آخر'})
                                      </option>
                                    ))}
                                  </optgroup>
                                )}
                              </>
                            ) : (
                              employees.map((emp: any) => (
                                <option key={emp._id} value={emp.name}>
                                  👤 {emp.name} {emp.isOffice ? '(مكتب/مخزن/جهة)' : ''} {emp.projectId?.name ? `(${emp.projectId.name})` : ''}
                                </option>
                              ))
                            )}
                          </select>

                          {toProjectId && (
                            <label className="flex items-center gap-2 mt-2 text-xs font-bold text-slate-600 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={showOtherEmployees}
                                onChange={(e) => setShowOtherEmployees(e.target.checked)}
                                className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                              />
                              <span>عرض موظفي المشاريع الأخرى أيضاً</span>
                            </label>
                          )}
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            سبب النقل / ملاحظات
                          </label>
                          <textarea
                            value={transferNotes}
                            onChange={(e) => setTransferNotes(e.target.value)}
                            placeholder="سبب نقل العهدة..."
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                            rows={3}
                            required
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="success"
                            type="submit"
                            disabled={transferCustody.isPending}
                            className="flex-1"
                          >
                            {transferCustody.isPending ? 'جاري النقل...' : 'تأكيد النقل'}
                          </Button>
                          <Button
                            variant="secondary"
                            onClick={() => setShowTransfer(false)}
                            className="flex-1"
                          >
                            إلغاء
                          </Button>
                        </div>
                      </form>
                    )}
                  </CardBody>
                </Card>
              )}

              {isAuthenticated && asset.isActive && (user?.role === 'admin' || user?.role === 'site_manager') && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-right text-amber-700 flex items-center gap-2 justify-end font-black" dir="rtl">
                      <Minus className="w-5 h-5" />
                      أمر سحب واستهلاك من الأصل
                    </CardTitle>
                  </CardHeader>
                  <CardBody>
                    {!showWithdraw ? (
                      <Button
                        variant="secondary"
                        onClick={() => setShowWithdraw(true)}
                        className="w-full flex items-center justify-center gap-2 text-amber-700 border-amber-300 bg-amber-50/50 hover:bg-amber-50 hover:border-amber-400 font-bold transition-all shadow-sm"
                      >
                        <Minus className="w-4 h-4" />
                        سحب كمية من الأصل
                      </Button>
                    ) : (
                      <form onSubmit={handleWithdraw} className="space-y-4 text-right" dir="rtl">
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-1">
                            الكمية المراد سحبها (الرصيد الكلي المتاح: {asset.quantity || 1})
                          </label>
                          <input
                            type="number"
                            step="any"
                            min="0.001"
                            max={asset.quantity || 1}
                            value={withdrawQuantity}
                            onChange={(e) => {
                              setWithdrawQuantity(e.target.value);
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
                        <div className="flex gap-2">
                          <Button
                            variant="danger"
                            type="submit"
                            disabled={withdrawAssetMutation.isPending}
                            className="flex-1 font-bold shadow-sm shadow-red-500/20"
                          >
                            {withdrawAssetMutation.isPending ? 'جاري السحب...' : 'تأكيد السحب'}
                          </Button>
                          <Button
                            variant="secondary"
                            onClick={() => {
                              setShowWithdraw(false);
                              setWithdrawQuantity(String(asset.quantity || 1));
                              setWithdrawReason('');
                            }}
                            className="flex-1 font-medium"
                          >
                            إلغاء
                          </Button>
                        </div>
                      </form>
                    )}
                  </CardBody>
                </Card>
              )}
            </div>
          </div>
        )}

        {/* Maintenance History */}
        {isAuthenticated && maintenanceTasks.length > 0 && (
          <div className="mt-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2" dir="rtl">
                  <Hammer className="w-5 h-5 text-blue-600" />
                  سجل صيانة الأصل
                </CardTitle>
              </CardHeader>
              <CardBody>
                <Table>
                  <TableHead>
                    <TableRow className="text-right" dir="rtl">
                      <TableCell header>تاريخ البلاغ</TableCell>
                      <TableCell header>المشكلة</TableCell>
                      <TableCell header>الحالة</TableCell>
                      <TableCell header>تاريخ الانتهاء</TableCell>
                      <TableCell header>التكلفة</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {maintenanceTasks.map((task: any) => (
                      <TableRow key={task._id} className="text-right" dir="rtl">
                        <TableCell className="font-medium text-slate-900">
                          {new Date(task.scheduledDate).toLocaleDateString('ar-EG')}
                        </TableCell>
                        <TableCell className="text-slate-800 font-bold max-w-xs truncate">
                          <span title={task.description}>{task.description}</span>
                        </TableCell>
                        <TableCell>
                          {task.status === 'completed' ? (
                            <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-bold">مكتمل</span>
                          ) : task.status === 'in_progress' ? (
                            <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-bold">جاري العمل</span>
                          ) : (
                            <span className="bg-orange-100 text-orange-800 px-3 py-1 rounded-full text-xs font-bold">معلق</span>
                          )}
                        </TableCell>
                        <TableCell className="text-slate-600">
                          {task.completedDate ? new Date(task.completedDate).toLocaleDateString('ar-EG') : '-'}
                        </TableCell>
                        <TableCell className="font-bold text-slate-900" dir="ltr">
                          {task.cost !== undefined ? `${task.cost} ج.م` : '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardBody>
            </Card>
          </div>
        )}
      </div>

      {/* Report Issue Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" dir="rtl">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-orange-50/50">
              <h3 className="font-bold text-lg text-orange-700 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" /> الإبلاغ عن عطل
              </h3>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleReportIssue} className="p-6 text-right">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">تفاصيل المشكلة <span className="text-red-500">*</span></label>
                  <textarea
                    required
                    autoFocus
                    rows={4}
                    value={reportDescription}
                    onChange={(e) => setReportDescription(e.target.value)}
                    placeholder="اشرح العطل أو المشكلة بالتفصيل (مثال: الشاشة مكسورة، الجهاز لا يعمل...)"
                    className="w-full px-4 py-3 bg-white border border-slate-300 text-slate-900 rounded-xl focus:ring-4 focus:ring-orange-500/20 focus:border-orange-500 transition-all resize-none"
                  />
                </div>
              </div>
              <div className="mt-8 flex gap-3">
                <button
                  type="submit"
                  disabled={reportIssueMutation.isPending}
                  className="flex-1 py-3 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white font-bold rounded-xl transition-colors shadow-md shadow-orange-500/20"
                >
                  {reportIssueMutation.isPending ? 'جاري الإرسال...' : 'إرسال البلاغ'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Fullscreen Image Modal */}
      {isImageOpen && asset?.image && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 cursor-zoom-out"
          onClick={() => setIsImageOpen(false)}
        >
          <div className="relative max-w-4xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setIsImageOpen(false)}
              className="absolute top-4 right-4 text-white hover:text-gray-300 p-2 bg-black/50 hover:bg-black/80 rounded-full transition-colors z-10 cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
            <img 
              src={asset.image} 
              alt={asset.name} 
              className="max-w-full max-h-[85vh] rounded-xl object-contain shadow-2xl border border-slate-800"
            />
          </div>
        </div>
      )}
    </div>
  );
}
