'use client';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import api from '@/app/lib/api';
import Link from 'next/link';
import * as XLSX from 'xlsx';

type Movement = { transactionNumber: string; type: string; supplyType?: string; direction: 'in' | 'out'; date: string; quantity: number; unit: string; costCenter?: string; supplier?: string; recipient?: string; unitCost?: number; notes?: string; status: string };
const number = (value: number | undefined) => value == null ? '—' : new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 4 }).format(value);
const headings = ['م', 'التاريخ', 'الوحدة', 'وارد مشتريات', 'وارد تحويلات', 'وارد مرتجعات', 'رقم إذن التوريد', 'منصرف تشغيل', 'منصرف تحويلات', 'رقم إذن الصرف', 'مركز التكلفة', 'المورد / المستلم', 'سعر الوحدة', 'ملاحظات'];
function cells(m: Movement, i: number) {
  return [i + 1, new Date(m.date).toLocaleDateString('ar-EG'), m.unit,
    m.type === 'inward_supply' && m.supplyType !== 'return' && m.supplyType !== 'opening' ? m.quantity : undefined,
    m.type === 'project_transfer' && m.direction === 'in' ? m.quantity : undefined,
    m.type === 'inward_supply' && m.supplyType === 'return' ? m.quantity : undefined,
    m.direction === 'in' ? m.transactionNumber : undefined,
    m.type === 'outward_issue' ? m.quantity : undefined,
    m.type === 'project_transfer' && m.direction === 'out' ? m.quantity : undefined,
    m.direction === 'out' ? m.transactionNumber : undefined,
    m.costCenter, m.supplier || m.recipient, m.unitCost, m.supplyType === 'opening' ? `\u0631\u0635\u064a\u062f \u0627\u0641\u062a\u062a\u0627\u062d\u064a: ${m.quantity} ${m.unit}` : m.notes];
}
export default function StockCard() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error, refetch, isFetching } = useQuery({ queryKey: ['stock-card', id], queryFn: async () => (await api.get(`/transactions/stock-card/${id}`)).data, enabled: !!id });
  const rows = (data?.movements || []) as Movement[];
  const exportSheet = () => {
    const sheet = XLSX.utils.aoa_to_sheet([['كارت صنف', data.asset.name], ['الرصيد الحالي', data.asset.quantity, data.asset.unit], [], headings, ...rows.map(cells)]);
    sheet['!cols'] = headings.map(() => ({ wch: 19 }));
    const book = XLSX.utils.book_new(); book.Workbook = { Views: [{ RTL: true }] };
    XLSX.utils.book_append_sheet(book, sheet, 'كارت الصنف'); XLSX.writeFile(book, `stock-card-${id}.xlsx`);
  };
  if (isLoading) return <main dir="rtl" className="p-8">جاري تحميل كارت الصنف...</main>;
  if (error || !data) return <main dir="rtl" className="p-8"><p className="text-red-700">تعذر تحميل الكارت. تأكد من صلاحيتك واتصالك بالشبكة.</p><button onClick={() => refetch()} className="mt-3 rounded-lg border px-4 py-2">إعادة المحاولة</button></main>;
  const asset = data.asset;
  const action = (type: string) => `/transactions?type=${type}&assetId=${id}`;
  return <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-900 print:bg-white"><div className="mx-auto max-w-[1600px] space-y-5 p-4 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
      <Link href={`/assets/${id}`} className="text-sm font-bold text-slate-600">← العودة للصنف</Link>
      <div className="flex flex-wrap gap-2"><button onClick={() => refetch()} disabled={isFetching} className="rounded-lg border bg-white px-3 py-2 text-sm font-bold">تحديث</button><button onClick={exportSheet} className="rounded-lg border bg-white px-3 py-2 text-sm font-bold">تصدير Excel</button><button onClick={() => window.print()} className="rounded-lg border bg-white px-3 py-2 text-sm font-bold">طباعة</button></div>
    </div>
    <header className="rounded-2xl border bg-white p-5 shadow-sm print:shadow-none"><div className="flex flex-wrap items-start justify-between gap-5">
      <div><p className="text-sm font-bold text-blue-700">المخزن / كارت الصنف</p><h1 className="mt-1 text-2xl font-black">{asset.name}</h1><p className="mt-2 text-sm text-slate-500">الوحدة الأساسية: {asset.unit || 'عدد'}</p></div>
      <div className="min-w-48 rounded-xl bg-blue-50 px-5 py-3 text-blue-950"><p className="text-sm font-bold">الرصيد الحالي</p><p className="mt-1 text-3xl font-black">{number(asset.quantity)} <span className="text-base">{asset.unit}</span></p></div></div>
      <div className="mt-5 flex flex-wrap gap-2 print:hidden">
        <Link href={action('supply')} className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white">+ وارد مشتريات</Link>
        <Link href={action('issue')} className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-bold text-white">صرف تشغيل</Link>
        <Link href={action('transfer')} className="rounded-lg border px-4 py-2.5 text-sm font-bold">تحويل لمخزن</Link>
        <Link href="/assets" className="rounded-lg border px-4 py-2.5 text-sm font-bold">تسجيل مرتجع عهدة</Link>
      </div></header>
    <section className="overflow-hidden rounded-2xl border bg-white shadow-sm print:overflow-visible print:shadow-none"><div className="flex flex-wrap items-center justify-between gap-2 border-b p-4"><div><h2 className="font-black">سجل الحركات</h2><p className="mt-1 text-xs text-slate-500">الكميات بالوحدة الأساسية. التحويل المعلّق يخصم من المصدر حتى يُقبل أو يُرفض.</p></div><span className="text-sm text-slate-500">{number(rows.length)} حركة</span></div>
    {rows.length === 0 ? <div className="p-10 text-center text-slate-500">لا توجد حركات مسجلة لهذا الصنف حتى الآن.</div> : <div className="overflow-x-auto"><table className="w-full min-w-[1300px] border-collapse text-center text-sm print:min-w-0 print:text-[8px]"><thead><tr className="bg-slate-100"><th colSpan={3} className="border p-2">بيانات الحركة</th><th colSpan={3} className="border bg-emerald-100 p-2">الواردات</th><th className="border p-2"></th><th colSpan={2} className="border bg-orange-100 p-2">الصادرات</th><th colSpan={5} className="border p-2">تفاصيل الإذن</th></tr><tr className="bg-slate-700 text-white">{headings.map(h => <th key={h} scope="col" className="border border-slate-500 px-2 py-3">{h}</th>)}</tr></thead>
      <tbody>{rows.map((m, i) => <tr key={`${m.transactionNumber}-${i}`} className="even:bg-slate-50">{cells(m, i).map((v, j) => <td key={j} className={`border p-2 ${j >= 3 && j <= 5 ? 'font-bold text-emerald-800' : j === 7 || j === 8 ? 'font-bold text-orange-800' : ''}`}>{v == null || v === '' ? '—' : typeof v === 'number' ? number(v) : v}{j === 13 && m.status === 'pending' && <span className="block text-xs text-orange-700">بانتظار الاستلام</span>}</td>)}</tr>)}</tbody></table></div>}</section>
    <p className="text-xs leading-6 text-slate-500">يعرض الكارت الحركات المرتبطة بهذا الصنف. قد لا تظهر بعض الحركات القديمة التي لم يُسجّل فيها ربط الصنف. الرصيد الحالي هو الرصيد المسجل بالمخزن.</p>
  </div><style jsx global>{`@media print { @page { size: landscape; margin: 8mm; } nav, aside { display: none !important; } }`}</style></main>;
}
