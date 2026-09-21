'use client';

import { useTransaction } from '@/app/hooks/useApi';
import { Loading } from '@/app/components';
import { useParams, useRouter } from 'next/navigation';
import { Printer, ArrowLeft, CheckCircle2, Building2, User, FileText } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function TransactionPrintPage() {
  const params = useParams();
  const router = useRouter();
  const transactionId = (params?.id as string) || '';

  const { data: transactionData, isLoading } = useTransaction(transactionId);
  const tx = transactionData?.transaction;

  if (isLoading) return <Loading />;

  if (!tx) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 dir-rtl text-right">
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md text-center">
          <h2 className="text-xl font-bold text-red-600 mb-2">تعذر العثور على إذن الحركة المخزنية</h2>
          <p className="text-slate-500 text-sm mb-6">رقم الإذن المطلوب غير موجود أو تم حذفه من النظام.</p>
          <button
            onClick={() => router.push('/transactions')}
            className="px-6 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold"
          >
            العودة إلى قائمة الحركة
          </button>
        </div>
      </div>
    );
  }

  const isSupply = tx.type === 'inward_supply';
  const isIssue = tx.type === 'outward_issue';
  const isTransfer = tx.type === 'project_transfer';

  const docTitle = isSupply
    ? 'إذن توريد وإضافة مخزنية'
    : isIssue
    ? 'إذن صرف وخروج مخزني'
    : 'إذن نقل وتحويل مواد بين المشاريع';

  const docBadgeColor = isSupply
    ? 'border-emerald-600 text-emerald-800 bg-emerald-50'
    : isIssue
    ? 'border-blue-600 text-blue-800 bg-blue-50'
    : 'border-amber-600 text-amber-800 bg-amber-50';

  return (
    <div className="min-h-screen bg-slate-100 text-right dir-rtl py-6 print:py-0 print:bg-white">
      
      {/* Top Floating Action Bar - Hidden during printing */}
      <div className="max-w-4xl mx-auto px-4 mb-6 print:hidden flex justify-between items-center">
        <button
          onClick={() => router.push('/transactions')}
          className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 hover:bg-slate-200 border border-slate-300 rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          العودة لسجل الحركات
        </button>

        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm shadow-md shadow-blue-600/20 cursor-pointer transition-all"
          >
            <Printer className="w-4 h-4" />
            طباعة السند A4
          </button>
        </div>
      </div>

      {/* Printable Sheet Sheet Canvas (Standard A4 Paper View) */}
      <div className="max-w-4xl mx-auto bg-white p-8 sm:p-12 shadow-2xl rounded-2xl border border-slate-200 print:shadow-none print:border-none print:p-0 print:max-w-none text-slate-900">
        
        {/* Header Section */}
        <div className="border-b-2 border-slate-900 pb-6 mb-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">شركة العهد للمقاولات والتوريدات العمومية</h1>
              <p className="text-sm font-bold text-slate-600 mt-1">الإدارة العامة للمخازن والمواصفات الفنية</p>
              <p className="text-xs text-slate-500 mt-0.5">قسم العهد والمعدات والمخزون</p>
            </div>

            <div className="text-left font-mono">
              <div className={`px-4 py-1.5 border-2 rounded-xl text-sm font-black text-center mb-2 ${docBadgeColor}`}>
                {docTitle}
              </div>
              <div className="text-xs text-slate-600 font-bold">
                رقم المستند: <span className="font-mono font-black text-slate-900">{tx.transactionNumber}</span>
              </div>
              <div className="text-xs text-slate-500 mt-0.5 dir-ltr text-right">
                التاريخ: {new Date(tx.createdAt).toLocaleDateString('ar-EG')} - {new Date(tx.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4 mb-6 text-xs">
          <div>
            <span className="text-slate-500 font-bold block mb-1">المشروع الرئيسي / المخزن:</span>
            <span className="font-black text-slate-900 text-sm">{tx.projectId?.name || 'مشروع عام'}</span>
            {tx.projectId?.location && (
              <span className="text-slate-500 block font-medium mt-0.5">موقع: {tx.projectId.location}</span>
            )}
          </div>

          {isSupply && (
            <>
              <div>
                <span className="text-slate-500 font-bold block mb-1">المورد / الجهة الموردة:</span>
                <span className="font-black text-emerald-800 text-sm">{tx.vendorOrSupplier || 'غير محدد'}</span>
              </div>
              <div>
                <span className="text-slate-500 font-bold block mb-1">رقم الفاتورة / إذن التسليم:</span>
                <span className="font-mono font-black text-slate-900 text-sm">{tx.invoiceNumber || '-'}</span>
              </div>
            </>
          )}

          {isIssue && (
            <>
              <div>
                <span className="text-slate-500 font-bold block mb-1">اسم المستلم / العهدة:</span>
                <span className="font-black text-blue-800 text-sm">
                  {tx.recipientName || tx.recipientEmployeeId?.name || 'غير محدد'}
                </span>
                {tx.recipientEmployeeId?.position && (
                  <span className="text-slate-500 block font-medium mt-0.5">الوظيفة: {tx.recipientEmployeeId.position}</span>
                )}
              </div>
              <div>
                <span className="text-slate-500 font-bold block mb-1">الرقم القومي / الهاتف:</span>
                <span className="font-mono font-bold text-slate-800">
                  {tx.recipientEmployeeId?.nationalId || tx.recipientEmployeeId?.phone || '-'}
                </span>
              </div>
            </>
          )}

          {isTransfer && (
            <>
              <div>
                <span className="text-slate-500 font-bold block mb-1">المشروع المستهدف (المحَول إليه):</span>
                <span className="font-black text-amber-800 text-sm">{tx.targetProjectId?.name || 'غير محدد'}</span>
                {tx.targetProjectId?.location && (
                  <span className="text-slate-500 block font-medium mt-0.5">موقع: {tx.targetProjectId.location}</span>
                )}
              </div>
              <div>
                <span className="text-slate-500 font-bold block mb-1">حالة النقل:</span>
                <span className="font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded text-xs">
                  تم الاستلام والتحويل بنجاح
                </span>
              </div>
            </>
          )}

          <div>
            <span className="text-slate-500 font-bold block mb-1">أمين المخزن المسجل:</span>
            <span className="font-bold text-slate-800">{tx.createdByName || tx.createdBy?.fullName || 'أمين المخزن'}</span>
          </div>
        </div>

        {/* Items Table */}
        <div className="mb-8">
          <h3 className="font-black text-sm text-slate-900 mb-3 border-b border-slate-200 pb-2">
            بيان الأصناف والمواد المدرجة بالسند:
          </h3>

          <table className="w-full border-collapse border border-slate-300 text-right text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-800 font-black">
                <th className="border border-slate-300 p-2.5 text-center w-10">م</th>
                <th className="border border-slate-300 p-2.5">كود / معرف الأصل</th>
                <th className="border border-slate-300 p-2.5">اسم الصنف والمواصفات</th>
                <th className="border border-slate-300 p-2.5">الفئة / التصنيف</th>
                <th className="border border-slate-300 p-2.5 text-center">الكمية</th>
                <th className="border border-slate-300 p-2.5 text-center">الوحدة</th>
                <th className="border border-slate-300 p-2.5 text-center">حالة الصنف</th>
              </tr>
            </thead>
            <tbody>
              {tx.items?.map((item: any, index: number) => (
                <tr key={index} className="even:bg-slate-50/50">
                  <td className="border border-slate-300 p-2.5 text-center font-bold font-mono">{index + 1}</td>
                  <td className="border border-slate-300 p-2.5 font-mono font-bold text-slate-700">
                    {item.assetId?.systemId || '-'}
                  </td>
                  <td className="border border-slate-300 p-2.5 font-bold text-slate-900">
                    <div>{item.name}</div>
                    {item.notes && <div className="text-[10px] text-slate-500 font-medium">{item.notes}</div>}
                  </td>
                  <td className="border border-slate-300 p-2.5 text-slate-700 font-medium">
                    {item.categoryId?.name || '-'}
                  </td>
                  <td className="border border-slate-300 p-2.5 text-center font-black font-mono text-sm text-blue-900">
                    {item.quantity}
                  </td>
                  <td className="border border-slate-300 p-2.5 text-center font-bold text-slate-700">
                    {item.unit || 'عدد'}
                  </td>
                  <td className="border border-slate-300 p-2.5 text-center font-bold">
                    {item.condition === 'excellent' ? 'ممتازة' : item.condition === 'bad' ? 'تالفة' : 'جيدة'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Notes Section */}
        {tx.notes && (
          <div className="mb-8 p-3 bg-amber-50/50 border border-amber-200 rounded-xl text-xs">
            <span className="font-bold text-amber-900 block mb-1">ملاحظات المستند:</span>
            <p className="text-slate-700 font-medium">{tx.notes}</p>
          </div>
        )}

        {/* Audit Signatures Grid (مربع الاعتمادات والتوقيعات الرسمية) */}
        <div className="mt-12 pt-6 border-t-2 border-slate-900 grid grid-cols-4 gap-4 text-center text-xs">
          
          <div className="space-y-8">
            <p className="font-black text-slate-900">أمين المخزن (المحرر)</p>
            <div className="h-10 border-b border-dashed border-slate-400"></div>
            <p className="text-[10px] text-slate-500 font-bold">{tx.createdByName || tx.createdBy?.fullName || '....................'}</p>
          </div>

          <div className="space-y-8">
            <p className="font-black text-slate-900">
              {isSupply ? 'المسلم / المورد' : isIssue ? 'المستلم / صاحب العهدة' : 'أمين مخزن المشروع المرسل'}
            </p>
            <div className="h-10 border-b border-dashed border-slate-400"></div>
            <p className="text-[10px] text-slate-500 font-bold">
              {tx.vendorOrSupplier || tx.recipientName || tx.recipientEmployeeId?.name || '....................'}
            </p>
          </div>

          <div className="space-y-8">
            <p className="font-black text-slate-900">
              {isTransfer ? 'أمين مخزن المشروع المستلم' : 'مدير الموقع / المشروع'}
            </p>
            <div className="h-10 border-b border-dashed border-slate-400"></div>
            <p className="text-[10px] text-slate-500 font-bold">........................................</p>
          </div>

          <div className="space-y-8">
            <p className="font-black text-slate-900">اعتماد إدارة المخازن العامة</p>
            <div className="h-10 border-b border-dashed border-slate-400 flex items-center justify-center">
              <span className="text-[10px] font-bold text-slate-400 border border-slate-300 rounded px-2 py-0.5">خاتم الاعتماد</span>
            </div>
            <p className="text-[10px] text-slate-500 font-bold">توقيع وختم المركز الرئيسي</p>
          </div>

        </div>

        {/* Printable Footer */}
        <div className="mt-10 pt-4 border-t border-slate-200 flex justify-between text-[10px] text-slate-400 font-bold">
          <span>تم استخراج هذا المستند آلياً من نظام Covenant لإدارة مشاريع ومخازن الشركة</span>
          <span>صفحة 1 من 1</span>
        </div>

      </div>
    </div>
  );
}
