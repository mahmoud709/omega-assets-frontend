'use client';

import { useState, useMemo, useEffect } from 'react';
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
import { getActiveProjectFilter, saveActiveProjectFilter } from '@/app/lib/projectFilter';

export default function CrossProjectMatrixReportPage() {

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('matrixSelectedCategoryFilter') || localStorage.getItem('matrixSelectedCategoryFilter') || '';
    }
    return '';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('matrixSelectedCategoryFilter', selectedCategoryFilter);
      localStorage.setItem('matrixSelectedCategoryFilter', selectedCategoryFilter);
    }
  }, [selectedCategoryFilter]);

  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>(() => {
    const activeProjectId = getActiveProjectFilter();
    return activeProjectId ? [activeProjectId] : [];
  });

  useEffect(() => {
    saveActiveProjectFilter(selectedProjectIds.length === 1 ? selectedProjectIds[0] : '');
  }, [selectedProjectIds]);
  const [consolidateItems, setConsolidateItems] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [includeSignatures, setIncludeSignatures] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlSig = params.get('signatures');
      if (urlSig !== null) return urlSig === 'true';

      const storedSession = sessionStorage.getItem('matrixIncludeSignatures');
      if (storedSession !== null) return storedSession === 'true';

      const storedLocal = localStorage.getItem('matrixIncludeSignatures');
      if (storedLocal !== null) return storedLocal === 'true';
    }
    return false;
  });

  const [showSignaturesModal, setShowSignaturesModal] = useState(false);
  const [signatories, setSignatories] = useState<SignatoryItem[]>(() => {
    if (typeof window !== 'undefined') {
      const savedSignatories = sessionStorage.getItem('matrixSignatories') || localStorage.getItem('matrixSignatories');
      if (savedSignatories) {
        try {
          return JSON.parse(savedSignatories);
        } catch (e) {
          // ignore error
        }
      }
    }
    return [
      { name: '', title: 'مسؤول العهد' },
      { name: '', title: 'مدير إدارة الأصول' },
      { name: '', title: 'المدير المالي / التنفيذي' },
    ];
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('matrixIncludeSignatures', String(includeSignatures));
      localStorage.setItem('matrixIncludeSignatures', String(includeSignatures));
      sessionStorage.setItem('matrixSignatories', JSON.stringify(signatories));
      localStorage.setItem('matrixSignatories', JSON.stringify(signatories));

      const url = new URL(window.location.href);
      url.searchParams.set('signatures', String(includeSignatures));
      window.history.replaceState({}, '', url.toString());
    }
  }, [includeSignatures, signatories]);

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
      const htmlString = generateMatrixColoredHTMLExcel(matrixData, includeSignatures ? signatories : []);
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
      const blob = generateMatrixNativeXLSXBlob(matrixData, includeSignatures ? signatories : []);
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
      const logoUrl = typeof window !== 'undefined' ? `${window.location.origin}/logo.png` : '/logo.png';
      const pdfHTML = generateMatrixPrintablePDFHTML(
        matrixData, 
        includeSignatures ? signatories : [],
        logoUrl
      );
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
      const url = new URL(window.location.href);
      url.searchParams.set('signatures', String(includeSignatures));
      if (selectedCategoryFilter) {
        url.searchParams.set('category', selectedCategoryFilter);
      }
      navigator.clipboard.writeText(url.toString());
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

            {/* Enable/Disable Toggle */}
            <div className="flex items-center justify-between p-3.5 bg-slate-100 rounded-xl border border-slate-200 mb-4">
              <div>
                <p className="text-xs font-bold text-slate-800">تفعيل قسم التوقيعات والاعتمادات</p>
                <p className="text-[11px] text-slate-500 font-medium">إظهار أو إخفاء مربع التوقيعات الرسمية في أسفل التقرير والـ PDF</p>
              </div>
              <button
                type="button"
                onClick={() => setIncludeSignatures(!includeSignatures)}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  includeSignatures ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                    includeSignatures ? '-translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {includeSignatures ? (
              <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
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
            ) : (
              <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl border border-slate-200 font-bold text-xs">
                🚫 قسم التوقيعات والاعتماد ملغى ومخفي حالياً من التقرير والتصدير.
              </div>
            )}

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
      <div className="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-md">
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
                title="نسخ رابط التقرير "
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5 text-blue-600" />}
                {copiedLink ? 'تم نسخ الرابط !' : 'نسخ رابط التقرير 🔗'}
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

        {/* Live Matrix Sheet Preview */}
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

          <div className="p-6">
            {filteredSections.length > 0 ? (
              <div className="space-y-8">
                {filteredSections.map((sec) => (
                  <div key={sec.categoryId} className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                    
                    {/* Category Section Banner Header */}
                    <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white px-5 py-3 flex flex-wrap justify-between items-center gap-2 border-b border-slate-700">
                      <div className="flex items-center gap-2.5 font-black text-sm">
                        <Layers className="w-4 h-4 text-blue-400" />
                        <span className="text-xs bg-blue-900/60 text-blue-300 border border-blue-700/60 px-2 py-0.5 rounded-full font-bold">
                          {sec.sectionIndex}
                        </span>
                        <span>{sec.categoryName}</span>
                      </div>
                      {/* <div className="text-xs font-bold text-slate-300 bg-slate-800 px-3 py-1 rounded-lg border border-slate-700">
                        إجمالي أصناف القسم: <span className="text-white font-extrabold text-sm">{sec.totalQuantity}</span>
                      </div> */}
                    </div>

                    {/* Matrix Table */}
                    <table className="w-full text-xs text-right border-collapse">
                      <thead>
                        <tr className="bg-slate-900 text-white font-bold text-[11px] border-b border-slate-800">
                          <th className="py-3 px-3 text-center border-l border-slate-800 w-12">م</th>
                          <th className="py-3 px-4 text-right border-l border-slate-800">اسم الصنف / المعدة</th>
                          <th className="py-3 px-3 text-center border-l border-slate-800 bg-blue-950/80 text-blue-200 font-extrabold w-36">
                            الإجمالي بكل المواقع
                          </th>
                          {matrixData.projects.map((proj) => (
                            <th key={proj.id} className="py-3 px-3 text-center border-l border-slate-800 min-w-[110px]">
                              {proj.name}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {sec.items.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 transition-colors">
                            <td className="py-2.5 px-3 text-center border-l border-slate-200 font-medium text-slate-500 bg-slate-50/50">
                              {item.itemIndex}
                            </td>
                            <td className="py-2.5 px-4 border-l border-slate-200 font-bold text-slate-800">
                              {item.itemName}
                            </td>
                            <td className="py-2.5 px-3 text-center border-l border-slate-200 font-black text-blue-700 bg-blue-50/60 text-xs">
                              {item.totalQuantity}
                            </td>
                            {matrixData.projects.map((proj) => {
                              const qty = item.quantitiesByProject[proj.id];
                              const hasQty = qty && qty > 0;
                              return (
                                <td 
                                  key={proj.id} 
                                  className={`py-2.5 px-3 text-center border-l border-slate-200 font-bold text-xs ${
                                    hasQty ? 'text-slate-900 bg-white' : 'text-slate-300 bg-slate-50/30'
                                  }`}
                                >
                                  {hasQty ? qty : '-'}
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
                {includeSignatures && (
                  <div className="mt-8 pt-4 border-t border-slate-300">
                    <div className="bg-slate-900 text-white font-black text-xs text-center py-2.5 rounded-xl shadow-xs mb-4">
                      قسم التوقيعات والاعتماد الرسمي
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {signatories.map((sig, idx) => (
                        <div key={idx} className="bg-white border-2 border-slate-300 rounded-xl p-4 text-xs space-y-2.5 text-slate-900 shadow-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-black text-blue-900 bg-blue-100 px-2.5 py-0.5 rounded-md border border-blue-200">
                              الموقع {idx + 1}
                            </span>
                          </div>
                          <div className="text-slate-800 font-bold">
                            <span className="text-slate-500 font-semibold">الاسم: </span>
                            {sig.name || '...................................'}
                          </div>
                          <div className="text-slate-800 font-bold">
                            <span className="text-slate-500 font-semibold">الوظيفة: </span>
                            {sig.title || '...................................'}
                          </div>
                          <div className="text-slate-800 font-bold">
                            <span className="text-slate-500 font-semibold">التوقيع: </span>
                            ...................................
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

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
