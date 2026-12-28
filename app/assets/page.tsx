'use client';

import { useProtectedRoute } from '@/app/hooks/useProtected';
import { useAssets, useDeleteAsset, useBulkDeleteAssets, useBulkUpdateCategoryAssets, useDuplicateAssets, useCategories, useProjects, useTransferCustody, useBulkTransferCustody, useAllEmployees, useWithdrawAsset, useCustodyHistory, useReorderAssets } from '@/app/hooks/useApi';

import { Card, CardHeader, CardTitle, CardBody, Button, Table, TableHead, TableBody, TableRow, TableCell, Loading, Error } from '@/app/components';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, Suspense } from 'react';
import { Eye, Trash2, Plus, FileSpreadsheet, FileText, Printer, ArrowDownToLine, ArrowUpFromLine, Edit, UserPlus, X, Minus, MoreVertical, CopyCheck, Layers, AlertTriangle, History, Sparkles, ArrowUp, ArrowDown, GripVertical, Save, CheckCircle, Tag, ChevronDown } from 'lucide-react';

import * as XLSX from 'xlsx';
import api from '@/app/lib/api';
import { getActiveProjectFilter, saveActiveProjectFilter } from '@/app/lib/projectFilter';
import { groupAssetsSmartly, SMART_CATEGORIES } from '@/app/lib/smartAssetGrouper';
import { generateStyledExcelXML, generateNativeXLSXBlob, generateColoredHTMLExcel, generatePrintablePDFHTML, generateWordDocumentHTML } from '@/app/lib/excelExportGenerator';

