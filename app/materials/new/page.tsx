'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useProtectedRoute } from '@/app/hooks/useProtected';
import { useProjects, useCategories } from '@/app/hooks/useApi';
import api from '@/app/lib/api';

export default function NewMaterial() {
  const { isLoading } = useProtectedRoute();
  const router = useRouter();
  const { data: projectData } = useProjects(1, 100);
  const projects = projectData?.data || [];
  const [projectId, setProjectId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [unitChoice, setUnitChoice] = useState('');
  const baseUnitGroups = [
    { label: 'العدد والقطع', units: ['عدد', 'قطعة', 'طقم', 'زوج', 'عبوة', 'علبة', 'كرتونة', 'كيس', 'شيكارة', 'بكرة', 'لفة', 'رول', 'لوح', 'ماسورة', 'قضيب', 'شيت', 'بالته'] },
    { label: 'الأطوال', units: ['متر', 'سنتيمتر', 'ملليمتر', 'كيلومتر'] },
    { label: 'الأوزان', units: ['كيلوجرام', 'جرام', 'طن'] },
    { label: 'المساحة والحجم', units: ['متر مربع', 'متر مكعب', 'لتر', 'ملليلتر', 'جالون', 'برميل'] },
    { label: 'وحدات أخرى', units: ['ساعة', 'يوم'] },
  ];
  const [openingQuantity, setOpeningQuantity] = useState('0');
  const [units, setUnits] = useState<{ name: string; factor: string }[]>([]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { data: categoryData } = useCategories(projectId);
  const categories = categoryData?.data || categoryData?.categories || [];
  useEffect(() => { if (projects.length === 1) setProjectId(projects[0]._id); }, [projectData]);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (saving) return; setError('');
    const qty = Number(openingQuantity);
    if (!Number.isFinite(qty) || qty < 0 || units.some(u => !u.name.trim() || !Number.isFinite(Number(u.factor)) || Number(u.factor) <= 0)) { setError('راجع الرصيد ومعاملات التحويل؛ يجب أن تكون صحيحة وأكبر من صفر للوحدات.'); return; }
    setSaving(true);
    try {
      const response = await api.post('/transactions/materials', { projectId, categoryId, name, unit, openingQuantity: qty, alternateUnits: units.map(u => ({ name: u.name, factor: Number(u.factor) })), notes });
      router.push(`/assets/${response.data.asset._id}/stock-card`);
    } catch (err: any) { setError(err?.response?.data?.message || 'تعذر حفظ الخامة. راجع البيانات وحاول مرة أخرى.'); setSaving(false); }
  }
  if (isLoading) return <p className="p-8">جاري التحميل...</p>;
  return <main dir="rtl" className="min-h-screen bg-slate-50 p-4 sm:p-8"><div className="mx-auto max-w-3xl">
    <Link href="/assets" className="text-sm font-bold text-blue-700">← العودة إلى المخزون</Link>
    <div className="mt-4 rounded-2xl border bg-white p-5 shadow-sm sm:p-8">
      <h1 className="text-2xl font-black text-slate-900">إضافة خامة للمخزن</h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">عرّف الخامة ووحداتها مرة واحدة. بعد الحفظ يمكنك تسجيل الوارد والصرف من كارت الصنف.</p>
      <form onSubmit={submit} className="mt-6 space-y-6">
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm font-bold">المشروع / المخزن *<select required value={projectId} onChange={e => { setProjectId(e.target.value); setCategoryId(''); }} className="block w-full rounded-lg border bg-white p-3"><option value="">اختر المشروع</option>{projects.map((p: any) => <option key={p._id} value={p._id}>{p.name}</option>)}</select></label>
          <label className="space-y-1 text-sm font-bold">الفئة *<select required value={categoryId} onChange={e => setCategoryId(e.target.value)} className="block w-full rounded-lg border bg-white p-3"><option value="">اختر الفئة</option>{categories.map((c: any) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label>
          <label className="space-y-1 text-sm font-bold">اسم الخامة *<input required value={name} onChange={e => setName(e.target.value)} placeholder="مثال: مواسير 110 مم صرف" className="block w-full rounded-lg border p-3" /></label>
          <div className="space-y-1 text-sm font-bold"><label htmlFor="base-unit">الوحدة الأساسية *</label><select id="base-unit" required value={unitChoice} onChange={e => { const choice = e.target.value; setUnitChoice(choice); setUnit(choice === '__other__' ? '' : choice); }} className="block w-full rounded-lg border bg-white p-3"><option value="">اختر الوحدة الأساسية</option>{baseUnitGroups.map(group => <optgroup key={group.label} label={group.label}>{group.units.map(item => <option key={item} value={item}>{item}</option>)}</optgroup>)}<option value="__other__">وحدة أخرى...</option></select>{unitChoice === '__other__' && <label className="block pt-2">اسم الوحدة الأخرى *<input required value={unit} onChange={e => setUnit(e.target.value)} placeholder="اكتب اسم الوحدة" className="mt-1 block w-full rounded-lg border p-3" /></label>}</div>
          <label className="space-y-1 text-sm font-bold">الرصيد الافتتاحي بالوحدة الأساسية *<input required type="number" min="0" step="any" value={openingQuantity} onChange={e => setOpeningQuantity(e.target.value)} className="block w-full rounded-lg border p-3" /><span className="block text-xs font-normal text-slate-500">اكتب صفرًا لو الخامة لسه ما دخلتش المخزن.</span></label>
        </div>
        <section className="rounded-xl border bg-slate-50 p-4"><h2 className="font-black">وحدات أخرى للخامة</h2><p className="mt-1 text-sm text-slate-500">مثال: لفة واحدة = 100 متر. اتركها فارغة لو تستخدم وحدة واحدة.</p>
          {units.map((u, i) => <div key={i} className="mt-3 flex flex-wrap items-end gap-2"><label className="flex-1 text-sm font-bold">اسم الوحدة<input required value={u.name} onChange={e => setUnits(units.map((x, j) => i === j ? { ...x, name: e.target.value } : x))} placeholder="لفة" className="mt-1 block w-full rounded-lg border bg-white p-2" /></label><label className="flex-1 text-sm font-bold">تساوي كم {unit || 'وحدة أساسية'}؟<input required type="number" min="0.000001" step="any" value={u.factor} onChange={e => setUnits(units.map((x, j) => i === j ? { ...x, factor: e.target.value } : x))} className="mt-1 block w-full rounded-lg border bg-white p-2" /></label><button type="button" onClick={() => setUnits(units.filter((_, j) => j !== i))} className="rounded-lg border bg-white px-3 py-2 text-red-700">حذف</button></div>)}
          <button type="button" onClick={() => setUnits([...units, { name: '', factor: '' }])} className="mt-3 font-bold text-blue-700">+ إضافة وحدة</button>
        </section>
        <label className="block space-y-1 text-sm font-bold">ملاحظات<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} className="block w-full rounded-lg border p-3" /></label>
        <button disabled={saving} className="w-full rounded-lg bg-blue-700 p-3 font-black text-white disabled:opacity-50">{saving ? 'جاري الحفظ...' : 'حفظ الخامة وفتح كارت الصنف'}</button>
      </form>
    </div>
  </div></main>;
}
