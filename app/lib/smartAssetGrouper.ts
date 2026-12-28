export interface SmartCategory {
  id: string;
  name: string;
  color: string;
  bgHex: string;
  order: number;
}

export const SMART_CATEGORIES: Record<string, SmartCategory> = {
  SURVEY: {
    id: 'SURVEY',
    name: 'قسم أجهزة ومعدات المساحة والمعايرة',
    color: 'text-amber-700 bg-amber-50 border-amber-200',
    bgHex: 'FEF3C7',
    order: 1,
  },
  LAPTOPS: {
    id: 'COMPUTERS',
    name: 'قسم أجهزة الكمبيوتر واللابتوب والشاشات',
    color: 'text-blue-700 bg-blue-50 border-blue-200',
    bgHex: 'DBEAFE',
    order: 2,
  },
  DESKTOPS: {
    id: 'COMPUTERS',
    name: 'قسم أجهزة الكمبيوتر واللابتوب والشاشات',
    color: 'text-blue-700 bg-blue-50 border-blue-200',
    bgHex: 'DBEAFE',
    order: 2,
  },
  COMPUTERS: {
    id: 'COMPUTERS',
    name: 'قسم أجهزة الكمبيوتر واللابتوب والشاشات',
    color: 'text-blue-700 bg-blue-50 border-blue-200',
    bgHex: 'DBEAFE',
    order: 2,
  },
  NETWORKING: {
    id: 'NETWORKING',
    name: 'قسم أجهزة الشبكات',
    color: 'text-violet-700 bg-violet-50 border-violet-200',
    bgHex: 'EDE9FE',
    order: 4,
  },
  PRINTERS_IT: {
    id: 'PRINTERS_IT',
    name: 'قسم الطابعات ووسائط التخزين',
    color: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    bgHex: 'E0E7FF',
    order: 5,
  },
  HVAC: {
    id: 'HVAC',
    name: 'قسم أجهزة التكييف والتبريد والتهوية',
    color: 'text-cyan-700 bg-cyan-50 border-cyan-200',
    bgHex: 'CFFAFE',
    order: 6,
  },
  SCAFFOLDING: {
    id: 'SCAFFOLDING',
    name: 'قسم السقالات والشدات المعدنية والمستلزمات',
    color: 'text-orange-700 bg-orange-50 border-orange-200',
    bgHex: 'FFEDD5',
    order: 7,
  },
  HEAVY_EQUIPMENT: {
    id: 'HEAVY_EQUIPMENT',
    name: 'قسم المعدات والآلات والعدد الميكانيكية والكهربائية',
    color: 'text-amber-800 bg-amber-100/50 border-amber-300',
    bgHex: 'FEF3C7',
    order: 8,
  },
  FURNITURE: {
    id: 'FURNITURE',
    name: 'قسم الأثاث والتجهيزات المكتبية',
    color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    bgHex: 'D1FAE5',
    order: 9,
  },
  APPLIANCES: {
    id: 'APPLIANCES',
    name: 'قسم تجهيزات الموقع',
    color: 'text-teal-700 bg-teal-50 border-teal-200',
    bgHex: 'CCFBF1',
    order: 10,
  },
  VEHICLES: {
    id: 'VEHICLES',
    name: 'قسم السيارات والمركبات والمعدات الثقيلة',
    color: 'text-purple-700 bg-purple-50 border-purple-200',
    bgHex: 'F3E8FF',
    order: 11,
  },
  SAFETY: {
    id: 'SAFETY',
    name: 'قسم مهمات السلامة وأدوات الوقاية',
    color: 'text-rose-700 bg-rose-50 border-rose-200',
    bgHex: 'FFE4E6',
    order: 12,
  },
  UNCLASSIFIED: {
    id: 'UNCLASSIFIED',
    name: 'قسم غير مصنف — مراجعة يدوية',
    color: 'text-slate-700 bg-slate-50 border-slate-200',
    bgHex: 'F1F5F9',
    order: 13,
  },
};

/**
 * Classifies by explicit, reviewable name rules. Unknown names stay in the
 * unclassified report section so they can be checked instead of guessed.
 */
