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
  OTHER: {
    id: 'OTHER',
    name: 'قسم أصول ومهمات متنوعة',
    color: 'text-slate-700 bg-slate-50 border-slate-200',
    bgHex: 'F1F5F9',
    order: 13,
  },
};

interface KeywordRule {
  categoryId: string;
  keywords: string[];
  subGroup?: string;
}

const CATEGORY_RULES: KeywordRule[] = [
  // 1. Surveying Equipment
  {
    categoryId: 'SURVEY',
    subGroup: 'أجهزة ومعدات المساحة',
    keywords: ['ميزان', 'قامة', 'حامل ميزان', 'حامل الخشبي', 'حامل ألومنيوم', 'حامل ثلاثي', 'شريط قياس', 'بوصلة', 'مسطرة مساحة', 'توتال', 'توتل', 'سوكيا', 'تودوليت', 'ثيودوليت', 'توداليت', 'gps', 'جي بي اس', 'ليزر', 'كاميرا مساحة', 'محطة مساحية', 'محطة متكاملة', 'محطه متكامله', 'total station', 'totalstation', 'تارجت', 'بريزم', 'ميني بريزم', 'برزم', 'ميني برزم', 'شاحن بطارية', 'بطارية توتال'],
  },

  // 2. Laptops Only
  {
    categoryId: 'LAPTOPS',
    subGroup: 'أجهزة اللابتوب',
    keywords: [
      'لاب توب', 'لابتوب', 'لاب', 'laptop', 'macbook', 'zbook', 'thinkpad', 
      'elitebook', 'latitude', 'precision', 'notebook', 'نوت بوك', 
      'hp zbook', 'hp elitebook', 'dell 7530', 'dell presion', 'lenovo laptop'
    ],
  },

  // 3. Desktop PCs & Monitors
  {
    categoryId: 'DESKTOPS',
    subGroup: 'أجهزة الكمبيوتر والديسكتوب والشاشات',
    keywords: [
      'دسك توب', 'ديسك توب', 'دسك', 'ديسك', 'desktop', 'كمبيوتر', 'حاسب', 
      'pc', 'بي سي', 'كيسه', 'كيسة', 'كيس', 'case', 'workstation', 'ورstation', 
      'شاشة كمبيوتر', 'شاشه كمبيوتر', 'شاشه', 'شاشة', 'monitor', 'ماوس', 'كيبورد',
      'optiplex', 'prodesk', 'elitedesk', 'كيسه shared'
    ],
  },

  // 4. Networking Equipment
  {
    categoryId: 'NETWORKING',
    subGroup: 'أجهزة الشبكات',
    keywords: ['راوتر', 'رواتر', 'سويتش', 'switch', 'اكسس بوانت', 'اكسيس بوينت', 'access point', 'tp-link', 'tplink', 'tl-wr840n', 'myfi', 'mifi', 'ماي فاي', 'مايفاي', 'd-link', 'dlink'],
  },

  // 5. Printers, Storage & IT
  {
    categoryId: 'PRINTERS_IT',
    subGroup: 'الطابعات ووسائط التخزين',
    keywords: ['طابعة', 'طابعه', 'printer', 'ماسح', 'سكانر', 'scanner', 'حبر', 'احبار', 'فاكس', 'فلاش', 'فلاشه', 'فلاشة', 'هارد', 'سيرفر', 'يو بي إس', 'ups', 'مثبت كهرباء', 'مثبت تيار', 'مثبت جهد', 'تصوير', 'ماكينة تصوير', 'ماكينه تصوير', 'ماكنيه تصوير', 'ماكنة تصوير', 'مكنة تصوير', 'مكنه تصوير', 'ماكنبه تصوير', 'الة تصوير', 'آلة تصوير', 'versalink', 'workcentre'],
  },

  // 6. HVAC & Air Conditioners
  {
    categoryId: 'HVAC',
    subGroup: 'أجهزة التكييف والتبريد',
    keywords: ['تكييف', 'تكييفات', 'مكيف', 'مكيفات', 'تكييف كاريير', 'تكييف شارب', 'تكييف lg', 'كولدير', 'مبرد ماء', 'مبرد مياه', 'مروحة', 'مروحه', 'مراوح', 'تهوية', 'سخان مياه', 'سخان'],
  },

  // 7. Scaffolding & Formwork
  {
    categoryId: 'SCAFFOLDING',
    subGroup: 'السقالات والشدات',
    keywords: ['سقالة', 'سقالات', 'شدة', 'كلبس', 'ماسورة سقالة', 'جاك', 'يو هيد', 'صينية سقالة', 'لوح ممر', 'بليتة'],
  },

  // 8. Heavy Equipment & Tools
  {
    categoryId: 'HEAVY_EQUIPMENT',
    subGroup: 'المعدات والآلات والعدد',
    keywords: ['مولد', 'خلاطة', 'مضخة', 'طلمبة', 'كمبروسر', 'كمبروسور', 'هزاز', 'دكاك', 'كور', 'صاروخ', 'هيلتي', 'شغاط', 'منشار', 'ماكينة لحام', 'شاكوش', 'مرزبة', 'مقص حديد', 'قصاصة', 'عتلة'],
  },

  // 9. Furniture
  {
    categoryId: 'FURNITURE',
    subGroup: 'الأثاث والمكاتب',
    keywords: ['مكتب', 'كرسي', 'كراسي', 'دولاب', 'طاولة', 'ترابيزة', 'كنبة', 'انتريه', 'شماعة', 'رفوف', 'أرفف', 'ارفف', 'وحدة أرفف', 'وحده ارفف', 'سرير'],
  },

  // 10. Site Appliances (Other than HVAC)
  {
    categoryId: 'APPLIANCES',
    subGroup: 'تجهيزات الموقع',
    keywords: ['ثلاجة', 'ثلاجه', 'كاتل', 'غلاية', 'تليفزيون', 'شاشة تليفزيون', 'ميكروويف', 'بوتاجاز', 'غسالة', 'دفاية', 'دفايه', 'شاشة عرض', 'شاشه عرض', 'تلفزيون'],
  },

  // 11. Vehicles
  {
    categoryId: 'VEHICLES',
    subGroup: 'السيارات والمركبات والمعدات الثقيلة',
    keywords: ['سيارة', 'سياره', 'عربية', 'عربيه', 'اتوبيس', 'ميكروباص', 'لودر', 'حفار', 'جرار', 'مكبس', 'مقطورة', 'مقطوره', 'شاحنة', 'شاحنه', 'ونش برجي', 'ونش حركة', 'ونش', 'بيك اب', 'دبابة', 'رافعة'],
  },

  // 12. Safety
  {
    categoryId: 'SAFETY',
    subGroup: 'مهمات السلامة',
    keywords: ['خوذة', 'حذاء سلامة', 'سيفتي', 'طفاية حريق', 'حزام أمان', 'سترة', 'فيست', 'نظارة معمل'],
  },
];

