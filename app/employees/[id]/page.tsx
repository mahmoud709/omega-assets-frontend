'use client';

import { useEmployee, useAssets } from '@/app/hooks/useApi';
import { Card, CardBody, Loading, Button, Table, TableHead, TableBody, TableRow, TableCell } from '@/app/components';
import { useParams, useRouter } from 'next/navigation';
import { Printer, ArrowLeft, User, Briefcase, Calendar, Download, Hash } from 'lucide-react';
import React, { useRef, useState } from 'react';

export default function EmployeeCustodyReport() {
  const params = useParams();
  const router = useRouter();
  const employeeId = params.id as string;

  const reportRef = useRef<HTMLDivElement>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const { data: employeeRes, isLoading: employeeLoading } = useEmployee(employeeId);
  const employee = employeeRes?.data;

  // Fetch up to 1000 assets for this custodian to ensure all show on report
  const { data: assetsData, isLoading: assetsLoading } = useAssets(
    undefined, undefined, undefined, undefined, undefined, employeeId, undefined, 1, 1000
  );
  const assets = assetsData?.data || [];
  const allAssetsAreVehicles = assets.length > 0 && assets.every(
    (asset: any) => asset.categoryId?.name === 'مركبات'
  );

  if (employeeLoading || assetsLoading) return <Loading />;

  if (!employee) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-800 mb-4">الموظف غير موجود</h2>
          <Button onClick={() => router.back()} variant="primary">العودة</Button>
        </div>
      </div>
    );
  }

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!reportRef.current) return;
    setIsGeneratingPdf(true);

    // html2canvas misplaces text when the app-wide screen zoom is active.
    const originalBodyZoom = document.body.style.zoom;
    document.body.style.zoom = '1';

    // Convert oklch/lab computed color values to HSL (html2canvas doesn't support them)
    const toSafeColor = (v: string): string | null => {
      // oklch(L C H / A)
      const ok = v.match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)/);
      if (ok) {
        const L = Math.round(+ok[1] * 100);
        const S = Math.min(100, Math.round(+ok[2] * 230));
        const H = Math.round(+ok[3]);
        const A = ok[4] ? +ok[4] : 1;
        return A < 1 ? `hsla(${H},${S}%,${L}%,${A})` : `hsl(${H},${S}%,${L}%)`;
      }
      // lab / oklab → grayscale approximation
      if (v.includes('lab(') || v.includes('oklab(')) {
        const lm = v.match(/([\d.]+)/);
        const g = lm ? Math.min(255, Math.round(+lm[1] * (v.includes('oklab') ? 255 : 2.55))) : 128;
        return `rgb(${g},${g},${g})`;
      }
      return null;
    };

    const colorProps = [
      'color', 'background-color',
      'border-top-color', 'border-right-color',
      'border-bottom-color', 'border-left-color',
    ];

    // Collect all elements and their ORIGINAL inline styles
    const allEls = [
      reportRef.current as Element,
      ...Array.from(reportRef.current.querySelectorAll('*')),
    ];
    const savedStyles = allEls.map((el) => (el as HTMLElement).getAttribute('style') ?? null);

    // Apply safe inline colors (inline style overrides class-based oklch values)
    allEls.forEach((el) => {
      const htmlEl = el as HTMLElement;
      const cs = window.getComputedStyle(htmlEl);
      colorProps.forEach((prop) => {
        const safe = toSafeColor(cs.getPropertyValue(prop));
        if (safe) htmlEl.style.setProperty(prop, safe);
      });
      // Also neutralise box-shadows containing oklch/lab
      const shadow = cs.getPropertyValue('box-shadow');
      if (shadow && shadow !== 'none' && (shadow.includes('oklch') || shadow.includes('lab('))) {
        htmlEl.style.setProperty('box-shadow', 'none');
      }
    });

    try {
      const html2pdf = (await import('html2pdf.js')).default;
      await html2pdf()
        .set({
          margin: [10, 12, 10, 12],
          filename: `كشف-عهدة-${employee?.name || 'موظف'}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff' },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: ['css', 'legacy'] },
        } as any)
        .from(reportRef.current)
        .save();
    } catch (err) {
      console.error('PDF generation failed:', err);
    } finally {
      // Restore original inline styles so the page looks unchanged
      allEls.forEach((el, i) => {
        const htmlEl = el as HTMLElement;
        if (savedStyles[i] !== null) {
          htmlEl.setAttribute('style', savedStyles[i]!);
        } else {
          htmlEl.removeAttribute('style');
        }
      });
      document.body.style.zoom = originalBodyZoom;
      setIsGeneratingPdf(false);
    }
  };

  const today = new Date().toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="min-h-screen bg-slate-50 print:bg-white">
      {/* Non-printable header actions */}
      <div className="max-w-4xl mx-auto px-4 py-6 print:hidden flex justify-between items-center">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-800 font-bold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          العودة
        </button>
        
        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadPDF}
            disabled={isGeneratingPdf}
            className="flex items-center gap-2 font-bold px-4 py-2 rounded-xl border-2 border-green-500 text-green-700 bg-green-50 hover:bg-green-100 transition-colors disabled:opacity-60 disabled:cursor-not-allowed shadow-sm shadow-green-500/20"
          >
            <Download className="w-5 h-5" />
            {isGeneratingPdf ? 'جاري التحميل...' : 'تحميل PDF'}
          </button>

          <Button 
            variant="primary" 
            onClick={handlePrint}
            className="flex items-center gap-2 font-bold shadow-md shadow-blue-500/30"
          >
            <Printer className="w-5 h-5" />
            طباعة كشف العهدة
          </Button>
        </div>
      </div>

      {/* Printable Report Area */}
      <div className="max-w-4xl mx-auto px-4 pb-12 print:p-0" ref={reportRef}>
        <Card className="print:shadow-none print:border-none">
          <CardBody className="p-8 print:p-0">
            {/* Header */}
            <div className="flex justify-between items-center border-b-2 border-slate-800 pb-5 mb-6 print:pb-4 print:mb-5" dir="rtl">
              {/* Right Side - Title */}
              <div className="flex-1 text-right flex flex-col justify-center">
                <h1 className="text-2xl print:text-xl font-bold text-slate-900 mb-1">كشف عهدة موظف</h1>
                <p className="text-slate-500 font-medium text-sm print:text-xs">إقرار استلام عهد شخصية / مشاريع</p>
              </div>
              
              {/* Left Side - Logo */}
              <div className="flex-1 flex justify-end items-center">
                <img 
                  src="/logo.png" 
                  alt="Company Logo" 
                  className="h-16 print:h-14 object-contain"
                />
              </div>
            </div>

            {/* Employee Details */}
            <div className="grid grid-cols-12 gap-x-3 gap-y-3 bg-white border border-slate-200 p-4 print:p-3 rounded-2xl mb-6 print:mb-5 text-right shadow-sm" dir="rtl">
              <div className="col-span-3 flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-1.5 text-slate-500">
                  <User className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-600">اسم الموظف</span>
                </div>
                <span className="text-xs font-bold text-slate-900 whitespace-nowrap">{employee.name}</span>
              </div>

              {employee.employeeCode && (
                <div className="col-span-2 flex flex-col gap-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-slate-500">
                    <Hash className="w-4 h-4 text-slate-400" />
                    <span className="text-xs font-semibold text-slate-600">كود الموظف</span>
                  </div>
                  <span className="text-base font-bold text-slate-900 font-mono tracking-wide">{employee.employeeCode}</span>
                </div>
              )}
              
              <div className="col-span-3 flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-1.5 text-slate-500">
                  <Briefcase className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-600">القسم / الوظيفة</span>
                </div>
                <span className="text-base font-bold text-slate-800">{employee.department || 'غير متوفر'}</span>
              </div>
              
              <div className={`${employee.employeeCode ? 'col-span-4' : 'col-span-6'} -translate-x-5 flex flex-col gap-1 min-w-0`}>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-600">المشاريع التابع لها</span>
                </div>
                <div className="flex flex-col items-start gap-1 mt-0.5">
                  {employee.projectIds && employee.projectIds.length > 0 ? (
                    employee.projectIds.map((proj: any) => (
                      <span key={proj._id || proj} className="block w-full min-w-0 whitespace-normal break-words text-right text-[11px] leading-4 font-bold text-slate-800">
                        {proj.name || proj}
                      </span>
                    ))
                  ) : (
                    <span className="block w-full min-w-0 whitespace-normal break-words text-right text-[11px] leading-4 font-bold text-slate-800">{employee.projectId?.name || 'غير متوفر'}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Assets Table */}
            <div className="mb-8 print:mb-6">
              <h3 className="text-lg print:text-base font-bold text-slate-800 mb-3 print:mb-2 text-right" dir="rtl">تفاصيل العهد المُسلمة:</h3>
              {assets.length > 0 ? (
                <div className="border border-slate-200/90 rounded-xl overflow-hidden shadow-sm print:shadow-none">
                  <table className="w-full text-right" dir="rtl">
                    <thead className="bg-slate-100/90 text-slate-700 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-3.5 print:p-2.5 text-xs">م</th>
                        <th className="p-3.5 print:p-2.5 text-xs">اسم الأصل / العهدة</th>
                        <th className="p-3.5 print:p-2.5 text-xs">المشروع الحالي</th>
                        {!allAssetsAreVehicles && <th className="p-3.5 print:p-2.5 text-xs">الكمية</th>}
                        {!allAssetsAreVehicles && <th className="p-3.5 print:p-2.5 text-xs">الحالة</th>}
                        <th className="p-3.5 print:p-2.5 text-xs">ملاحظات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/80">
                      {assets.map((asset: any, index: number) => (
                        <React.Fragment key={asset._id}>
                          <tr className="hover:bg-slate-50 print:hover:bg-transparent">
                            <td className="p-3.5 print:p-2.5 text-xs font-bold text-slate-500">{index + 1}</td>
                            <td className="p-3.5 print:p-2.5 text-xs font-bold text-slate-800">
                              <div>{asset.name}</div>
                              {asset.serialNumber && asset.categoryId?.name !== 'مركبات' && (
                                <div className="text-[11px] text-slate-500 mt-1 font-normal">
                                  SN: <span className="font-mono text-slate-700 font-bold tracking-wide">{asset.serialNumber}</span>
                                </div>
                              )}
                            </td>
                            <td className="p-3.5 print:p-2.5 text-xs font-bold text-blue-700">
                              {asset.projectId?.name || 'المشروع الحالي'}
                            </td>
                            {!allAssetsAreVehicles && <td className="p-3.5 print:p-2.5 text-xs font-bold text-slate-600">
                              {asset.quantity || 1}
                            </td>}
                            {!allAssetsAreVehicles && <td className="p-3.5 print:p-2.5 text-xs font-bold text-slate-700">
                              {asset.condition === 'excellent' ? 'ممتاز' :
                               asset.condition === 'good' ? 'جيد' :
                               asset.condition === 'needs_repair' ? 'يحتاج إصلاح' :
                               asset.condition === 'scrapped' ? 'تالف' : asset.condition}
                            </td>}
                            <td className="p-3.5 print:p-2.5 text-xs text-slate-700">{asset.notes || asset.specifications?.['ملاحظات'] || '-'}</td>
                          </tr>
                          {asset.categoryId?.name === 'مركبات' && asset.specifications && Object.keys(asset.specifications).length > 0 && (
                            <tr className="bg-slate-50/50 print:bg-transparent print:border-b print:border-slate-300">
                              <td colSpan={allAssetsAreVehicles ? 4 : 6} className="p-3.5 print:p-2.5 border-t border-slate-100">
                                <div className="text-xs font-normal text-slate-700">
                                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                                    <span className="font-bold text-slate-900 border-l-2 border-blue-500 pl-2 ml-2">بيانات المركبة:</span>
                                    {(asset.specifications.plateNumber || asset.serialNumber) && <div className="flex gap-1"><span className="text-slate-400">اللوحة:</span> <span className="font-bold">{asset.specifications.plateNumber || asset.serialNumber}</span></div>}
                                    {asset.specifications.owner && <div className="flex gap-1"><span className="text-slate-400">المالك:</span> <span className="font-bold">{asset.specifications.owner}</span></div>}
                                    {asset.specifications.make && <div className="flex gap-1"><span className="text-slate-400">الماركة:</span> <span className="font-bold">{asset.specifications.make}</span></div>}
                                    {asset.specifications.model && <div className="flex gap-1"><span className="text-slate-400">الطراز:</span> <span className="font-bold">{asset.specifications.model}</span></div>}
                                    {asset.specifications.year && <div className="flex gap-1"><span className="text-slate-400">الموديل:</span> <span className="font-bold">{asset.specifications.year}</span></div>}
                                    {asset.specifications.chassisNumber && <div className="flex gap-1"><span className="text-slate-400">الشاسيه:</span> <span className="font-bold">{asset.specifications.chassisNumber}</span></div>}
                                    {asset.specifications.motorNumber && <div className="flex gap-1"><span className="text-slate-400">الموتور:</span> <span className="font-bold">{asset.specifications.motorNumber}</span></div>}
                                    {asset.specifications.capacity && <div className="flex gap-1"><span className="text-slate-400">السعة:</span> <span className="font-bold">{asset.specifications.capacity} سم3</span></div>}
                                    {asset.specifications.color && <div className="flex gap-1"><span className="text-slate-400">اللون:</span> <span className="font-bold">{asset.specifications.color}</span></div>}
                                    {asset.specifications.cylinders && <div className="flex gap-1"><span className="text-slate-400">سلندرات:</span> <span className="font-bold">{asset.specifications.cylinders}</span></div>}
                                    {asset.specifications.fuel && <div className="flex gap-1"><span className="text-slate-400">الوقود:</span> <span className="font-bold">{asset.specifications.fuel}</span></div>}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200 border-dashed rounded-2xl p-8 text-center">
                  <p className="text-slate-500 font-bold text-base">لا توجد أي عهد مسجلة باسم هذا الموظف حالياً.</p>
                </div>
              )}
            </div>

            {/* Signatures Area */}
            {assets.length > 0 && (
              <div className="mt-8 print:mt-6 grid grid-cols-2 gap-8 print:gap-4 text-center pt-6 print:pt-4 border-t border-slate-200 print:break-inside-avoid">
                <div className="flex flex-col gap-6">
                  {employee?.isOffice && employee?.members?.length > 0 ? (
                    employee.members.map((member: any, idx: number) => (
                      <div key={idx} className="mb-2">
                        <h4 className="font-bold text-slate-800 mb-3 text-sm">إقرار المستلم ({member.name || member})</h4>
                        <div className="inline-block border-b-2 border-slate-400 border-dashed w-48 print:w-44 pb-1">
                          <span className="text-slate-300 text-xs">التوقيع</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div>
                      <h4 className="font-bold text-slate-800 mb-2 text-sm">إقرار المستلم ({employee?.name})</h4>
                      <p className="text-xs text-slate-500 mb-5 print:mb-4 leading-relaxed">أقر أنا الموقع أدناه باستلام العهد المذكورة أعلاه بحالة جيدة وأتعهد بالحفاظ عليها وإعادتها عند الطلب.</p>
                      <div className="inline-block border-b-2 border-slate-400 border-dashed w-48 print:w-44 pb-1">
                        <span className="text-slate-300 text-xs">التوقيع</span>
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 mb-2 text-sm">اعتماد الإدارة</h4>
                  <p className="text-xs text-slate-500 mb-5 print:mb-4 leading-relaxed">أقر بتسليم العهد المذكورة أعلاه للموظف/المكتب بعد فحصها والتأكد من سلامتها.</p>
                  <div className="flex flex-col items-center gap-5 print:gap-3 mt-1">
                    <div className="inline-block border-b-2 border-slate-400 border-dashed w-48 print:w-44 pb-1">
                      <span className="text-slate-300 print:text-slate-400 text-xs">اسم مسؤول التسليم</span>
                    </div>
                    <div className="inline-block border-b-2 border-slate-400 border-dashed w-48 print:w-44 pb-1">
                      <span className="text-slate-300 print:text-slate-400 text-xs">التوقيع</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Print Footer Date */}
            <div className="hidden print:block mt-8 pt-4 border-t border-slate-200 text-left">
              <p className="text-slate-400 font-mono text-xs">تاريخ الطباعة: {today}</p>
            </div>
            
          </CardBody>
        </Card>
      </div>

      {/* Print Styles */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body {
            background-color: white !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            padding: 10mm 12mm;
          }
          @page {
            size: A4 portrait;
            margin: 0;
          }
          html, body {
            width: 100%;
            height: 100%;
          }
          .print\\:break-inside-avoid {
             page-break-inside: avoid;
             break-inside: avoid;
          }
        }
      `}} />
    </div>
  );
}