function AssetsContent() {
  const { user, isLoading: authLoading } = useProtectedRoute();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1'));
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(() => {
    // Try to get from sessionStorage or localStorage first, then fall back to URL params
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem('selectedCategoryIds') || localStorage.getItem('selectedCategoryIds');
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch (e) {}
      }
    }
    return searchParams.get('category') ? searchParams.get('category')!.split(',').filter(Boolean) : [];
  });
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>(() => {
    const activeProjectId = getActiveProjectFilter();
    if (activeProjectId) return [activeProjectId];
    // Try to get from localStorage first, then fall back to URL params
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('selectedProjectIds');
      if (stored) {
        return JSON.parse(stored);
      }
    }
    return searchParams.get('project') ? searchParams.get('project')!.split(',').filter(Boolean) : [];
  });
  const [selectedCondition, setSelectedCondition] = useState(searchParams.get('condition') || '');
  const [selectedAssignment, setSelectedAssignment] = useState(searchParams.get('assignment') || '');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [showDuplicatesModal, setShowDuplicatesModal] = useState(false);
  const { data: duplicatesData, isLoading: duplicatesLoading, refetch: refetchDuplicates } = useDuplicateAssets(showDuplicatesModal);

  const [showLogsModal, setShowLogsModal] = useState(false);
  const [logsPage, setLogsPage] = useState(1);
  const { data: allLogsData, isLoading: logsLoading } = useCustodyHistory('all', logsPage, 50);

  const [showBulkTransferModal, setShowBulkTransferModal] = useState(false);
  const [bulkTargetProjectId, setBulkTargetProjectId] = useState('');
  const [bulkTargetUserName, setBulkTargetUserName] = useState('');
  const [bulkTransferNotes, setBulkTransferNotes] = useState('');
  const bulkTransferCustody = useBulkTransferCustody();
  const { data: allEmployeesData } = useAllEmployees();

  const [showBulkCategoryModal, setShowBulkCategoryModal] = useState(false);
  const [targetBulkCategoryId, setTargetBulkCategoryId] = useState('');
  const bulkUpdateCategoryMutation = useBulkUpdateCategoryAssets();

  const handleBulkCategoryUpdate = async () => {
    if (!targetBulkCategoryId) {
      showToast('error', 'تنبيه', 'يرجى اختيار الفئة المراد التعديل إليها');
      return;
    }
    try {
      const res = await bulkUpdateCategoryMutation.mutateAsync({
        ids: selectedIds,
        categoryId: targetBulkCategoryId,
      });
      setShowBulkCategoryModal(false);
      setSelectedIds([]);
      setTargetBulkCategoryId('');
      if (refetchAssets) await refetchAssets();
      showToast('success', 'تم التحديث بنجاح ✅', res.message || `تم تغيير فئة ${selectedIds.length} عنصر بنجاح`);
    } catch (err: any) {
      console.error('Bulk category update error:', err);
      showToast('error', 'فشل التحديث ❌', err?.response?.data?.message || 'حدث خطأ أثناء تغيير فئة العناصر');
    }
  };


  const [isExporting, setIsExporting] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [showOtherEmployeesSingle, setShowOtherEmployeesSingle] = useState(false);
  const [showOtherEmployeesBulk, setShowOtherEmployeesBulk] = useState(false);



  const [openProjectFilter, setOpenProjectFilter] = useState(false);
  const [openCategoryFilter, setOpenCategoryFilter] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [projectNameForExport, setProjectNameForExport] = useState('');
  const [signatories, setSignatories] = useState<{ name: string; title: string }[]>([
    { name: '', title: '' },
  ]);

  const [openToolsMenu, setOpenToolsMenu] = useState(false);
  const [openExportMenu, setOpenExportMenu] = useState(false);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Element;
      if (!target.closest('.actions-dropdown-container')) setOpenDropdownId(null);
      if (!target.closest('.projects-dropdown-container')) setOpenProjectFilter(false);
      if (!target.closest('.categories-dropdown-container')) setOpenCategoryFilter(false);
      if (!target.closest('.tools-dropdown-container')) setOpenToolsMenu(false);
      if (!target.closest('.export-dropdown-container')) setOpenExportMenu(false);
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  // Sync state changes to URL search parameters
  useEffect(() => {
    const params = new URLSearchParams();
    if (page > 1) params.set('page', String(page));
    if (search) params.set('search', search);
    if (selectedCategoryIds.length > 0) params.set('category', selectedCategoryIds.join(','));
    if (selectedProjectIds.length > 0) params.set('project', selectedProjectIds.join(','));
    if (selectedCondition) params.set('condition', selectedCondition);
    if (selectedAssignment) params.set('assignment', selectedAssignment);

    const queryString = params.toString();
    const newPath = `/assets${queryString ? `?${queryString}` : ''}`;
    
    if (typeof window !== 'undefined' && window.location.search !== (queryString ? `?${queryString}` : '')) {
      router.replace(newPath, { scroll: false });
    }
  }, [page, search, selectedCategoryIds, selectedProjectIds, selectedCondition, selectedAssignment, router]);

  // Save selectedProjectIds & selectedCategoryIds to localStorage/sessionStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('selectedProjectIds', JSON.stringify(selectedProjectIds));
    }
    saveActiveProjectFilter(selectedProjectIds.length === 1 ? selectedProjectIds[0] : '');
  }, [selectedProjectIds]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('selectedCategoryIds', JSON.stringify(selectedCategoryIds));
      localStorage.setItem('selectedCategoryIds', JSON.stringify(selectedCategoryIds));
    }
  }, [selectedCategoryIds]);

  // Sync URL search parameters back to state (e.g. on browser Back/Forward navigation)
  useEffect(() => {
    const pageVal = parseInt(searchParams.get('page') || '1');
    const searchVal = searchParams.get('search') || '';
    const categoryVal = searchParams.get('category') || '';
    const projectVal = searchParams.get('project') || '';
    const conditionVal = searchParams.get('condition') || '';
    const assignmentVal = searchParams.get('assignment') || '';

    if (page !== pageVal) setPage(pageVal);
    if (search !== searchVal) setSearch(searchVal);
    if (categoryVal && selectedCategoryIds.join(',') !== categoryVal) setSelectedCategoryIds(categoryVal.split(',').filter(Boolean));
    if (projectVal && selectedProjectIds.join(',') !== projectVal) setSelectedProjectIds(projectVal.split(',').filter(Boolean));
    if (selectedCondition !== conditionVal) setSelectedCondition(conditionVal);
    if (selectedAssignment !== assignmentVal) setSelectedAssignment(assignmentVal);
  }, [searchParams]);



  const transferCustody = useTransferCustody();
  const [assigningAsset, setAssigningAsset] = useState<any>(null);
  const [toProjectId, setToProjectId] = useState('');
  const [toUserName, setToUserName] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [transferQuantity, setTransferQuantity] = useState('1');

  const withdrawAsset = useWithdrawAsset();
  const [withdrawingAsset, setWithdrawingAsset] = useState<any>(null);
  const [withdrawQuantity, setWithdrawQuantity] = useState('1');
  const [withdrawReason, setWithdrawReason] = useState('');

  const { data: employeesData } = useAllEmployees(selectedProjectIds.length === 1 ? selectedProjectIds[0] : undefined);
  const employees = employeesData?.data || [];

  const { data: projectsData } = useProjects(1, 100);
  const { data: assetsData, isLoading, error, refetch: refetchAssets } = useAssets(
    selectedProjectIds.length > 0 ? selectedProjectIds.join(',') : undefined, 
    selectedCategoryIds.length > 0 ? selectedCategoryIds.join(',') : undefined, 
    search || undefined, 
    selectedCondition || undefined,
    selectedAssignment || undefined,
    undefined, // custodianId
    undefined, // ids
    page, 
    20
  );
  const { data: categoriesData } = useCategories(selectedProjectIds.length === 1 ? selectedProjectIds[0] : undefined);
  const deleteAsset = useDeleteAsset();
  const bulkDeleteAssets = useBulkDeleteAssets();
  const reorderAssetsMutation = useReorderAssets();

  const [useSmartGrouping, setUseSmartGrouping] = useState(true);
  const [rawAssetsForExport, setRawAssetsForExport] = useState<any[]>([]);
  const [smartGroupedResult, setSmartGroupedResult] = useState<any>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; title: string; message: string } | null>(null);

  const showToast = (type: 'success' | 'error', title: string, message: string) => {
    setToast({ type, title, message });
  };
  const closeToast = () => setToast(null);

  useEffect(() => {
    if (assigningAsset?.projectId?._id) {
      setToProjectId(assigningAsset.projectId._id);
    } else {
      setToProjectId('');
    }
    setToUserName('');
    setTransferNotes('');
    setTransferQuantity(assigningAsset ? String(assigningAsset.quantity || 1) : '1');
  }, [assigningAsset]);

  useEffect(() => {
    setWithdrawQuantity(withdrawingAsset ? String(withdrawingAsset.quantity || 1) : '1');
    setWithdrawReason('');
  }, [withdrawingAsset]);

  const assets = assetsData?.data || [];
  const pagination = assetsData?.pagination || {};
  const categories = categoriesData?.data || [];
  const projects = projectsData?.data || [];

  // Auto-expand selectedCategoryIds so all matching category IDs across projects are included automatically
  useEffect(() => {
    if (categories && categories.length > 0 && selectedCategoryIds.length > 0) {
      const selectedCategoryNames = categories
        .filter((c: any) => selectedCategoryIds.includes(c._id))
        .map((c: any) => c.name);

      if (selectedCategoryNames.length > 0) {
        const allMatchingIds = categories
          .filter((c: any) => selectedCategoryNames.includes(c.name))
          .map((c: any) => c._id);

        const hasAll = allMatchingIds.every((id: string) => selectedCategoryIds.includes(id));
        if (!hasAll) {
          const merged = Array.from(new Set([...selectedCategoryIds, ...allMatchingIds]));
          setSelectedCategoryIds(merged);
        }
      }
    }
  }, [categories, selectedCategoryIds]);

  if (authLoading || isLoading) return <Loading />;
  if (error) return <Error message="Failed to load assets" />;

  const updatePreviewData = (allAssets: any[], isSmart: boolean) => {
    setRawAssetsForExport(allAssets);
    const smartData = groupAssetsSmartly(allAssets);
    setSmartGroupedResult(smartData);

    if (isSmart) {
      const formattedData: any[] = [];
      let globalIdx = 1;
      for (const group of smartData.grouped) {
        if (group.items.length === 0) continue;

        // Group Header
        formattedData.push({
          isHeader: true,
          title: group.category.name,
          category: group.category,
        });

        for (const item of group.items) {
          const a = item.asset;
          formattedData.push({
            isHeader: false,
            _id: a._id,
            'م': globalIdx++,
            'اسم الأصل': a.name,
            'الرصيد': a.quantity || 1,
            'الفئة الذكية': group.category.name,
            'العهدة الحالية (المسؤول)': a.currentCustodianId?.fullName || a.custodianName || 'عهدة المشروع (المخزن)',
            'الملاحظات': a.notes || a.specifications?.['ملاحظات'] || '-',
          });
        }
      }
      setPreviewData(formattedData);
    } else {
      const rawData = allAssets.map((a: any, index: number) => ({
        isHeader: false,
        _id: a._id,
        'م': index + 1,
        'اسم الأصل': a.name,
        'الرصيد': a.quantity || 1,
        'الفئة الذكية': 'عام',
        'العهدة الحالية (المسؤول)': a.currentCustodianId?.fullName || a.custodianName || 'عهدة المشروع (المخزن)',
        'الملاحظات': a.notes || a.specifications?.['ملاحظات'] || '-',
      }));
      setPreviewData(rawData);
    }
  };

  const reindexPreviewRows = (rows: any[]) => {
    let globalIndex = 1;
    return rows.map(r => {
      if (r.isHeader) return r;
      return { ...r, 'م': globalIndex++ };
    });
  };

  const movePreviewRowUp = (index: number) => {
    if (index <= 0) return;
    setPreviewData(prev => {
      const nextData = [...prev];
      const temp = nextData[index];
      nextData[index] = nextData[index - 1];
      nextData[index - 1] = temp;
      return reindexPreviewRows(nextData);
    });
  };

  const movePreviewRowDown = (index: number) => {
    if (index >= previewData.length - 1) return;
    setPreviewData(prev => {
      const nextData = [...prev];
      const temp = nextData[index];
      nextData[index] = nextData[index + 1];
      nextData[index + 1] = temp;
      return reindexPreviewRows(nextData);
    });
  };

  const deletePreviewRow = (index: number) => {
    setPreviewData(prev => {
      const target = prev[index];
      if (target?.isHeader) {
        // If deleting a Section Header, delete the header AND all items under this section until the next header
        let deleteEndIndex = index + 1;
        while (deleteEndIndex < prev.length && !prev[deleteEndIndex].isHeader) {
          deleteEndIndex++;
        }
        const nextData = prev.filter((_, i) => i < index || i >= deleteEndIndex);
        return reindexPreviewRows(nextData);
      } else {
        const nextData = prev.filter((_, i) => i !== index);
        return reindexPreviewRows(nextData);
      }
    });
  };

  const updatePreviewCategoryTitle = (index: number, newTitle: string) => {
    setPreviewData(prev => {
      const nextData = [...prev];
      if (nextData[index]) {
        nextData[index] = { ...nextData[index], title: newTitle };
      }
      return nextData;
    });
  };

  const updatePreviewRowCell = (index: number, field: string, value: any) => {
    setPreviewData(prev => {
      const nextData = [...prev];
      if (nextData[index]) {
        nextData[index] = { ...nextData[index], [field]: value };
      }
      return nextData;
    });
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index.toString());
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) return;

    setPreviewData(prev => {
      const nextData = [...prev];
      const [movedItem] = nextData.splice(draggedIndex, 1);
      nextData.splice(targetIndex, 0, movedItem);
      return reindexPreviewRows(nextData);
    });

    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleSaveOrderToDB = async () => {
    try {
      const itemsToSave = previewData
        .filter(r => !r.isHeader && r._id)
        .map((r, index) => ({
          id: String(r._id),
          sortOrder: index + 1,
          name: String(r['اسم الأصل'] || '').trim(),
          quantity: Number(r['الرصيد']) || 1,
          notes: String(r['الملاحظات'] || ''),
        }));

      if (itemsToSave.length === 0) {
        showToast('error', 'لا توجد بيانات', 'لا توجد عناصر لحفظ ترتيبها');
        return;
      }

      await reorderAssetsMutation.mutateAsync(itemsToSave);
      if (refetchAssets) await refetchAssets();
      setSaveSuccessMsg(true);
      setTimeout(() => setSaveSuccessMsg(false), 3500);
      showToast('success', 'تم الحفظ بنجاح ✅', `تم حفظ ترتيب ${itemsToSave.length} عنصر في قاعدة البيانات`);
    } catch (err: any) {
      console.error('Failed to save order to DB:', err);
      const serverErrMsg = err?.response?.data?.message || err?.message || 'حدث خطأ غير متوقع';
      showToast('error', 'فشل حفظ الترتيب ❌', serverErrMsg);
    }
  };

  const previewExcel = async () => {
    if (isGeneratingPreview) return;
    setIsGeneratingPreview(true);
    
    try {
      const params = new URLSearchParams();
      if (selectedProjectIds.length > 0) params.append('projectId', selectedProjectIds.join(','));
      if (selectedCategoryIds.length > 0) params.append('categoryId', selectedCategoryIds.join(','));
      if (search) params.append('search', search);
      if (selectedCondition) params.append('condition', selectedCondition);
      if (selectedAssignment) params.append('assignment', selectedAssignment);
      params.append('page', '1');
      params.append('limit', '10000');

      const res = await api.get(`/assets?${params.toString()}`);
      const allAssets = res.data?.data || [];

      if (allAssets.length === 0) {
        alert('لا توجد بيانات للمعاينة');
        setIsGeneratingPreview(false);
        return;
      }

      // Dynamically resolve Project Name
      let defaultProjName = '';
      if (selectedProjectIds.length === 1) {
        const found = projects.find((p: any) => String(p._id) === String(selectedProjectIds[0]));
        if (found?.name) defaultProjName = found.name;
      }

      if (!defaultProjName && allAssets.length > 0) {
        const firstProj = allAssets[0]?.projectId?.name || allAssets[0]?.projectName;
        if (firstProj) {
          const allSame = allAssets.every((a: any) => (a.projectId?.name || a.projectName) === firstProj);
          if (allSame) defaultProjName = firstProj;
        }
      }

      if (!defaultProjName) {
        defaultProjName = selectedProjectIds.length > 1 ? 'مشاريع محددة' : 'جميع المشاريع';
      }

      const formattedProjName = defaultProjName.startsWith('مشروع') ? defaultProjName : `مشروع ${defaultProjName}`;
      setProjectNameForExport(formattedProjName);

      updatePreviewData(allAssets, useSmartGrouping);
      setShowPreview(true);
    } catch (error) {
      console.error('Failed to preview excel:', error);
      alert('حدث خطأ أثناء إنشاء المعاينة');
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  const exportToExcel = async () => {
    if (isExporting) return;
    setIsExporting(true);
    
    try {
      let assetsToExport = rawAssetsForExport;
      if (assetsToExport.length === 0) {
        const params = new URLSearchParams();
        if (selectedProjectIds.length > 0) params.append('projectId', selectedProjectIds.join(','));
        if (selectedCategoryIds.length > 0) params.append('categoryId', selectedCategoryIds.join(','));
        if (search) params.append('search', search);
        if (selectedCondition) params.append('condition', selectedCondition);
        if (selectedAssignment) params.append('assignment', selectedAssignment);
        params.append('page', '1');
        params.append('limit', '10000');

        const res = await api.get(`/assets?${params.toString()}`);
        assetsToExport = res.data?.data || [];
      }

      if (assetsToExport.length === 0) {
        alert('لا توجد بيانات للتصدير');
        setIsExporting(false);
        return;
      }

      // Project & Company Headers
      const selectedProjName = selectedProjectIds.length === 1
        ? projects.find((p: any) => p._id === selectedProjectIds[0])?.name 
        : selectedProjectIds.length > 1 ? 'مشاريع محددة' : 'جميع المشاريع';

      const rawProj = projectNameForExport || selectedProjName || 'جميع المشاريع';
      const projectHeaderTitle = rawProj.startsWith('مشروع') ? rawProj : `مشروع ${rawProj}`;
      const companyHeaderTitle = 'شركة أوميجا للمقاولات والتجارة';
      const reportDate = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

      // Generate colored HTML Excel spreadsheet (.xls) that Excel renders with 100% full colors & styling
      const htmlString = generateColoredHTMLExcel({
        projectName: rawProj,
        companyName: companyHeaderTitle,
        departmentName: 'قسم إدارة الأصول والعهد',
        reportDate,
        useSmartGrouping,
        assets: assetsToExport,
        signatories,
        previewRows: previewData,
      });

      const blob = new Blob(['\ufeff' + htmlString], { type: 'application/vnd.ms-excel;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const fileNameDate = new Date().toISOString().split('T')[0];
      const safeProjectName = projectHeaderTitle.replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '_');

      const link = document.createElement('a');
      link.href = url;
      link.download = `جرد_${safeProjectName}_${fileNameDate}.xls`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export to excel:', error);
      alert('حدث خطأ أثناء التصدير');
    } finally {
      setIsExporting(false);
    }
  };

  const _buildPDFOptions = () => ({
    projectName: projectNameForExport.trim() || (selectedProjectIds.length === 1
      ? (projects.find((p: any) => String(p._id) === String(selectedProjectIds[0]))?.name || 'مشروع محدد')
      : 'جميع المشاريع'),
    companyName: 'شركة أوميجا للمقاولات والتجارة',
    departmentName: 'قسم إدارة الأصول والعهد',
    reportDate: new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' }),
    useSmartGrouping,
    assets: rawAssetsForExport,
    signatories,
    previewRows: previewData,
  });

  const handlePrintPDF = () => {
    try {
      const rawProj = projectNameForExport.trim() || (selectedProjectIds.length === 1 ? (projects.find((p: any) => String(p._id) === String(selectedProjectIds[0]))?.name || 'مشروع محدد') : 'جميع المشاريع');
      const companyHeaderTitle = 'شركة أوميجا للمقاولات والتجارة';
      const reportDate = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

      const pdfHTML = generatePrintablePDFHTML({
        projectName: rawProj,
        companyName: companyHeaderTitle,
        departmentName: 'قسم إدارة الأصول والعهد',
        reportDate,
        useSmartGrouping,
        assets: rawAssetsForExport,
        signatories,
        previewRows: previewData,
      });

      const printWin = window.open('', '_blank');
      if (printWin) {
        printWin.document.write(pdfHTML);
        printWin.document.close();
      }
    } catch (err) {
      console.error('Print PDF failed:', err);
    }
  };

  // Generates a true .pdf file using html2pdf.js
  const handleDownloadPDF = async () => {
    let iframe: HTMLIFrameElement | null = null;
    try {
      const opts = _buildPDFOptions();
      const rawProj = opts.projectName;
      const projectTitle = rawProj.startsWith('\u0645\u0634\u0631\u0648\u0639') ? rawProj : `\u0645\u0634\u0631\u0648\u0639 ${rawProj}`;
      const fileNameDate = new Date().toISOString().split('T')[0];
      const safeProjectName = projectTitle.replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '_');
      const pdfHTML = generatePrintablePDFHTML(opts);

      const html2pdf = (await import('html2pdf.js')).default;

      // Use a hidden iframe so the full HTML doc (with <head> CSS) loads properly
      iframe = document.createElement('iframe');
      iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:297mm;height:800px;border:none;visibility:hidden;';
      document.body.appendChild(iframe);

      const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!iframeDoc) throw new globalThis.Error('Cannot access iframe');
      iframeDoc.open();
      iframeDoc.write(pdfHTML);
      iframeDoc.close();

      // Wait for styles and fonts to fully render
      await new Promise(resolve => setTimeout(resolve, 900));

      await html2pdf()
        .set({
          margin: [6, 6, 6, 6],
          filename: `\u062a\u0642\u0631\u064a\u0631_\u062c\u0631\u062f_${safeProjectName}_${fileNameDate}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            allowTaint: true,
            letterRendering: true,
            scrollX: 0,
            scrollY: 0,
            windowWidth: 1122,
            backgroundColor: '#ffffff',
          },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' },
          pagebreak: { mode: ['css', 'legacy'] },
        } as any)
        .from(iframeDoc.body)
        .save();

    } catch (err: any) {
      console.error('Download PDF failed:', err);
      alert('\u0641\u0634\u0644 \u062a\u0635\u062f\u064a\u0631 PDF: ' + (err?.message || err));
    } finally {
      if (iframe && document.body.contains(iframe)) document.body.removeChild(iframe);
    }
  };

  const handleExportWord = () => {
    try {
      const rawProj = projectNameForExport.trim() || (selectedProjectIds.length === 1 ? (projects.find((p: any) => String(p._id) === String(selectedProjectIds[0]))?.name || 'مشروع محدد') : 'جميع المشاريع');
      const projectHeaderTitle = rawProj.startsWith('مشروع') ? rawProj : `مشروع ${rawProj}`;
      const companyHeaderTitle = 'شركة أوميجا للمقاولات والتجارة';
      const reportDate = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

      const wordHTML = generateWordDocumentHTML({
        projectName: rawProj,
        companyName: companyHeaderTitle,
        departmentName: 'قسم إدارة الأصول والعهد',
        reportDate,
        useSmartGrouping,
        assets: rawAssetsForExport,
        signatories,
        previewRows: previewData,
      });

      const blob = new Blob(['\ufeff' + wordHTML], { type: 'application/msword;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const fileNameDate = new Date().toISOString().split('T')[0];
      const safeProjectName = projectHeaderTitle.replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '_');

      const link = document.createElement('a');
      link.href = url;
      link.download = `جرد_${safeProjectName}_${fileNameDate}.doc`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export Word failed:', err);
    }
  };

  const handleExportNativeXLSX = () => {
    try {
      const rawProj = projectNameForExport.trim() || (selectedProjectIds.length === 1 ? (projects.find((p: any) => String(p._id) === String(selectedProjectIds[0]))?.name || 'مشروع محدد') : 'جميع المشاريع');
      const projectHeaderTitle = rawProj.startsWith('مشروع') ? rawProj : `مشروع ${rawProj}`;
      const companyHeaderTitle = 'شركة أوميجا للمقاولات والتجارة';
      const reportDate = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

      const blob = generateNativeXLSXBlob({
        projectName: rawProj,
        companyName: companyHeaderTitle,
        departmentName: 'قسم إدارة الأصول والعهد',
        reportDate,
        useSmartGrouping,
        assets: rawAssetsForExport,
        signatories,
        previewRows: previewData,
      });

      const url = URL.createObjectURL(blob);
      const fileNameDate = new Date().toISOString().split('T')[0];
      const safeProjectName = projectHeaderTitle.replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '_');

      const link = document.createElement('a');
      link.href = url;
      link.download = `جرد_${safeProjectName}_${fileNameDate}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export XLSX failed:', err);
    }
  };

  // Calculate statistics for the printed report
  const printStats = {
    total: assets.length,
    excellent: assets.filter((a: any) => a.condition === 'excellent').length,
    good: assets.filter((a: any) => a.condition === 'good').length,
    needs_repair: assets.filter((a: any) => a.condition === 'needs_repair').length,
    bad: assets.filter((a: any) => a.condition === 'bad' || a.condition === 'scrapped').length,
  };

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ===== Toast Notification Modal ===== */}
      {toast && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            backgroundColor: 'rgba(0,0,0,0.45)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            backdropFilter: 'blur(4px)',
            animation: 'fadeIn .2s ease',
          }}
          onClick={closeToast}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#fff',
              borderRadius: '18px',
              padding: '36px 40px',
              minWidth: '340px',
              maxWidth: '480px',
              width: '90vw',
              boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
              textAlign: 'center',
              direction: 'rtl',
              border: `3px solid ${toast.type === 'success' ? '#22c55e' : '#ef4444'}`,
              animation: 'slideUp .25s ease',
            }}
          >
            <div style={{
              width: '64px', height: '64px', borderRadius: '50%', margin: '0 auto 20px',
              background: toast.type === 'success' ? '#dcfce7' : '#fee2e2',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '32px',
            }}>
              {toast.type === 'success' ? '✅' : '❌'}
            </div>
            <h3 style={{
              fontSize: '22px', fontWeight: '800', marginBottom: '10px',
              color: toast.type === 'success' ? '#15803d' : '#b91c1c',
            }}>
              {toast.title}
            </h3>
            <p style={{ fontSize: '15px', color: '#475569', marginBottom: '28px', lineHeight: '1.7' }}>
              {toast.message}
            </p>
            <button
              onClick={closeToast}
              style={{
                background: toast.type === 'success' ? 'linear-gradient(135deg, #22c55e, #16a34a)' : 'linear-gradient(135deg, #ef4444, #b91c1c)',
                color: '#fff', border: 'none', borderRadius: '12px',
                padding: '12px 36px', fontSize: '16px', fontWeight: '700',
                cursor: 'pointer', transition: 'opacity .2s',
              }}
              onMouseOver={(e) => (e.currentTarget.style.opacity = '0.85')}
              onMouseOut={(e) => (e.currentTarget.style.opacity = '1')}
            >
              {toast.type === 'success' ? 'رائع! 🎉' : 'حسناً'}
            </button>
          </div>
          <style>{`
            @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
            @keyframes slideUp { from { transform:translateY(30px); opacity:0 } to { transform:translateY(0); opacity:1 } }
          `}</style>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-8 print:mb-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
          <div>
            <h1 className="text-3xl print:text-2xl font-black text-slate-900 tracking-tight">سجل الأصول والمخزون</h1>
            <div className="text-slate-500 mt-2 print:mt-1 font-medium flex items-center gap-3 print:text-sm">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200">
                📦 السجلات: <strong className="text-blue-700">{pagination.total || 0}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
                📊 الرصيد الكلي: <strong className="text-emerald-700">{pagination.totalQuantity || 0} قطعة</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 print:hidden">
            {selectedIds.length > 0 && (
              <div className="flex items-center gap-2 bg-amber-50 p-1.5 rounded-xl border border-amber-200">
                <span className="text-xs font-bold text-amber-800 px-1">تحديد ({selectedIds.length}):</span>
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex items-center gap-1.5 border-amber-300 text-amber-900 bg-white hover:bg-amber-100 text-xs font-bold cursor-pointer"
                  onClick={() => setShowBulkTransferModal(true)}
                >
                  <ArrowUpFromLine className="w-3.5 h-3.5 text-amber-600" />
                  نقل
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex items-center gap-1.5 border-indigo-300 text-indigo-900 bg-white hover:bg-indigo-100 text-xs font-bold cursor-pointer"
                  onClick={() => setShowBulkCategoryModal(true)}
                >
                  <Tag className="w-3.5 h-3.5 text-indigo-600" />
                  فئة
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  className="flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                  onClick={() => setShowBulkDeleteModal(true)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  حذف
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex items-center gap-1.5 border-blue-200 text-blue-700 bg-white hover:bg-blue-50 text-xs font-bold"
                  onClick={() => {
                    sessionStorage.setItem('printAssetIds', JSON.stringify(selectedIds));
                    router.push('/assets/print');
                  }}
                >
                  <Printer className="w-3.5 h-3.5" />
                  طباعة
                </Button>
              </div>
            )}

            {/* Operations & Reports Tools Menu */}
            <div className="relative tools-dropdown-container">
              <button
                type="button"
                onClick={() => setOpenToolsMenu(!openToolsMenu)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm rounded-xl border border-slate-300 flex items-center gap-2 transition-all shadow-sm cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>أدوات التقارير والعمليات</span>
                <ChevronDown className="w-4 h-4 text-slate-500 ml-1" />
              </button>

              {openToolsMenu && (
                <div className="absolute left-0 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 py-2 text-right overflow-hidden" dir="rtl">
                  <Link 
                    href="/transactions" 
                    onClick={() => setOpenToolsMenu(false)}
                    className="flex items-center gap-3 px-4 py-3 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 text-sm font-bold border-b border-slate-100 transition-colors"
                  >
                    <FileText className="w-4 h-4 text-emerald-600" />
                    <span>📦 سجل أوامر التوريد والصرف والنقل</span>
                  </Link>

                  {user?.role === 'admin' && (
                    <Link 
                      href="/reports/matrix" 
                      onClick={() => setOpenToolsMenu(false)}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 text-slate-800 text-sm font-bold border-b border-slate-100 transition-colors"
                    >
                      <Layers className="w-4 h-4 text-indigo-600" />
                      <span>حصر شامل لكل المشاريع (Matrix)</span>
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() => { setShowLogsModal(true); setOpenToolsMenu(false); }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 text-slate-800 text-sm font-bold border-b border-slate-100 transition-colors text-right"
                  >
                    <History className="w-4 h-4 text-blue-600" />
                    <span>سجل التنقلات والعمليات</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setShowDuplicatesModal(true); setOpenToolsMenu(false); }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 text-slate-800 text-sm font-bold border-b border-slate-100 transition-colors text-right"
                  >
                    <CopyCheck className="w-4 h-4 text-amber-600" />
                    <span>فحص الأصول المكررة</span>
                  </button>

                  <Link
                    href="/assets/import"
                    onClick={() => setOpenToolsMenu(false)}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 text-slate-800 text-sm font-bold transition-colors"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    <span>استيراد أصول (Excel / PDF)</span>
                  </Link>
                </div>
              )}
            </div>

            {/* Export & Print Dropdown Menu */}
            <div className="relative export-dropdown-container">
              <button
                type="button"
                onClick={() => setOpenExportMenu(!openExportMenu)}
                className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm rounded-xl border border-slate-300 flex items-center gap-2 transition-all shadow-sm cursor-pointer"
              >
                <Printer className="w-4 h-4 text-slate-600" />
                <span>تصدير وطباعة</span>
                <ChevronDown className="w-4 h-4 text-slate-500 ml-1" />
              </button>

              {openExportMenu && (
                <div className="absolute left-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 py-2 text-right overflow-hidden" dir="rtl">
                  <button
                    type="button"
                    onClick={() => { window.print(); setOpenExportMenu(false); }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 text-slate-800 text-sm font-bold border-b border-slate-100 text-right"
                  >
                    <Printer className="w-4 h-4 text-slate-600" />
                    <span>طباعة السجل (A4)</span>
                  </button>

                  {user?.role === 'admin' && (
                    <>
                      <button
                        type="button"
                        onClick={() => { previewExcel(); setOpenExportMenu(false); }}
                        disabled={isGeneratingPreview}
                        className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-purple-50 text-purple-800 text-sm font-bold border-b border-slate-100 text-right disabled:opacity-50"
                      >
                        <Eye className="w-4 h-4 text-purple-600" />
                        <span>معاينة قبل التصدير</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => { exportToExcel(); setOpenExportMenu(false); }}
                        disabled={isExporting}
                        className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-emerald-50 text-emerald-800 text-sm font-bold text-right disabled:opacity-50"
                      >
                        <ArrowDownToLine className="w-4 h-4 text-emerald-600" />
                        <span>تصدير كملف Excel</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            <Link href="/materials/new" className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-800">+ {'\u0625\u0636\u0627\u0641\u0629 \u062e\u0627\u0645\u0629'}</Link>
            {/* Primary Action Button */}
            <Link href="/assets/new">
              <Button 
                variant="success" 
                className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-bold text-sm rounded-xl flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
              >
                <Plus className="w-5 h-5" />
                <span>إضافة أصل جديد</span>
              </Button>
            </Link>
          </div>
        </div>

        <Card className="print:shadow-none print:border-none print:bg-transparent">
          <CardHeader className="print:hidden">
            <div className="flex flex-wrap gap-4">
              <input
                type="text"
                placeholder="بحث ذكي بالاسم، الرقم التسلسلي، المعرف، العهدة، الملاحظات..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="flex-1 min-w-[250px] px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 placeholder-slate-400 font-medium"
              />

              <div className="relative projects-dropdown-container">
                <button
                  type="button"
                  onClick={() => setOpenProjectFilter(!openProjectFilter)}
                  className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white flex items-center justify-between min-w-[200px]"
                  disabled={projects.length === 1 && !!user?.siteId}
                >
                  <span className="truncate max-w-[150px]">
                    {selectedProjectIds.length === 0 
                      ? 'جميع المشاريع' 
                      : selectedProjectIds.length === 1 
                        ? projects.find((p: any) => p._id === selectedProjectIds[0])?.name || 'مشروع محدد'
                        : `${selectedProjectIds.length} مشاريع محددة`
                    }
                  </span>
                  <span className="text-slate-400 text-xs ml-2">▼</span>
                </button>
                {openProjectFilter && (
                  <div className="absolute z-50 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto py-1">
                    <label className="flex items-center gap-3 px-4 py-2 hover:bg-blue-50/60 cursor-pointer border-b border-slate-100 bg-slate-50/80 sticky top-0 z-10">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        checked={selectedProjectIds.length === 0}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedProjectIds([]);
                          }
                          setPage(1);
                        }}
                      />
                      <span className="text-sm font-bold text-blue-700">جميع المشاريع (تحديد الكل)</span>
                    </label>
                    {projects.map((p: any) => (
                      <label key={p._id} className="flex items-center gap-3 px-4 py-2 hover:bg-slate-50 cursor-pointer">
                        <input
                          type="checkbox"
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          checked={selectedProjectIds.includes(p._id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedProjectIds([...selectedProjectIds, p._id]);
                            } else {
                              setSelectedProjectIds(selectedProjectIds.filter(id => id !== p._id));
                            }
                            setPage(1);
                          }}
                        />
                        <span className="text-sm font-medium text-slate-700">{p.name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
              <div className="relative categories-dropdown-container">
                <button
                  type="button"
                  onClick={() => setOpenCategoryFilter(!openCategoryFilter)}
                  className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white flex items-center justify-between min-w-[200px]"
                >
                  <span className="truncate max-w-[150px]">
                    {selectedCategoryIds.length === 0 
                      ? 'جميع الفئات' 
                      : selectedCategoryIds.length === 1 
                        ? categories.find((c: any) => c._id === selectedCategoryIds[0])?.name || 'فئة محددة'
                        : `${selectedCategoryIds.length} فئات محددة`
                    }
                  </span>
                  <span className="text-slate-400 text-xs ml-2">▼</span>
                </button>
                {openCategoryFilter && (
                  <div className="absolute z-50 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto py-1">
                    <label className="flex items-center gap-3 px-4 py-2 hover:bg-blue-50/60 cursor-pointer border-b border-slate-100 bg-slate-50/80 sticky top-0 z-10">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        checked={selectedCategoryIds.length === 0}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedCategoryIds([]);
                          }
                          setPage(1);
                        }}
                      />
                      <span className="text-sm font-bold text-blue-700">جميع الفئات (تحديد الكل)</span>
                    </label>
                    {Array.from(new Map(categories.map((c: any) => [c.name, c])).values()).map((category: any) => {
                      const matchingCategoryIds = categories
                        .filter((c: any) => c.name === category.name)
                        .map((c: any) => c._id);
                      const isChecked = matchingCategoryIds.length > 0 && matchingCategoryIds.every((id: string) => selectedCategoryIds.includes(id));

                      return (
                        <label key={category._id} className="flex items-center gap-3 px-4 py-2 hover:bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                const newSet = Array.from(new Set([...selectedCategoryIds, ...matchingCategoryIds]));
                                setSelectedCategoryIds(newSet);
                              } else {
                                setSelectedCategoryIds(selectedCategoryIds.filter(id => !matchingCategoryIds.includes(id)));
                              }
                              setPage(1);
                            }}
                          />
                          <span className="text-sm font-medium text-slate-700">{category.name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
              <select
                value={selectedCondition}
                onChange={(e) => {
                  setSelectedCondition(e.target.value);
                  setPage(1);
                }}
                className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white"
              >
                <option value="">جميع الحالات</option>
                <option value="excellent">ممتاز</option>
                <option value="good">جيد</option>
                <option value="bad">سيء</option>
                <option value="needs_repair">يحتاج صيانة</option>
                <option value="scrapped">تالف / خردة</option>
              </select>
              <select
                value={selectedAssignment}
                onChange={(e) => {
                  setSelectedAssignment(e.target.value);
                  setPage(1);
                }}
                className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white"
              >
                <option value="">التخصيص (الكل)</option>
                <option value="stock">في المخزن (متاح)</option>
                <option value="custody">في عهدة (مسلّم)</option>
              </select>
              <Button variant="primary">بحث</Button>
            </div>
          </CardHeader>
          <CardBody>
            {assets.length > 0 ? (
              <div className="overflow-x-auto min-h-[300px]">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell header className="w-12 text-center">
                        <input 
                          type="checkbox" 
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          checked={assets.length > 0 && selectedIds.length === assets.length}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedIds(assets.map((a: any) => a._id));
                            else setSelectedIds([]);
                          }}
                        />
                      </TableCell>
                      <TableCell header>الاسم</TableCell>
                      <TableCell header>الفئة</TableCell>
                      <TableCell header>الرصيد</TableCell>
                      <TableCell header>الحالة</TableCell>
                      <TableCell header>العهدة الحالية</TableCell>
                      <TableCell header>الملاحظات</TableCell>
                      <TableCell header className="print:hidden">الإجراءات</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {assets.map((asset: any) => (
                      <TableRow key={asset._id} className="print:border-b print:border-slate-300">
                        <TableCell className="text-center">
                          <input 
                            type="checkbox" 
                            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            checked={selectedIds.includes(asset._id)}
                            onChange={(e) => {
                              if (e.target.checked) setSelectedIds(prev => [...prev, asset._id]);
                              else setSelectedIds(prev => prev.filter(id => id !== asset._id));
                            }}
                          />
                        </TableCell>
                        <TableCell className="font-semibold text-slate-800">
                          <div>{asset.name}</div>
                          {!asset.custodianName && !asset.currentCustodianId && <Link href={`/assets/${asset._id}/stock-card`} className="print:hidden text-xs font-bold text-blue-700 hover:underline">{'\u0643\u0627\u0631\u062a \u0627\u0644\u0635\u0646\u0641'}</Link>}
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/70 whitespace-nowrap">
                            🏷️ {typeof asset.categoryId === 'object' ? asset.categoryId?.name : asset.categoryName || asset.category || 'عام'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded">
                            {asset.quantity ?? 0}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span
                            className={`px-3 py-1 rounded text-sm font-bold whitespace-nowrap inline-block ${
                              asset.condition === 'good'
                                ? 'bg-green-100 text-green-800'
                                : asset.condition === 'excellent'
                                ? 'bg-blue-100 text-blue-800'
                                : asset.condition === 'bad'
                                ? 'bg-yellow-100 text-yellow-800'
                                : asset.condition === 'needs_repair'
                                ? 'bg-orange-100 text-orange-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {asset.condition === 'good' ? 'جيد' : asset.condition === 'excellent' ? 'ممتاز' : asset.condition === 'bad' ? 'سيء' : asset.condition === 'needs_repair' ? 'يحتاج صيانة' : 'تالف / خردة'}
                          </span>
                        </TableCell>
                        <TableCell className="font-bold text-slate-800">
                          {asset.currentCustodianId?.fullName || asset.custodianName || 'عهدة المشروع (المخزن)'}
                        </TableCell>
                        <TableCell className="font-medium text-slate-600">
                          {asset.notes || '-'}
                        </TableCell>
                        <TableCell className="print:hidden relative">
                          <div className="flex justify-center actions-dropdown-container">
                            <button
                              onClick={() => {
                                setOpenDropdownId(openDropdownId === asset._id ? null : asset._id);
                              }}
                              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                              <MoreVertical className="w-5 h-5" />
                            </button>
                            
                            {openDropdownId === asset._id && (
                              <div 
                                className="absolute left-6 top-10 w-48 bg-white border border-slate-200 rounded-xl shadow-xl z-50 flex flex-col py-1 overflow-hidden"
                              >
                                <Link
                                  href={`/transactions?assetId=${asset._id}&type=supply`}
                                  className="flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-50 transition-colors w-full text-right border-b border-slate-100"
                                  onClick={() => setOpenDropdownId(null)}
                                >
                                  <FileText className="w-4 h-4 text-emerald-600" />
                                  إنشاء أمر توريد / حركة جديد 📦
                                </Link>

                                <button
                                  className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-green-700 transition-colors w-full text-right"
                                  onClick={() => {
                                    setAssigningAsset(asset);
                                    setOpenDropdownId(null);
                                  }}
                                >
                                  <UserPlus className="w-4 h-4" />
                                  تسليم عهدة لموظف
                                </button>
                                
                                {(user?.role === 'admin' || user?.role === 'site_manager') && (
                                  <button
                                    className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-amber-700 transition-colors w-full text-right"
                                    onClick={() => {
                                      setWithdrawingAsset(asset);
                                      setOpenDropdownId(null);
                                    }}
                                  >
                                    <Minus className="w-4 h-4" />
                                    سحب من الأصل
                                  </button>
                                )}
                                
                                <Link 
                                  href={`/assets/${asset._id}`}
                                  className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-700 transition-colors w-full text-right"
                                  onClick={() => setOpenDropdownId(null)}
                                >
                                  <Eye className="w-4 h-4" />
                                  عرض التفاصيل
                                </Link>
                                
                                <Link 
                                  href={`/assets/${asset._id}/edit`}
                                  className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-700 transition-colors w-full text-right"
                                  onClick={() => setOpenDropdownId(null)}
                                >
                                  <Edit className="w-4 h-4" />
                                  تعديل البيانات
                                </Link>
                                
                                <button
                                  className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors w-full text-right border-t border-slate-100"
                                  onClick={() => {
                                    if (confirm('هل أنت متأكد من حذف هذا الأصل؟')) {
                                      deleteAsset.mutate(asset._id);
                                    }
                                    setOpenDropdownId(null);
                                  }}
                                >
                                  <Trash2 className="w-4 h-4" />
                                  حذف الأصل
                                </button>
                              </div>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {/* Pagination */}
                <div className="mt-6 flex justify-between items-center print:hidden">
                  <span className="text-slate-700 font-medium">
                    عرض {(page - 1) * 20 + 1} إلى {Math.min(page * 20, pagination.total)} من {pagination.total}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      disabled={page === 1}
                      onClick={() => setPage(page - 1)}
                      variant="secondary"
                    >
                      السابق
                    </Button>
                    <span className="px-4 py-2 font-medium text-slate-800">صفحة {page}</span>
                    <Button
                      disabled={page >= pagination.pages}
                      onClick={() => setPage(page + 1)}
                      variant="secondary"
                    >
                      التالي
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-slate-600 font-medium">لم يتم العثور على أصول</p>
            )}

            {/* Print Summary Statistics */}
            {assets.length > 0 && (
              <div className="hidden print:block mt-8 p-6 border-2 border-slate-800 rounded-xl" dir="rtl">
                <h3 className="text-lg font-black text-slate-900 mb-4 text-right border-b pb-2">ملخص حالات الأصول (في هذه الصفحة):</h3>
                <div className="grid grid-cols-5 gap-4 text-center">
                  <div className="p-3 border border-slate-300 rounded-lg bg-slate-100">
                    <div className="text-slate-600 text-sm font-bold mb-1">إجمالي المعروض</div>
                    <div className="text-2xl font-black text-slate-900">{printStats.total}</div>
                  </div>
                  <div className="p-3 border border-blue-200 rounded-lg bg-blue-50">
                    <div className="text-blue-700 text-sm font-bold mb-1">ممتاز</div>
                    <div className="text-2xl font-black text-blue-900">{printStats.excellent}</div>
                  </div>
                  <div className="p-3 border border-green-200 rounded-lg bg-green-50">
                    <div className="text-green-700 text-sm font-bold mb-1">جيد</div>
                    <div className="text-2xl font-black text-green-900">{printStats.good}</div>
                  </div>
                  <div className="p-3 border border-orange-200 rounded-lg bg-orange-50">
                    <div className="text-orange-700 text-sm font-bold mb-1">يحتاج صيانة</div>
                    <div className="text-2xl font-black text-orange-900">{printStats.needs_repair}</div>
                  </div>
                  <div className="p-3 border border-red-200 rounded-lg bg-red-50">
                    <div className="text-red-700 text-sm font-bold mb-1">سيء / تالف</div>
                    <div className="text-2xl font-black text-red-900">{printStats.bad}</div>
                  </div>
                </div>
                <div className="mt-4 text-left text-sm text-slate-500 font-bold">
                  إجمالي جميع السجلات في النظام لهذه الفلترة: {pagination.total} سجل
                </div>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Assign Custody Modal */}
        {assigningAsset && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4" dir="rtl">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                  <UserPlus className="w-6 h-6 text-blue-600" />
                  تسليم عهدة: {assigningAsset.name}
                </h3>
                <button onClick={() => setAssigningAsset(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await transferCustody.mutateAsync({
                      assetId: assigningAsset._id,
                      toProjectId: toProjectId || undefined,
                      toUserName,
                      notes: transferNotes || 'إسناد عهدة من سجل الأصول',
                      transferQuantity: assigningAsset.quantity > 0 ? parseFloat(transferQuantity) : undefined,
                    });
                    setAssigningAsset(null);
                  } catch (error) {
                    alert('فشلت عملية الإسناد');
                  }
                }} 
                className="p-6 space-y-4 text-right"
              >
                {assigningAsset.quantity > 0 && (
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">
                      الكمية المراد تسليمها (الرصيد الكلي المتاح: {assigningAsset.quantity})
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0.001"
                      max={assigningAsset.quantity}
                      value={transferQuantity}
                      onChange={(e) => {
                        setTransferQuantity(e.target.value);
                      }}
                      required
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-center focus:ring-2 focus:ring-blue-500 font-bold text-slate-800"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    نقل إلى مشروع (اختياري)
                  </label>
                  <select
                    value={toProjectId}
                    onChange={(e) => {
                      setToProjectId(e.target.value);
                      setToUserName('');
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-right bg-white focus:ring-2 focus:ring-blue-500 font-medium text-slate-800"
                  >
                    <option value="">نفس المشروع الحالي</option>
                    {projects.map((proj: any) => (
                      <option key={proj._id} value={proj._id}>{proj.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    اسم الموظف المستلم
                  </label>
                  <select
                    value={toUserName}
                    onChange={(e) => setToUserName(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-right bg-white focus:ring-2 focus:ring-blue-500 font-bold text-slate-800"
                  >
                    <option value="">-- اختر الموظف المستلم --</option>
                    <option value="المخزن">إرجاع إلى عهدة المشروع (المخزن)</option>
                    {toProjectId ? (
                      <>
                        <optgroup label="── موظفو المشروع المحدد ──">
                          {(allEmployeesData?.data || []).filter((emp: any) => 
                            (emp.projectId?._id || emp.projectId) === toProjectId ||
                            (emp.projectIds && emp.projectIds.some((p: any) => (p._id || p) === toProjectId))
                          ).map((emp: any) => (
                            <option key={emp._id} value={emp.name}>
                              👤 {emp.name} {emp.isOffice ? '(مكتب/مخزن/جهة)' : ''}
                            </option>
                          ))}
                        </optgroup>
                        {showOtherEmployeesSingle && (
                          <optgroup label="── موظفو المشاريع الأخرى ──">
                            {(allEmployeesData?.data || []).filter((emp: any) => 
                              (emp.projectId?._id || emp.projectId) !== toProjectId &&
                              (!emp.projectIds || !emp.projectIds.some((p: any) => (p._id || p) === toProjectId))
                            ).map((emp: any) => (
                              <option key={emp._id} value={emp.name}>
                                👤 {emp.name} ({emp.projectId?.name || 'مشروع آخر'})
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </>
                    ) : (
                      (allEmployeesData?.data || []).map((emp: any) => (
                        <option key={emp._id} value={emp.name}>
                          👤 {emp.name} {emp.isOffice ? '(مكتب/مخزن/جهة)' : ''} {emp.projectId?.name ? `(${emp.projectId.name})` : ''}
                        </option>
                      ))
                    )}
                  </select>

                  {toProjectId && (
                    <label className="flex items-center gap-2 mt-2 text-xs font-bold text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showOtherEmployeesSingle}
                        onChange={(e) => setShowOtherEmployeesSingle(e.target.checked)}
                        className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                      />
                      <span>عرض موظفي المشاريع الأخرى أيضاً</span>
                    </label>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    سبب التسليم / ملاحظات
                  </label>
                  <textarea
                    value={transferNotes}
                    onChange={(e) => setTransferNotes(e.target.value)}
                    placeholder="ملاحظات حول تسليم العهدة..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 text-right"
                    rows={3}
                  />
                </div>
                
                <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                  <Button type="button" variant="secondary" onClick={() => setAssigningAsset(null)}>
                    إلغاء
                  </Button>
                  <Button type="submit" variant="success" disabled={transferCustody.isPending}>
                    {transferCustody.isPending ? 'جاري الإسناد...' : 'تأكيد التسليم'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Withdraw Asset Modal */}
        {withdrawingAsset && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4" dir="rtl">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                  <Minus className="w-6 h-6 text-amber-600" />
                  سحب من الأصل: {withdrawingAsset.name}
                </h3>
                <button onClick={() => setWithdrawingAsset(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!withdrawReason.trim()) {
                    alert('الرجاء إدخال سبب السحب (حقل إجباري)');
                    return;
                  }
                  try {
                    await withdrawAsset.mutateAsync({
                      assetId: withdrawingAsset._id,
                      quantity: parseFloat(withdrawQuantity),
                      reason: withdrawReason.trim(),
                    });
                    setWithdrawingAsset(null);
                  } catch (error: any) {
                    alert(error.response?.data?.message || 'فشلت عملية السحب');
                  }
                }} 
                className="p-6 space-y-4 text-right"
              >
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    الكمية المراد سحبها (الرصيد الكلي المتاح: {withdrawingAsset.quantity || 1})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.001"
                    max={withdrawingAsset.quantity || 1}
                    value={withdrawQuantity}
                    onChange={(e) => {
                      setWithdrawQuantity(e.target.value);
                    }}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-center focus:ring-2 focus:ring-blue-500 font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    سبب السحب <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={withdrawReason}
                    onChange={(e) => setWithdrawReason(e.target.value)}
                    required
                    placeholder="اكتب سبب السحب بالتفصيل (إجباري)..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 text-right"
                    rows={3}
                  />
                </div>
                
                <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                  <Button type="button" variant="secondary" onClick={() => setWithdrawingAsset(null)}>
                    إلغاء
                  </Button>
                  <Button type="submit" variant="danger" disabled={withdrawAsset.isPending}>
                    {withdrawAsset.isPending ? 'جاري السحب...' : 'تأكيد السحب'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Excel Preview Modal */}
        {showPreview && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4" dir="rtl">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                  <Eye className="w-6 h-6 text-purple-600" />
                  معاينة ملف Excel الذكي
                </h3>
                <button onClick={() => setShowPreview(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-auto p-6">
                {/* Rule-based smart grouping control */}
                <div className="mb-6 bg-gradient-to-r from-purple-900 via-indigo-900 to-blue-950 text-white p-5 rounded-2xl border border-purple-800 shadow-md flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-purple-500/20 text-purple-300 border border-purple-400/30 flex items-center justify-center font-bold text-2xl">
                      🤖
                    </div>
                    <div>
                      <h4 className="font-black text-amber-300 text-lg flex items-center gap-2">
                        التجميع الذكي بالأقسام (قواعد ثابتة)
                        <span className="text-xs bg-purple-500/40 text-purple-200 border border-purple-400/30 px-2 py-0.5 rounded-full font-bold">مفعّل</span>
                      </h4>
                      <p className="text-xs text-slate-300 font-semibold mt-0.5">
                        يطابق النظام أسماء الأصول مع قواعد تصنيف ثابتة، ثم يجمع الأصناف المتشابهة (مثل: الميزان والقامة والحامل) تحت القسم المناسب.
                      </p>
                    </div>
                  </div>
                  <label className="flex items-center gap-3 bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2.5 rounded-xl cursor-pointer transition-all">
                    <input
                      type="checkbox"
                      checked={useSmartGrouping}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setUseSmartGrouping(checked);
                        if (rawAssetsForExport.length > 0) {
                          updatePreviewData(rawAssetsForExport, checked);
                        }
                      }}
                      className="w-5 h-5 rounded text-purple-600 focus:ring-purple-500 cursor-pointer"
                    />
                    <span className="text-sm font-bold text-white">تفعيل الترتيب والتجميع الذكي</span>
                  </label>
                </div>

                {/* Project Name Input */}
                <div className="mb-6 bg-purple-50 p-4 rounded-xl border border-purple-200">
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    اسم المشروع (سيظهر في رأس التقرير واسم الملف)
                  </label>
                  <input
                    type="text"
                    value={projectNameForExport}
                    onChange={(e) => setProjectNameForExport(e.target.value)}
                    placeholder="أدخل اسم المشروع..."
                    className="w-full px-4 py-2 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 text-slate-900 font-medium"
                  />
                </div>

                {/* Dynamic Signatories Section */}
                <div className="mb-6 bg-blue-50/80 p-4 rounded-xl border border-blue-200">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                      قسم التوقيعات ({signatories.length} موقّع)
                    </h4>
                    {signatories.length < 5 && (
                      <button
                        type="button"
                        onClick={() => setSignatories([...signatories, { name: '', title: '' }])}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        إضافة موقّع جديد
                      </button>
                    )}
                  </div>

                  <div className={`grid grid-cols-1 ${signatories.length === 1 ? 'md:grid-cols-1 max-w-md mx-auto' : signatories.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'} gap-4`}>
                    {signatories.map((sig, idx) => (
                      <div key={idx} className="bg-white p-3.5 rounded-xl border border-blue-100 shadow-sm relative group">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-blue-900 bg-blue-100/70 px-2 py-0.5 rounded">
                            الموقع {idx + 1}
                          </span>
                          {signatories.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const updated = signatories.filter((_, i) => i !== idx);
                                setSignatories(updated);
                              }}
                              className="text-slate-400 hover:text-red-600 p-1 rounded-md transition-colors cursor-pointer"
                              title="حذف هذا الموقع"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <div className="space-y-2">
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">الاسم</label>
                            <input
                              type="text"
                              value={sig.name}
                              onChange={(e) => {
                                const updated = [...signatories];
                                updated[idx].name = e.target.value;
                                setSignatories(updated);
                              }}
                              placeholder="الاسم..."
                              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">الوظيفة</label>
                            <input
                              type="text"
                              value={sig.title}
                              onChange={(e) => {
                                const updated = [...signatories];
                                updated[idx].title = e.target.value;
                                setSignatories(updated);
                              }}
                              placeholder="الوظيفة..."
                              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Sheet Top Header Preview */}
                <div className="mb-4 p-5 bg-gradient-to-r from-slate-900 to-blue-950 text-white rounded-2xl border border-slate-700 text-right flex flex-wrap justify-between items-center gap-4 shadow-md">
                  <div>
                    <h4 className="text-xl font-black text-amber-400">
                      {projectNameForExport || (selectedProjectIds.length === 1 ? (projects.find((p: any) => String(p._id) === String(selectedProjectIds[0]))?.name || 'مشروع محدد') : 'جميع المشاريع')}
                    </h4>
                    <p className="text-sm font-bold text-slate-200 mt-1">
                      شركة أوميجا للمقاولات والتجارة
                    </p>
                    <div className="text-xs font-semibold text-blue-200 mt-2">
                      تاريخ الجرد: {new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                  </div>
                </div>

                <div className="mb-4 text-sm text-slate-600 font-bold flex flex-wrap justify-between items-center gap-2 bg-amber-50/80 border border-amber-200 p-3 rounded-xl">
                  <span className="text-amber-900 text-xs sm:text-sm flex items-center gap-1.5 font-bold">
                    💡 <b>تنويه تفاعلي:</b> يمكنك سحب وإفلات أي صف أو قسم (🖐️ <b>Drag & Drop</b>) أو استخدام الأسهم (⬆️/⬇️)، وتعديل العناوين مباشرة قبل التصدير.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveOrderToDB}
                      disabled={reorderAssetsMutation.isPending}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                      title="حفظ هذا الترتيب والتعديلات في قاعدة البيانات للنظام بالكامل"
                    >
                      {saveSuccessMsg ? (
                        <>
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-200" />
                          تم الحفظ في DB!
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          {reorderAssetsMutation.isPending ? 'جاري الحفظ...' : 'حفظ الترتيب في DB'}
                        </>
                      )}
                    </button>
                    <span className="text-xs text-amber-800 font-extrabold bg-amber-200/70 px-2.5 py-1 rounded-md">إجمالي السجلات: {previewData.filter(r => !r.isHeader).length} سجل</span>
                  </div>
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-xl shadow-sm">
                  <table className="w-full text-right border-collapse border border-slate-200">
                    <thead className="bg-slate-800 text-white border-b border-slate-900">
                      <tr>
                        <th className="px-2 py-2.5 font-bold text-white text-xs border-l-2 border-slate-950 bg-slate-900 text-center w-20">ترتيب / إجراءات</th>
                        <th className="px-3 py-2.5 font-bold text-white text-sm border-l-2 border-slate-950 bg-slate-900 text-center w-14">م</th>
                        <th className="px-4 py-2.5 font-bold text-white text-sm">اسم الأصل (قابل للتعديل)</th>
                        <th className="px-3 py-2.5 font-bold text-white text-sm text-center w-24">الرصيد</th>
                        <th className="px-4 py-2.5 font-bold text-white text-sm">الفئة الذكية</th>
                        <th className="px-4 py-2.5 font-bold text-white text-sm">العهدة الحالية (المسؤول)</th>
                        <th className="px-4 py-2.5 font-bold text-white text-sm">الملاحظات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewData.map((row, index) => {
                        const isDragging = draggedIndex === index;
                        const isDragOver = dragOverIndex === index;

                        if (row.isHeader) {
                          return (
                            <tr
                              key={`hdr-${index}`}
                              draggable={true}
                              onDragStart={(e) => handleDragStart(e, index)}
                              onDragOver={(e) => handleDragOver(e, index)}
                              onDrop={(e) => handleDrop(e, index)}
                              onDragEnd={handleDragEnd}
                              className={`transition-all ${isDragging
                                ? 'opacity-40 bg-purple-200 border-2 border-dashed border-purple-500'
                                : isDragOver
                                  ? 'border-y-2 border-indigo-600 bg-purple-200/80 scale-[1.002]'
                                  : 'bg-purple-100/90 text-purple-950 font-bold border-y border-purple-200'
                                }`}
                            >
                              <td className="px-2 py-2 text-center border-l border-purple-200 bg-purple-200/60">
                                <div className="flex items-center justify-center gap-1">
                                  <span title="اسحب لتحريك القسم بالكامل" className="cursor-grab active:cursor-grabbing p-1 text-purple-700 hover:text-purple-900 hover:bg-purple-300 rounded">
                                    <GripVertical className="w-4 h-4" />
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => movePreviewRowUp(index)}
                                    disabled={index === 0}
                                    title="تحريك لأعلى"
                                    className="p-1 text-purple-800 hover:bg-purple-300 rounded disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => movePreviewRowDown(index)}
                                    disabled={index === previewData.length - 1}
                                    title="تحريك لأسفل"
                                    className="p-1 text-purple-800 hover:bg-purple-300 rounded disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deletePreviewRow(index)}
                                    title="حذف قسم التقرير"
                                    className="p-1 text-red-600 hover:bg-red-200 rounded cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                              <td colSpan={6} className="px-4 py-2 text-sm text-purple-950 border-l-2 border-slate-900 bg-purple-100">
                                <div className="flex items-center gap-2 font-bold text-purple-900">
                                  <Sparkles className="w-4 h-4 text-purple-700 shrink-0" />
                                  <span className="text-xs text-purple-700 font-semibold shrink-0">عنوان القسم:</span>
                                  <input
                                    type="text"
                                    value={row.title}
                                    onChange={(e) => updatePreviewCategoryTitle(index, e.target.value)}
                                    className="bg-white/90 text-purple-950 font-bold px-2 py-0.5 rounded border border-purple-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 w-full max-w-md"
                                  />
                                </div>
                              </td>
                            </tr>
                          );
                        }
                        return (
                          <tr
                            key={index}
                            draggable={true}
                            onDragStart={(e) => handleDragStart(e, index)}
                            onDragOver={(e) => handleDragOver(e, index)}
                            onDrop={(e) => handleDrop(e, index)}
                            onDragEnd={handleDragEnd}
                            className={`transition-all ${isDragging
                              ? 'opacity-40 bg-indigo-50 border-2 border-dashed border-indigo-400'
                              : isDragOver
                                ? 'border-y-2 border-indigo-600 bg-indigo-50 scale-[1.002]'
                                : index % 2 === 0
                                  ? 'bg-white hover:bg-slate-50'
                                  : 'bg-slate-50/50 hover:bg-slate-100/50'
                              }`}
                          >
                            <td className="px-2 py-2 text-center border-l border-slate-200 bg-slate-100/50">
                              <div className="flex items-center justify-center gap-1">
                                <span title="اسحب لإعادة الترتيب (Drag & Drop)" className="cursor-grab active:cursor-grabbing p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded">
                                  <GripVertical className="w-4 h-4" />
                                </span>
                                <button
                                  type="button"
                                  onClick={() => movePreviewRowUp(index)}
                                  disabled={index === 0}
                                  title="تحريك الصف لأعلى"
                                  className="p-1 text-slate-600 hover:bg-slate-200 rounded disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => movePreviewRowDown(index)}
                                  disabled={index === previewData.length - 1}
                                  title="تحريك الصف لأسفل"
                                  className="p-1 text-slate-600 hover:bg-slate-200 rounded disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deletePreviewRow(index)}
                                  title="حذف الصف من التقرير"
                                  className="p-1 text-red-600 hover:bg-red-100 rounded cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                            <td className="px-3 py-2 text-sm font-bold text-slate-800 border-l-2 border-slate-900 bg-slate-100/80 text-center">{row['م']}</td>
                            <td className="px-3 py-1.5 text-sm font-semibold text-slate-900">
                              <input
                                type="text"
                                value={row['اسم الأصل'] || ''}
                                onChange={(e) => updatePreviewRowCell(index, 'اسم الأصل', e.target.value)}
                                className="w-full bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none px-1 py-0.5 font-semibold text-slate-900 text-sm"
                              />
                            </td>
                            <td className="px-2 py-1.5 text-sm font-bold text-blue-700 text-center">
                              <input
                                type="number"
                                step="any"
                                min="0.001"
                                value={row['الرصيد'] !== undefined ? row['الرصيد'] : 1}
                                onChange={(e) => updatePreviewRowCell(index, 'الرصيد', e.target.value === '' ? '' : (parseFloat(e.target.value) || 0))}
                                className="w-16 text-center bg-blue-50 text-blue-800 font-bold px-1 py-0.5 rounded border border-blue-200 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                              />
                            </td>
                            <td className="px-4 py-2 text-xs">
                              <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200 inline-flex items-center gap-1 font-medium">
                                {row['الفئة الذكية']}
                              </span>
                            </td>
                            <td className="px-3 py-1.5 text-sm font-medium text-slate-700">
                              <input
                                type="text"
                                value={row['العهدة الحالية (المسؤول)'] || ''}
                                onChange={(e) => updatePreviewRowCell(index, 'العهدة الحالية (المسؤول)', e.target.value)}
                                className="w-full bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none px-1 py-0.5 font-medium text-slate-700 text-sm"
                              />
                            </td>
                            <td className="px-3 py-1.5 text-sm text-slate-500 font-normal">
                              <input
                                type="text"
                                value={row['الملاحظات'] || ''}
                                onChange={(e) => updatePreviewRowCell(index, 'الملاحظات', e.target.value)}
                                className="w-full bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none px-1 py-0.5 text-slate-600 text-sm"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="p-5 border-t border-slate-200 bg-slate-50/80 flex flex-wrap justify-between items-center gap-3">
                <Button variant="secondary" onClick={() => setShowPreview(false)} className="px-4 font-bold">
                  إغلاق
                </Button>

                <div className="flex flex-wrap items-center gap-2">
                  {/* PDF Print Button */}
                  <button
                    type="button"
                    onClick={handlePrintPDF}
                    className="px-4 py-2.5 bg-gradient-to-r from-blue-700 to-indigo-800 hover:from-blue-800 hover:to-indigo-900 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    طباعة PDF
                  </button>

                  {/* Download PDF Button */}
                  <button
                    type="button"
                    onClick={handleDownloadPDF}
                    className="px-4 py-2.5 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-700 hover:to-rose-800 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer"
                    title="تنزيل ملف PDF حقيقي"
                  >
                    <ArrowDownToLine className="w-4 h-4" />
                    تصدير PDF ⬇️
                  </button>

                  {/* Word Export Button */}
                  <button
                    type="button"
                    onClick={handleExportWord}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    مستند Word (.doc)
                  </button>

                  {/* Editable XLSX Button */}
                  <button
                    type="button"
                    onClick={handleExportNativeXLSX}
                    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                    title="تصدير ملف Excel ثنائي مجرد يفتح للتعديل والحفظ المباشر بدون قراءة فقط"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    Excel قابل للتعديل (.xlsx)
                  </button>

                  {/* Save Order to Database Button */}
                  <button
                    type="button"
                    onClick={handleSaveOrderToDB}
                    disabled={reorderAssetsMutation.isPending}
                    className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-50"
                    title="حفظ الترتيب والتعديلات الحالية بشكل دائم في قاعدة البيانات للمشروع"
                  >
                    {saveSuccessMsg ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-200" />
                        تم حفظ الترتيب في DB!
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        {reorderAssetsMutation.isPending ? 'جاري الحفظ...' : 'حفظ الترتيب في DB'}
                      </>
                    )}
                  </button>

                  {/* Colored XLS Button */}
                  <button
                    type="button"
                    onClick={exportToExcel}
                    className="px-4 py-2.5 bg-purple-700 hover:bg-purple-800 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                    title="تصدير ملف Excel ملون بالكامل"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    Excel ملون (.xls)
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bulk Delete Confirmation Modal */}
        {showBulkDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4" dir="rtl">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100 animate-in fade-in zoom-in duration-200">
              <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-red-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold">
                    <Trash2 className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">تأكيد حذف الأصول المحددة</h3>
                </div>
                <button
                  onClick={() => setShowBulkDeleteModal(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4 text-right">
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
                  <div className="p-1 text-amber-600 shrink-0 text-xl font-bold">⚠️</div>
                  <div>
                    <h4 className="font-bold text-amber-900 text-base mb-1">
                      أنت على وشك حذف {selectedIds.length} عنصر!
                    </h4>
                    <p className="text-sm text-amber-800 font-medium">
                      تأكيد الحذف سيقوم بنقل وإخفاء جميع العناصر المحددة ({selectedIds.length} عنصر) من سجل الأصول.
                    </p>
                  </div>
                </div>

                <div>
                  <h5 className="font-bold text-slate-700 text-sm mb-2">قائمة الأصول المستهدفة بالحذف ({selectedIds.length}):</h5>
                  <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-slate-50 p-2">
                    {assets
                      .filter((a: any) => selectedIds.includes(a._id))
                      .map((asset: any, idx: number) => (
                        <div key={asset._id} className="py-2 px-3 flex justify-between items-center text-sm">
                          <span className="font-semibold text-slate-800">{idx + 1}. {asset.name}</span>
                          <span className="text-xs text-slate-500 font-mono bg-white px-2 py-0.5 rounded border border-slate-200">{asset.systemId}</span>
                        </div>
                      ))}
                    {selectedIds.length > assets.filter((a: any) => selectedIds.includes(a._id)).length && (
                      <div className="p-2 text-center text-xs text-slate-500 font-bold bg-slate-100 rounded">
                        + {selectedIds.length - assets.filter((a: any) => selectedIds.includes(a._id)).length} عناصر إضافية مضافة من صفحات أخرى
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 p-6 bg-slate-50 border-t border-slate-100">
                <Button
                  variant="secondary"
                  onClick={() => setShowBulkDeleteModal(false)}
                  disabled={bulkDeleteAssets.isPending}
                  className="px-5 py-2.5 font-semibold"
                >
                  إلغاء
                </Button>
                <Button
                  variant="danger"
                  disabled={bulkDeleteAssets.isPending}
                  onClick={async () => {
                    try {
                      await bulkDeleteAssets.mutateAsync(selectedIds);
                      setSelectedIds([]);
                      setShowBulkDeleteModal(false);
                    } catch (err: any) {
                      alert('حدث خطأ أثناء حذف العناصر المحددة');
                    }
                  }}
                  className="px-6 py-2.5 font-bold bg-red-600 hover:bg-red-700 text-white shadow-md shadow-red-500/20 flex items-center gap-2"
                >
                  {bulkDeleteAssets.isPending ? 'جاري الحذف...' : `تأكيد مسح (${selectedIds.length}) عنصر`}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Bulk Custody & Project Transfer Modal */}
        {showBulkTransferModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-xl w-full flex flex-col overflow-hidden shadow-2xl border border-slate-100 animate-in fade-in zoom-in duration-200">

              {/* Header */}
              <div className="p-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold">
                    <ArrowUpFromLine className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">نقل العهدة والأصول جماعياً</h3>
                    <p className="text-xs text-slate-400">تحويل ({selectedIds.length}) عنصر محدد إلى مشروع أو مسؤول جديد</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowBulkTransferModal(false)}
                  className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Body */}
              <div className="p-6 space-y-5 bg-slate-50/50">
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                  <p className="text-xs text-amber-800 font-bold">
                    سيتم تطبيق التغييرات على جميع العناصر المحددة ({selectedIds.length} عنصر) وإنشاء سجلات حركة عهدة موثقة لكل منها.
                  </p>
                </div>

                {/* Target Project Dropdown */}
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">
                    المشروع المستهدف (اختياري)
                  </label>
                  <select
                    value={bulkTargetProjectId}
                    onChange={(e) => setBulkTargetProjectId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 text-slate-900 shadow-sm"
                  >
                    <option value="">-- الإبقاء على المشاريع الحالية دون تغيير --</option>
                    {projects.map((p: any) => (
                      <option key={p._id} value={p._id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                {/* Target Custodian Dropdown */}
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">
                    المسؤول / العهدة المستهدفة
                  </label>
                  <div className="space-y-2">
                    <select
                      value={bulkTargetUserName}
                      onChange={(e) => setBulkTargetUserName(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500 text-slate-900 shadow-sm"
                    >
                      <option value="">-- العودة إلى عهدة المشروع / المخزن الرئيسي (بدون مسئول) --</option>
                      {bulkTargetProjectId ? (
                        <>
                          <optgroup label="── موظفو المشروع المستهدف ──">
                            {(allEmployeesData?.data || []).filter((emp: any) => 
                              (emp.projectId?._id || emp.projectId) === bulkTargetProjectId ||
                              (emp.projectIds && emp.projectIds.some((p: any) => (p._id || p) === bulkTargetProjectId))
                            ).map((emp: any) => (
                              <option key={emp._id} value={emp.name}>
                                👤 {emp.name} {emp.jobTitle ? `(${emp.jobTitle})` : ''}
                              </option>
                            ))}
                          </optgroup>
                          {showOtherEmployeesBulk && (
                            <optgroup label="── موظفو المشاريع الأخرى ──">
                              {(allEmployeesData?.data || []).filter((emp: any) => 
                                (emp.projectId?._id || emp.projectId) !== bulkTargetProjectId &&
                                (!emp.projectIds || !emp.projectIds.some((p: any) => (p._id || p) === bulkTargetProjectId))
                              ).map((emp: any) => (
                                <option key={emp._id} value={emp.name}>
                                  👤 {emp.name} ({emp.projectId?.name || 'مشروع آخر'})
                                </option>
                              ))}
                            </optgroup>
                          )}
                        </>
                      ) : (
                        (allEmployeesData?.data || []).map((emp: any) => (
                          <option key={emp._id} value={emp.name}>
                            👤 {emp.name} {emp.jobTitle ? `(${emp.jobTitle})` : ''} {emp.projectId?.name ? `(${emp.projectId.name})` : ''}
                          </option>
                        ))
                      )}
                    </select>

                    {bulkTargetProjectId && (
                      <label className="flex items-center gap-2 mt-2 text-xs font-bold text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showOtherEmployeesBulk}
                          onChange={(e) => setShowOtherEmployeesBulk(e.target.checked)}
                          className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                        />
                        <span>عرض موظفي المشاريع الأخرى أيضاً</span>
                      </label>
                    )}
                    <input
                      type="text"
                      placeholder="أو اكتب اسم مسؤول/جهة أخرى يدويًا..."
                      value={bulkTargetUserName}
                      onChange={(e) => setBulkTargetUserName(e.target.value)}
                      className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 text-slate-800"
                    />
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">
                    سبب النقل / ملاحظات حركة العهدة
                  </label>
                  <textarea
                    rows={3}
                    placeholder="مثال: نقل عهدة جماعي لموقع مشروع جديد بناءً على محضر تسليم..."
                    value={bulkTransferNotes}
                    onChange={(e) => setBulkTransferNotes(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 text-slate-900 shadow-sm"
                  />
                </div>
              </div>

              {/* Actions Footer */}
              <div className="flex items-center justify-end gap-3 p-5 bg-slate-100 border-t border-slate-200">
                <Button
                  variant="secondary"
                  onClick={() => setShowBulkTransferModal(false)}
                  disabled={bulkTransferCustody.isPending}
                  className="px-5 py-2.5 font-semibold cursor-pointer"
                >
                  إلغاء
                </Button>
                <Button
                  variant="primary"
                  disabled={bulkTransferCustody.isPending}
                  onClick={async () => {
                    if (!bulkTargetProjectId && bulkTargetUserName === undefined) {
                      alert('يرجى تحديد مشروع مستهدف أو مسئول عهدة على الأقل');
                      return;
                    }
                    try {
                      await bulkTransferCustody.mutateAsync({
                        assetIds: selectedIds,
                        toProjectId: bulkTargetProjectId || undefined,
                        toUserName: bulkTargetUserName,
                        notes: bulkTransferNotes || undefined,
                      });
                      setSelectedIds([]);
                      setShowBulkTransferModal(false);
                      setBulkTargetProjectId('');
                      setBulkTargetUserName('');
                      setBulkTransferNotes('');
                    } catch (err: any) {
                      alert(err.response?.data?.message || 'حدث خطأ أثناء نقل الأصول الجماعي');
                    }
                  }}
                  className="px-6 py-2.5 font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-md shadow-amber-500/20 flex items-center gap-2 cursor-pointer"
                >

                  {bulkTransferCustody.isPending ? 'جاري النقل الجماعي...' : `تأكيد نقل (${selectedIds.length}) عنصر`}
                </Button>
              </div>
            </div>
          </div>
        )}


        {/* Duplicates Inspection Modal */}
        {showDuplicatesModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-slate-100 animate-in fade-in zoom-in duration-200">

              {/* Modal Header */}
              <div className="p-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">فحص وكشف الأصول المكررة</h3>
                    <p className="text-xs text-slate-400">تسهيل معالجة وحذف الأصول المسجلة بنفس الاسم أكثر من مرة</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowDuplicatesModal(false)}
                  className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/50">
                {duplicatesLoading ? (
                  <div className="py-12 text-center space-y-3">
                    <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="text-sm font-bold text-slate-600">جاري فحص قاعدة البيانات بحثاً عن أسماء الأصول المكررة...</p>
                  </div>
                ) : !duplicatesData?.data || duplicatesData.data.length === 0 ? (
                  <div className="py-12 px-6 text-center bg-emerald-50/70 border border-emerald-200/80 rounded-2xl space-y-2">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-xl font-bold">
                      ✓
                    </div>
                    <h4 className="text-lg font-bold text-emerald-900">لا توجد أية أصول مكررة!</h4>
                    <p className="text-sm text-emerald-700 font-medium max-w-md mx-auto">
                      جميع الأصول في النظام تملك أسماء فريدة ومميزة، لا يوجد أي اسم أصل مكتوب أكثر من مرة.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                        <div>
                          <p className="text-sm font-bold text-amber-900">
                            تم اكتشاف {duplicatesData.totalDuplicateGroups} مجموعة أسماء مكررة في النظام
                          </p>
                          <p className="text-xs text-amber-700 font-medium">
                            استعرض المكررات أدناه ويمكنك معالجة وحذف أي نسخة مكررة بضغطة زر.
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        onClick={() => refetchDuplicates()}
                        className="text-xs bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 font-bold px-3 py-1.5"
                      >
                        إعادة الفحص 🔄
                      </Button>
                    </div>

                    <div className="space-y-4">
                      {duplicatesData.data.map((group: any, idx: number) => (
                        <div key={idx} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                          <div className="bg-slate-100/80 px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 rounded-full bg-amber-500 text-white text-xs font-bold flex items-center justify-center">
                                {idx + 1}
                              </span>
                              <h4 className="font-bold text-slate-800 text-base">{group.originalName}</h4>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="bg-amber-100 text-amber-800 text-xs px-2.5 py-1 rounded-full font-bold">
                                مكرر {group.count} مرات
                              </span>
                              <span className="bg-blue-50 text-blue-700 text-xs px-2.5 py-1 rounded-full font-bold">
                                إجمالي الرصيد: {group.totalQuantity}
                              </span>
                            </div>
                          </div>

                          <div className="divide-y divide-slate-100">
                            {group.assets.map((asset: any) => (
                              <div key={asset._id} className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                      {asset.systemId}
                                    </span>
                                    {asset.serialNumber && (
                                      <span className="font-mono text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                                        SN: {asset.serialNumber}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 font-medium">
                                    <span>الرصيد: <strong>{asset.quantity}</strong></span>
                                    <span>المشروع: <strong>{asset.projectId?.name || 'غير محدد'}</strong></span>
                                    <span>العهدة: <strong>{asset.currentCustodianId?.fullName || asset.custodianName || 'المخزن'}</strong></span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  <Link href={`/assets/${asset.systemId}`} target="_blank">
                                    <Button variant="secondary" className="px-3 py-1.5 text-xs font-bold flex items-center gap-1 border-slate-200">
                                      <Eye className="w-3.5 h-3.5" />
                                      عرض
                                    </Button>
                                  </Link>
                                  <Button
                                    variant="danger"
                                    onClick={async () => {
                                      if (confirm(`هل أنت تأكد من حذف هذا المكرر (${asset.systemId})؟`)) {
                                        try {
                                          await api.delete(`/assets/${asset._id}`);
                                          refetchDuplicates();
                                          refetchAssets();
                                        } catch (err) {
                                          alert('حدث خطأ أثناء الحذف');
                                        }
                                      }
                                    }}
                                    className="px-3 py-1.5 text-xs font-bold flex items-center gap-1 bg-red-50 text-red-600 border border-red-200 hover:bg-red-600 hover:text-white"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    حذف هذا المكرر
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-slate-100 border-t border-slate-200 flex items-center justify-end">
                <Button
                  variant="secondary"
                  onClick={() => setShowDuplicatesModal(false)}
                  className="px-6 py-2 font-bold"
                >
                  إغلاق
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* All Custody Logs Modal */}
        {showLogsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto" dir="rtl">
            <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200">
              {/* Header */}
              <div className="p-5 bg-gradient-to-r from-blue-900 to-slate-900 text-white flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-xl flex items-center gap-2">
                    <History className="w-6 h-6 text-blue-400" />
                    سجل جميع التنقلات والعمليات بالداتابيز
                  </h3>
                  <p className="text-xs text-blue-200 mt-1">يحتوي على كافة عمليات نقل العهدة والتغييرات المسجلة مع التاريخ والوقت والمشاريع.</p>
                </div>
                <button
                  onClick={() => setShowLogsModal(false)}
                  className="text-slate-300 hover:text-white p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto flex-1">
                {logsLoading ? (
                  <Loading />
                ) : allLogsData?.data && allLogsData.data.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHead>
                        <TableRow className="bg-slate-100 text-right">
                          <TableCell header>تاريخ ووقت العملية</TableCell>
                          <TableCell header>معرف / اسم الأصل</TableCell>
                          <TableCell header>من (المشروع / العهدة)</TableCell>
                          <TableCell header>إلى (المشروع / العهدة)</TableCell>
                          <TableCell header>الملاحظات / التفاصيل</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {allLogsData.data.map((log: any) => (
                          <TableRow key={log._id} className="hover:bg-slate-50 text-right">
                            <TableCell className="font-mono text-xs font-bold text-slate-700 dir-ltr">
                              {new Date(log.transferredAt || log.createdAt).toLocaleString('ar-EG', {
                                year: 'numeric',
                                month: 'numeric',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                              })}
                            </TableCell>
                            <TableCell className="font-bold text-blue-700">
                              <div>{log.assetId?.name || 'أصل سابق'}</div>
                              {log.assetId?.systemId && (
                                <div className="font-mono text-xs text-slate-500">{log.assetId.systemId}</div>
                              )}
                            </TableCell>
                            <TableCell className="text-slate-800 font-medium">
                              <div>{log.fromProjectId?.name || 'غير محدد'}</div>
                              <div className="text-xs text-slate-500">({log.fromUserName || 'المخزن'})</div>
                            </TableCell>
                            <TableCell className="text-slate-800 font-medium">
                              <div className="text-emerald-700 font-bold">{log.toProjectId?.name || 'غير محدد'}</div>
                              <div className="text-xs text-slate-500">({log.toUserName || 'المخزن'})</div>
                            </TableCell>
                            <TableCell className="text-slate-600 text-xs font-medium max-w-xs">
                              {log.notes || '-'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-500 font-bold">لا توجد عمليات نقل مسجلة في النظام</div>
                )}
              </div>

              {/* Footer / Pagination */}
              <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
                <span className="text-xs text-slate-500 font-bold">
                  صفحة {logsPage} من {allLogsData?.pagination?.pages || 1} (إجمالي: {allLogsData?.pagination?.total || 0})
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    disabled={logsPage <= 1}
                    onClick={() => setLogsPage(prev => Math.max(1, prev - 1))}
                    className="text-xs px-3 py-1 font-bold"
                  >
                    السابق
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={logsPage >= (allLogsData?.pagination?.pages || 1)}
                    onClick={() => setLogsPage(prev => prev + 1)}
                    className="text-xs px-3 py-1 font-bold"
                  >
                    التالي
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => setShowLogsModal(false)}
                    className="text-xs px-4 py-1 font-bold bg-slate-200"
                  >
                    إغلاق
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== Bulk Category Change Modal ===== */}
        {showBulkCategoryModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-indigo-100 text-right dir-rtl animate-in fade-in zoom-in duration-200">
              <div className="flex justify-between items-center pb-4 border-b border-slate-100 mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                    <Tag className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-slate-900">تعديل الفئة لمجموعة أصول</h3>
                    <p className="text-xs text-slate-500 font-bold mt-0.5">تغيير فئة {selectedIds.length} عنصر دفعة واحدة</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowBulkCategoryModal(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">اختر الفئة الجديدة *</label>
                  <select
                    value={targetBulkCategoryId}
                    onChange={(e) => setTargetBulkCategoryId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 font-bold text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all"
                  >
                    <option value="">-- اختر الفئة المراد النقل إليها --</option>
                    {categories.map((cat: any) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name} {cat.projectId?.name ? `(${cat.projectId.name})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-3 border-t border-slate-100">
                <Button
                  variant="secondary"
                  onClick={() => setShowBulkCategoryModal(false)}
                  className="px-5 font-bold text-slate-600 hover:bg-slate-100"
                >
                  إلغاء
                </Button>
                <Button
                  variant="primary"
                  onClick={handleBulkCategoryUpdate}
                  disabled={bulkUpdateCategoryMutation.isPending || !targetBulkCategoryId}
                  className="px-6 font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 disabled:opacity-50"
                >
                  {bulkUpdateCategoryMutation.isPending ? 'جاري التعديل...' : `تأكيد تغيير فئة ${selectedIds.length} عنصر`}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>


  );
}

export default function AssetsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <AssetsContent />
    </Suspense>
  );
}
