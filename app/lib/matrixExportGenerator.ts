import * as XLSX from 'xlsx';
import { classifyAsset, SMART_CATEGORIES, SmartCategory } from './smartAssetGrouper';

export interface SignatoryItem {
  name: string;
  title: string;
}

export interface MatrixProject {
  id: string;
  name: string;
  location?: string;
}

export interface MatrixItemRow {
  itemIndex: number;
  itemName: string;
  totalQuantity: number;
  quantitiesByProject: Record<string, number>;
  assetIds?: string[];
  notes?: string;
}

export interface MatrixCategorySection {
  categoryId: string;
  categoryName: string;
  order: number;
  sectionIndex: number;
  totalQuantity: number;
  items: MatrixItemRow[];
  projectTotals: Record<string, number>;
}

export interface MatrixReportData {
  projects: MatrixProject[];
  sections: MatrixCategorySection[];
  grandTotalQuantity: number;
  grandTotalByProject: Record<string, number>;
  totalUniqueItemsCount: number;
  companyName: string;
  departmentName: string;
  reportDate: string;
  includedProjectsText: string;
}

function escapeXML(str: any): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Normalizes Arabic character variations (ة/ه, أ/إ/آ/ا, ى/ي) for exact string matching
 */
export function normalizeArabicPhonetics(str: string): string {
  if (!str) return '';
  let res = str.trim().replace(/\s+/g, ' ');
  // Standardize Alef variations (أ, إ, آ -> ا)
  res = res.replace(/[أإآ]/g, 'ا');
  // Standardize trailing haa 'ه' to taa marbouta 'ة'
  res = res.replace(/(\S)ه\b/g, '$1ة');
  // Standardize trailing 'ى' to 'ي'
  res = res.replace(/ى\b/g, 'ي');
  return res;
}

/**
 * Smartly maps item names to standardized, unified canonical names for matrix grouping
 */
