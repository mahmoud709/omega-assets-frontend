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
    serialNumber: '',
    condition: 'good',
    purchaseDate: '',
    purchaseCost: '',
    vendor: '',
    notes: '',
    custodianName: '',
    image: '',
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
        quantity: a.quantity || 1,
        serialNumber: a.serialNumber || '',
        condition: a.condition || 'good',
        purchaseDate: a.purchaseDate ? new Date(a.purchaseDate).toISOString().split('T')[0] : '',
        purchaseCost: a.purchaseCost || '',
        vendor: a.vendor || '',
        notes: a.notes || a.specifications?.['ملاحظات'] || '',
        custodianName: a.custodianName || '',
        image: a.image || '',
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
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
