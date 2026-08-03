'use client';

import { useState, useMemo } from 'react';
import { useAssets, useProjects, useCategories } from '@/app/hooks/useApi';
import { Card, CardHeader, CardTitle, CardBody, Button, Loading } from '@/app/components';
import Link from 'next/link';
import { 
  FileSpreadsheet, 
  Printer, 
  FileText, 
  ArrowRight, 
  Search, 
  Filter, 
  CheckSquare, 
  Square, 
  Layers, 
  Building2, 
  Package, 
  Hash, 
  RefreshCw, 
  PenTool, 
  X,
  Plus,
  Trash2,
  Download,
  Share2,
  Copy,
  Check
} from 'lucide-react';
import { 
  buildMatrixReportData, 
  generateMatrixColoredHTMLExcel, 
  generateMatrixNativeXLSXBlob, 
  generateMatrixPrintablePDFHTML, 
  SignatoryItem 
} from '@/app/lib/matrixExportGenerator';

export default function CrossProjectMatrixReportPage() {

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('');
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [consolidateItems, setConsolidateItems] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showSignaturesModal, setShowSignaturesModal] = useState(false);
  const [signatories, setSignatories] = useState<SignatoryItem[]>([
    { name: '', title: 'مسؤول العهد' },
    { name: '', title: 'مدير إدارة الأصول' },
    { name: '', title: 'المدير المالي / التنفيذي' },
  ]);

  // Fetch up to 10000 assets to compute comprehensive matrix accurately
  const { data: assetsData, isLoading: assetsLoading, refetch: refetchAssets } = useAssets(
    undefined, 
    undefined, 
    undefined, 
    undefined, 
    undefined, 
    undefined, 
    undefined, 
    1, 
    10000
  );

  const { data: projectsData, isLoading: projectsLoading } = useProjects(1, 100);
  const { data: categoriesData } = useCategories();

  const allAssets = assetsData?.data || [];
  const allProjects = projectsData?.data || [];
  const allCategories = categoriesData?.data || [];

  // Build the complete matrix report
  const matrixData = useMemo(() => {
    return buildMatrixReportData(allAssets, allProjects, {
      selectedProjectIds: selectedProjectIds.length > 0 ? selectedProjectIds : undefined,
      companyName: 'شركة أوميجا للمقاولات والتجارة',
      departmentName: 'قسم إدارة الأصول والعهد',
      consolidateSimilarItems: consolidateItems,
    });
  }, [allAssets, allProjects, selectedProjectIds, consolidateItems]);

  // Filter sections and items based on search / category filter
  const filteredSections = useMemo(() => {
    if (!searchTerm && !selectedCategoryFilter) {
      return matrixData.sections;
    }

    return matrixData.sections
      .filter((sec) => {
        if (selectedCategoryFilter && sec.categoryId !== selectedCategoryFilter) {
          return false;
        }
        return true;
      })
      .map((sec) => {
        if (!searchTerm) return sec;
        const filteredItems = sec.items.filter((it) =>
          it.itemName.toLowerCase().includes(searchTerm.trim().toLowerCase())
        );
        const filteredTotal = filteredItems.reduce((acc, curr) => acc + curr.totalQuantity, 0);
        return {
          ...sec,
          items: filteredItems,
          totalQuantity: filteredTotal,
        };
      })
      .filter((sec) => sec.items.length > 0);
  }, [matrixData.sections, searchTerm, selectedCategoryFilter]);

  if (assetsLoading || projectsLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
          <RefreshCw className="w-10 h-10 text-blue-600 animate-spin mx-auto mb-4" />
          <h2 className="text-lg font-bold text-slate-800">جاري تجميع وحساب مصفوفة الحصر الشامل...</h2>
          <p className="text-sm text-slate-500 mt-1">يتم حصر جميع الأصول وتوزيعها عبر كافة المشاريع</p>
        </div>
      </div>
    );
  }

  const handleExportColoredExcel = () => {
    try {
      const htmlString = generateMatrixColoredHTMLExcel(matrixData, signatories);
      const blob = new Blob(['\ufeff' + htmlString], { type: 'application/vnd.ms-excel;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const fileNameDate = new Date().toISOString().split('T')[0];
      const link = document.createElement('a');
      link.href = url;
      link.download = `حصر_شامل_لجميع_المشاريع_${fileNameDate}.xls`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export colored excel failed:', err);
      alert('حدث خطأ أثناء التصدير');
    }
  };

  const handleExportNativeXLSX = () => {
    try {
      const blob = generateMatrixNativeXLSXBlob(matrixData, signatories);
      const url = URL.createObjectURL(blob);
      const fileNameDate = new Date().toISOString().split('T')[0];
      const link = document.createElement('a');
      link.href = url;
      link.download = `حصر_شامل_لجميع_المشاريع_${fileNameDate}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export native XLSX failed:', err);
      alert('حدث خطأ أثناء تصدير ملف XLSX');
    }
  };

  const handlePrintPDF = () => {
    try {
      const pdfHTML = generateMatrixPrintablePDFHTML(matrixData, signatories);
      const printWin = window.open('', '_blank');
      if (printWin) {
        printWin.document.write(pdfHTML);
        printWin.document.close();
      }
    } catch (err) {
      console.error('Print PDF failed:', err);
      alert('حدث خطأ أثناء فتح نافذة الطباعة');
    }
  };

  const toggleProjectSelection = (projectId: string) => {
    setSelectedProjectIds((prev) => {
      if (prev.includes(projectId)) {
        return prev.filter((id) => id !== projectId);
      } else {
        return [...prev, projectId];
      }
    });
  };

  const selectAllProjects = () => {
    setSelectedProjectIds([]);
  };

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/70 pb-20" dir="rtl">
      {/* Signatures Modal */}
      {showSignaturesModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 text-right animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <PenTool className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-slate-800">تخصيص التوقيعات والاعتمادات</h3>
              </div>
              <button 
                onClick={() => setShowSignaturesModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
              {signatories.map((sig, idx) => (
                <div key={idx} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 relative group">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      الموقع {idx + 1}
                    </span>
                    {signatories.length > 1 && (
                      <button
                        onClick={() => setSignatories(signatories.filter((_, i) => i !== idx))}
                        className="text-red-500 hover:text-red-700 text-xs flex items-center gap-1 font-bold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        حذف
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">الاسم</label>
                      <input
                        type="text"
                        value={sig.name}
                        placeholder="اسم المسؤول..."
                        onChange={(e) => {
                          const next = [...signatories];
                          next[idx].name = e.target.value;
                          setSignatories(next);
                        }}
                        className="w-full text-xs px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">المسمى الوظيفي</label>
                      <input
                        type="text"
                        value={sig.title}
                        placeholder="المسمى الوظيفي..."
                        onChange={(e) => {
                          const next = [...signatories];
                          next[idx].title = e.target.value;
                          setSignatories(next);
                        }}
                        className="w-full text-xs px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>
              ))}

              {signatories.length < 5 && (
                <button
                  onClick={() => setSignatories([...signatories, { name: '', title: '' }])}
                  className="w-full py-2.5 border-2 border-dashed border-slate-300 text-slate-600 hover:border-blue-500 hover:text-blue-600 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Plus className="w-4 h-4" />
                  إضافة موقع / معتمد آخر
                </button>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button
                variant="primary"
                onClick={() => setShowSignaturesModal(false)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 text-sm"
              >
                تم وتطبيق التوقيعات
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Top Header Navigation Bar */}
      <div className="bg-white border-b border-slate-200/80 sticky top-16 z-20 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-400 mb-1">
                <Link href="/reports" className="hover:text-blue-600 transition">التقارير</Link>
                <span>/</span>
                <span className="text-slate-600">الحصر الشامل والمصفوفي</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-700 to-indigo-800 text-white flex items-center justify-center shadow-md shadow-blue-900/20">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">تقرير الحصر الشامل لكل المشاريع</h1>
                  <p className="text-xs text-slate-500 font-medium">
                    جدول يوضح كميات ومواقع جميع الأصول والمعدات عبر كافة المشاريع
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Action Export & Share Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                onClick={handleCopyLink}
                className={`flex items-center gap-1.5 text-xs font-bold transition shadow-xs ${
                  copiedLink 
                    ? 'bg-emerald-600 text-white border-emerald-600' 
                    : 'border-blue-300 text-blue-800 bg-blue-50 hover:bg-blue-100'
                }`}
                title="نسخ رابط التقرير الحي للمدير"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5 text-blue-600" />}
                {copiedLink ? 'تم نسخ الرابط الحى!' : 'نسخ رابط التقرير الحي للمدير 🔗'}
              </Button>

              <Button
                variant="secondary"
                onClick={() => setShowSignaturesModal(true)}
                className="flex items-center gap-1.5 text-xs font-bold border-slate-300 text-slate-700 bg-white hover:bg-slate-50 shadow-xs"
                title="تعديل بيانات التوقيع والاعتماد"
              >
                <PenTool className="w-3.5 h-3.5 text-slate-500" />
                التوقيعات ({signatories.length})
              </Button>

              <Button
                variant="secondary"
                onClick={handlePrintPDF}
                className="flex items-center gap-1.5 text-xs font-bold border-slate-300 text-slate-700 bg-white hover:bg-slate-50 shadow-xs"
              >
                <Printer className="w-3.5 h-3.5 text-slate-500" />
                طباعة / PDF
              </Button>

              <Button
                variant="secondary"
                onClick={handleExportNativeXLSX}
                className="flex items-center gap-1.5 text-xs font-bold border-emerald-300 text-emerald-800 bg-emerald-50 hover:bg-emerald-100 shadow-xs"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                إكسيل (.xlsx)
              </Button>

              <Button
                variant="primary"
                onClick={handleExportColoredExcel}
                className="flex items-center gap-2 text-xs font-black bg-gradient-to-r from-blue-800 via-indigo-900 to-slate-900 hover:opacity-95 text-white shadow-md shadow-blue-900/30 px-4 py-2.5 rounded-xl transition"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                تصدير إكسيل ملون (طبق الأصل)
              </Button>
            </div>

          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">

        {/* Top KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-400 mb-1">إجمالي الرصيد بكل المواقع</p>
              <p className="text-3xl font-black text-blue-700">{matrixData.grandTotalQuantity}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Package className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-400 mb-1">عدد الأصناف الفريدة</p>
              <p className="text-3xl font-black text-slate-800">{matrixData.totalUniqueItemsCount}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Hash className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-400 mb-1">المواقع والمشاريع</p>
              <p className="text-3xl font-black text-emerald-600">{matrixData.projects.length}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <Building2 className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-400 mb-1">الأقسام والفئات</p>
              <p className="text-3xl font-black text-purple-600">{matrixData.sections.length}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
              <Layers className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Filter Controls Card */}
        <Card className="mb-6 border-slate-200 shadow-xs bg-white">
          <CardBody className="p-4">
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
              
              {/* Search input */}
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ابحث باسم الصنف أو المعدة في كافة الأقسام..."
                  className="w-full pr-10 pl-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-900 text-sm font-semibold rounded-xl focus:ring-3 focus:ring-blue-500/20 focus:border-blue-500 transition"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="absolute left-3 top-3 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Category Filter */}
              <div className="w-full md:w-64">
                <select
                  value={selectedCategoryFilter}
                  onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold rounded-xl focus:ring-3 focus:ring-blue-500/20 focus:border-blue-500 transition"
                >
                  <option value="">جميع الأقسام والفئات</option>
                  {matrixData.sections.map((sec) => (
                    <option key={sec.categoryId} value={sec.categoryId}>
                      {sec.categoryName} ({sec.totalQuantity})
                    </option>
                  ))}
                </select>
              </div>

              {/* Consolidation Toggle Button */}
              <button
                onClick={() => setConsolidateItems(!consolidateItems)}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-black transition border shrink-0 ${
                  consolidateItems
                    ? 'bg-blue-50 text-blue-800 border-blue-300 hover:bg-blue-100 shadow-xs'
                    : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100 shadow-xs'
                }`}
                title={consolidateItems ? 'إلغاء التجميع وعرض الأسماء التفصيلية' : 'تفعيل التجميع الذكي للأصناف المتشابهة'}
              >
                <Layers className="w-4 h-4 text-blue-600" />
                <span>{consolidateItems ? 'دمج الأصناف المتمثلة (مُفعّل ⚡)' : 'تفصيل الأسماء الأصلية'}</span>
              </button>

              {/* Refresh */}
              <Button
                variant="secondary"
                onClick={() => refetchAssets()}
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 border-slate-200 hover:bg-slate-50 w-full md:w-auto justify-center"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                تحديث
              </Button>

            </div>

            {/* Project Filter Multi-Select Pills */}
            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-500 ml-1">تصفية المواقع:</span>
              <button
                onClick={selectAllProjects}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  selectedProjectIds.length === 0
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                جميع المواقع ({allProjects.length})
              </button>
              {allProjects.map((p: any) => {
                const isSelected = selectedProjectIds.includes(p._id);
                return (
                  <button
                    key={p._id}
                    onClick={() => toggleProjectSelection(p._id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span>{p.name}</span>
                    {isSelected ? <CheckSquare className="w-3 h-3 text-white" /> : <Square className="w-3 h-3 text-slate-400" />}
                  </button>
                );
              })}
            </div>
          </CardBody>
        </Card>

        {/* Live Matrix Sheet Preview (Designed to match the user's Excel sheet) */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          
          {/* Executive Company Header Banner */}
          <div className="bg-[#1B365D] text-white p-5 text-center border-b border-slate-800">
            <h2 className="text-2xl font-black tracking-wide text-white mb-1">
              شركة أوميجا للمقاولات والتجارة
            </h2>
            <p className="text-sm font-bold text-blue-200">
              قسم إدارة الأصول والعهد &mdash; تقرير الحصر الشامل لكل المعدات والأصول بجميع المواقع والمشاريع
            </p>
            <div className="mt-2 text-xs text-blue-100/80 bg-blue-950/40 inline-block px-4 py-1 rounded-full border border-blue-800/60 font-medium">
              تاريخ إعداد التقرير: {matrixData.reportDate} | المواقع المشمولة: {matrixData.includedProjectsText}
            </div>
          </div>

          {/* Matrix Tables by Category */}
          <div className="overflow-x-auto">
            {filteredSections.length > 0 ? (
              <div className="p-4 space-y-6">
                {filteredSections.map((section) => (
                  <div key={section.categoryId} className="border border-slate-300 rounded-xl overflow-hidden shadow-xs">
                    
                    {/* Category Banner Bar */}
                    <div className="bg-slate-200 text-slate-900 px-4 py-2.5 font-extrabold text-sm border-b border-slate-300 flex items-center justify-between">
                      <span className="text-base font-black text-slate-800">
                        {section.categoryName}
                      </span>
                      <span className="bg-blue-100 text-blue-900 px-3 py-0.5 rounded-md text-xs font-black border border-blue-300">
                        إجمالي القسم: {section.totalQuantity} .{section.sectionIndex}
                      </span>
                    </div>

                    {/* Matrix Table */}
                    <table className="w-full border-collapse text-right text-xs">
                      <thead>
                        <tr className="bg-[#1B365D] text-white">
                          <th className="py-2.5 px-3 text-center font-bold border-l border-blue-900 w-12 text-white">م</th>
                          <th className="py-2.5 px-4 font-bold border-l border-blue-900 min-w-[240px] text-white">اسم الصنف / المعدة</th>
                          <th className="py-2.5 px-3 text-center font-black border-l border-blue-900 w-32 bg-[#172E50] text-blue-200">
                            الإجمالي بكل المواقع
                          </th>
                          {matrixData.projects.map((proj) => (
                            <th 
                              key={proj.id} 
                              className="py-2.5 px-3 text-center font-bold border-l border-blue-900 min-w-[100px] text-white"
                            >
                              {proj.name}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {section.items.map((item) => (
                          <tr 
                            key={item.itemIndex} 
                            className="hover:bg-blue-50/50 transition-colors group"
                          >
                            <td className="py-2 px-3 text-center font-bold text-slate-500 bg-slate-50 border-l border-slate-200">
                              {item.itemIndex}
                            </td>
                            <td className="py-2 px-4 font-bold text-slate-800 border-l border-slate-200">
                              {item.itemName}
                            </td>
                            <td className="py-2 px-3 text-center font-black text-blue-700 bg-blue-50/70 border-l border-slate-200 text-sm">
                              {item.totalQuantity}
                            </td>
                            {matrixData.projects.map((proj) => {
                              const qty = item.quantitiesByProject[proj.id];
                              return (
                                <td 
                                  key={proj.id} 
                                  title={qty && qty > 0 ? `${item.itemName} — ${proj.name}: ${qty} قطعة` : ''}
                                  className={`py-2 px-3 text-center border-l border-slate-200 text-xs transition-colors ${
                                    qty && qty > 0 
                                      ? 'font-bold text-slate-900 bg-white hover:bg-amber-100 cursor-help' 
                                      : 'text-slate-300 font-normal bg-slate-50/30'
                                  }`}
                                >
                                  {qty && qty > 0 ? qty : ''}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>

                  </div>
                ))}



                {/* Signatures Block Preview */}
                <div className="mt-8 pt-4 border-t border-slate-200">
                  <div className="bg-slate-100 text-slate-800 font-bold text-xs text-center py-2 rounded-lg border border-slate-200 mb-4">
                    قسم التوقيعات والاعتماد الرسمي
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {signatories.map((sig, idx) => (
                      <div key={idx} className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-4 text-xs space-y-2">
                        <span className="text-[11px] font-bold text-slate-500 bg-slate-200 px-2 py-0.5 rounded">
                          الموقع {idx + 1}
                        </span>
                        <div><b>الاسم:</b> {sig.name || '...................................'}</div>
                        <div><b>الوظيفة:</b> {sig.title || '...................................'}</div>
                        <div><b>التوقيع:</b> ...................................</div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            ) : (
              <div className="p-12 text-center text-slate-400 font-bold">
                لا توجد أصناف مطابقة لخيارات البحث أو التصفية الحالية
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