/**
 * Classify a single asset by name, existing category, and specifications
 */
export function classifyAsset(asset: any): { category: SmartCategory; subGroup: string; matchScore: number } {
  const assetName = (asset.name || '').trim().toLowerCase();
  const dbCategoryName = (asset.categoryId?.name || asset.categoryId?.path || '').trim().toLowerCase();
  const notes = (asset.notes || '').trim().toLowerCase();

  // 1. High-Priority Direct Asset Name Classification (Name ALWAYS overrides DB category misfilings)
  if ((/لاب\s*توب|لابتوب|laptop|macbook|zbook|thinkpad|elitebook|latitude|precision|notebook|نوت\s*بوك/.test(assetName) || /\bلاب\b/.test(assetName)) && !/دولاب|قلاب|كلاب/.test(assetName)) {
    return { category: SMART_CATEGORIES.COMPUTERS, subGroup: 'أجهزة الكمبيوتر واللابتوب والشاشات', matchScore: 200 };
  }

  if (/دسك\s*توب|ديسك\s*توب|desktop|\bكمبيوتر\b|\bكومبيوتر\b|\bحاسب\b|\bحاسوب\b|\bكيسه\b|\bكيسة\b|\bكيس\b|workstation|optiplex|prodesk|elitedesk|shared dell/.test(assetName) && !/طابعة|طابعه|سويتش|راوتر|شاشة|شاشه/.test(assetName)) {
    return { category: SMART_CATEGORIES.COMPUTERS, subGroup: 'أجهزة الكمبيوتر واللابتوب والشاشات', matchScore: 200 };
  }

  if (/شاشة\s*كمبيوتر|شاشه\s*كمبيوتر|\bشاشة\b|\bشاشه\b|monitor/.test(assetName) && !/تليفزيون|تلفزيون|عرض/.test(assetName)) {
    return { category: SMART_CATEGORIES.COMPUTERS, subGroup: 'أجهزة الكمبيوتر واللابتوب والشاشات', matchScore: 200 };
  }

  if (/ميزان|قامة|حامل\s*ميزان|توتال|توتل|سوكيا|تودوليت|ثيودوليت|gps|جي\s*بي\s*اس|محطة\s*متكاملة|محطه\s*متكامله|محطة\s*مساحية|total\s*station|تارجت|بريزم|برزم/.test(assetName)) {
    return { category: SMART_CATEGORIES.SURVEY, subGroup: 'أجهزة ومعدات المساحة', matchScore: 200 };
  }

  if (/اكسيس|أكسيس|access\s*point|سويتش|switch|راوتر|رواتر|روتر|router|tp-link|tplink|myfi|mifi|ماي\s*فاي|مايفاي|d-link|dlink/.test(assetName)) {
    return { category: SMART_CATEGORIES.NETWORKING, subGroup: 'أجهزة الشبكات', matchScore: 200 };
  }

  if (/طابعة|طابعه|printer|ماسح|سكانر|scanner|ماكينة\s*تصوير|ماكينه\s*تصوير|مكنة\s*تصوير|فلاش|فلاشه|فلاشة|هارد|سيرفر|يو\s*بي\s*إس|ups|مثبت\s*كهرباء/.test(assetName)) {
    return { category: SMART_CATEGORIES.PRINTERS_IT, subGroup: 'الطابعات ووسائط التخزين', matchScore: 200 };
  }

  if (/تك[يى]?ي?ف|مكيف|كولدير|مبرد\s*ماء|مبرد\s*مياه|مروحة|مروحه|مراوح|شفاط|شفاطات|سخان/.test(assetName)) {
    return { category: SMART_CATEGORIES.HVAC, subGroup: 'أجهزة التكييف والتبريد والتهوية', matchScore: 200 };
  }

  if (/سيار[هة]|عربي[هة]|اتوبيس|ميكروباص|لودر|حفار|جرار|مقطور[هة]|شاحن[هة]|بيك\s*اب|ونش\s*برجي|ونش\s*حرك[هة]|\bونش\b/.test(assetName)) {
    return { category: SMART_CATEGORIES.VEHICLES, subGroup: 'السيارات والمركبات والمعدات الثقيلة', matchScore: 200 };
  }

  if (/سقالة|سقالات|شدة|كلبس|ماسورة\s*سقالة|جاك/.test(assetName)) {
    return { category: SMART_CATEGORIES.SCAFFOLDING, subGroup: 'السقالات والشدات', matchScore: 200 };
  }

  if (/مولد|خلاطة|مضخة|طلمبة|كمبروسر|هزاز|دكاك|صاروخ|هيلتي/.test(assetName)) {
    return { category: SMART_CATEGORIES.HEAVY_EQUIPMENT, subGroup: 'المعدات والآلات والعدد', matchScore: 200 };
  }

  if (/مكتب|كرس[يى]|كراس[يى]|دولاب|طاولة|ترابيزة|كنبة|انتريه|شماعة|رفوف|أرفف|ارفف|وحدة\s*أرفف|وحده\s*ارفف|وحدة\s*ارفف|رف|سرير|وحدة\s*أدراج|وحده\s*أدراج|ادراج/.test(assetName)) {
    return { category: SMART_CATEGORIES.FURNITURE, subGroup: 'الأثاث والمكاتب', matchScore: 200 };
  }

  if (/خوذة|خوذه|سيفتي|فيست|طفاية|طفايه|أمان|وقاية|وقايه|قناع|كمامة|كمامه|نظارة\s*سلامة|نظاره\s*سلامه|حزام\s*أمان|حزام\s*امان/.test(assetName)) {
    return { category: SMART_CATEGORIES.SAFETY, subGroup: 'مهمات السلامة وأدوات الوقاية', matchScore: 200 };
  }

  if (/شعلة|شعله|بوتاجاز|موقد|انبوبة|انبوبه|أنبوبة|أنبوبه|اسطوانة\s*غاز|ثلاجة|ثلاجه|كاتل|غلاية|غلايه|ميكروويف|دفاية|دفايه|قهوة|قهوه|اسبريسو|coffee|كرفان|كرفانات|caravan|حاوية|حاويه/.test(assetName)) {
    return { category: SMART_CATEGORIES.APPLIANCES, subGroup: 'تجهيزات الموقع', matchScore: 200 };
  }

  // 2. Secondary Scoring based on combined text (Asset Name + DB Category + Notes)
  const combinedText = `${assetName} ${dbCategoryName} ${notes}`;

  let bestMatchCategory: SmartCategory = SMART_CATEGORIES.OTHER;
  let bestSubGroup = 'عام';
  let highestScore = 0;

  for (const rule of CATEGORY_RULES) {
    for (const kw of rule.keywords) {
      const kwLower = kw.toLowerCase();
      if (combinedText.includes(kwLower)) {
        const score = assetName.includes(kwLower) ? kwLower.length * 2 : kwLower.length;
        if (score > highestScore) {
          highestScore = score;
          bestMatchCategory = SMART_CATEGORIES[rule.categoryId] || SMART_CATEGORIES.OTHER;
          bestSubGroup = rule.subGroup || 'عام';
        }
      }
    }
  }

  return {
    category: bestMatchCategory,
    subGroup: bestSubGroup,
    matchScore: highestScore,
  };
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
