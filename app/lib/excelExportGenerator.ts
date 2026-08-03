import * as XLSX from 'xlsx';
import { groupAssetsSmartly } from './smartAssetGrouper';

function escapeXML(str: any): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export interface SignatoryItem {
  name: string;
  title: string;
}

export interface ExcelExportOptions {
  projectName: string;
  companyName?: string;
  departmentName?: string;
  reportDate?: string;
  useSmartGrouping: boolean;
  assets: any[];
  signatories: SignatoryItem[];
  previewRows?: any[]; // Edited & reordered preview rows from modal
}

/**
 * Generates an HTML Spreadsheet (.xls) that Excel renders natively with full colors,
 * clean typography, category section banners, and continuous vertical column borders.
 */
export function generateColoredHTMLExcel(options: ExcelExportOptions): string {
  const companyName = options.companyName || 'شركة أوميجا للمقاولات والتجارة';
  const rawProject = options.projectName || 'جميع المشاريع';
  const projectTitle = rawProject.startsWith('مشروع') ? rawProject : `مشروع ${rawProject}`;
  const departmentName = options.departmentName || 'قسم إدارة الأصول والعهد';
  const reportDate = options.reportDate || new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

  let rowsHTML = '';

  if (options.previewRows && options.previewRows.length > 0) {
    let globalIndex = 1;
    for (const r of options.previewRows) {
      if (r.isHeader) {
        rowsHTML += `
          <tr style="height: 34px;">
            <td colspan="5" style="background-color: #EDE9FE !important; color: #4C1D95 !important; font-size: 13pt; font-weight: 700; text-align: right; padding: 8px 12px; border-top: 1px solid #DDD6FE; border-bottom: 1px solid #DDD6FE; border-left: 3px solid #1E293B !important;">
              ${escapeXML(r.title)}
            </td>
          </tr>`;
      } else {
        const itemIdx = r['م'] !== undefined ? r['م'] : globalIndex++;
        rowsHTML += `
          <tr style="height: 32px;">
            <td style="background-color: #F8FAFC !important; color: #1E293B !important; font-size: 11.5pt; font-weight: 700; text-align: center; border-left: 3px solid #1E293B !important; border-bottom: 1px solid #E2E8F0; border-right: 1px solid #CBD5E1;">
              ${itemIdx}
            </td>
            <td style="font-size: 12pt; font-weight: 600; color: #0F172A; padding: 6px 10px; border-bottom: 1px solid #E2E8F0; text-align: right;">
              ${escapeXML(r['اسم الأصل'] || '-')}
            </td>
            <td style="font-size: 12pt; font-weight: 700; color: #1D4ED8; text-align: center; padding: 6px; border-bottom: 1px solid #E2E8F0; background-color: #EFF6FF !important;">
              ${r['الرصيد'] || 1}
            </td>
            <td style="font-size: 11.5pt; font-weight: 500; color: #334155; padding: 6px 10px; border-bottom: 1px solid #E2E8F0; text-align: right;">
              ${escapeXML(r['العهدة الحالية (المسؤول)'] || 'عهدة المشروع (المخزن)')}
            </td>
            <td style="font-size: 11pt; color: #475569; padding: 6px 10px; border-bottom: 1px solid #E2E8F0; text-align: right;">
              ${escapeXML(r['الملاحظات'] || '-')}
            </td>
          </tr>`;
      }
    }
  } else if (options.useSmartGrouping) {
    const { grouped } = groupAssetsSmartly(options.assets);
    let globalIndex = 1;

    for (const group of grouped) {
      if (group.items.length === 0) continue;

      rowsHTML += `
        <tr style="height: 34px;">
          <td colspan="5" style="background-color: #EDE9FE !important; color: #4C1D95 !important; font-size: 13pt; font-weight: 700; text-align: right; padding: 8px 12px; border-top: 1px solid #DDD6FE; border-bottom: 1px solid #DDD6FE; border-left: 3px solid #1E293B !important;">
            ${escapeXML(group.category.name)}
          </td>
        </tr>`;

      for (const item of group.items) {
        const a = item.asset;
        rowsHTML += `
          <tr style="height: 32px;">
            <td style="background-color: #F8FAFC !important; color: #1E293B !important; font-size: 11.5pt; font-weight: 700; text-align: center; border-left: 3px solid #1E293B !important; border-bottom: 1px solid #E2E8F0; border-right: 1px solid #CBD5E1;">
              ${globalIndex++}
            </td>
            <td style="font-size: 12pt; font-weight: 600; color: #0F172A; padding: 6px 10px; border-bottom: 1px solid #E2E8F0; text-align: right;">
              ${escapeXML(a.name || '-')}
            </td>
            <td style="font-size: 12pt; font-weight: 700; color: #1D4ED8; text-align: center; padding: 6px; border-bottom: 1px solid #E2E8F0; background-color: #EFF6FF !important;">
              ${a.quantity || 1}
            </td>
            <td style="font-size: 11.5pt; font-weight: 500; color: #334155; padding: 6px 10px; border-bottom: 1px solid #E2E8F0; text-align: right;">
              ${escapeXML(a.currentCustodianId?.fullName || a.custodianName || 'عهدة المشروع (المخزن)')}
            </td>
            <td style="font-size: 11pt; color: #475569; padding: 6px 10px; border-bottom: 1px solid #E2E8F0; text-align: right;">
              ${escapeXML(a.notes || a.specifications?.['ملاحظات'] || '-')}
            </td>
          </tr>`;
      }
    }
  } else {
    let globalIndex = 1;
    for (const a of options.assets) {
      rowsHTML += `
        <tr style="height: 32px;">
          <td style="background-color: #F8FAFC !important; color: #1E293B !important; font-size: 11.5pt; font-weight: 700; text-align: center; border-left: 3px solid #1E293B !important; border-bottom: 1px solid #E2E8F0; border-right: 1px solid #CBD5E1;">
            ${globalIndex++}
          </td>
          <td style="font-size: 12pt; font-weight: 600; color: #0F172A; padding: 6px 10px; border-bottom: 1px solid #E2E8F0; text-align: right;">
            ${escapeXML(a.name || '-')}
          </td>
          <td style="font-size: 12pt; font-weight: 700; color: #1D4ED8; text-align: center; padding: 6px; border-bottom: 1px solid #E2E8F0; background-color: #EFF6FF !important;">
            ${a.quantity || 1}
          </td>
          <td style="font-size: 11.5pt; font-weight: 500; color: #334155; padding: 6px 10px; border-bottom: 1px solid #E2E8F0; text-align: right;">
            ${escapeXML(a.currentCustodianId?.fullName || a.custodianName || 'عهدة المشروع (المخزن)')}
          </td>
          <td style="font-size: 11pt; color: #475569; padding: 6px 10px; border-bottom: 1px solid #E2E8F0; text-align: right;">
            ${escapeXML(a.notes || a.specifications?.['ملاحظات'] || '-')}
          </td>
        </tr>`;
    }
  }

  const sigs = options.signatories && options.signatories.length > 0 ? options.signatories : [{ name: '', title: '' }];
  
  let sigHeaderCells = '';
  let sigNameCells = '';
  let sigTitleCells = '';
  let sigLineCells = '';

  sigs.forEach((sig, index) => {
    sigHeaderCells += `<td style="font-size: 11.5pt; font-weight: 700; color: #1E293B; text-align: right; padding: 6px;">الموقع ${index + 1}</td>`;
    if (index < sigs.length - 1) sigHeaderCells += `<td></td>`;

    sigNameCells += `<td style="font-size: 11.5pt; font-weight: 600; color: #1E293B; text-align: right; padding: 6px;">الاسم: ${escapeXML(sig.name || '...................................')}</td>`;
    if (index < sigs.length - 1) sigNameCells += `<td></td>`;

    sigTitleCells += `<td style="font-size: 11.5pt; font-weight: 600; color: #1E293B; text-align: right; padding: 6px;">الوظيفة: ${escapeXML(sig.title || '...................................')}</td>`;
    if (index < sigs.length - 1) sigTitleCells += `<td></td>`;

    sigLineCells += `<td style="font-size: 11.5pt; font-weight: 600; color: #1E293B; text-align: right; padding: 6px;">التوقيع: ...................................</td>`;
    if (index < sigs.length - 1) sigLineCells += `<td></td>`;
  });

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta http-equiv="Content-Type" content="text/html; charset=utf-8">
<!--[if gte mso 9]>
<xml>
 <x:ExcelWorkbook>
  <x:ExcelWorksheets>
   <x:ExcelWorksheet>
    <x:Name>تقرير الجرد الرئيسي</x:Name>
    <x:WorksheetOptions>
     <x:DisplayRightToLeft/>
     <x:Print>
      <x:FitWidth>1</x:FitWidth>
      <x:FitHeight>0</x:FitHeight>
      <x:ValidPrinterInfo/>
     </x:Print>
    </x:WorksheetOptions>
   </x:ExcelWorksheet>
  </x:ExcelWorksheets>
 </x:ExcelWorkbook>
</xml>
<![endif]-->
<style>
  table { border-collapse: collapse; width: 100%; font-family: 'Segoe UI', Tahoma, Arial, sans-serif; }
  td, th { vertical-align: middle; }
</style>
</head>
<body dir="rtl">
<table>
  <tr style="height: 40px;">
    <td colspan="3" style="font-size: 16pt; font-weight: 700; color: #0F172A; text-align: right; padding: 8px;">${escapeXML(companyName)}</td>
    <td colspan="2" style="font-size: 16pt; font-weight: 700; color: #1E3A8A; text-align: left; padding: 8px;">${escapeXML(projectTitle)}</td>
  </tr>
  <tr style="height: 30px;">
    <td colspan="3" style="font-size: 12.5pt; font-weight: 600; color: #475569; text-align: right; padding: 4px 8px;">${escapeXML(departmentName)}</td>
    <td colspan="2" style="font-size: 12.5pt; font-weight: 600; color: #475569; text-align: left; padding: 4px 8px;">تاريخ الجرد: ${escapeXML(reportDate)}</td>
  </tr>
  <tr style="height: 16px;"><td colspan="5"></td></tr>
  <tr style="height: 38px; background-color: #1E293B !important;">
    <th style="background-color: #1E293B !important; color: #FFFFFF !important; font-size: 12.5pt; font-weight: 700; text-align: center; width: 55px; border: 1px solid #0F172A; border-left: 3px solid #0F172A !important;">م</th>
    <th style="background-color: #1E293B !important; color: #FFFFFF !important; font-size: 12.5pt; font-weight: 700; text-align: right; padding: 8px 12px; width: 320px; border: 1px solid #0F172A;">اسم الأصل</th>
    <th style="background-color: #1E293B !important; color: #FFFFFF !important; font-size: 12.5pt; font-weight: 700; text-align: center; width: 95px; border: 1px solid #0F172A;">الرصيد</th>
    <th style="background-color: #1E293B !important; color: #FFFFFF !important; font-size: 12.5pt; font-weight: 700; text-align: right; padding: 8px 12px; width: 260px; border: 1px solid #0F172A;">العهدة الحالية (المسؤول)</th>
    <th style="background-color: #1E293B !important; color: #FFFFFF !important; font-size: 12.5pt; font-weight: 700; text-align: right; padding: 8px 12px; width: 300px; border: 1px solid #0F172A;">الملاحظات</th>
  </tr>
  ${rowsHTML}
  <tr style="height: 24px;"><td colspan="5"></td></tr>
  <tr style="height: 34px;">
    <td colspan="5" style="background-color: #F1F5F9 !important; color: #0F172A !important; font-size: 13pt; font-weight: 700; text-align: center; padding: 8px; border: 1px solid #CBD5E1;">قسم التوقيعات والاعتماد</td>
  </tr>
  <tr style="height: 16px;"><td colspan="5"></td></tr>
  <tr>${sigHeaderCells}</tr>
  <tr>${sigNameCells}</tr>
  <tr>${sigTitleCells}</tr>
  <tr>${sigLineCells}</tr>
</table>
</body>
</html>`;
}

/**
 * Generates an HTML document optimized for printing & saving as a PDF file with landscape layout,
 * clean typography, and a continuous vertical column border for the index column.
 */
export function generatePrintablePDFHTML(options: ExcelExportOptions): string {
  const companyName = options.companyName || 'شركة أوميجا للمقاولات والتجارة';
  const rawProject = options.projectName || 'جميع المشاريع';
  const projectTitle = rawProject.startsWith('مشروع') ? rawProject : `مشروع ${rawProject}`;
  const departmentName = options.departmentName || 'قسم إدارة الأصول والعهد';
  const reportDate = options.reportDate || new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

  let rowsHTML = '';

  if (options.previewRows && options.previewRows.length > 0) {
    let globalIndex = 1;
    for (const r of options.previewRows) {
      if (r.isHeader) {
        rowsHTML += `
          <tr>
            <td colspan="5" class="category-banner">
              ${escapeXML(r.title)}
            </td>
          </tr>`;
      } else {
        const itemIdx = r['م'] !== undefined ? r['م'] : globalIndex++;
        rowsHTML += `
          <tr>
            <td class="index-cell">${itemIdx}</td>
            <td class="name-cell">${escapeXML(r['اسم الأصل'] || '-')}</td>
            <td class="qty-cell">${r['الرصيد'] || 1}</td>
            <td class="custodian-cell">${escapeXML(r['العهدة الحالية (المسؤول)'] || 'عهدة المشروع (المخزن)')}</td>
            <td class="notes-cell">${escapeXML(r['الملاحظات'] || '-')}</td>
          </tr>`;
      }
    }
  } else if (options.useSmartGrouping) {
    const { grouped } = groupAssetsSmartly(options.assets);
    let globalIndex = 1;

    for (const group of grouped) {
      if (group.items.length === 0) continue;

      rowsHTML += `
        <tr>
          <td colspan="5" class="category-banner">
            ${escapeXML(group.category.name)}
          </td>
        </tr>`;

      for (const item of group.items) {
        const a = item.asset;
        rowsHTML += `
          <tr>
            <td class="index-cell">${globalIndex++}</td>
            <td class="name-cell">${escapeXML(a.name || '-')}</td>
            <td class="qty-cell">${a.quantity || 1}</td>
            <td class="custodian-cell">${escapeXML(a.currentCustodianId?.fullName || a.custodianName || 'عهدة المشروع (المخزن)')}</td>
            <td class="notes-cell">${escapeXML(a.notes || a.specifications?.['ملاحظات'] || '-')}</td>
          </tr>`;
      }
    }
  } else {
    let globalIndex = 1;
    for (const a of options.assets) {
      rowsHTML += `
        <tr>
          <td class="index-cell">${globalIndex++}</td>
          <td class="name-cell">${escapeXML(a.name || '-')}</td>
          <td class="qty-cell">${a.quantity || 1}</td>
          <td class="custodian-cell">${escapeXML(a.currentCustodianId?.fullName || a.custodianName || 'عهدة المشروع (المخزن)')}</td>
          <td class="notes-cell">${escapeXML(a.notes || a.specifications?.['ملاحظات'] || '-')}</td>
        </tr>`;
    }
  }

  const sigs = options.signatories && options.signatories.length > 0 ? options.signatories : [{ name: '', title: '' }];
  let sigColsHTML = '';
  sigs.forEach((sig, idx) => {
    sigColsHTML += `
      <div class="sig-card">
        <div class="sig-badge">الموقع ${idx + 1}</div>
        <div class="sig-line"><b>الاسم:</b> ${escapeXML(sig.name || '...................................')}</div>
        <div class="sig-line"><b>الوظيفة:</b> ${escapeXML(sig.title || '...................................')}</div>
        <div class="sig-line"><b>التوقيع:</b> ...................................</div>
      </div>`;
  });

  return `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
<meta charset="utf-8">
<title>تقرير الجرد - ${escapeXML(projectTitle)}</title>
<style>
  @page {
    size: A4 landscape;
    margin: 12mm;
  }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  body {
    font-family: 'Segoe UI', Tahoma, system-ui, sans-serif;
    direction: rtl;
    margin: 0;
    padding: 10px;
    background: #ffffff;
    color: #0F172A;
  }
  .header-container {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 2.5px solid #1E293B;
    padding-bottom: 10px;
    margin-bottom: 16px;
  }
  .company-title { font-size: 19px; font-weight: 700; color: #0F172A; }
  .project-title { font-size: 19px; font-weight: 700; color: #1E3A8A; text-align: left; }
  .sub-title { font-size: 12.5px; font-weight: 600; color: #475569; margin-top: 4px; }
  
  table { width: 100%; border-collapse: collapse; margin-top: 10px; border: 1px solid #CBD5E1; }
  th {
    background-color: #1E293B !important;
    color: #FFFFFF !important;
    font-size: 12.5px;
    font-weight: 700;
    padding: 9px 8px;
    text-align: right;
    border: 1px solid #1E293B;
  }
  th.index-header {
    text-align: center;
    border-left: 2.5px solid #0F172A !important;
  }
  td {
    padding: 7px 10px;
    border-bottom: 1px solid #E2E8F0;
    font-size: 12px;
    vertical-align: middle;
  }
  .index-cell {
    background-color: #F8FAFC !important;
    color: #1E293B !important;
    font-weight: 700;
    text-align: center;
    border-left: 2.5px solid #1E293B !important;
    border-right: 1px solid #E2E8F0 !important;
    width: 48px;
    font-size: 12.5px;
  }
  .name-cell { font-weight: 600; color: #0F172A; font-size: 12.5px; }
  .qty-cell {
    font-weight: 700;
    color: #1D4ED8 !important;
    text-align: center;
    background-color: #EFF6FF !important;
    width: 80px;
    font-size: 12.5px;
  }
  .custodian-cell { font-weight: 500; color: #334155; }
  .notes-cell { font-weight: 400; color: #475569; }
  .category-banner {
    background-color: #EDE9FE !important;
    color: #4C1D95 !important;
    font-weight: 700;
    font-size: 13px;
    padding: 7px 12px;
    border-top: 1px solid #DDD6FE;
    border-bottom: 1px solid #DDD6FE;
    border-left: 2.5px solid #1E293B !important;
  }
  
  .signatures-section {
    margin-top: 26px;
    page-break-inside: avoid;
  }
  .sig-banner {
    background-color: #F1F5F9 !important;
    color: #0F172A;
    font-weight: 700;
    font-size: 13px;
    text-align: center;
    padding: 7px;
    border: 1px solid #CBD5E1;
    border-radius: 6px;
    margin-bottom: 14px;
  }
  .sig-grid {
    display: flex;
    justify-content: space-around;
    gap: 16px;
  }
  .sig-card {
    flex: 1;
    background: #F8FAFC;
    border: 1px dashed #CBD5E1;
    border-radius: 8px;
    padding: 10px 12px;
    font-size: 12px;
    line-height: 1.8;
  }
  .sig-badge {
    display: inline-block;
    background: #E2E8F0;
    color: #1E293B;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 4px;
    margin-bottom: 6px;
    font-size: 11px;
  }
</style>
</head>
<body>
  <div class="header-container">
    <div>
      <div class="company-title">${escapeXML(companyName)}</div>
      <div class="sub-title">${escapeXML(departmentName)}</div>
    </div>
    <div style="text-align: left;">
      <div class="project-title">${escapeXML(projectTitle)}</div>
      <div class="sub-title">تاريخ الجرد: ${escapeXML(reportDate)}</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th class="index-header" style="width: 48px;">م</th>
        <th style="width: 320px;">اسم الأصل</th>
        <th style="width: 80px; text-align: center;">الرصيد</th>
        <th style="width: 250px;">العهدة الحالية (المسؤول)</th>
        <th>الملاحظات</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHTML}
    </tbody>
  </table>

  <div class="signatures-section">
    <div class="sig-banner">قسم التوقيعات والاعتماد</div>
    <div class="sig-grid">
      ${sigColsHTML}
    </div>
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 300);
    }
  </script>
</body>
</html>`;
}

/**
 * Generates an HTML document structured for Microsoft Word (.doc) with full styling and editable table.
 */
export function generateWordDocumentHTML(options: ExcelExportOptions): string {
  return generateColoredHTMLExcel(options);
}

/**
 * Generates a native binary .xlsx Blob that Excel opens as a standard editable file
 * without any Read-Only or Extension Mismatch security warnings.
 */
export function generateNativeXLSXBlob(options: ExcelExportOptions): Blob {
  const companyName = options.companyName || 'شركة أوميجا للمقاولات والتجارة';
  const rawProject = options.projectName || 'جميع المشاريع';
  const projectTitle = rawProject.startsWith('مشروع') ? rawProject : `مشروع ${rawProject}`;
  const departmentName = options.departmentName || 'قسم إدارة الأصول والعهد';
  const reportDate = options.reportDate || new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

  const sheetAOA: any[][] = [
    [companyName, '', '', projectTitle, ''],
    [departmentName, '', '', `تاريخ الجرد: ${reportDate}`, ''],
    [],
    ['م', 'اسم الأصل', 'الرصيد', 'العهدة الحالية (المسؤول)', 'الملاحظات'],
  ];

  const merges: XLSX.Range[] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 2 } },
    { s: { r: 0, c: 3 }, e: { r: 0, c: 4 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 2 } },
    { s: { r: 1, c: 3 }, e: { r: 1, c: 4 } },
  ];

  const rowHeights: { hpt: number }[] = [
    { hpt: 32 },
    { hpt: 26 },
    { hpt: 14 },
    { hpt: 30 },
  ];

  let currentRowIndex = 4;

  if (options.previewRows && options.previewRows.length > 0) {
    let globalIndex = 1;
    for (const r of options.previewRows) {
      if (r.isHeader) {
        sheetAOA.push([r.title, '', '', '', '']);
        merges.push({ s: { r: currentRowIndex, c: 0 }, e: { r: currentRowIndex, c: 4 } });
        rowHeights.push({ hpt: 28 });
        currentRowIndex++;
      } else {
        const itemIdx = r['م'] !== undefined ? r['م'] : globalIndex++;
        sheetAOA.push([
          itemIdx,
          r['اسم الأصل'] || '-',
          r['الرصيد'] || 1,
          r['العهدة الحالية (المسؤول)'] || 'عهدة المشروع (المخزن)',
          r['الملاحظات'] || '-',
        ]);
        rowHeights.push({ hpt: 24 });
        currentRowIndex++;
      }
    }
  } else if (options.useSmartGrouping) {
    const { grouped } = groupAssetsSmartly(options.assets);
    let globalIndex = 1;

    for (const group of grouped) {
      if (group.items.length === 0) continue;

      sheetAOA.push([group.category.name, '', '', '', '']);
      merges.push({ s: { r: currentRowIndex, c: 0 }, e: { r: currentRowIndex, c: 4 } });
      rowHeights.push({ hpt: 28 });
      currentRowIndex++;

      for (const item of group.items) {
        const a = item.asset;
        sheetAOA.push([
          globalIndex++,
          a.name || '-',
          a.quantity || 1,
          a.currentCustodianId?.fullName || a.custodianName || 'عهدة المشروع (المخزن)',
          a.notes || a.specifications?.['ملاحظات'] || '-',
        ]);
        rowHeights.push({ hpt: 24 });
        currentRowIndex++;
      }
    }
  } else {
    let globalIndex = 1;
    for (const a of options.assets) {
      sheetAOA.push([
        globalIndex++,
        a.name || '-',
        a.quantity || 1,
        a.currentCustodianId?.fullName || a.custodianName || 'عهدة المشروع (المخزن)',
        a.notes || a.specifications?.['ملاحظات'] || '-',
      ]);
      rowHeights.push({ hpt: 24 });
      currentRowIndex++;
    }
  }

  sheetAOA.push([]);
  rowHeights.push({ hpt: 18 });
  currentRowIndex++;

  sheetAOA.push([]);
  rowHeights.push({ hpt: 18 });
  currentRowIndex++;

  const sigBannerIndex = currentRowIndex;
  sheetAOA.push(['قسم التوقيعات والاعتماد', '', '', '', '']);
  merges.push({ s: { r: sigBannerIndex, c: 0 }, e: { r: sigBannerIndex, c: 4 } });
  rowHeights.push({ hpt: 30 });
  currentRowIndex++;

  sheetAOA.push([]);
  rowHeights.push({ hpt: 14 });
  currentRowIndex++;

  const sigs = options.signatories && options.signatories.length > 0 ? options.signatories : [{ name: '', title: '' }];

  const sigTitleRow: string[] = [];
  const sigNameRow: string[] = [];
  const sigPosRow: string[] = [];
  const sigLineRow: string[] = [];

  sigs.forEach((sig, i) => {
    sigTitleRow.push(`الموقع ${i + 1}`);
    if (i < sigs.length - 1) sigTitleRow.push('');

    sigNameRow.push(`الاسم: ${sig.name || '...................................'}`);
    if (i < sigs.length - 1) sigNameRow.push('');

    sigPosRow.push(`الوظيفة: ${sig.title || '...................................'}`);
    if (i < sigs.length - 1) sigPosRow.push('');

    sigLineRow.push('التوقيع: ...................................');
    if (i < sigs.length - 1) sigLineRow.push('');
  });

  sheetAOA.push(sigTitleRow);
  rowHeights.push({ hpt: 24 });

  sheetAOA.push(sigNameRow);
  rowHeights.push({ hpt: 24 });

  sheetAOA.push(sigPosRow);
  rowHeights.push({ hpt: 24 });

  sheetAOA.push(sigLineRow);
  rowHeights.push({ hpt: 28 });

  const ws = XLSX.utils.aoa_to_sheet(sheetAOA);
  ws['!merges'] = merges;
  ws['!rows'] = rowHeights;

  ws['!cols'] = [
    { wch: 8 },
    { wch: 42 },
    { wch: 14 },
    { wch: 34 },
    { wch: 38 },
  ];

  if (!ws['!views']) ws['!views'] = [];
  ws['!views'].push({ rightToLeft: true });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "تقرير الجرد الرئيسي");

  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

export function generateStyledExcelXML(options: ExcelExportOptions): string {
  const companyName = options.companyName || 'شركة أوميجا للمقاولات والتجارة';
  const rawProject = options.projectName || 'جميع المشاريع';
  const projectTitle = rawProject.startsWith('مشروع') ? rawProject : `مشروع ${rawProject}`;
  const departmentName = options.departmentName || 'قسم إدارة الأصول والعهد';
  const reportDate = options.reportDate || new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

  let contentRowsXML = '';

  if (options.previewRows && options.previewRows.length > 0) {
    let globalIndex = 1;
    for (const r of options.previewRows) {
      if (r.isHeader) {
        contentRowsXML += `
        <Row ss:Height="30" ss:AutoFitHeight="0">
          <Cell ss:MergeAcross="4" ss:StyleID="sSectionBanner">
            <Data ss:Type="String">${escapeXML(r.title)}</Data>
          </Cell>
        </Row>`;
      } else {
        const itemIdx = r['م'] !== undefined ? r['م'] : globalIndex++;
        contentRowsXML += `
        <Row ss:Height="28" ss:AutoFitHeight="0">
          <Cell ss:StyleID="sCellIndex"><Data ss:Type="Number">${itemIdx}</Data></Cell>
          <Cell ss:StyleID="sCellName"><Data ss:Type="String">${escapeXML(r['اسم الأصل'] || '-')}</Data></Cell>
          <Cell ss:StyleID="sCellQty"><Data ss:Type="Number">${r['الرصID'] || r['الرصيد'] || 1}</Data></Cell>
          <Cell ss:StyleID="sCellCustodian"><Data ss:Type="String">${escapeXML(r['العهدة الحالية (المسؤول)'] || 'عهدة المشروع (المخزن)')}</Data></Cell>
          <Cell ss:StyleID="sCellNotes"><Data ss:Type="String">${escapeXML(r['الملاحظات'] || '-')}</Data></Cell>
        </Row>`;
      }
    }
  } else if (options.useSmartGrouping) {
    const { grouped } = groupAssetsSmartly(options.assets);
    let globalIndex = 1;

    for (const group of grouped) {
      if (group.items.length === 0) continue;

      contentRowsXML += `
        <Row ss:Height="30" ss:AutoFitHeight="0">
          <Cell ss:MergeAcross="4" ss:StyleID="sSectionBanner">
            <Data ss:Type="String">${escapeXML(group.category.name)}</Data>
          </Cell>
        </Row>`;

      for (const item of group.items) {
        const a = item.asset;
        contentRowsXML += `
          <Row ss:Height="28" ss:AutoFitHeight="0">
            <Cell ss:StyleID="sCellIndex"><Data ss:Type="Number">${globalIndex++}</Data></Cell>
            <Cell ss:StyleID="sCellName"><Data ss:Type="String">${escapeXML(a.name || '-')}</Data></Cell>
            <Cell ss:StyleID="sCellQty"><Data ss:Type="Number">${a.quantity || 1}</Data></Cell>
            <Cell ss:StyleID="sCellCustodian"><Data ss:Type="String">${escapeXML(a.currentCustodianId?.fullName || a.custodianName || 'عهدة المشروع (المخزن)')}</Data></Cell>
            <Cell ss:StyleID="sCellNotes"><Data ss:Type="String">${escapeXML(a.notes || a.specifications?.['ملاحظات'] || '-')}</Data></Cell>
          </Row>`;
      }
    }
  } else {
    let globalIndex = 1;
    for (const a of options.assets) {
      contentRowsXML += `
        <Row ss:Height="28" ss:AutoFitHeight="0">
          <Cell ss:StyleID="sCellIndex"><Data ss:Type="Number">${globalIndex++}</Data></Cell>
          <Cell ss:StyleID="sCellName"><Data ss:Type="String">${escapeXML(a.name || '-')}</Data></Cell>
          <Cell ss:StyleID="sCellQty"><Data ss:Type="Number">${a.quantity || 1}</Data></Cell>
          <Cell ss:StyleID="sCellCustodian"><Data ss:Type="String">${escapeXML(a.currentCustodianId?.fullName || a.custodianName || 'عهدة المشروع (المخزن)')}</Data></Cell>
          <Cell ss:StyleID="sCellNotes"><Data ss:Type="String">${escapeXML(a.notes || a.specifications?.['ملاحظات'] || '-')}</Data></Cell>
        </Row>`;
    }
  }

  const sigs = options.signatories && options.signatories.length > 0 ? options.signatories : [{ name: '', title: '' }];
  
  let sigHeaderRow = '<Row ss:Height="26" ss:AutoFitHeight="0">';
  let sigNameRow = '<Row ss:Height="26" ss:AutoFitHeight="0">';
  let sigTitleRow = '<Row ss:Height="26" ss:AutoFitHeight="0">';
  let sigLineRow = '<Row ss:Height="30" ss:AutoFitHeight="0">';

  sigs.forEach((sig, index) => {
    sigHeaderRow += `<Cell ss:StyleID="sSigText"><Data ss:Type="String">الموقع ${index + 1}</Data></Cell>`;
    if (index < sigs.length - 1) sigHeaderRow += `<Cell ss:StyleID="sSigText"/>`;

    sigNameRow += `<Cell ss:StyleID="sSigText"><Data ss:Type="String">الاسم: ${escapeXML(sig.name || '...................................')}</Data></Cell>`;
    if (index < sigs.length - 1) sigNameRow += `<Cell ss:StyleID="sSigText"/>`;

    sigTitleRow += `<Cell ss:StyleID="sSigText"><Data ss:Type="String">الوظيفة: ${escapeXML(sig.title || '...................................')}</Data></Cell>`;
    if (index < sigs.length - 1) sigTitleRow += `<Cell ss:StyleID="sSigText"/>`;

    sigLineRow += `<Cell ss:StyleID="sSigText"><Data ss:Type="String">التوقيع: ...................................</Data></Cell>`;
    if (index < sigs.length - 1) sigLineRow += `<Cell ss:StyleID="sSigText"/>`;
  });

  sigHeaderRow += '</Row>';
  sigNameRow += '</Row>';
  sigTitleRow += '</Row>';
  sigLineRow += '</Row>';

  const signatoriesXML = `
    <Row ss:Height="20"/>
    <Row ss:Height="32" ss:AutoFitHeight="0">
      <Cell ss:MergeAcross="4" ss:StyleID="sSigHeader">
        <Data ss:Type="String">قسم التوقيعات والاعتماد</Data>
      </Cell>
    </Row>
    <Row ss:Height="16"/>
    ${sigHeaderRow}
    ${sigNameRow}
    ${sigTitleRow}
    ${sigLineRow}
  `;

  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <DocumentProperties xmlns="urn:schemas-microsoft-com:office:office">
  <Author>Omega Assets System</Author>
  <Title>${escapeXML(projectTitle)}</Title>
  <Created>${new Date().toISOString()}</Created>
 </DocumentProperties>
 <ExcelWorkbook xmlns="urn:schemas-microsoft-com:office:excel">
  <WindowHeight>12000</WindowHeight>
  <WindowWidth>22000</WindowWidth>
 </ExcelWorkbook>
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Center" ss:ReadingOrder="RightToLeft"/>
   <Font ss:FontName="Segoe UI" x:CharSet="178" ss:Size="12" ss:Color="#000000"/>
  </Style>
  <Style ss:ID="sCompanyHeader">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center" ss:ReadingOrder="RightToLeft"/>
   <Font ss:FontName="Segoe UI" x:CharSet="178" ss:Size="15" ss:Bold="1" ss:Color="#0F172A"/>
  </Style>
  <Style ss:ID="sProjectHeader">
   <Alignment ss:Horizontal="Left" ss:Vertical="Center" ss:ReadingOrder="RightToLeft"/>
   <Font ss:FontName="Segoe UI" x:CharSet="178" ss:Size="15" ss:Bold="1" ss:Color="#1E3A8A"/>
  </Style>
  <Style ss:ID="sDepartmentHeader">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center" ss:ReadingOrder="RightToLeft"/>
   <Font ss:FontName="Segoe UI" x:CharSet="178" ss:Size="12" ss:Bold="1" ss:Color="#475569"/>
  </Style>
  <Style ss:ID="sDateHeader">
   <Alignment ss:Horizontal="Left" ss:Vertical="Center" ss:ReadingOrder="RightToLeft"/>
   <Font ss:FontName="Segoe UI" x:CharSet="178" ss:Size="12" ss:Bold="1" ss:Color="#475569"/>
  </Style>
  <Style ss:ID="sTableHeader">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1" ss:ReadingOrder="RightToLeft"/>
   <Font ss:FontName="Segoe UI" x:CharSet="178" ss:Size="13" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#1E293B" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="sSectionBanner">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center" ss:ReadingOrder="RightToLeft"/>
   <Font ss:FontName="Segoe UI" x:CharSet="178" ss:Size="13" ss:Bold="1" ss:Color="#4C1D95"/>
   <Interior ss:Color="#EDE9FE" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="sCellIndex">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:ReadingOrder="RightToLeft"/>
   <Font ss:FontName="Segoe UI" x:CharSet="178" ss:Size="12" ss:Bold="1" ss:Color="#1E293B"/>
   <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#1E293B"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
   </Borders>
  </Style>
  <Style ss:ID="sCellName">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center" ss:WrapText="1" ss:ReadingOrder="RightToLeft"/>
   <Font ss:FontName="Segoe UI" x:CharSet="178" ss:Size="12" ss:Color="#0F172A"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="sCellQty">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:ReadingOrder="RightToLeft"/>
   <Font ss:FontName="Segoe UI" x:CharSet="178" ss:Size="12" ss:Bold="1" ss:Color="#1D4ED8"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="sCellCustodian">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center" ss:WrapText="1" ss:ReadingOrder="RightToLeft"/>
   <Font ss:FontName="Segoe UI" x:CharSet="178" ss:Size="12" ss:Color="#334155"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="sCellNotes">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center" ss:WrapText="1" ss:ReadingOrder="RightToLeft"/>
   <Font ss:FontName="Segoe UI" x:CharSet="178" ss:Size="11" ss:Color="#475569"/>
   <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
  </Style>
  <Style ss:ID="sSigHeader">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:ReadingOrder="RightToLeft"/>
   <Font ss:FontName="Segoe UI" x:CharSet="178" ss:Size="13" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#F1F5F9" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="sSigText">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center" ss:ReadingOrder="RightToLeft"/>
   <Font ss:FontName="Segoe UI" x:CharSet="178" ss:Size="12" ss:Bold="1" ss:Color="#1E293B"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="تقرير الجرد الرئيسي">
  <Table ss:ExpandedColumnCount="5" ss:DefaultRowHeight="24">
   <Column ss:Width="45"/>
   <Column ss:Width="250"/>
   <Column ss:Width="70"/>
   <Column ss:Width="200"/>
   <Column ss:Width="240"/>
   <Row ss:Height="36" ss:AutoFitHeight="0">
    <Cell ss:MergeAcross="2" ss:StyleID="sCompanyHeader"><Data ss:Type="String">${escapeXML(companyName)}</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="sProjectHeader"><Data ss:Type="String">${escapeXML(projectTitle)}</Data></Cell>
   </Row>
   <Row ss:Height="28" ss:AutoFitHeight="0">
    <Cell ss:MergeAcross="2" ss:StyleID="sDepartmentHeader"><Data ss:Type="String">${escapeXML(departmentName)}</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="sDateHeader"><Data ss:Type="String">تاريخ الجرد: ${escapeXML(reportDate)}</Data></Cell>
   </Row>
   <Row ss:Height="14"/>
   <Row ss:Height="34" ss:AutoFitHeight="0">
    <Cell ss:StyleID="sTableHeader"><Data ss:Type="String">م</Data></Cell>
    <Cell ss:StyleID="sTableHeader"><Data ss:Type="String">اسم الأصل</Data></Cell>
    <Cell ss:StyleID="sTableHeader"><Data ss:Type="String">الرصيد</Data></Cell>
    <Cell ss:StyleID="sTableHeader"><Data ss:Type="String">العهدة الحالية (المسؤول)</Data></Cell>
    <Cell ss:StyleID="sTableHeader"><Data ss:Type="String">الملاحظات</Data></Cell>
   </Row>
   ${contentRowsXML}
   ${signatoriesXML}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <PageSetup><Layout x:Orientation="Landscape"/></PageSetup>
   <FitToPage/>
   <Print><FitWidth>1</FitWidth><FitHeight>0</FitHeight></Print>
   <DisplayRightToLeft/>
  </WorksheetOptions>
 </Worksheet>
</Workbook>`;
}