export function classifyAsset(asset: any): { category: SmartCategory; subGroup: string; matchScore: number } {
  const assetName = normalizeClassificationText(asset.name || '');
  const matched = (pattern: RegExp) => pattern.test(assetName);
  const result = (key: string, subGroup: string) => ({
    category: SMART_CATEGORIES[key] || SMART_CATEGORIES.UNCLASSIFIED,
    subGroup,
    matchScore: 200,
  });

  // Resolve specific construction tools before broad scaffolding/material terms.
  if (matched(/(?:شاكوش\s*تكسير|جاك\s*هامر|jack\s*hammer|jackhammer|شنيور|دريل|منجلة\s*مواسير|بلاور\s*هواء|ماتور\s*مياه|موتور\s*مياه|تناية\s*حديد|مثناية\s*حديد|منشار|مقص\s*حديد\s*كهرباء|ماكينة\s*لحام|اسانسير|مصعد|مولد|خلاطة|مضخة|طلمبة|بلانكو|بلانك\s*جنزير|ونش|كمبروسر|هزاز|دكاك|صاروخ|هيلتي|مرزبة|عتلة)/)) {
    return result('HEAVY_EQUIPMENT', 'المعدات والآلات والعدد');
  }

  if (matched(/(?:كرفان|كرفانات|caravan|تندة|تنده|مظلة|خيمة|كشك|كونتنر|كونتينر|container|حاوية|خزان(?:\s*مياه)?|برميل\s*صاج|ميكروويف|ميكرويف|ثلاجة|ثلاجه|كاتل|غلاية|غلايه|بوتاجاز|موقد|أنبوبة\s*غاز|انبوبة\s*غاز|اسطوانة\s*غاز|دفاية|دفايه)/)) {
    return result('APPLIANCES', 'تجهيزات الموقع');
  }

  if (matched(/(?:مكتب|كرسي|كرسى|كراسي|دولاب|طاولة|ترابيزة|تربيزة|تربيزه|كنبة|كنبه|انتريه|شماعة|رفوف|أرفف|ارفف|سرير|ادراج|أدراج)/)) {
    return result('FURNITURE', 'الأثاث والمكاتب');
  }
  if (matched(/(?:سقالة|سقالات|شدة|شدات|كلبس|ماسورة\s*سقالة|جاك\s*سقالة|يو\s*هيد|زرجينة|زرچينة|مقص\s*سقالة|مقص\s*سقاله|خشب|كونتر|سايد\s*خشب|شرايح\s*كونتر|قمطة\s*حديد|قاعدة\s*حديد|كمر\s*حديد|فتيل\s*شدة|بوست\s*شدة|جلبة\s*شدة|سلم\s*شدة)/)) {
    return result('SCAFFOLDING', 'السقالات والشدات ومستلزمات الشدة');
  }

  if (matched(/(?:لاب\s*توب|لابتوب|laptop|macbook|zbook|thinkpad|elitebook|latitude|precision|notebook|نوت\s*بوك)/)) {
    return result('COMPUTERS', 'أجهزة اللابتوب');
  }
  if (matched(/(?:دسك\s*توب|ديسك\s*توب|desktop|\bpc\b|كمبيوتر|كومبيوتر|حاسب|حاسوب|كيسة|كيسه|workstation|optiplex|prodesk|elitedesk|shared\s*dell)/) && !/طابعة|سويتش|راوتر/.test(assetName)) {
    return result('COMPUTERS', 'أجهزة الكمبيوتر والديسكتوب');
  }
  if (matched(/(?:شاشة\s*كمبيوتر|شاشه\s*كمبيوتر|\bشاشة\b|\bشاشه\b|monitor)/) && !/تليفزيون|تلفزيون|عرض/.test(assetName)) {
    return result('COMPUTERS', 'شاشات الكمبيوتر');
  }

  if (matched(/(?:تليفون|هاتف|سنترال|pbx|بصمة\s*موظفين|بصمة\s*حضور|access\s*control)/)) {
    return result('NETWORKING', 'الاتصالات والتحكم بالدخول');
  }
  if (matched(/(?:اكسيس|أكسيس|access\s*point|سويتش|switch|راوتر|رواتر|روتر|router|tp-link|tplink|myfi|mifi|ماي\s*فاي|مايفاي|d-link|dlink)/)) {
    return result('NETWORKING', 'أجهزة الشبكات');
  }
  if (matched(/(?:طابعة|طابعه|printer|ماسح|سكانر|scanner|ماكينة\s*تصوير|مكنة\s*تصوير|فلاش|فلاشة|هارد|سيرفر|ups|يو\s*بي\s*إس|استبلايزر|استبليزر|استابلايزر|استابليزر|ستبلايزر|استبلايز|استبليز|استابلايز|استابليز|stabilizer|stabiliser|مثبت\s*(?:تيار|جهد|كهرباء))/)) {
    return result('PRINTERS_IT', 'الطابعات ووسائط التخزين والطاقة الاحتياطية');
  }
  if (matched(/(?:ميزان|قامة|توتال|توتل|سوكيا|تودوليت|ثيودوليت|gps|جي\s*بي\s*اس|gbs|جي\s*بي\s*اس|محطة\s*مساحية|total\s*station|تارجت|بريزم|برزم|شاحن\s*بطارية)/)) {
    return result('SURVEY', 'أجهزة ومعدات المساحة');
  }
  if (matched(/(?:تكييف|مكيف|كولدير|مبرد\s*ماء|مبرد\s*مياه|مروحة|مروحه|مراوح|شفاط|شفاطات|سخان)/)) {
    return result('HVAC', 'أجهزة التكييف والتبريد والتهوية');
  }
  if (matched(/(?:سيارة|سياره|عربية|عربيه|اتوبيس|ميكروباص|لودر|حفار|جرار|مقطورة|مقطوره|شاحنة|شاحنه|ونش\s*برجي|ونش\s*حركة|ونش)/)) {
    return result('VEHICLES', 'السيارات والمركبات والمعدات الثقيلة');
  }

  if (matched(/(?:خوذة|خوذه|سيفتي|فيست|طفاية|طفايه|أمان|وقاية|وقايه|قناع|كمامة|كمامه|نظارة\s*سلامة|نظاره\s*سلامه|حزام\s*أمان|حزام\s*امان|اسطوانة\s*اكسجين|أسطوانة\s*أكسجين)/)) {
    return result('SAFETY', 'مهمات السلامة وأدوات الوقاية');
  }

  return {
    category: SMART_CATEGORIES.UNCLASSIFIED,
    subGroup: 'يتطلب مراجعة يدوية',
    matchScore: 0,
  };
}