export function getCanonicalItemName(name: string): string {
  if (!name) return 'صنف غير محدد';
  const trimmed = name.trim();
  const lower = trimmed.toLowerCase();
  const normalized = normalizeArabicPhonetics(lower);

  // 1. Networking Equipment
  if (/اكسيس|أكسيس|access point|accesspoint|tl-wr840n/.test(lower) && !/سويتش|switch|راوتر|رواتر/.test(lower)) {
    return 'أجهزة أكسيس بوينت (Access Point)';
  }
  if (/سويتش|switch/.test(lower)) {
    return 'أجهزة سويتش شبكات (Switch)';
  }
  if (/راوتر|رواتر|روتر|router/.test(lower)) {
    return 'أجهزة راوتر شبكات (Router)';
  }

  // 2. Storage & Printers
  if (/فلاش|فلاشه|فلاشة|flash/.test(lower)) {
    return 'فلاشة تخزين (USB Flash)';
  }
  if (/هارديسك|هارد ديسك|هارد ديسك خارجي|هارد خارجي|هارد|hard disk|hdd|ssd/.test(lower) && !/ماكينة|مكينة/.test(lower)) {
    return 'هارد ديسك / قرص تخزين (Hard Disk)';
  }
  if (/طابعة|طابعه|printer/.test(lower) && !/تصوير/.test(lower)) {
    return 'طابعة مستندات';
  }
  if ((/تصوير/.test(lower) && !/كاميرا|كاميره/.test(lower)) || /versalink|workcentre/.test(lower)) {
    return 'ماكينة تصوير مستندات';
  }
  if (/مثبت كهرباء|مثبت تيار|مثبت جهد|ups|يو بي إس/.test(lower)) {
    return 'مثبت تيار / جهاز UPS';
  }

  // 3. Laptops, PCs & Monitors
  if ((/لاب\s*توب|لابتوب|laptop|macbook|zbook|thinkpad|elitebook|latitude|precision|notebook|نوت\s*بوك/.test(lower) || /\bلاب\b/.test(lower)) && !/دولاب|قلاب|كلاب/.test(lower)) {
    return 'جهاز لابتوب (Laptop)';
  }
  if (/شاشة|شاشه|شاشات|monitor/.test(lower) && !/تليفزيون|تلفزيون|عرض/.test(lower)) {
    return 'شاشة كمبيوتر (Monitor)';
  }
  if (/دسك\s*توب|ديسك\s*توب|داسك\s*توب|desktop|\bpc\b|كمبيوتر|كومبيوتر|حاسب|حاسوب|كيسه|كيسة|كيس|workstation|ورstation|optiplex|prodesk|elitedesk|hp i\d|intel i\d|amd ryzen|shared dell/.test(lower) && !/طابعة|طابعه|سويتش|راوتر/.test(lower)) {
    return 'جهاز كمبيوتر ديسكتوب (Desktop PC)';
  }

  // 4. Surveying Equipment
  if (/ميزان قامة|ميزان زوايا|ميزان دقيق|ميزان/.test(lower) && !/حامل|قامة|شريط/.test(lower)) {
    return 'ميزان مساحي (Leveling Device)';
  }
  if (/حامل ميزان|حامل الخشبي|حامل ألومنيوم|حامل ثلاثي|حامل/.test(lower)) {
    return 'حامل ميزان ثلاثي';
  }
  if (/قامة/.test(lower)) {
    return 'قامة مساحية';
  }
  if (/توتال|توتل|سوكيا|محطة مساحية|محطة متكاملة/.test(lower) && !/حامل|بطارية|شاحن/.test(lower)) {
    return 'أجهزة توتال';
  }

  // 5. HVAC & Site Appliances
  if (/شعلة|شعله|بوتاجاز|موقد/.test(lower)) {
    return 'شعلة طهي / بوتاجاز (Gas Burner)';
  }
  if (/انبوبة|انبوبه|أنبوبة|أنبوبه|اسطوانة\s*غاز|أسطوانة\s*غاز/.test(lower)) {
    return 'أنبوبة غاز (Gas Cylinder)';
  }
  if (/شباك/.test(lower) && /تك[يى]?ي?ف|مكيف/.test(lower)) {
    return 'جهاز تكييف شباك (Window AC)';
  }
  if (/تك[يى]?ي?ف|مكيف/.test(lower) && !/مبرد|مروحة/.test(lower)) {
    return 'أجهزة تكييف الهواء (Air Conditioners)';
  }
  if (/كولدير|مبرد ماء|مبرد مياه|مبرد/.test(lower)) {
    return 'مبرد مياه / كولدير (Water Cooler)';
  }
  if (/شفاط|شفاطات/.test(lower)) {
    return 'شفاط تهوية (Exhaust Fan)';
  }
  if (/مروحة|مروحه|مراوح/.test(lower)) {
    return 'مروحة تهوية (Cooling Fan)';
  }
  if (/غلاية|غلايه|كاتل/.test(lower)) {
    return 'غلاية مياه (كاتل)';
  }
  if (/قهوة|قهوه|اسبريسو|صانع\s*قهو|صانعة\s*قهو|صانعه\s*قهو|coffee/.test(lower)) {
    return 'ماكينة صُنع قهوة (Coffee Maker)';
  }
  if (/ثلاجة|ثلاجه/.test(lower)) {
    return 'ثلاجة حفظ أطعمة';
  }
  if (/كرفان|كرفانات|caravan|حاوية|حاويه/.test(lower)) {
    if (/12/.test(lower)) return 'كرفان موقع 12 × 3 متر';
    if (/9/.test(lower)) return 'كرفان موقع 9 × 3 متر';
    if (/8/.test(lower)) return 'كرفان موقع 8 × 3 متر';
    if (/6/.test(lower)) return 'كرفان موقع 6 × 3 متر';
    if (/4/.test(lower)) return 'كرفان موقع 4 × 3 متر';
    return 'كرفان موقع (Caravan)';
  }

  // 6. Tools & Heavy Equipment
  if (/مولد/.test(lower)) return 'مولد كهربائي (Generator)';
  if (/خلاطة|خلاطه/.test(lower)) return 'خلاطة خرسانة';
  if (/كمبروسر|كمبروسور/.test(lower)) return 'كمبروسر هواء';
  if (/هيلتي/.test(lower)) return 'هيلتي تكسير / ثقب';
  if (/صاروخ/.test(lower)) return 'صاروخ قطعية / جلخ';

  // 7. Safety Equipment & PPE
  if (/خوذة|خوذه/.test(lower)) return 'خوذة سلامة / خوذة موقع (Safety Helmet)';
  if (/فيست/.test(lower)) return 'فيست سلامة / سترة موقع (Safety Vest)';
  if (/سيفتي|حذاء سلامة|حذاء سلاموه/.test(lower)) return 'حذاء أمان سلامة (Safety Shoes)';
  if (/طفاية|طفايه/.test(lower)) return 'طفاية حريق (Fire Extinguisher)';
  if (/حزام أمان|حزام امان/.test(lower)) return 'حزام أمان للارتفاعات';

  // 8. Furniture & Drawers
  if (/ادراج|أدراج/.test(normalized)) return 'وحدة أدراج';
  if (/مكتب|مكاتب/.test(lower) && !/كرس[يى]|دولاب/.test(lower)) return 'مكتب عمل / مكتب إداري (Desk)';
  if (/كرس[يى]|كراس[يى]/.test(lower)) return 'كرسي مكتب / جلوس';
  if (/ترابيز|تربيزه|تربيزة|طاول/.test(lower)) return 'طاولة / ترابيزة';
  if (/انتريه|انتريهات|كنب|صوفة|صوفه/.test(lower)) return 'طقم انتريه / كنبة';
  if (/دولاب/.test(lower)) return 'دولاب حفظ ملفات';

  // Standardize any remaining Arabic word endings (e.g. ة vs ه, أ vs ا)
  const phoneticNormalized = normalizeArabicPhonetics(trimmed);
  // Restore common readable header format
  if (phoneticNormalized.startsWith('وحدة')) {
    return phoneticNormalized.replace(/^وحدة\s+ادراج/, 'وحدة أدراج');
  }

  return phoneticNormalized;
}

