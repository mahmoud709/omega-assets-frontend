'use client';

import { useProtectedRoute } from '@/app/hooks/useProtected';
import { 
  useBulkCreateAssets, 
  useProjects, 
  useCategories, 
  useCreateCategory, 
  useEmployees,
  useReconcilePreview,
  useReconcileApply
} from '@/app/hooks/useApi';
import { Card, CardHeader, CardTitle, CardBody, Button } from '@/app/components';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Upload, 
  CheckCircle2, 
  AlertTriangle, 
  Trash2, 
  FileSpreadsheet, 
  GitCompare, 
  PlusCircle, 
  Edit3, 
  RefreshCw,
  Sparkles
} from 'lucide-react';
import * as mammoth from 'mammoth';
import * as XLSX from 'xlsx';

// All measurement units used across Omega projects (Arabic)
const UNIT_OPTIONS = [
  'عدد', 'بستله', 'كرتونه', 'لفه', 'جركن', 'شيكاره', 'عبوه', 'مجموعه',
  'لوح', 'علبه', 'جالون', 'زجاجه', 'سيخ', 'بكره', 'كيس', 'طن',
  'متر', 'كغ', 'لتر', 'متر مربع', 'طقم', 'دسته', 'ملف', 'قطعه',
];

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
  const [isCategorizing, setIsCategorizing] = useState(false);
  const [error, setError] = useState('');
  
  const [selectedRowIndices, setSelectedRowIndices] = useState<number[]>([]);
  const [batchCategoryId, setBatchCategoryId] = useState('');
  const [batchCustodianName, setBatchCustodianName] = useState('');

  const bulkCreateAssets = useBulkCreateAssets();
  const reconcilePreview = useReconcilePreview();
  const reconcileApply = useReconcileApply();

  // Smart Reconciliation states
  const [reconcileResult, setReconcileResult] = useState<any>(null);
  const [isReconciling, setIsReconciling] = useState(false);
  const [reconcileFilter, setReconcileFilter] = useState<'all' | 'modified' | 'new' | 'unchanged' | 'missing'>('all');
  const [selectedMissingAssetIds, setSelectedMissingAssetIds] = useState<string[]>([]);
  const [applySuccessMsg, setApplySuccessMsg] = useState<any>(null);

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

  const loadPdfJs = async () => {
    if (typeof window !== 'undefined' && (window as any).pdfjsLib) {
      return (window as any).pdfjsLib;
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.onload = () => {
        const pdfjs = (window as any)['pdfjs-dist/build/pdf'] || (window as any).pdfjsLib;
        if (pdfjs) {
          pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          resolve(pdfjs);
        } else {
          reject(new Error('فشل تحميل مكتبة قراءة PDF'));
        }
      };
      script.onerror = () => reject(new Error('تعذر اتصال الإنترنت لتحميل مكتبة PDF'));
      document.head.appendChild(script);
    });
  };

  const handlePdfImport = async (file: File) => {
    try {
      const pdfjs: any = await loadPdfJs();
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
      const pdfDoc = await loadingTask.promise;

      const extractedItems: any[] = [];
      let globalIndex = 1;

      for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
        const page = await pdfDoc.getPage(pageNum);
        const textContent = await page.getTextContent();
        const items = textContent.items || [];

        if (items.length === 0) continue;

        // Group text items into horizontal lines (by Y position, tolerance 4px)
        const linesMap = new Map<number, any[]>();
        items.forEach((item: any) => {
          const text = String(item.str || '').trim();
          if (!text) return;
          const x = item.transform ? item.transform[4] : 0;
          const y = item.transform ? item.transform[5] : 0;

          let foundY: number | null = null;
          for (const bucketY of linesMap.keys()) {
            if (Math.abs(bucketY - y) <= 4) {
              foundY = bucketY;
              break;
            }
          }
          if (foundY !== null) {
            linesMap.get(foundY)!.push({ str: text, x, y });
          } else {
            linesMap.set(y, [{ str: text, x, y }]);
          }
        });

        // Sort lines top-to-bottom (Y descending in PDF coordinate space)
        const sortedYKeys = Array.from(linesMap.keys()).sort((a, b) => b - a);

        for (const yKey of sortedYKeys) {
          const lineItems = linesMap.get(yKey)!;
          // Sort items left-to-right by X coordinate
          lineItems.sort((a, b) => a.x - b.x);

          const rowTokens = lineItems.map(it => it.str);
          const fullLineText = rowTokens.join(' ').trim();

          if (!fullLineText) continue;

          // Skip headers, footers, page titles
          if (
            fullLineText.includes('صفحة') ||
            fullLineText.includes('Page ') ||
            fullLineText.includes('شركة أوميجا') ||
            fullLineText.startsWith('تقرير') ||
            fullLineText.startsWith('سجل الأصول') ||
            fullLineText === 'البيان' ||
            fullLineText === 'الصنف'
          ) {
            continue;
          }

          // Skip table column headers row
          const isHeaderRow = ['البيان', 'الصنف', 'اسم الأصل', 'العدد', 'الكمية', 'الرصيد', 'الوحدة', 'الملاحظات', 'العهدة'].some(
            kw => fullLineText.includes(kw) && rowTokens.length >= 3
          );
          if (isHeaderRow) continue;

          let itemName = '';
          let quantity = 1;
          let unit = 'عدد';
          let notes = '';
          let indexStr = String(globalIndex);
          let custodianName = '';
          let vendor = '';
          let sysIdVal = '';
          let serialVal = '';

          // 1. Check if tokens contain unit
          const foundUnitToken = rowTokens.find(t => UNIT_OPTIONS.includes(t));
          if (foundUnitToken) {
            unit = foundUnitToken;
          }

          // 2. Identify numeric tokens vs text tokens
          const nonUnitTokens = rowTokens.filter(t => t !== foundUnitToken && !['م', 'مسلسل'].includes(t));
          
          const textTokens: string[] = [];
          const numTokens: string[] = [];

          nonUnitTokens.forEach(t => {
            const converted = convertArabicNumerals(t);
            if (/^\d+(\.\d+)?$/.test(converted)) {
              numTokens.push(t);
            } else {
              textTokens.push(t);
            }
          });

          if (textTokens.length > 0) {
            const custodianToken = textTokens.find(t => t.startsWith('عهدة:') || t.startsWith('المسؤول:'));
            if (custodianToken) {
              custodianName = custodianToken.replace(/^(عهدة:|المسؤول:)/, '').trim();
            }

            const vendorToken = textTokens.find(t => t.startsWith('وارد من:'));
            if (vendorToken) {
              vendor = vendorToken.replace(/^وارد من:/, '').trim();
            }

            const itemTextTokens = textTokens.filter(t => t !== custodianToken && t !== vendorToken);

            if (itemTextTokens.length > 0) {
              itemTextTokens.sort((a, b) => b.length - a.length);
              itemName = itemTextTokens[0];
              if (itemTextTokens.length > 1) {
                notes = itemTextTokens.slice(1).join(' ');
              }
            }
          }

          if (numTokens.length > 0) {
            const parsedQty = parseFloat(convertArabicNumerals(numTokens[0]));
            if (!isNaN(parsedQty) && parsedQty > 0) {
              quantity = parsedQty;
            }
            if (numTokens.length > 1) {
              indexStr = convertArabicNumerals(numTokens[numTokens.length - 1]);
            }
          }

          if (!itemName && fullLineText.length >= 2) {
            itemName = fullLineText;
          }

          if (!itemName || itemName.length < 2 || ['الإجمالي', 'المجموع'].some(kw => itemName.includes(kw))) {
            continue;
          }

          let condition = 'good';
          if (notes.includes('متهالك') || notes.includes('تالف') || notes.includes('عطلانة')) {
            condition = 'needs_repair';
          }

          extractedItems.push({
            index: convertArabicNumerals(indexStr),
            systemId: sysIdVal,
            name: itemName,
            unit: unit,
            quantity: quantity,
            notes: notes,
            vendor: vendor,
            condition: condition,
            serialNumber: serialVal,
            categoryId: '',
            custodianName: custodianName,
          });

          globalIndex++;
        }
      }

      if (extractedItems.length === 0) {
        setError('لم يتم استخراج أي بيانات من ملف PDF. تأكد أن الملف يحتوي على جداول أو نصوص قابلة للقراءة وليس صوراً فقط.');
      } else {
        setParsedAssets(extractedItems);
      }
    } catch (err: any) {
      console.error(err);
      setError('حدث خطأ أثناء قراءة ملف PDF: ' + (err.message || ''));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    const isExcel = ['.xlsx', '.xls', '.csv'].includes(ext);
    const isDocx = ext === '.docx';
    const isJson = ext === '.json';
    const isPdf = ext === '.pdf';

    if (!isExcel && !isDocx && !isJson && !isPdf) {
      setError('يرجى اختيار ملف بصيغة Excel (.xlsx, .xls)، Word (.docx)، PDF (.pdf)، أو JSON (.json)');
      return;
    }

    setIsParsing(true);
    setError('');
    setReconcileResult(null);

    try {
      // --- PDF file handling ---
      if (isPdf) {
        await handlePdfImport(file);
        setIsParsing(false);
        return;
      }
      // --- JSON file handling (e.g. shrouk_inventory_final.json) ---
      if (isJson) {
        const text = await file.text();
        const json = JSON.parse(text);
        if (!Array.isArray(json) || json.length === 0) {
          throw new Error('الملف فارغ أو ليس مصفوفة JSON صحيحة');
        }
        handleJsonImport(json);
        setIsParsing(false);
        return;
      }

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
        let systemIdIdx = -1;
        let serialIdx = -1;

        // Inspect first 15 rows for column headers
        for (let r = 0; r < Math.min(rawRows.length, 15); r++) {
          const row = rawRows[r];
          if (!Array.isArray(row)) continue;
          row.forEach((cell, cIdx) => {
            const text = String(cell || '').trim();
            const lowerText = text.toLowerCase();
            if (text === 'م' || text.includes('مسلسل')) { mIdx = cIdx; headerRowIndex = r; }
            if (text.includes('البيان') || text.includes('الصنف') || text.includes('الاسم') || text.includes('الإسم') || text.includes('اسم')) { nameIdx = cIdx; headerRowIndex = r; }
            if (text.includes('العدد') || text.includes('الكمية') || text.includes('الرصيد') || text.includes('عدد')) { qtyIdx = cIdx; headerRowIndex = r; }
            if (text.includes('وارد من') || text.includes('المورد') || text.includes('الجهة') || text.includes('المصدر')) { vendorIdx = cIdx; headerRowIndex = r; }
            if (text.includes('ملاحظات') || text.includes('الملاحظات') || text.includes('ملاحظة')) { notesIdx = cIdx; headerRowIndex = r; }
            if (text.includes('مسؤول') || text.includes('العهدة') || text.includes('المسؤول')) { custodianIdx = cIdx; headerRowIndex = r; }
            if (text.includes('معرف') || text.includes('كود') || lowerText.includes('system') || lowerText.includes('id')) { systemIdIdx = cIdx; headerRowIndex = r; }
            if (text.includes('تسلسلي') || text.includes('سيريال') || lowerText.includes('serial')) { serialIdx = cIdx; headerRowIndex = r; }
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
            const textCell = row.find(c => typeof c === 'string' && c.trim().length > 1 && !['م', 'مسلسل', 'البيان', 'العدد', 'ملاحظات', 'م . اميجا'].includes(c.trim()));
            if (textCell) itemName = String(textCell).trim();
          }

          if (!itemName || ['الصنف', 'الاسم', 'الإسم', 'البيان', 'الإجمالي', 'الاجمالي', 'المجموع', 'م'].includes(itemName) || itemName.includes('الإجمالي') || itemName.startsWith('قسم ')) continue;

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
          const sysIdVal = systemIdIdx !== -1 && row[systemIdIdx] !== undefined ? String(row[systemIdIdx]).trim() : '';
          const serialVal = serialIdx !== -1 && row[serialIdx] !== undefined ? String(row[serialIdx]).trim() : '';

          extractedItems.push({
            index: convertArabicNumerals(originalM),
            systemId: sysIdVal,
            name: itemName,
            unit: 'عدد',
            quantity: quantity,
            notes: combinedNotes,
            vendor: vendor,
            condition: condition,
            serialNumber: serialVal,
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
        const tables = doc.querySelectorAll('table');

        if (tables.length === 0) {
          throw new Error('لم يتم العثور على أي جداول في ملف Word.');
        }

        const extractedItems: any[] = [];
        tables.forEach((table) => {
          const rows = table.querySelectorAll('tr');
          let actualNameIdx = 1;
          let actualQtyIdx = 2;
          let notesIdx = 3;

          if (rows.length > 0) {
            const firstRowCells = rows[0].querySelectorAll('td, th');
            firstRowCells.forEach((cell, idx) => {
              const txt = cell.textContent?.trim() || '';
              if (txt.includes('البيان') || txt.includes('الصنف') || txt.includes('الاسم')) actualNameIdx = idx;
              if (txt.includes('العدد') || txt.includes('الرصيد') || txt.includes('الكمية')) actualQtyIdx = idx;
              if (txt.includes('ملاحظات')) notesIdx = idx;
            });
          }

          for (let i = 1; i < rows.length; i++) {
            const cells = rows[i].querySelectorAll('td, th');
            if (cells.length < 2) continue;

            const itemName = cells[actualNameIdx]?.textContent?.trim() || '';
            let quantityStr = cells[actualQtyIdx]?.textContent?.trim() || '1';
            const notes = notesIdx < cells.length ? cells[notesIdx]?.textContent?.trim() || '' : '';
            const originalM = cells[0]?.textContent?.trim() || String(extractedItems.length + 1);

            if (!itemName || ['الصنف', 'الاسم', 'الإسم', 'البيان', 'الإجمالي', 'الاجمالي'].includes(itemName) || itemName.includes('الإجمالي')) continue;

            quantityStr = convertArabicNumerals(quantityStr);
            let quantity = parseFloat(quantityStr);
            if (isNaN(quantity) || quantity <= 0) quantity = 1;

            let condition = 'good';
            if (notes?.includes('متهالك') || notes?.includes('تالف') || notes?.includes('عطلانة')) {
              condition = 'needs_repair';
            }

            extractedItems.push({
              index: convertArabicNumerals(originalM),
              systemId: '',
              name: itemName,
              unit: cells.length > 2 ? cells[actualNameIdx - 1]?.textContent?.trim() || 'عدد' : 'عدد',
              quantity: quantity,
              notes: notes,
              condition: condition,
              serialNumber: '',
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

  const cleanCorruptedAsset = (rawName: string, rawQty: number, rawUnit: string) => {
    let name = rawName.trim();
    let qty = rawQty;
    let unit = rawUnit;

    // Fix common OCR typo "افه" -> "لفة" at the beginning of names
    if (name.startsWith('افه ')) {
      name = name.replace(/^افه /, 'لفة ');
      unit = 'لفه';
    }

    // Handle completely collapsed lines like "1افه33", "100عدد33", "33عدد6"
    // Format: [Quantity][Unit][LineNumber]
    const collapsedRegex = /^(\d+)(افه|لفه|عدد|شيكاره|بستله|جالون|عبوه|زجاجه|كرتونه|جركن|طقم|سيخ|لوح)(\d+)$/;
    const match = name.match(collapsedRegex);
    
    if (match) {
      qty = Number(match[1]);
      unit = match[2] === 'افه' ? 'لفه' : match[2];
      name = 'صنف غير محدد (يحتاج مراجعة)';
    }

    return { name, quantity: qty, unit };
  };

  // Handle JSON import (shrouk_inventory_final.json format)
  const handleJsonImport = (jsonData: any[]) => {
    const items = jsonData.map((item: any, idx: number) => {
      const cleaned = cleanCorruptedAsset(
        item.name || '', 
        Number(item.quantity ?? 1), 
        item.specifications?.unit || 'عدد'
      );

      return {
        index: String(idx + 1),
        systemId: item.systemId || '',
        name: cleaned.name,
        unit: cleaned.unit,
        quantity: cleaned.quantity,
        notes: item.notes || '',
        vendor: '',
        condition: item.condition || 'good',
        serialNumber: item.serialNumber || '',
        categoryId: '',
        suggestedCategoryName: item.specifications?.categoryName || '',
        custodianName: item.custodianName || '',
      };
    });
    setParsedAssets(items);
  };

  const handleSmartCategorize = async () => {
    if (!selectedProjectId) {
      setError('يرجى اختيار المشروع أولاً لتطبيق التصنيف الذكي');
      return;
    }
    
    setIsCategorizing(true);
    setError('');
    
    try {
      const SMART_RULES = [
        { name: 'دهانات ومعجون', keywords: ['فينو', 'ماستك', 'معجون', 'دهان', 'لاكيه', 'اسبراري', 'برايمر', 'غراء', 'تنر', 'الوان', 'فلتس'] },
        { name: 'سيراميك وأحجار', keywords: ['سيراميك', 'بلاط', 'حجر', 'مايكا'] },
        { name: 'عزل وكيماويات', keywords: ['عزل', 'ممبرين', 'سيكا', 'كيما بوكسي', 'جروت', 'جراوت', 'مصلب'] },
        { name: 'حديد وتسليح', keywords: ['حديد', 'سيخ', 'واير', 'ميش', 'كانات', 'غطاء كانات', 'سقاله', 'كلبس'] },
        { name: 'نجارة وأخشاب', keywords: ['خشب', 'مشربيه', 'باب', 'حلق', 'شباك', 'كالون', 'طبله'] },
        { name: 'أثاث وأجهزة', keywords: ['مكتب', 'وحده', 'كرسي', 'ترابيزه', 'سرير', 'تلاجه', 'غساله', 'شعله', 'انبوبه'] },
        { name: 'سباكة وصحي', keywords: ['مشترك', 'كوع', 'طبة', 'حوض', 'قاعدة', 'بانيو'] },
        { name: 'كهرباء وحريق', keywords: ['سلك', 'فلكسبل', 'كشاف', 'انذار', 'رشاش', 'حساس'] },
        { name: 'جبس بورد', keywords: ['جبس', 'ميتال', 'بلاطات', 'باب كشف'] },
        { name: 'عدد وأدوات', keywords: ['صاروخ', 'تاره', 'بنطه', 'خواشه', 'شحم', 'زيت', 'بكره'] },
        { name: 'أمن صناعي', keywords: ['حزام', 'خوذه', 'طفايه'] },
        { name: 'مسامير ومثبتات', keywords: ['مسمار', 'فيشر', 'اكمن', 'عصفوره', 'تيش', 'ليدر', 'نهايه محاره', 'فرسبيكو'] },
      ];

      const currentCats = [...categories];
      const updatedAssets = [...parsedAssets];
      let newCategoriesCreated = 0;

      for (let i = 0; i < updatedAssets.length; i++) {
        const asset = updatedAssets[i];
        if (asset.categoryId) continue;

        let targetCatName = asset.suggestedCategoryName;

        if (!targetCatName) {
          for (const rule of SMART_RULES) {
            if (rule.keywords.some(kw => asset.name.includes(kw))) {
              targetCatName = rule.name;
              break;
            }
          }
        }

        if (targetCatName) {
          targetCatName = targetCatName.trim();
          let existingCat = currentCats.find(c => c.name.toLowerCase() === targetCatName.toLowerCase());
          
          if (!existingCat) {
            try {
              const result = await createCategory.mutateAsync({ name: targetCatName, projectId: selectedProjectId });
              if (result?.category) {
                existingCat = result.category;
                currentCats.push(existingCat);
                newCategoriesCreated++;
              }
            } catch (err) {
              console.error('Error creating category', targetCatName, err);
            }
          }

          if (existingCat) {
            asset.categoryId = existingCat._id;
          }
        }
      }

      setParsedAssets(updatedAssets);
      if (newCategoriesCreated > 0) {
        alert(`تم التصنيف الذكي بنجاح! تم إنشاء ${newCategoriesCreated} فئة جديدة تلقائياً.`);
      }
    } catch (err: any) {
      console.error(err);
      setError('حدث خطأ أثناء التصنيف الذكي: ' + (err.message || ''));
    } finally {
      setIsCategorizing(false);
    }
  };

  const handleStartReconcile = async () => {
    if (!selectedProjectId) {
      setError('يرجى اختيار المشروع لمطابقة البيانات أولاً');
      return;
    }
    if (parsedAssets.length === 0) {
      setError('لا توجد بيانات للمطابقة');
      return;
    }

    setIsReconciling(true);
    setError('');
    try {
      const result = await reconcilePreview.mutateAsync({
        projectId: selectedProjectId,
        assets: parsedAssets
      });
      setReconcileResult(result);
    } catch (err: any) {
      setError(err.response?.data?.message || 'فشل في تحليل ومطابقة البيانات مع قاعدة البيانات');
    } finally {
      setIsReconciling(false);
    }
  };

  const handleApplyReconciliation = async () => {
    if (!reconcileResult || !selectedProjectId) return;
    setError('');
    try {
      const newItems = reconcileResult.items
        .filter((i: any) => i.status === 'new')
        .map((i: any) => {
          const itemCatId = i.fileData.categoryId || selectedCategoryId || undefined;
          return {
            ...i.fileData,
            categoryId: itemCatId && String(itemCatId).trim() !== '' ? itemCatId : undefined
          };
        });

      const modifiedItems = reconcileResult.items
        .filter((i: any) => i.status === 'modified')
        .map((i: any) => {
          const updates: any = {};
          i.changes.forEach((c: any) => {
            updates[c.field] = c.newValue;
          });
          return {
            assetId: i.matchedAssetId,
            updates
          };
        });

      const res = await reconcileApply.mutateAsync({
        projectId: selectedProjectId,
        selectedCategoryId: selectedCategoryId && String(selectedCategoryId).trim() !== '' ? selectedCategoryId : undefined,
        newItems,
        modifiedItems,
        deactivateAssetIds: selectedMissingAssetIds
      });

      setApplySuccessMsg(res.summary);
      setTimeout(() => {
        router.push('/assets');
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'فشل في تطبيق المزامنة والتحديثات');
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
      unit: assetGroup.unit || 'عدد',
      serialNumber: assetGroup.serialNumber,
      custodianName: assetGroup.custodianName,
      categoryId: assetGroup.categoryId || selectedCategoryId,
      vendor: assetGroup.vendor || undefined,
      notes: assetGroup.notes || '',
      specifications: {
        'ملاحظات': assetGroup.notes || '',
        'الوحدة': assetGroup.unit || 'عدد',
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

        {applySuccessMsg && (
          <div className="mb-6 p-6 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl shadow-lg flex items-center gap-4 animate-fadeIn">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
            <div>
              <h4 className="font-extrabold text-lg">تمت المزامنة والتحديث بنجاح! 🎉</h4>
              <p className="text-sm text-emerald-700">
                تم إضافة {applySuccessMsg.addedCount} أصل جديد، وتعديل {applySuccessMsg.updatedCount} أصل في قاعدة البيانات. جاري تحويلك لسجل الأصول...
              </p>
            </div>
          </div>
        )}

        <Card className="border-0 shadow-[0_8px_30px_rgb(0,0,0,0.04)] backdrop-blur-sm bg-white/90 overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600"></div>
          
          <CardHeader className="pt-8 pb-4">
            <CardTitle className="text-2xl font-bold text-slate-900 flex items-center gap-3">
              <FileSpreadsheet className="w-7 h-7 text-green-600" />
              استيراد ومزامنة أصول من ملف Excel (.xlsx)، Word (.docx)، أو PDF (.pdf)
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
                  accept=".xlsx,.xls,.csv,.docx,.pdf,.json"
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="pointer-events-none flex flex-col items-center gap-4">
                  <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Upload className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 mb-1">
                      {isParsing ? 'جاري قراءة الملف...' : 'اضغط أو اسحب ملف Excel (.xlsx / .xls)، Word (.docx)، أو PDF (.pdf) هنا لرفع البيانات'}
                    </h3>
                    <p className="text-slate-500 text-sm">
                      يدعم قراءة واستخراج أسماء الأصول، الأعداد، الملاحظات، العهد، وأكواد النظام المحدثة.
                    </p>
                  </div>
                </div>
              </div>

              {/* Project & Category Selectors */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50/80 p-6 rounded-2xl border border-slate-100">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    1. اختر المشروع المعني بالتحديث / الاستيراد <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => {
                      setSelectedProjectId(e.target.value);
                      setReconcileResult(null);
                    }}
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 shadow-sm"
                    required
                  >
                    <option value="">-- اختر المشروع --</option>
                    {projects.map((p: any) => (
                      <option key={p._id} value={p._id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-bold text-slate-700">
                      2. الفئة الافتراضية للأصول الجديدة (اختياري)
                    </label>
                    {selectedProjectId && !isAddingCategory && (
                      <button
                        type="button"
                        onClick={() => setIsAddingCategory(true)}
                        className="text-xs text-blue-600 font-bold hover:underline"
                      >
                        + إضافة فئة جديدة
                      </button>
                    )}
                  </div>

                  {isAddingCategory ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="اسم الفئة الجديدة"
                        className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                      <button
                        type="button"
                        onClick={handleAddCategory}
                        disabled={createCategory.isPending}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold"
                      >
                        حفظ
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsAddingCategory(false)}
                        className="px-3 py-2 bg-slate-200 text-slate-700 rounded-lg text-sm"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <select
                      value={selectedCategoryId}
                      onChange={(e) => setSelectedCategoryId(e.target.value)}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 shadow-sm"
                    >
                      <option value="">-- فئة عامة --</option>
                      {categories.map((c: any) => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Action Trigger for Smart Reconciliation */}
              {parsedAssets.length > 0 && selectedProjectId && !reconcileResult && (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xl shadow-md">
                      <Sparkles className="w-6 h-6 text-amber-300" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-base">المطابقة والتحديث الذكي مع بيانات المشروع (Smart Diff Reconciliation)</h4>
                      <p className="text-slate-600 text-xs mt-0.5">
                        سيقوم النظام بمقارنة الملف المرفوع مع الأصول الحالية بالمشروع لمعرفة الأصول المعدلة، الجديدة، والمطابقة قبل الحفظ.
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={handleStartReconcile}
                    disabled={isReconciling}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-3 rounded-xl shadow-md flex items-center gap-2 whitespace-nowrap"
                  >
                    {isReconciling ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        جاري مطابقة التغييرات...
                      </>
                    ) : (
                      <>
                        <GitCompare className="w-5 h-5" />
                        بدء المقارنة والتحديث الذكي
                      </>
                    )}
                  </Button>
                </div>
              )}

              {/* Smart Reconciliation Results View */}
              {reconcileResult && (
                <div className="space-y-8 animate-fadeIn border-t border-slate-200 pt-8">
                  
                  {/* Summary KPI Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-sm border border-slate-800">
                      <div className="text-slate-400 text-xs font-semibold mb-1">إجمالي بالملف</div>
                      <div className="text-3xl font-extrabold">{reconcileResult.summary.totalInFile}</div>
                    </div>
                    <div 
                      onClick={() => setReconcileFilter('modified')}
                      className={`bg-amber-50 border rounded-2xl p-5 shadow-sm cursor-pointer transition-all ${reconcileFilter === 'modified' ? 'ring-2 ring-amber-500 shadow-md bg-amber-100/80' : 'border-amber-200 hover:border-amber-400'}`}
                    >
                      <div className="text-amber-800 text-xs font-bold mb-1 flex items-center gap-1">
                        <Edit3 className="w-4 h-4 text-amber-600" />
                        تم تعديل بياناتها 🟡
                      </div>
                      <div className="text-3xl font-extrabold text-amber-900">{reconcileResult.summary.modifiedCount}</div>
                    </div>
                    <div 
                      onClick={() => setReconcileFilter('new')}
                      className={`bg-emerald-50 border rounded-2xl p-5 shadow-sm cursor-pointer transition-all ${reconcileFilter === 'new' ? 'ring-2 ring-emerald-500 shadow-md bg-emerald-100/80' : 'border-emerald-200 hover:border-emerald-400'}`}
                    >
                      <div className="text-emerald-800 text-xs font-bold mb-1 flex items-center gap-1">
                        <PlusCircle className="w-4 h-4 text-emerald-600" />
                        أصول جديدة للإضافة 🟢
                      </div>
                      <div className="text-3xl font-extrabold text-emerald-900">{reconcileResult.summary.newCount}</div>
                    </div>
                    <div 
                      onClick={() => setReconcileFilter('unchanged')}
                      className={`bg-slate-50 border rounded-2xl p-5 shadow-sm cursor-pointer transition-all ${reconcileFilter === 'unchanged' ? 'ring-2 ring-slate-400 shadow-md bg-slate-100' : 'border-slate-200 hover:border-slate-300'}`}
                    >
                      <div className="text-slate-600 text-xs font-semibold mb-1">مطابقة دون تغيير ⚪</div>
                      <div className="text-3xl font-extrabold text-slate-800">{reconcileResult.summary.unchangedCount}</div>
                    </div>
                    <div 
                      onClick={() => setReconcileFilter('missing')}
                      className={`bg-rose-50 border rounded-2xl p-5 shadow-sm cursor-pointer transition-all ${reconcileFilter === 'missing' ? 'ring-2 ring-rose-500 shadow-md bg-rose-100/80' : 'border-rose-200 hover:border-rose-400'}`}
                    >
                      <div className="text-rose-800 text-xs font-bold mb-1 flex items-center gap-1">
                        <AlertTriangle className="w-4 h-4 text-rose-600" />
                        غير موجودة بالملف 🔴
                      </div>
                      <div className="text-3xl font-extrabold text-rose-900">{reconcileResult.summary.missingCount}</div>
                    </div>
                  </div>

                  {/* Filter Navigation Tabs & Apply Button */}
                  <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-b border-slate-200 pb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setReconcileFilter('all')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${reconcileFilter === 'all' ? 'bg-blue-600 text-white shadow' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                      >
                        الكل ({reconcileResult.summary.totalInFile})
                      </button>
                      <button
                        type="button"
                        onClick={() => setReconcileFilter('modified')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${reconcileFilter === 'modified' ? 'bg-amber-600 text-white shadow' : 'bg-amber-50 text-amber-800 hover:bg-amber-100'}`}
                      >
                        الأصول المعدلة 🟡 ({reconcileResult.summary.modifiedCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setReconcileFilter('new')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${reconcileFilter === 'new' ? 'bg-emerald-600 text-white shadow' : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'}`}
                      >
                        الأصول الجديدة 🟢 ({reconcileResult.summary.newCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setReconcileFilter('unchanged')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${reconcileFilter === 'unchanged' ? 'bg-slate-700 text-white shadow' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                      >
                        المطابقة ⚪ ({reconcileResult.summary.unchangedCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setReconcileFilter('missing')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${reconcileFilter === 'missing' ? 'bg-rose-600 text-white shadow' : 'bg-rose-50 text-rose-800 hover:bg-rose-100'}`}
                      >
                        المفقودة من الملف 🔴 ({reconcileResult.summary.missingCount})
                      </button>
                    </div>

                    <Button
                      type="button"
                      onClick={handleApplyReconciliation}
                      disabled={reconcileApply.isPending}
                      className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold px-7 py-3 rounded-xl shadow-lg shadow-emerald-500/20 flex items-center gap-2"
                    >
                      {reconcileApply.isPending ? 'جاري الاعتماد وتحديث السيستم...' : '⚡ اعتماد وتطبيق التحديثات والمزامنة'}
                    </Button>
                  </div>

                  {/* Reconciled Table */}
                  {reconcileFilter !== 'missing' ? (
                    <div className="overflow-x-auto border border-slate-200 rounded-2xl shadow-sm bg-white">
                      <table className="w-full text-sm text-right text-slate-700">
                        <thead className="bg-slate-100/90 text-slate-800 font-bold border-b border-slate-200">
                          <tr>
                            <th className="px-4 py-3 text-center">#</th>
                            <th className="px-4 py-3">حالة المطابقة</th>
                            <th className="px-4 py-3">معرف النظام</th>
                            <th className="px-4 py-3">اسم الأصل</th>
                            <th className="px-4 py-3">مقارنة التغييرات والتفاصيل (القديم ➔ الجديد)</th>
                            <th className="px-4 py-3">العهدة الحالية</th>
                            <th className="px-4 py-3">الكمية</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {reconcileResult.items
                            .filter((item: any) => reconcileFilter === 'all' || item.status === reconcileFilter)
                            .map((item: any, idx: number) => (
                              <tr key={item.tempId} className={`hover:bg-slate-50/80 transition-colors ${item.status === 'modified' ? 'bg-amber-50/40' : item.status === 'new' ? 'bg-emerald-50/40' : ''}`}>
                                <td className="px-4 py-3 text-center font-bold text-slate-500">{idx + 1}</td>
                                <td className="px-4 py-3">
                                  {item.status === 'modified' && (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                      <Edit3 className="w-3.5 h-3.5 text-amber-600" />
                                      تم التعديل 🟡
                                    </span>
                                  )}
                                  {item.status === 'new' && (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                      <PlusCircle className="w-3.5 h-3.5 text-emerald-600" />
                                      أصل جديد 🟢
                                    </span>
                                  )}
                                  {item.status === 'unchanged' && (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                      مطابق ⚪
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3 font-mono text-xs font-bold text-blue-700">
                                  {item.systemId || item.dbData?.systemId || '- (سيتم توليده)'}
                                </td>
                                <td className="px-4 py-3 font-bold text-slate-900">
                                  {item.fileData.name}
                                </td>
                                <td className="px-4 py-3">
                                  {item.status === 'modified' && item.changes.length > 0 ? (
                                    <div className="space-y-1">
                                      {item.changes.map((ch: any, cIdx: number) => (
                                        <div key={cIdx} className="text-xs flex items-center gap-1.5 bg-amber-100/60 text-amber-950 px-2 py-1 rounded-lg border border-amber-200/80">
                                          <span className="font-bold text-amber-900">{ch.label}:</span>
                                          <span className="line-through text-slate-400">{String(ch.oldValue)}</span>
                                          <span className="text-amber-700 font-bold">➔</span>
                                          <span className="font-extrabold text-blue-700">{String(ch.newValue)}</span>
                                        </div>
                                      ))}
                                    </div>
                                  ) : item.status === 'new' ? (
                                    <span className="text-xs text-emerald-700 font-medium">أصل جديد سينضاف للمشروع</span>
                                  ) : (
                                    <span className="text-xs text-slate-400">لا توجد تغييرات</span>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-slate-700 font-medium">
                                  {item.fileData.custodianName || item.dbData?.custodianName || 'لا يوجد'}
                                </td>
                                <td className="px-4 py-3 font-bold text-slate-800">
                                  {item.fileData.quantity}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    /* Missing Assets View */
                    <div className="overflow-hidden border border-rose-200 rounded-2xl shadow-sm bg-white">
                      <div className="p-4 bg-rose-50 border-b border-rose-100 flex items-center justify-between text-rose-800 text-sm font-bold">
                        <span>هذه الأصول مسجلة حالياً بالسيستم للمشروع ولكن لم يضمها ملف الإكسيل المرفوع:</span>
                        <span className="text-xs text-rose-600 font-normal">يمكنك تحديد أي منها لتعطيله من السجلات</span>
                      </div>
                      <table className="w-full text-sm text-right text-slate-700">
                        <thead className="bg-slate-100 text-slate-800 font-bold">
                          <tr>
                            <th className="px-4 py-3 text-center">تعطيل؟</th>
                            <th className="px-4 py-3">معرف النظام</th>
                            <th className="px-4 py-3">اسم الأصل</th>
                            <th className="px-4 py-3">العهدة الحالية</th>
                            <th className="px-4 py-3">الكمية المسجلة</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {reconcileResult.missingAssets.map((miss: any) => (
                            <tr key={miss.assetId} className="hover:bg-rose-50/40 transition-colors">
                              <td className="px-4 py-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={selectedMissingAssetIds.includes(miss.assetId)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedMissingAssetIds([...selectedMissingAssetIds, miss.assetId]);
                                    } else {
                                      setSelectedMissingAssetIds(selectedMissingAssetIds.filter(id => id !== miss.assetId));
                                    }
                                  }}
                                  className="w-4 h-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                                />
                              </td>
                              <td className="px-4 py-3 font-mono text-xs font-bold text-rose-700">{miss.systemId}</td>
                              <td className="px-4 py-3 font-bold text-slate-900">{miss.name}</td>
                              <td className="px-4 py-3 text-slate-700">{miss.custodianName || 'لا يوجد'}</td>
                              <td className="px-4 py-3 font-bold">{miss.quantity}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                </div>
              )}

              {/* Standard Import Table view (when no reconcileResult active) */}
              {parsedAssets.length > 0 && !reconcileResult && (
                <div className="space-y-4">
                  <div className="flex flex-col md:flex-row items-center justify-between bg-slate-50 p-4 rounded-xl gap-4">
                    <h3 className="font-bold text-slate-800">الأصول المستخرجة ({parsedAssets.length})</h3>
                    <div className="flex gap-3">
                      <Button
                        type="button"
                        onClick={handleSmartCategorize}
                        disabled={isCategorizing || !selectedProjectId}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-2.5 rounded-xl shadow-sm flex items-center gap-2"
                      >
                        {isCategorizing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-300" />}
                        {isCategorizing ? 'جاري التصنيف...' : 'تصنيف ذكي (تلقائي)'}
                      </Button>
                      <Button
                        type="submit"
                        disabled={bulkCreateAssets.isPending}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded-xl shadow-sm"
                      >
                        {bulkCreateAssets.isPending ? 'جاري الاستيراد...' : 'استيراد جديد مباشرة'}
                      </Button>
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-sm text-right text-slate-700">
                      <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-3 text-center">#</th>
                          <th className="px-4 py-3">اسم الأصل</th>
                          <th className="px-4 py-3 min-w-[150px]">الفئة (التصنيف)</th>
                          <th className="px-4 py-3">وحدة القياس</th>
                          <th className="px-4 py-3">الكمية</th>
                          <th className="px-4 py-3">العهدة</th>
                          <th className="px-4 py-3">الملاحظات</th>
                          <th className="px-4 py-3 text-center">حذف</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedAssets.map((asset, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="px-4 py-2 text-center text-slate-500 font-bold">{idx + 1}</td>
                            <td className="px-4 py-2 font-bold text-slate-900">{asset.name}</td>
                            <td className="px-4 py-2">
                              <select
                                value={asset.categoryId || ''}
                                onChange={(e) => updateAsset(idx, 'categoryId', e.target.value)}
                                className="w-full px-2 py-1 border border-slate-300 rounded text-sm bg-white text-slate-800"
                              >
                                <option value="">-- الفئة الافتراضية --</option>
                                {categories.map((c: any) => (
                                  <option key={c._id} value={c._id}>{c.name}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-2">
                              <select
                                value={asset.unit || 'عدد'}
                                onChange={(e) => updateAsset(idx, 'unit', e.target.value)}
                                className="px-2 py-1 border border-slate-300 rounded text-sm bg-white text-slate-800 font-bold"
                              >
                                {UNIT_OPTIONS.map(u => (
                                  <option key={u} value={u}>{u}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-2">
                              <input
                                type="number"
                                value={asset.quantity}
                                onChange={(e) => updateAsset(idx, 'quantity', e.target.value)}
                                className="w-20 px-2 py-1 border border-slate-300 rounded font-bold text-center"
                              />
                            </td>
                            <td className="px-4 py-2">
                              <input
                                type="text"
                                value={asset.custodianName}
                                onChange={(e) => updateAsset(idx, 'custodianName', e.target.value)}
                                placeholder="اسم العهدة"
                                className="w-40 px-2 py-1 border border-slate-300 rounded"
                              />
                            </td>
                            <td className="px-4 py-2 text-xs text-slate-500">{asset.notes || '-'}</td>
                            <td className="px-4 py-2 text-center">
                              <button
                                type="button"
                                onClick={() => removeRow(idx)}
                                className="text-red-500 hover:text-red-700 p-1"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