function normalizeClassificationText(value: string): string {
  return String(value)
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[\s\u00a0]+/g, ' ')
    .trim();
}
export interface GroupedAssetItem {
  asset: any;
  smartCategory: SmartCategory;
  subGroup: string;
}

export interface SmartGroup {
  category: SmartCategory;
  items: GroupedAssetItem[];
}

/**
 * Takes an array of assets and returns them smartly sorted and grouped so that
 * related items (like ميزان, حامل ميزان, قامة ميزان) are stacked right next to each other.
 */
export function groupAssetsSmartly(assets: any[]): {
  grouped: SmartGroup[];
  flatSortedAssets: any[];
} {
  const classifiedItems: GroupedAssetItem[] = assets.map((asset) => {
    const classification = classifyAsset(asset);
    return {
      asset,
      smartCategory: classification.category,
      subGroup: classification.subGroup,
    };
  });

  // Group by Smart Category
  const groupMap = new Map<string, SmartGroup>();

  for (const item of classifiedItems) {
    const catId = item.smartCategory.id;
    if (!groupMap.has(catId)) {
      groupMap.set(catId, {
        category: item.smartCategory,
        items: [],
      });
    }
    groupMap.get(catId)!.items.push(item);
  }

  // Sort groups by category order
  const sortedGroups = Array.from(groupMap.values()).sort(
    (a, b) => a.category.order - b.category.order
  );

  // Sort items within each group:
  for (const group of sortedGroups) {
    group.items.sort((a, b) => {
      if (a.subGroup !== b.subGroup) {
        return a.subGroup.localeCompare(b.subGroup, 'ar');
      }
      return (a.asset.name || '').localeCompare(b.asset.name || '', 'ar');
    });
  }

  const flatSortedAssets: any[] = [];
  for (const group of sortedGroups) {
    for (const item of group.items) {
      item.asset._smartCategory = group.category;
      item.asset._smartSubGroup = item.subGroup;
      flatSortedAssets.push(item.asset);
    }
  }

  return {
    grouped: sortedGroups,
    flatSortedAssets,
  };
}