/**
 * Normalizes asset names to consolidate similar items if enabled
 */
export function normalizeItemName(name: string, consolidate: boolean = true): string {
  if (!name) return 'صنف غير محدد';
  if (consolidate) {
    return getCanonicalItemName(name);
  }
  let cleaned = name.trim();
  cleaned = cleaned.replace(/\s+/g, ' ');
  return cleaned;
}

/**
 * Builds the complete Cross-Project Matrix data structure from raw assets and projects
 */
export function buildMatrixReportData(
  assets: any[],
  allProjects: any[],
  options?: {
    selectedProjectIds?: string[];
    selectedCategoryIds?: string[];
    companyName?: string;
    departmentName?: string;
    reportDate?: string;
    groupByExactName?: boolean;
    consolidateSimilarItems?: boolean;
  }
): MatrixReportData {
  const companyName = options?.companyName || 'شركة أوميجا للمقاولات والتجارة';
  const departmentName = options?.departmentName || 'قسم إدارة الأصول والعهد';
  const reportDate = options?.reportDate || new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
  const shouldConsolidate = options?.consolidateSimilarItems !== false && !options?.groupByExactName;

  // 1. Determine active project columns
  let activeProjects: MatrixProject[] = [];
  const projectMap = new Map<string, MatrixProject>();

  // Add projects from project list
  (allProjects || []).forEach((p: any) => {
    const id = String(p._id || p.id);
    if (!options?.selectedProjectIds || options.selectedProjectIds.length === 0 || options.selectedProjectIds.includes(id)) {
      const proj = { id, name: p.name || 'مشروع غير مسمى', location: p.location };
      projectMap.set(id, proj);
    }
  });

  // Also include any project present on assets
  assets.forEach((a: any) => {
    const pId = a.projectId?._id ? String(a.projectId._id) : a.projectId ? String(a.projectId) : 'unassigned';
    const pName = a.projectId?.name || a.projectName || 'غير محدد';
    if (!projectMap.has(pId)) {
      if (!options?.selectedProjectIds || options.selectedProjectIds.length === 0 || options.selectedProjectIds.includes(pId)) {
        projectMap.set(pId, { id: pId, name: pName });
      }
    }
  });

  activeProjects = Array.from(projectMap.values());

  // Sort projects nicely (e.g. Headquarters / المكتب الإداري first if exists, then alphabetical)
  activeProjects.sort((a, b) => {
    if (a.name.includes('إداري') || a.name.includes('رئيسي') || a.name.includes('الشركة')) return -1;
    if (b.name.includes('إداري') || b.name.includes('رئيسي') || b.name.includes('الشركة')) return 1;
    return a.name.localeCompare(b.name, 'ar');
  });

  const includedProjectsText = activeProjects.map(p => p.name).join(' — ');

  // 2. Classify and group assets by category and item name
  // Section Map: CategoryId -> items map (ItemName -> row data)
  interface SectionAccumulator {
    category: SmartCategory;
    itemsMap: Map<string, {
      itemName: string;
      quantities: Record<string, number>;
      assetIds: string[];
      notes: Set<string>;
    }>;
  }

  const sectionMap = new Map<string, SectionAccumulator>();

  assets.forEach((asset: any) => {
    // Filter by category if selected
    const assetDbCatId = asset.categoryId?._id ? String(asset.categoryId._id) : asset.categoryId ? String(asset.categoryId) : '';
    if (options?.selectedCategoryIds && options.selectedCategoryIds.length > 0 && assetDbCatId && !options.selectedCategoryIds.includes(assetDbCatId)) {
      return;
    }

    const pId = asset.projectId?._id ? String(asset.projectId._id) : asset.projectId ? String(asset.projectId) : 'unassigned';
    
    // Check if project is included
    if (options?.selectedProjectIds && options.selectedProjectIds.length > 0 && !options.selectedProjectIds.includes(pId)) {
      return;
    }

    // Classify the exact canonical label that will be displayed in the report.
    // This keeps a normalized item from appearing in multiple category sections.
    const itemName = normalizeItemName(asset.name, shouldConsolidate);
    const classification = classifyAsset({ ...asset, name: itemName });
    const catId = classification.category.id;

    if (!sectionMap.has(catId)) {
      sectionMap.set(catId, {
        category: classification.category,
        itemsMap: new Map(),
      });
    }

    const section = sectionMap.get(catId)!;
    const qty = Number(asset.quantity) || 1;

    if (!section.itemsMap.has(itemName)) {
      section.itemsMap.set(itemName, {
        itemName,
        quantities: {},
        assetIds: [],
        notes: new Set(),
      });
    }

    const itemRecord = section.itemsMap.get(itemName)!;
    itemRecord.quantities[pId] = Math.round(((itemRecord.quantities[pId] || 0) + qty + Number.EPSILON) * 1000) / 1000;
    itemRecord.assetIds.push(String(asset._id || asset.systemId));
    if (asset.notes && asset.notes.trim()) itemRecord.notes.add(asset.notes.trim());
  });

  // Helper for float precision cleanup
  const roundQty = (val: number) => Math.round((val + Number.EPSILON) * 1000) / 1000;

  // 3. Transform into sorted sections and rows
  const sortedCategories = Array.from(sectionMap.values()).sort(
    (a, b) => a.category.order - b.category.order
  );

  let globalItemIndex = 1;
  let grandTotalQuantity = 0;
  const grandTotalByProject: Record<string, number> = {};
  activeProjects.forEach(p => { grandTotalByProject[p.id] = 0; });

  let sectionIndex = 1;
  const sections: MatrixCategorySection[] = [];

  for (const catAcc of sortedCategories) {
    if (catAcc.itemsMap.size === 0) continue;

    const rows: MatrixItemRow[] = [];
    let sectionTotalQty = 0;
    const sectionProjectTotals: Record<string, number> = {};
    activeProjects.forEach(p => { sectionProjectTotals[p.id] = 0; });

    // Sort items by name in Arabic
    const sortedItemNames = Array.from(catAcc.itemsMap.keys()).sort((a, b) => a.localeCompare(b, 'ar'));

    for (const itemName of sortedItemNames) {
      const itemData = catAcc.itemsMap.get(itemName)!;
      let rowTotal = 0;

      activeProjects.forEach(proj => {
        const pQty = itemData.quantities[proj.id] || 0;
        rowTotal = roundQty(rowTotal + pQty);
        sectionProjectTotals[proj.id] = roundQty(sectionProjectTotals[proj.id] + pQty);
        grandTotalByProject[proj.id] = roundQty(grandTotalByProject[proj.id] + pQty);
      });

      if (rowTotal > 0) {
        rows.push({
          itemIndex: globalItemIndex++,
          itemName: itemData.itemName,
          totalQuantity: rowTotal,
          quantitiesByProject: itemData.quantities,
          assetIds: itemData.assetIds,
          notes: Array.from(itemData.notes).join(' | '),
        });

        sectionTotalQty = roundQty(sectionTotalQty + rowTotal);
        grandTotalQuantity = roundQty(grandTotalQuantity + rowTotal);
      }
    }

    if (rows.length > 0) {
      sections.push({
        categoryId: catAcc.category.id,
        categoryName: catAcc.category.name.replace(/^قسم\s+/, ''), // clean category title
        order: catAcc.category.order,
        sectionIndex: sectionIndex++,
        totalQuantity: sectionTotalQty,
        items: rows,
        projectTotals: sectionProjectTotals,
      });
    }
  }

  return {
    projects: activeProjects,
    sections,
    grandTotalQuantity,
    grandTotalByProject,
    totalUniqueItemsCount: globalItemIndex - 1,
    companyName,
    departmentName,
    reportDate,
    includedProjectsText,
  };
}

