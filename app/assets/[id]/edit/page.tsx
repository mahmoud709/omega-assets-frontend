'use client';

import { useProtectedRoute } from '@/app/hooks/useProtected';
import { useEmployees, useAllEmployees, useCategories } from '@/app/hooks/useApi';
import { Card, CardHeader, CardTitle, CardBody, Button, Loading } from '@/app/components';
import { useRouter, useParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Save, ArrowRight, X } from 'lucide-react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/app/lib/api';

export default function EditAsset() {
  const { user, isLoading: authLoading } = useProtectedRoute();
  const router = useRouter();
  const params = useParams();
  const assetId = params.id as string;
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    name: '',
    categoryId: '',
    quantity: 1,
    alternateUnits: [] as { name: string; factor: number }[],
    serialNumber: '',
    condition: 'good',
    purchaseDate: '',
    purchaseCost: '',
    vendor: '',
    notes: '',
    custodianName: '',
    image: '',
    specifications: {} as Record<string, string>,
  });

  const { data: assetData, isLoading: assetLoading } = useQuery({
    queryKey: ['asset', assetId],
    queryFn: async () => {
      const res = await api.get(`/assets/${assetId}`);
      return res.data;
    },
    enabled: !!assetId,
  });

  const [hasInitialized, setHasInitialized] = useState(false);

  useEffect(() => {
    if (assetData?.asset && !hasInitialized) {
      const a = assetData.asset;
      setFormData({
        name: a.name || '',
        categoryId: a.categoryId?._id || a.categoryId || '',
        quantity: a.quantity ?? 0,
        alternateUnits: (a.alternateUnits || []).map((u: any) => ({ name: u.name, factor: u.factor })),
        serialNumber: a.serialNumber || '',
        condition: a.condition || 'good',
        purchaseDate: a.purchaseDate ? new Date(a.purchaseDate).toISOString().split('T')[0] : '',
        purchaseCost: a.purchaseCost || '',
        vendor: a.vendor || '',
        notes: a.notes || a.specifications?.['ملاحظات'] || '',
        custodianName: a.custodianName || '',
        image: a.image || '',
        specifications: a.specifications || {},
      });
      setHasInitialized(true);
    }
  }, [assetData, hasInitialized]);

  const { data: employeesData } = useAllEmployees(assetData?.asset?.projectId?._id);
  const employees = employeesData?.data || [];

  const { data: categoriesData } = useCategories(assetData?.asset?.projectId?._id);
  const categories = categoriesData?.data || [];

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await api.put(`/assets/${assetId}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      queryClient.invalidateQueries({ queryKey: ['asset', assetId] });
      router.push('/assets');
    },
  });

  const handleSpecChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      specifications: {
        ...prev.specifications,
        [field]: value
      }
    }));
  };

  if (authLoading || assetLoading) return <Loading />;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: any = { ...formData };
    if (!payload.purchaseDate) payload.purchaseDate = null;
    if (!payload.purchaseCost) payload.purchaseCost = null;
    updateMutation.mutate(payload);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/assets">
            <Button variant="secondary" className="flex items-center gap-2">
              <ArrowRight className="w-4 h-4" />
              العودة للسجل
            </Button>
          </Link>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">تعديل بيانات الأصل</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>تعديل: {assetData?.asset?.name}</CardTitle>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSubmit} className="space-y-6 text-right">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">اسم الأصل *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 rounded-xl focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">الفئة *</label>
                  <select
                    required
                    value={formData.categoryId}
                    onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 rounded-xl focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">-- اختر الفئة --</option>
                    {categories.map((cat: any) => (
                      <option key={cat._id} value={cat._id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">الرصيد</label>
                  <input
                    type="number"
                    step="any"
                    min="0.001"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value === '' ? '' as any : (parseFloat(e.target.value) || 0) })}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 rounded-xl focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">الرقم التسلسلي</label>
                  <input
                    type="text"
                    value={formData.serialNumber}
                    onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 rounded-xl focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">الحالة</label>
                  <select
                    value={formData.condition}
                    onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 rounded-xl focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="excellent">ممتاز</option>
                    <option value="good">جيد</option>
                    <option value="bad">سيء</option>
                    <option value="needs_repair">يحتاج صيانة</option>
                    <option value="scrapped">تالف / خردة</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">تاريخ الشراء</label>
                  <input
                    type="date"
                    value={formData.purchaseDate}
                    onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 rounded-xl focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">تكلفة الشراء</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.purchaseCost}
                    onChange={(e) => setFormData({ ...formData, purchaseCost: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 rounded-xl focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">المورد</label>
                  <input
                    type="text"
                    value={formData.vendor}
                    onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 rounded-xl focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">العهدة الحالية (المسؤول أو المكتب)</label>
                  <select
                    value={formData.custodianName}
                    onChange={(e) => setFormData({ ...formData, custodianName: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 rounded-xl focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">عهدة المشروع (المخزن)</option>
                    {employees.map((emp: any) => (
                      <option key={emp._id} value={emp.name}>
                        {emp.name} {emp.isOffice ? '(مكتب/مخزن/جهة)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-1">
                  <label className="block text-sm font-semibold text-slate-700 mb-2">الملاحظات</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 rounded-xl focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>
                <div className="md:col-span-1">
                  <label className="block text-sm font-semibold text-slate-700 mb-2">صورة العهدة (اختياري)</label>
                  <div className="flex items-center gap-4">
                    <input
                      type="file"
                      accept="image/*"
                      id="edit-image-upload"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const { compressImage } = await import('@/app/lib/imageCompressor');
                            const compressed = await compressImage(file);
                            setFormData(prev => ({ ...prev, image: compressed }));
                          } catch (err: any) {
                            console.error('Compression failed:', err);
                            alert('فشل ضغط الصورة: ' + (err.message || err));
                          }
                        }
                      }}
                    />
                    {formData.image ? (
                      <div className="relative flex items-center gap-3 w-full bg-slate-50 border border-slate-200 p-2 rounded-xl">
                        <img src={formData.image} alt="Preview" className="w-12 h-12 object-cover rounded-lg border border-slate-300" />
                        <span className="text-sm text-green-600 font-bold truncate flex-1">تم رفع الصورة</span>
                        <button
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, image: '' }))}
                          className="text-slate-400 hover:text-red-500 p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
                          title="حذف الصورة"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label
                        htmlFor="edit-image-upload"
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 border border-slate-300 text-slate-700 font-bold rounded-xl cursor-pointer hover:bg-slate-200 hover:text-blue-600 transition-all text-center text-sm shadow-sm"
                      >
                        <span>اختر صورة</span>
                      </label>
                    )}
                  </div>
                </div>

                {/* Vehicle Specifications */}
                {categories.find((c: any) => c._id === formData.categoryId)?.name === 'مركبات' && (
                  <div className="md:col-span-2 bg-slate-50 p-6 rounded-2xl border border-slate-200 mt-4">
                    <h4 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                      <span className="w-1.5 h-6 bg-blue-500 rounded-full inline-block"></span>
                      بيانات المركبة (رخصة السيارة)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-slate-700">رقم اللوحة</label>
                        <input
                          type="text"
                          value={formData.specifications.plateNumber || ''}
                          onChange={(e) => handleSpecChange('plateNumber', e.target.value)}
                          placeholder="مثال: س ى م 6121"
                          className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 font-bold placeholder:text-slate-400 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-slate-700">المالك</label>
                        <input
                          type="text"
                          value={formData.specifications.owner || ''}
                          onChange={(e) => handleSpecChange('owner', e.target.value)}
                          placeholder="مثال: اوميجا للمقاولات والتجاره"
                          className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 font-bold placeholder:text-slate-400 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-slate-700">الماركة</label>
                        <input
                          type="text"
                          value={formData.specifications.make || ''}
                          onChange={(e) => handleSpecChange('make', e.target.value)}
                          placeholder="مثال: شينراي"
                          className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 font-bold placeholder:text-slate-400 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-slate-700">الطراز</label>
                        <input
                          type="text"
                          value={formData.specifications.model || ''}
                          onChange={(e) => handleSpecChange('model', e.target.value)}
                          placeholder="مثال: X30"
                          className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 font-bold placeholder:text-slate-400 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-slate-700">الموديل (سنة الصنع)</label>
                        <input
                          type="text"
                          value={formData.specifications.year || ''}
                          onChange={(e) => handleSpecChange('year', e.target.value)}
                          placeholder="مثال: 2026"
                          className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 font-bold placeholder:text-slate-400 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-slate-700">رقم الموتور</label>
                        <input
                          type="text"
                          value={formData.specifications.motorNumber || ''}
                          onChange={(e) => handleSpecChange('motorNumber', e.target.value)}
                          placeholder="رقم الموتور"
                          className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 font-bold placeholder:text-slate-400 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                        />
                      </div>
                      <div className="space-y-2 lg:col-span-2">
                        <label className="block text-sm font-semibold text-slate-700">رقم الشاسيه</label>
                        <input
                          type="text"
                          value={formData.specifications.chassisNumber || ''}
                          onChange={(e) => handleSpecChange('chassisNumber', e.target.value)}
                          placeholder="رقم الشاسيه"
                          className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 font-bold placeholder:text-slate-400 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-slate-700">السعة (سم3)</label>
                        <input
                          type="text"
                          value={formData.specifications.capacity || ''}
                          onChange={(e) => handleSpecChange('capacity', e.target.value)}
                          placeholder="مثال: 1499"
                          className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 font-bold placeholder:text-slate-400 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-slate-700">اللون</label>
                        <input
                          type="text"
                          value={formData.specifications.color || ''}
                          onChange={(e) => handleSpecChange('color', e.target.value)}
                          placeholder="مثال: ابيض"
                          className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 font-bold placeholder:text-slate-400 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-slate-700">السلندرات</label>
                        <input
                          type="text"
                          value={formData.specifications.cylinders || ''}
                          onChange={(e) => handleSpecChange('cylinders', e.target.value)}
                          placeholder="مثال: 4"
                          className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 font-bold placeholder:text-slate-400 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-slate-700">الوقود</label>
                        <input
                          type="text"
                          value={formData.specifications.fuel || ''}
                          onChange={(e) => handleSpecChange('fuel', e.target.value)}
                          placeholder="مثال: بنزين"
                          className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 font-bold placeholder:text-slate-400 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-4 pt-6 mt-6 border-t border-slate-100">
                <Button 
                  type="submit" 
                  variant="primary"
                  disabled={updateMutation.isPending}
                  className="flex items-center gap-2"
                >
                  <Save className="w-5 h-5" />
                  {updateMutation.isPending ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                </Button>
              </div>
              <section className="p-4 border rounded-xl space-y-3">
                <h3 className="font-bold">{'\u0648\u062d\u062f\u0627\u062a \u0625\u0636\u0627\u0641\u064a\u0629'}</h3>
                <p className="text-sm">{'\u0645\u0639\u0627\u0645\u0644 \u0627\u0644\u062a\u062d\u0648\u064a\u0644 \u0647\u0648 \u0639\u062f\u062f \u0627\u0644\u0648\u062d\u062f\u0627\u062a \u0627\u0644\u0623\u0633\u0627\u0633\u064a\u0629 \u0641\u064a \u0627\u0644\u0648\u062d\u062f\u0629 \u0627\u0644\u0625\u0636\u0627\u0641\u064a\u0629'} ({assetData?.asset?.unit})</p>
                {formData.alternateUnits.map((u, index) => <div key={index} className="flex gap-2">
                  <input required value={u.name} placeholder="Unit" className="border rounded p-2" onChange={e => setFormData(prev => ({...prev, alternateUnits: prev.alternateUnits.map ( (x, i) => i === index ? {...x, name: e.target.value} : x )}))} />
                  <input required type="number" min="0.000001" step="any" value={u.factor} className="border rounded p-2" onChange={e => setFormData(prev => ({...prev, alternateUnits: prev.alternateUnits.map((x, i) => i === index ? {...x, factor: Number(e.target.value)} : x)}))} />
                  <button type="button" onClick={() => setFormData(prev => ({...prev, alternateUnits: prev.alternateUnits.filter((_, i) => i !== index)}))}>?</button>
                </div>)}
                <button type="button" className="text-blue-700" onClick={() => setFormData(prev => ({...prev, alternateUnits: [...prev.alternateUnits, {name: '', factor: 1}]}))}>+ {'\u0625\u0636\u0627\u0641\u0629 \u0648\u062d\u062f\u0629'}</button>
              </section>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
