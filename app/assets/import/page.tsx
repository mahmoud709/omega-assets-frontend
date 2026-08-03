'use client';

import { useProtectedRoute } from '@/app/hooks/useProtected';
import { useBulkCreateAssets, useProjects, useCategories, useCreateCategory, useEmployees } from '@/app/hooks/useApi';
import { Card, CardHeader, CardTitle, CardBody, Button } from '@/app/components';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Upload, CheckCircle2, AlertTriangle, Trash2, FileSpreadsheet } from 'lucide-react';
import * as mammoth from 'mammoth';
import * as XLSX from 'xlsx';

export default function ImportDocxPage() {
  const { user, isLoading: authLoading } = useProtectedRoute();
  const router = useRouter();
  
  const { data: projectsData } = useProjects(1, 100);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  
  const { data: categoriesData } = useCategories(selectedProjectId);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const createCategory = useCreateCategory();

  const { data: employeesData } = useEmployees(selectedProjectId);
  const employees = employeesData?.data || [];

  const [parsedAssets, setParsedAssets] = useState<any[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState('');
  
  const [selectedRowIndices, setSelectedRowIndices] = useState<number[]>([]);
  const [batchCategoryId, setBatchCategoryId] = useState('');
  const [batchCustodianName, setBatchCustodianName] = useState('');

  const bulkCreateAssets = useBulkCreateAssets();

  const applyBatchCategory = () => {
    if (!batchCategoryId || selectedRowIndices.length === 0) return;
    setParsedAssets(prev => prev.map((asset, idx) => {
      if (selectedRowIndices.includes(idx)) {
        return { ...asset, categoryId: batchCategoryId };
      }
      return asset;
    }));
    setSelectedRowIndices([]);
  };

  const applyBatchCustodian = () => {
    if (selectedRowIndices.length === 0) return;
    setParsedAssets(prev => prev.map((asset, idx) => {
      if (selectedRowIndices.includes(idx)) {
        return { ...asset, custodianName: batchCustodianName };
      }
      return asset;
    }));
    setSelectedRowIndices([]);
  };



  useEffect(() => {
    if (projectsData?.data && projectsData.data.length === 1 && user?.siteId) {
      setSelectedProjectId(projectsData.data[0]._id);
    }
  }, [projectsData, user]);

  const convertArabicNumerals = (str: string) => {
    if (typeof str !== 'string') str = String(str || '');
    const arabicNumbers = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return str.replace(/[٠-٩]/g, (w) => arabicNumbers.indexOf(w).toString());
  };

  const generateSN = () => `SN-${Math.floor(1000000 + Math.random() * 9000000)}`;

  const handleAddCategory = async () => {
    if (!newCategoryName.trim() || !selectedProjectId) return;
    try {
      const result = await createCategory.mutateAsync({ name: newCategoryName, projectId: selectedProjectId });
      setNewCategoryName('');
      setIsAddingCategory(false);
      if (result?.category?._id) {
        setSelectedCategoryId(result.category._id);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'فشل في إنشاء الفئة');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    const isExcel = ['.xlsx', '.xls', '.csv'].includes(ext);
    const isDocx = ext === '.docx';

    if (!isExcel && !isDocx) {
      setError('يرجى اختيار ملف بصيغة Excel (.xlsx, .xls) أو Word (.docx)');
      return;
    }

    setIsParsing(true);
    setError('');

    try {
      if (isExcel) {
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rawRows: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

        if (!rawRows || rawRows.length === 0) {
          throw new Error('الملف فارغ أو لا يحتوي على صفوف بيانات');
        }

        let headerRowIndex = -1;
        let mIdx = -1;
        let nameIdx = -1;
        let qtyIdx = -1;
        let vendorIdx = -1;
        let notesIdx = -1;
        let custodianIdx = -1;

        // Inspect first 15 rows for column headers
        for (let r = 0; r < Math.min(rawRows.length, 15); r++) {
          const row = rawRows[r];
          if (!Array.isArray(row)) continue;
          row.forEach((cell, cIdx) => {
            const text = String(cell || '').trim();
            if (text === 'م' || text.includes('مسلسل')) { mIdx = cIdx; headerRowIndex = r; }
            if (text.includes('البيان') || text.includes('الصنف') || text.includes('الاسم') || text.includes('الإسم') || text.includes('اسم')) { nameIdx = cIdx; headerRowIndex = r; }
            if (text.includes('العدد') || text.includes('الكمية') || text.includes('الرصيد') || text.includes('عدد')) { qtyIdx = cIdx; headerRowIndex = r; }
            if (text.includes('وارد من') || text.includes('المورد') || text.includes('الجهة') || text.includes('المصدر')) { vendorIdx = cIdx; headerRowIndex = r; }
            if (text.includes('ملاحظات') || text.includes('الملاحظات') || text.includes('ملاحظة')) { notesIdx = cIdx; headerRowIndex = r; }
            if (text.includes('مسؤول') || text.includes('العهدة') || text.includes('المسؤول')) { custodianIdx = cIdx; headerRowIndex = r; }
          });
          if (nameIdx !== -1) break;
        }

        const extractedItems: any[] = [];
        const startRow = headerRowIndex !== -1 ? headerRowIndex + 1 : 0;

        for (let i = startRow; i < rawRows.length; i++) {
          const row = rawRows[i];
          if (!Array.isArray(row) || row.length === 0) continue;

          let itemName = '';
          if (nameIdx !== -1 && row[nameIdx] !== undefined) {
            itemName = String(row[nameIdx]).trim();
          } else {
            // fallback: check cells for text
            const textCell = row.find(c => typeof c === 'string' && c.trim().length > 1 && !['م', 'مسلسل', 'البيان', 'العدد', 'ملاحظات', 'م . اميجا'].includes(c.trim()));
            if (textCell) itemName = String(textCell).trim();
          }

          if (!itemName || ['الصنف', 'الاسم', 'الإسم', 'البيان', 'الإجمالي', 'الاجمالي', 'المجموع', 'م'].includes(itemName) || itemName.includes('الإجمالي')) continue;

          let quantityStr = qtyIdx !== -1 && row[qtyIdx] !== undefined ? String(row[qtyIdx]).trim() : '1';
          quantityStr = convertArabicNumerals(quantityStr);
          let quantity = parseFloat(quantityStr);
          if (isNaN(quantity) || quantity <= 0) quantity = 1;

          const vendor = vendorIdx !== -1 && row[vendorIdx] !== undefined ? String(row[vendorIdx]).trim() : '';
          const notesVal = notesIdx !== -1 && row[notesIdx] !== undefined ? String(row[notesIdx]).trim() : '';
          const originalM = mIdx !== -1 && row[mIdx] !== undefined ? String(row[mIdx]).trim() : String(extractedItems.length + 1);

          let combinedNotes = notesVal;
          if (vendor && vendor !== 'م . اميجا' && !notesVal.includes(vendor)) {
            combinedNotes = combinedNotes ? `${combinedNotes} | وارد من: ${vendor}` : `وارد من: ${vendor}`;
          }

          let condition = 'good';
          if (notesVal?.includes('متهالك') || notesVal?.includes('تالف') || notesVal?.includes('عطلانة')) {
            condition = 'needs_repair';
          }

          const custodianVal = custodianIdx !== -1 && row[custodianIdx] !== undefined ? String(row[custodianIdx]).trim() : '';

          extractedItems.push({
            index: convertArabicNumerals(originalM),
            name: itemName,
            unit: 'عدد',
            quantity: quantity,
            notes: combinedNotes,
            vendor: vendor,
            condition: condition,
            serialNumber: generateSN(),
            categoryId: '',
            custodianName: custodianVal,
          });
        }

        if (extractedItems.length === 0) {
          setError('لم يتم استخراج أي بيانات. يرجى التأكد من أن ملف الإكسيل يحتوي على عمود (البيان/الصنف) و (العدد).');
        } else {
          setParsedAssets(extractedItems);
        }
      } else if (isDocx) {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        const html = result.value;

        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        
        const rows = doc.querySelectorAll('tr');
        if (rows.length === 0) {
          throw new Error('لم يتم العثور على جداول في الملف');
        }

        const extractedItems: any[] = [];

        let mIdx = -1;
        let nameIdx = -1;
        let qtyIdx = -1;
        let notesIdx = -1;

        if (rows.length > 0) {
          const headerCells = rows[0].querySelectorAll('th, td');
          headerCells.forEach((cell, idx) => {
            const text = cell.textContent?.trim() || '';
            if (text === 'م' || text.includes('مسلسل')) mIdx = idx;
            if (text.includes('الصنف') || text.includes('الاسم') || text.includes('البيان')) nameIdx = idx;
            if (text.includes('الرصيد') || text.includes('الكمية') || text.includes('العدد')) qtyIdx = idx;
            if (text.includes('الملاحظات') || text.includes('ملاحظة')) notesIdx = idx;
          });
        }

        rows.forEach((row, index) => {
          if (index === 0) return;

          const cells = row.querySelectorAll('td, th');
          
          const actualMIdx = mIdx !== -1 ? mIdx : (cells.length > 4 ? cells.length - 1 : 4);
          const actualNameIdx = nameIdx !== -1 ? nameIdx : (cells.length > 3 ? cells.length - 2 : 1);
          const actualQtyIdx = qtyIdx !== -1 ? qtyIdx : (cells.length > 3 ? cells.length - 4 : 3);
          const actualNotesIdx = notesIdx !== -1 ? notesIdx : 0;

          if (cells.length >= 2) {
            const itemName = cells[actualNameIdx]?.textContent?.trim() || '';
            let quantityStr = cells[actualQtyIdx]?.textContent?.trim() || '1';
            const notes = actualNotesIdx >= 0 && actualNotesIdx < cells.length ? cells[actualNotesIdx]?.textContent?.trim() : '';
            const originalM = cells[actualMIdx]?.textContent?.trim() || String(index);

            if (!itemName || 
                ['الصنف', 'الاسم', 'الإسم', 'البيان', 'الإجمالي', 'الاجمالي'].includes(itemName) ||
                itemName.includes('الإجمالي')) return;

            quantityStr = convertArabicNumerals(quantityStr);
            let quantity = parseFloat(quantityStr);
            if (isNaN(quantity) || quantity <= 0) quantity = 1;

            let condition = 'good';
            if (notes?.includes('متهالك') || notes?.includes('تالف') || notes?.includes('عطلانة')) {
              condition = 'needs_repair';
            }

            extractedItems.push({
              index: convertArabicNumerals(originalM),
              name: itemName,
              unit: cells.length > 2 ? cells[actualNameIdx - 1]?.textContent?.trim() || 'عدد' : 'عدد',
              quantity: quantity,
              notes: notes,
              condition: condition,
              serialNumber: generateSN(),
              categoryId: '',
              custodianName: '',
            });
          }
        });

        if (extractedItems.length === 0) {
          setError('لم يتم استخراج أي بيانات. تأكد من أن الجدول يحتوي على (الصنف) و (الرصيد)');
        } else {
          setParsedAssets(extractedItems);
        }
      }
    } catch (err: any) {
      console.error(err);
      setError('حدث خطأ أثناء قراءة الملف: ' + err.message);
    } finally {
      setIsParsing(false);
    }
  };

  const removeRow = (indexToRemove: number) => {
    setParsedAssets(prev => prev.filter((_, i) => i !== indexToRemove));
    setSelectedRowIndices(prev => prev.filter(i => i !== indexToRemove).map(i => (i > indexToRemove ? i - 1 : i)));
  };


  const updateAsset = (index: number, field: string, value: any) => {
    const updated = [...parsedAssets];
    if (field === 'quantity') {
      const parsedVal = parseFloat(value);
      updated[index][field] = isNaN(parsedVal) ? '' : parsedVal;
    } else {
      updated[index][field] = value;
    }
    setParsedAssets(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedProjectId) {
      setError('يرجى اختيار المشروع أولاً');
      return;
    }

    if (parsedAssets.length === 0) {
      setError('لا توجد أصول للاستيراد');
      return;
    }

    const missingCategory = parsedAssets.some(asset => !asset.categoryId && !selectedCategoryId);
    if (missingCategory) {
      setError('يرجى اختيار فئة افتراضية أو تحديد فئة مخصصة لكل أصل في الجدول');
      return;
    }

    const payload = parsedAssets.map(assetGroup => ({
      name: assetGroup.name,
      quantity: typeof assetGroup.quantity === 'number' ? assetGroup.quantity : (parseFloat(assetGroup.quantity) || 1),
      condition: assetGroup.condition,
      serialNumber: assetGroup.serialNumber,
      custodianName: assetGroup.custodianName,
      categoryId: assetGroup.categoryId || selectedCategoryId,
      vendor: assetGroup.vendor || undefined,
      notes: assetGroup.notes || '',
      specifications: {
        'ملاحظات': assetGroup.notes || '',
        'الوحدة': assetGroup.unit || 'عدد'
      },
      projectId: selectedProjectId,
    }));

    try {
      await bulkCreateAssets.mutateAsync(payload);
      router.push('/assets');
    } catch (err: any) {
      setError(err.response?.data?.message || 'فشل في استيراد الأصول');
    }
  };

  if (authLoading) return <div className="p-8 text-center text-slate-500 font-medium">جاري التحميل...</div>;

  const projects = projectsData?.data || [];
  const categories = categoriesData?.data || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-gray-50 to-blue-50/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 text-right" dir="rtl">
        <Link href="/assets" className="inline-flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors mb-8 group font-medium">
          <ArrowLeft className="w-5 h-5 transition-transform group-hover:-translate-x-1" />
          العودة إلى الأصول
        </Link>

        <Card className="border-0 shadow-[0_8px_30px_rgb(0,0,0,0.04)] backdrop-blur-sm bg-white/90 overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500"></div>
          
          <CardHeader className="pt-8 pb-4">
            <CardTitle className="text-2xl font-bold text-slate-900 flex items-center gap-3">
              <FileSpreadsheet className="w-7 h-7 text-green-600" />
              استيراد أصول من ملف Excel (.xlsx) أو Word (.docx)
            </CardTitle>
          </CardHeader>
          
          <CardBody className="px-8 pb-8">
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-700 rounded-xl flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-8">
              
              {/* File Upload Section */}
              <div className="relative border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-10 text-center hover:bg-blue-50/30 transition-colors group">
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.docx"
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="pointer-events-none flex flex-col items-center gap-4">
                  <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Upload className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 mb-1">
                      {isParsing ? 'جاري قراءة الملف...' : 'اضغط أو اسحب ملف Excel (.xlsx / .xls) أو DOCX هنا لرفع البيانات'}
                    </h3>
                    <p className="text-slate-500 text-sm">
                      يدعم شيت الإكسيل بالأعمدة (م، البيان، العدد، وارد من، ملاحظات) أو ملف وورد DOCX
                    </p>
                  </div>
                </div>
              </div>


              {/* Project & Default Category Selectors */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-700">المشروع المستورد له <span className="text-red-500">*</span></label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => {
                      setSelectedProjectId(e.target.value);
                      setSelectedCategoryId('');
                    }}
                    required
                    className="w-full px-4 py-3 bg-white border border-slate-300 text-slate-900 font-bold rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    disabled={projects.length === 1 && !!user?.siteId}
                  >
                    <option value="">اختر مشروعاً</option>
                    {projects.map((p: any) => (
                      <option key={p._id} value={p._id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-semibold text-slate-700">الفئة الافتراضية للملف (اختياري)</label>
                    <button
                      type="button"
                      onClick={() => setIsAddingCategory(!isAddingCategory)}
                      disabled={!selectedProjectId}
                      className="text-sm font-semibold text-blue-600 hover:text-blue-700 disabled:opacity-50"
                    >
                      {isAddingCategory ? 'إلغاء' : '+ إضافة فئة جديدة'}
                    </button>
                  </div>
                  
                  {isAddingCategory ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="اسم الفئة الجديدة (مثال: أجهزة تكييف)"
                        className="flex-1 px-4 py-3 bg-white border border-slate-300 text-slate-900 font-bold rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                      />
                      <Button
                        type="button"
                        onClick={handleAddCategory}
                        disabled={createCategory.isPending || !newCategoryName.trim()}
                        variant="primary"
                        className="px-6 py-3 whitespace-nowrap"
                      >
                        {createCategory.isPending ? 'جاري الإضافة...' : 'حفظ الفئة'}
                      </Button>
                    </div>
                  ) : (
                    <select
                      value={selectedCategoryId}
                      onChange={(e) => setSelectedCategoryId(e.target.value)}
                      disabled={!selectedProjectId}
                      className="w-full px-4 py-3 bg-white border border-slate-300 text-slate-900 font-bold rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all disabled:opacity-50"
                    >
                      <option value="">اختر فئة رئيسية للملف (أو حددها لكل عنصر بالجدول أدناه)</option>
                      {Array.from(new Map(categories.map((c: any) => [c.name, c])).values()).map((c: any) => (
                        <option key={c._id} value={c._id}>{c.path}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Parsed Assets Preview */}
              {parsedAssets.length > 0 && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h3 className="text-xl font-bold text-slate-800">معاينة الأصول المستخرجة</h3>
                    <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm font-bold">
                      سيتم إنشاء {parsedAssets.length} أصل
                    </span>
                  </div>

                  {/* Batch Operations Bar */}
                  <div className="bg-gradient-to-r from-blue-50 via-slate-50 to-indigo-50 border border-blue-200/80 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 shadow-sm">
                    <div className="flex items-center gap-3">
                      <input 
                        type="checkbox"
                        id="selectAllRows"
                        className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        checked={parsedAssets.length > 0 && selectedRowIndices.length === parsedAssets.length}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedRowIndices(parsedAssets.map((_, i) => i));
                          } else {
                            setSelectedRowIndices([]);
                          }
                        }}
                      />
                      <label htmlFor="selectAllRows" className="text-sm font-bold text-slate-800 cursor-pointer select-none">
                        تحديد الكل ({selectedRowIndices.length} / {parsedAssets.length} محدد)
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-700 whitespace-nowrap">تعيين فئة لمجموعة:</span>
                        <select
                          value={batchCategoryId}
                          onChange={(e) => setBatchCategoryId(e.target.value)}
                          className="px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500 shadow-sm"
                        >
                          <option value="">اختر فئة للمجموعة المحدد...</option>
                          {Array.from(new Map(categories.map((c: any) => [c.name, c])).values()).map((c: any) => (
                            <option key={c._id} value={c._id}>{c.path}</option>
                          ))}
                        </select>
                        <Button
                          type="button"
                          variant="primary"
                          disabled={selectedRowIndices.length === 0 || !batchCategoryId}
                          onClick={applyBatchCategory}
                          className="px-4 py-2 text-sm font-bold whitespace-nowrap shadow-sm disabled:opacity-50"
                        >
                          تطبيق الفئة على ({selectedRowIndices.length})
                        </Button>
                      </div>

                      <div className="h-6 w-px bg-slate-300 hidden md:block"></div>

                      <div className="flex items-center gap-2">
                        <select
                          value={batchCustodianName}
                          onChange={(e) => setBatchCustodianName(e.target.value)}
                          className="px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500 shadow-sm"
                        >
                          <option value="">مسؤول عهدة للمجموعة...</option>
                          {employees.map((emp: any) => (
                            <option key={emp._id} value={emp.name}>
                              {emp.name} {emp.isOffice ? '(مكتب/مخزن)' : ''}
                            </option>
                          ))}
                        </select>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={selectedRowIndices.length === 0}
                          onClick={applyBatchCustodian}
                          className="px-4 py-2 text-sm font-bold whitespace-nowrap border-slate-300 disabled:opacity-50"
                        >
                          تطبيق العهدة
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
                    <table className="w-full border-collapse bg-white text-right">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-100 text-sm">
                          <th className="p-4 w-10 text-center">
                            <input 
                              type="checkbox" 
                              className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                              checked={parsedAssets.length > 0 && selectedRowIndices.length === parsedAssets.length}
                              onChange={(e) => {
                                if (e.target.checked) setSelectedRowIndices(parsedAssets.map((_, i) => i));
                                else setSelectedRowIndices([]);
                              }}
                            />
                          </th>
                          <th className="p-4 w-12 text-center">م</th>
                          <th className="p-4">الصنف</th>
                          <th className="p-4">الفئة</th>
                          <th className="p-4 w-24">الرصيد</th>
                          <th className="p-4 w-44">الرقم التسلسلي</th>
                          <th className="p-4">المسؤول عن العهده</th>
                          <th className="p-4 w-28 text-center">الحالة</th>
                          <th className="p-4">الملاحظات</th>
                          <th className="p-4 w-12 text-center">حذف</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                        {parsedAssets.slice(0, 100).map((asset, i) => {
                          const isSelected = selectedRowIndices.includes(i);
                          return (
                            <tr key={i} className={`transition-colors ${isSelected ? 'bg-blue-50/70 hover:bg-blue-50' : 'hover:bg-slate-50/50'}`}>
                              <td className="p-4 text-center">
                                <input 
                                  type="checkbox" 
                                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                  checked={isSelected}
                                  onChange={(e) => {
                                    if (e.target.checked) setSelectedRowIndices(prev => [...prev, i]);
                                    else setSelectedRowIndices(prev => prev.filter(idx => idx !== i));
                                  }}
                                />
                              </td>
                              <td className="p-4 text-center font-mono text-slate-400">{asset.index}</td>

                            <td className="p-4">
                              <input
                                type="text"
                                value={asset.name}
                                onChange={(e) => updateAsset(i, 'name', e.target.value)}
                                className={`w-full px-2 py-1 text-sm border rounded focus:ring-2 focus:ring-blue-500 font-bold ${
                                  parsedAssets.filter(a => a.name && asset.name && a.name.trim().toLowerCase() === asset.name.trim().toLowerCase()).length > 1
                                    ? 'border-amber-400 bg-amber-50/50'
                                    : 'border-slate-200'
                                }`}
                              />
                              {parsedAssets.filter(a => a.name && asset.name && a.name.trim().toLowerCase() === asset.name.trim().toLowerCase()).length > 1 && (
                                <span className="text-[10px] text-amber-700 font-bold block mt-1">⚠️ مكرر الشيت</span>
                              )}
                            </td>

                            <td className="p-4">
                              <select
                                value={asset.categoryId || ''}
                                onChange={(e) => updateAsset(i, 'categoryId', e.target.value)}
                                className="w-full px-2 py-1 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-blue-500"
                              >
                                <option value="">الفئة الافتراضية للملف</option>
                                {Array.from(new Map(categories.map((c: any) => [c.name, c])).values()).map((c: any) => (
                                  <option key={c._id} value={c._id}>{c.path}</option>
                                ))}
                              </select>
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  step="any"
                                  min="0.001"
                                  value={asset.quantity}
                                  onChange={(e) => updateAsset(i, 'quantity', e.target.value)}
                                  className="w-16 px-1.5 py-1 text-sm border border-slate-200 rounded text-center focus:ring-2 focus:ring-blue-500 font-bold"
                                />
                                <span className="text-xs text-slate-400">{asset.unit || 'عدد'}</span>
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={asset.serialNumber || ''}
                                  onChange={(e) => updateAsset(i, 'serialNumber', e.target.value)}
                                  placeholder="بدون"
                                  className="w-full px-2 py-1 text-sm border border-slate-200 rounded font-mono focus:ring-2 focus:ring-blue-500"
                                />
                                <button
                                  type="button"
                                  onClick={() => updateAsset(i, 'serialNumber', generateSN())}
                                  className="p-1 text-slate-400 hover:text-blue-500 transition-colors"
                                  title="توليد رقم تسلسلي عشوائي"
                                >
                                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89M9 11l3 3L22 4" />
                                  </svg>
                                </button>
                              </div>
                            </td>
                            <td className="p-4">
                              <select
                                value={asset.custodianName || ''}
                                onChange={(e) => updateAsset(i, 'custodianName', e.target.value)}
                                className="w-full px-2 py-1 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-blue-500"
                              >
                                <option value="">بدون مسؤول عهدة (في المخزن)</option>
                                {employees.map((emp: any) => (
                                  <option key={emp._id} value={emp.name}>
                                    {emp.name} {emp.isOffice ? '(مكتب/مخزن/جهة)' : ''}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="p-4 text-center">
                              <select
                                value={asset.condition}
                                onChange={(e) => updateAsset(i, 'condition', e.target.value)}
                                className="px-2 py-1 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 bg-white"
                              >
                                <option value="excellent">ممتاز</option>
                                <option value="good">جيد</option>
                                <option value="needs_repair">بحاجة لصيانة</option>
                                <option value="bad">تالف / رديء</option>
                              </select>
                            </td>
                            <td className="p-4">
                              <input
                                type="text"
                                value={asset.notes || ''}
                                onChange={(e) => updateAsset(i, 'notes', e.target.value)}
                                className="w-full px-2 py-1 text-sm border border-slate-200 rounded focus:ring-2 focus:ring-blue-500"
                                placeholder="ملاحظات..."
                              />
                            </td>
                            <td className="p-4 text-center">
                              <button
                                type="button"
                                onClick={() => removeRow(i)}
                                className="text-slate-400 hover:text-red-500 transition-colors p-1"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>

                    </table>
                    {parsedAssets.length > 100 && (
                      <div className="p-3 text-center text-sm text-slate-500 bg-slate-50 border-t border-slate-200">
                        عرض أول 100 أصل فقط من إجمالي {parsedAssets.length}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-4 pt-6 border-t border-slate-100">
                <Button 
                  variant="success" 
                  type="submit" 
                  disabled={bulkCreateAssets.isPending || parsedAssets.length === 0 || !selectedProjectId}
                  className="px-8 py-3 font-bold shadow-md shadow-green-500/20 hover:shadow-lg hover:shadow-green-500/30 transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {bulkCreateAssets.isPending ? 'جاري الاستيراد...' : <><CheckCircle2 className="w-5 h-5" /> بدء الاستيراد</>}
                </Button>
                <Button 
                  type="button"
                  variant="secondary" 
                  onClick={() => setParsedAssets([])}
                  className="px-8 py-3 font-semibold"
                >
                  مسح البيانات
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