/**
 * Generates Colored HTML Spreadsheet (.xls) that Excel renders with 100% exact colors,
 * headers, banners, project columns, and borders as in the user's reference sheet.
 */
export function generateMatrixColoredHTMLExcel(
  data: MatrixReportData,
  signatories?: SignatoryItem[]
): string {
  const totalCols = 3 + data.projects.length; // Index + Name + Total + Projects

  let tablesHTML = '';

  data.sections.forEach((section) => {
    // Category Banner
    let sectionBannerHTML = `
      <tr style="height: 36px;">
        <td colspan="${totalCols}" style="background-color: #E2E8F0 !important; color: #0F172A !important; font-size: 13pt; font-weight: 800; text-align: right; padding: 8px 14px; border: 1px solid #CBD5E1; border-top: 2px solid #94A3B8;">
          ${escapeXML(section.categoryName)} &mdash; إجمالي القسم: <span style="color: #1D4ED8; font-weight: 900;">${section.totalQuantity}</span> .${section.sectionIndex}
        </td>
      </tr>
    `;

    // Table Header Row for this section
    let headerCellsHTML = `
      <th style="background-color: #1B365D !important; color: #FFFFFF !important; font-size: 12pt; font-weight: 700; text-align: center; width: 45px; border: 1px solid #0F172A;">م</th>
      <th style="background-color: #1B365D !important; color: #FFFFFF !important; font-size: 12.5pt; font-weight: 700; text-align: right; padding: 8px 12px; width: 340px; border: 1px solid #0F172A;">اسم الصنف / المعدة</th>
      <th style="background-color: #1B365D !important; color: #FFFFFF !important; font-size: 12pt; font-weight: 700; text-align: center; width: 130px; border: 1px solid #0F172A;">الإجمالي بكل المواقع</th>
    `;

    data.projects.forEach((p) => {
      headerCellsHTML += `<th style="background-color: #1B365D !important; color: #FFFFFF !important; font-size: 11.5pt; font-weight: 700; text-align: center; min-width: 100px; padding: 8px; border: 1px solid #0F172A;">${escapeXML(p.name)}</th>`;
    });

    let itemsRowsHTML = '';
    section.items.forEach((item) => {
      let projectCellsHTML = '';
      data.projects.forEach((p) => {
        const q = item.quantitiesByProject[p.id];
        const valText = q && q > 0 ? q : '';
        const bgStyle = q && q > 0 ? 'background-color: #FFFFFF !important; font-weight: 700; color: #0F172A;' : 'background-color: #F8FAFC !important; color: #94A3B8;';
        projectCellsHTML += `
          <td style="${bgStyle} font-size: 12pt; text-align: center; padding: 6px; border: 1px solid #E2E8F0;">
            ${valText}
          </td>
        `;
      });

      itemsRowsHTML += `
        <tr style="height: 32px;">
          <td style="background-color: #F1F5F9 !important; color: #334155 !important; font-size: 11.5pt; font-weight: 700; text-align: center; border: 1px solid #CBD5E1;">
            ${item.itemIndex}
          </td>
          <td style="font-size: 12pt; font-weight: 600; color: #0F172A; padding: 6px 12px; border: 1px solid #E2E8F0; text-align: right;">
            ${escapeXML(item.itemName)}
          </td>
          <td style="font-size: 12.5pt; font-weight: 800; color: #1D4ED8; text-align: center; padding: 6px; border: 1px solid #CBD5E1; background-color: #EFF6FF !important;">
            ${item.totalQuantity}
          </td>
          ${projectCellsHTML}
        </tr>
      `;
    });

    tablesHTML += `
      ${sectionBannerHTML}
      <tr style="height: 36px;">
        ${headerCellsHTML}
      </tr>
      ${itemsRowsHTML}
      <tr style="height: 14px;"><td colspan="${totalCols}" style="border: none;"></td></tr>
    `;
  });

  // Grand Total Summary Row
  let grandTotalProjectsHTML = '';
  data.projects.forEach((p) => {
    grandTotalProjectsHTML += `
      <td style="background-color: #0F172A !important; color: #38BDF8 !important; font-size: 13pt; font-weight: 900; text-align: center; padding: 10px; border: 1px solid #000000;">
        ${data.grandTotalByProject[p.id] || 0}
      </td>
    `;
  });

  const grandTotalRowHTML = `
    <tr style="height: 42px;">
      <td colspan="2" style="background-color: #0F172A !important; color: #FFFFFF !important; font-size: 13.5pt; font-weight: 900; text-align: center; padding: 10px 14px; border: 1px solid #000000;">
        الإجمالي العام لجميع الأصول والمعدات بكل المواقع
      </td>
      <td style="background-color: #1E3A8A !important; color: #60A5FA !important; font-size: 14pt; font-weight: 900; text-align: center; padding: 10px; border: 1px solid #000000;">
        ${data.grandTotalQuantity}
      </td>
      ${grandTotalProjectsHTML}
    </tr>
  `;

  // Signatures
  const hasSignatures = signatories && signatories.length > 0;
  const sigs = hasSignatures ? signatories : [];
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
    <x:Name>حصر شامل لجميع المشاريع</x:Name>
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
  <!-- Big Navy Main Header -->
  <tr style="height: 48px;">
    <td colspan="${totalCols}" style="background-color: #1B365D !important; color: #FFFFFF !important; font-size: 17pt; font-weight: 900; text-align: center; padding: 10px; border: 1px solid #0F172A;">
      ${escapeXML(data.companyName)}
    </td>
  </tr>
  <tr style="height: 32px;">
    <td colspan="${totalCols}" style="background-color: #2A4365 !important; color: #F0F9FF !important; font-size: 12.5pt; font-weight: 700; text-align: center; padding: 6px; border: 1px solid #1E293B;">
      ${escapeXML(data.departmentName)} &mdash; تقرير الحصر الشامل لكل المعدات والأصول بجميع المواقع والمشاريع
    </td>
  </tr>
  <tr style="height: 28px;">
    <td colspan="${totalCols}" style="background-color: #F8FAFC !important; color: #475569 !important; font-size: 11pt; font-weight: 600; text-align: center; padding: 4px; border-bottom: 2px solid #CBD5E1;">
      تاريخ إعداد التقرير: ${escapeXML(data.reportDate)} | المواقع المشمولة: ${escapeXML(data.includedProjectsText)}
    </td>
  </tr>
  <tr style="height: 16px;"><td colspan="${totalCols}" style="border: none;"></td></tr>

  ${tablesHTML}

  ${grandTotalRowHTML}

  <tr style="height: 28px;"><td colspan="${totalCols}" style="border: none;"></td></tr>
  <tr style="height: 34px;">
    <td colspan="${totalCols}" style="background-color: #F1F5F9 !important; color: #0F172A !important; font-size: 13pt; font-weight: 800; text-align: center; padding: 8px; border: 1px solid #CBD5E1;">
      قسم التوقيعات والاعتماد
    </td>
  </tr>
  <tr style="height: 16px;"><td colspan="${totalCols}" style="border: none;"></td></tr>
  <tr>${sigHeaderCells}</tr>
  <tr>${sigNameCells}</tr>
  <tr>${sigTitleCells}</tr>
  <tr>${sigLineCells}</tr>
</table>
</body>
</html>`;
}

/**
 * Generates a standard native binary .xlsx Blob
 */
export function generateMatrixNativeXLSXBlob(
  data: MatrixReportData,
  signatories?: SignatoryItem[]
): Blob {
  const totalCols = 3 + data.projects.length;

  const headerProjectNames = data.projects.map(p => p.name);
  const tableHeaderRow = ['م', 'اسم الصنف / المعدة', 'الإجمالي بكل المواقع', ...headerProjectNames];

  const sheetAOA: any[][] = [
    [data.companyName],
    [`${data.departmentName} — تقرير الحصر الشامل لكل المعدات والأصول بجميع المواقع والمشاريع`],
    [`تاريخ إعداد التقرير: ${data.reportDate} | المواقع المشمولة: ${data.includedProjectsText}`],
    [],
  ];

  const merges: XLSX.Range[] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: totalCols - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: totalCols - 1 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: totalCols - 1 } },
  ];

  const rowHeights: { hpt: number }[] = [
    { hpt: 36 },
    { hpt: 26 },
    { hpt: 22 },
    { hpt: 12 },
  ];

  let currentRowIdx = 4;

  data.sections.forEach((section) => {
    // Banner row
    const bannerTitle = `${section.sectionIndex}. ${section.categoryName} — إجمالي القسم: ${section.totalQuantity}`;
    sheetAOA.push([bannerTitle]);
    merges.push({ s: { r: currentRowIdx, c: 0 }, e: { r: currentRowIdx, c: totalCols - 1 } });
    rowHeights.push({ hpt: 28 });
    currentRowIdx++;

    // Table Header
    sheetAOA.push(tableHeaderRow);
    rowHeights.push({ hpt: 28 });
    currentRowIdx++;

    // Items
    section.items.forEach((item) => {
      const projValues = data.projects.map((p) => {
        const q = item.quantitiesByProject[p.id];
        return q && q > 0 ? q : '';
      });

      sheetAOA.push([item.itemIndex, item.itemName, item.totalQuantity, ...projValues]);
      rowHeights.push({ hpt: 24 });
      currentRowIdx++;
    });

    // Space between sections
    sheetAOA.push([]);
    rowHeights.push({ hpt: 12 });
    currentRowIdx++;
  });

  // Grand Total Row
  const grandTotalProjVals = data.projects.map((p) => data.grandTotalByProject[p.id] || 0);
  sheetAOA.push(['الإجمالي العام بكل المواقع', '', data.grandTotalQuantity, ...grandTotalProjVals]);
  merges.push({ s: { r: currentRowIdx, c: 0 }, e: { r: currentRowIdx, c: 1 } });
  rowHeights.push({ hpt: 32 });
  currentRowIdx++;

  // Signatures Section
  sheetAOA.push([]);
  rowHeights.push({ hpt: 18 });
  currentRowIdx++;

  sheetAOA.push(['قسم التوقيعات والاعتماد']);
  merges.push({ s: { r: currentRowIdx, c: 0 }, e: { r: currentRowIdx, c: totalCols - 1 } });
  rowHeights.push({ hpt: 28 });
  currentRowIdx++;

  const sigs = signatories && signatories.length > 0 ? signatories : [{ name: '', title: '' }];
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
  rowHeights.push({ hpt: 22 });
  sheetAOA.push(sigNameRow);
  rowHeights.push({ hpt: 22 });
  sheetAOA.push(sigPosRow);
  rowHeights.push({ hpt: 22 });
  sheetAOA.push(sigLineRow);
  rowHeights.push({ hpt: 26 });

  const ws = XLSX.utils.aoa_to_sheet(sheetAOA);
  ws['!merges'] = merges;
  ws['!rows'] = rowHeights;

  const colsWidth: { wch: number }[] = [
    { wch: 8 },
    { wch: 42 },
    { wch: 18 },
  ];
  data.projects.forEach(() => colsWidth.push({ wch: 16 }));
  ws['!cols'] = colsWidth;

  if (!ws['!views']) ws['!views'] = [];
  ws['!views'].push({ rightToLeft: true });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "حصر شامل لجميع المشاريع");

  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/**
 * Generates an HTML document optimized for printing & saving as a PDF file in Landscape layout
 */
export function generateMatrixPrintablePDFHTML(
  data: MatrixReportData,
  signatories?: SignatoryItem[],
  logoUrl?: string
): string {
  let tablesHTML = '';

  data.sections.forEach((section) => {
    let headerThHTML = `
      <th style="width: 40px; text-align: center;">م</th>
      <th style="width: 280px; text-align: right;">اسم الصنف / المعدة</th>
      <th style="width: 110px; text-align: center;">الإجمالي</th>
    `;

    data.projects.forEach((p) => {
      headerThHTML += `<th style="text-align: center;">${escapeXML(p.name)}</th>`;
    });

    let rowsHTML = '';
    section.items.forEach((item) => {
      let pCells = '';
      data.projects.forEach((p) => {
        const q = item.quantitiesByProject[p.id];
        pCells += `<td style="text-align: center; font-weight: ${q ? '700' : '400'}; color: ${q ? '#0F172A' : '#94A3B8'};">${q || ''}</td>`;
      });

      rowsHTML += `
        <tr>
          <td style="text-align: center; font-weight: 700; background-color: #F8FAFC;">${item.itemIndex}</td>
          <td style="font-weight: 600;">${escapeXML(item.itemName)}</td>
          <td style="text-align: center; font-weight: 800; color: #1D4ED8; background-color: #EFF6FF;">${item.totalQuantity}</td>
          ${pCells}
        </tr>
      `;
    });

    tablesHTML += `
      <div class="category-block">
        <div class="category-banner">
          ${section.sectionIndex}. ${escapeXML(section.categoryName)} &mdash; إجمالي القسم: <b>${section.totalQuantity}</b>
        </div>
        <table>
          <thead>
            <tr>${headerThHTML}</tr>
          </thead>
          <tbody>
            ${rowsHTML}
          </tbody>
        </table>
      </div>
    `;
  });

  const sigs = signatories && signatories.length > 0 ? signatories : [];
  let sigCardsHTML = '';
  sigs.forEach((sig, idx) => {
    sigCardsHTML += `
      <div class="sig-card">
        <div class="sig-badge">الموقع ${idx + 1}</div>
        <div><b>الاسم:</b> ${escapeXML(sig.name || '...................................')}</div>
        <div><b>الوظيفة:</b> ${escapeXML(sig.title || '...................................')}</div>
        <div><b>التوقيع:</b> ...................................</div>
      </div>
    `;
  });

  let grandTotalProjectCells = '';
  data.projects.forEach((p) => {
    grandTotalProjectCells += `<td style="text-align: center; font-weight: 900; color: #0284C7;">${data.grandTotalByProject[p.id] || 0}</td>`;
  });

  return `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
<meta charset="utf-8">
<title>تقرير الحصر الشامل لكل المشاريع - ${escapeXML(data.companyName)}</title>
<style>
  @page {
    size: A4 landscape;
    margin: 8mm;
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
    padding: 8px;
    background: #ffffff;
    color: #0F172A;
  }
  .main-header {
    background-color: #1B365D !important;
    color: #FFFFFF !important;
    padding: 12px 20px;
    border-radius: 8px;
    margin-bottom: 16px;
  }
  .header-container {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .header-text-box {
    flex: 1;
    text-align: right;
  }
  .header-logo-box {
    background: #ffffff;
    padding: 4px 10px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 2px 4px rgba(0,0,0,0.15);
  }
  .header-logo {
    height: 44px;
    width: auto;
    object-fit: contain;
  }
  .company-title { font-size: 20px; font-weight: 900; margin-bottom: 3px; }
  .dept-title { font-size: 12.5px; font-weight: 700; color: #E0F2FE; }
  
  .category-block {
    margin-bottom: 16px;
    page-break-inside: auto;
    break-inside: auto;
  }
  .category-banner {
    background-color: #E2E8F0 !important;
    color: #0F172A !important;
    font-size: 13px;
    font-weight: 800;
    padding: 6px 12px;
    border: 1px solid #CBD5E1;
    border-radius: 6px 6px 0 0;
    page-break-after: avoid;
    break-after: avoid;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    border: 1px solid #CBD5E1;
  }
  thead {
    display: table-header-group;
  }
  tr {
    page-break-inside: avoid;
    break-inside: avoid;
  }
  th {
    background-color: #1B365D !important;
    color: #FFFFFF !important;
    font-size: 11.5px;
    font-weight: 700;
    padding: 7px 6px;
    border: 1px solid #0F172A;
  }
  td {
    padding: 5px 8px;
    border: 1px solid #E2E8F0;
    font-size: 11px;
    vertical-align: middle;
  }
  
  .grand-total-table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 14px;
    border: 2px solid #0F172A;
  }
  .grand-total-table td {
    padding: 8px 10px;
    font-size: 12.5px;
    background-color: #0F172A !important;
    color: #FFFFFF !important;
    border: 1px solid #334155;
  }
  
  .signatures-section {
    margin-top: 24px;
    page-break-inside: avoid;
  }
  .sig-banner {
    background-color: #0F172A !important;
    color: #FFFFFF !important;
    font-weight: 900;
    font-size: 12px;
    text-align: center;
    padding: 8px;
    border-radius: 6px;
    margin-bottom: 12px;
  }
  .sig-grid {
    display: flex;
    justify-content: space-around;
    gap: 12px;
  }
  .sig-card {
    flex: 1;
    background: #FFFFFF;
    border: 2px solid #94A3B8;
    border-radius: 8px;
    padding: 10px 12px;
    font-size: 11.5px;
    line-height: 2;
    color: #0F172A;
    font-weight: 700;
  }
  .sig-badge {
    display: inline-block;
    background: #DBEAFE;
    color: #1E40AF;
    font-weight: 800;
    padding: 2px 8px;
    border-radius: 4px;
    margin-bottom: 6px;
    font-size: 10.5px;
    border: 1px solid #BFDBFE;
  }
</style>
</head>
<body>
  <div class="main-header">
    <div class="header-container">
      <div class="header-text-box">
        <div class="company-title">${escapeXML(data.companyName)}</div>
        <div class="dept-title">${escapeXML(data.departmentName)} &mdash; تقرير الحصر الشامل لكل المعدات والأصول بجميع المواقع والمشاريع</div>
      </div>
      <div class="header-logo-box">
        <img src="${logoUrl || '/logo.png'}" alt="Logo" class="header-logo" onerror="this.parentElement.style.display='none'" />
      </div>
    </div>
  </div>

  ${tablesHTML}

  ${sigs && sigs.length > 0 ? `
  <div class="signatures-section">
    <div class="sig-banner">قسم التوقيعات والاعتماد الرسمي</div>
    <div class="sig-grid">
      ${sigCardsHTML}
    </div>
  </div>
  ` : ''}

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
