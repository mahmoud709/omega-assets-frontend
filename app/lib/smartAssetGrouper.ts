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
  COMPUTERS: {
    id: 'COMPUTERS',
    name: 'قسم أجهزة اللابتوب والكمبيوتر',
    color: 'text-blue-700 bg-blue-50 border-blue-200',
    bgHex: 'DBEAFE',
    order: 2,
  },
  NETWORKING: {
    id: 'NETWORKING',
    name: 'قسم أجهزة الشبكات',
    color: 'text-violet-700 bg-violet-50 border-violet-200',
    bgHex: 'EDE9FE',
    order: 3,
  },
  PRINTERS_IT: {
    id: 'PRINTERS_IT',
    name: 'قسم الطابعات ووسائط التخزين',
    color: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    bgHex: 'E0E7FF',
    order: 4,
  },
  HVAC: {
    id: 'HVAC',
    name: 'قسم أجهزة التكييف والتبريد والتهوية',
    color: 'text-cyan-700 bg-cyan-50 border-cyan-200',
    bgHex: 'CFFAFE',
    order: 5,
  },
  SCAFFOLDING: {
    id: 'SCAFFOLDING',
    name: 'قسم السقالات والشدات المعدنية والمستلزمات',
    color: 'text-orange-700 bg-orange-50 border-orange-200',
    bgHex: 'FFEDD5',
    order: 6,
  },
  HEAVY_EQUIPMENT: {
    id: 'HEAVY_EQUIPMENT',
    name: 'قسم المعدات والآلات والعدد الميكانيكية والكهربائية',
    color: 'text-amber-800 bg-amber-100/50 border-amber-300',
    bgHex: 'FEF3C7',
    order: 7,
  },
  FURNITURE: {
    id: 'FURNITURE',
    name: 'قسم الأثاث والتجهيزات المكتبية',
    color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    bgHex: 'D1FAE5',
    order: 8,
  },
  APPLIANCES: {
    id: 'APPLIANCES',
    name: 'قسم تجهيزات الموقع',
    color: 'text-teal-700 bg-teal-50 border-teal-200',
    bgHex: 'CCFBF1',
    order: 9,
  },
  VEHICLES: {
    id: 'VEHICLES',
    name: 'قسم السيارات والمركبات والمعدات الثقيلة',
    color: 'text-purple-700 bg-purple-50 border-purple-200',
    bgHex: 'F3E8FF',
    order: 10,
  },
  SAFETY: {
    id: 'SAFETY',
    name: 'قسم مهمات السلامة وأدوات الوقاية',
    color: 'text-rose-700 bg-rose-50 border-rose-200',
    bgHex: 'FFE4E6',
    order: 11,
  },
  OTHER: {
    id: 'OTHER',
    name: 'قسم أصول ومهمات متنوعة',
    color: 'text-slate-700 bg-slate-50 border-slate-200',
    bgHex: 'F1F5F9',
    order: 12,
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
    keywords: ['ميزان', 'قامة', 'حامل ميزان', 'حامل الخشبي', 'حامل ألومنيوم', 'حامل ثلاثي', 'شريط قياس', 'بوصلة', 'مسطرة مساحة', 'توتال', 'توتل', 'سوكيا', 'تودوليت', 'ثيودوليت', 'توداليت', 'gps', 'جي بي اس', 'ليزر', 'كاميرا مساحة', 'محطة مساحية', 'تارجت', 'بريزم', 'ميني بريزم', 'برزم', 'ميني برزم', 'شاحن بطارية', 'بطارية توتال'],
  },

  // 2. Computers & Laptops only
  {
    categoryId: 'COMPUTERS',
    subGroup: 'أجهزة اللابتوب والكمبيوتر',
    keywords: ['كمبيوتر', 'حاسب', 'لاب', 'لابتوب', 'laptop', 'pc', 'بي سي', 'ورstation', 'workstation', 'آيباد', 'ipad', 'تابلت', 'tablet', 'شاشة كمبيوتر', 'ماوس', 'كيبورد', 'zbook', 'thinkpad', 'elitebook', 'precision', 'lenovo', 'dell', 'acer', 'macbook', 'hp i7', 'hp i5', 'hp i3', 'hp zbook', 'hp elitebook'],
  },

  // 3. Networking Equipment
  {
    categoryId: 'NETWORKING',
    subGroup: 'أجهزة الشبكات',
    keywords: ['راوتر', 'رواتر', 'سويتش', 'switch', 'اكسس بوانت', 'اكسيس بوينت', 'access point', 'tp-link', 'tplink', 'tl-wr840n'],
  },

  // 4. Printers, Storage & IT
  {
    categoryId: 'PRINTERS_IT',
    subGroup: 'الطابعات ووسائط التخزين',
    keywords: ['طابعة', 'طابعه', 'printer', 'ماسح', 'سكانر', 'scanner', 'حبر', 'احبار', 'فاكس', 'فلاش', 'فلاشه', 'فلاشة', 'هارد', 'سيرفر', 'يو بي إس', 'ups', 'مثبت كهرباء', 'مثبت تيار', 'مثبت جهد', 'ماكينة تصوير', 'ماكينه تصوير', 'مكنة تصوير', 'مكنه تصوير', 'ماكنبه تصوير', 'ماكنة تصوير', 'الة تصوير', 'آلة تصوير'],
  },

  // 5. HVAC & Air Conditioners
  {
    categoryId: 'HVAC',
    subGroup: 'أجهزة التكييف والتبريد',
    keywords: ['تكييف', 'تكييفات', 'مكيف', 'مكيفات', 'تكييف كاريير', 'تكييف شارب', 'تكييف lg', 'كولدير', 'مبرد ماء', 'مبرد مياه', 'مروحة', 'مروحه', 'مراوح', 'تهوية', 'سخان مياه', 'سخان'],
  },

  // 5. Scaffolding & Formwork
  {
    categoryId: 'SCAFFOLDING',
    subGroup: 'السقالات والشدات',
    keywords: ['سقالة', 'سقالات', 'شدة', 'كلبس', 'ماسورة سقالة', 'جاك', 'يو هيد', 'صينية سقالة', 'لوح ممر', 'بليتة'],
  },

  // 6. Heavy Equipment & Tools
  {
    categoryId: 'HEAVY_EQUIPMENT',
    subGroup: 'المعدات والآلات والعدد',
    keywords: ['مولد', 'خلاطة', 'مضخة', 'طلمبة', 'كمبروسر', 'كمبروسور', 'هزاز', 'دكاك', 'كور', 'صاروخ', 'هيلتي', 'ونش', 'شغاط', 'منشار', 'ماكينة لحام', 'شاكوش', 'مرزبة', 'مقص حديد', 'قصاصة', 'عتلة'],
  },

  // 7. Furniture
  {
    categoryId: 'FURNITURE',
    subGroup: 'الأثاث والمكاتب',
    keywords: ['مكتب', 'كرسي', 'كراسي', 'دولاب', 'طاولة', 'ترابيزة', 'كنبة', 'انتريه', 'شماعة', 'رفوف', 'سرير'],
  },

  // 8. Site Appliances (Other than HVAC)
  {
    categoryId: 'APPLIANCES',
    subGroup: 'تجهيزات الموقع',
    keywords: ['ثلاجة', 'ثلاجه', 'كاتل', 'غلاية', 'تليفزيون', 'شاشة تليفزيون', 'ميكروويف', 'بوتاجاز', 'غسالة', 'دفاية', 'دفايه', 'شاشة عرض', 'شاشه عرض', 'تلفزيون'],
  },

  // 9. Vehicles
  {
    categoryId: 'VEHICLES',
    subGroup: 'السيارات والمركبات',
    keywords: ['سيارة', 'عربية', 'اتوبيس', 'ميكروباص', 'لودر', 'حفار', 'جرار', 'مكبس', 'مقطورة', 'شاحنة', 'ونش حركة', 'بيك اب', 'دبابة'],
  },

  // 10. Safety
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

  // Fallback roots if no explicit keyword matched
  if (highestScore === 0) {
    if (/ميزان|قامة|حامل|توتال|تودوليت|قياس|تارجت|بريزم|برزم|شاحن بطارية/.test(assetName)) {
      bestMatchCategory = SMART_CATEGORIES.SURVEY;
      bestSubGroup = 'أجهزة ومعدات المساحة';
    } else if (/لاب|كمبيوتر|workstation|pc|zbook|elitebook|thinkpad|lenovo|dell/.test(assetName)) {
      bestMatchCategory = SMART_CATEGORIES.COMPUTERS;
      bestSubGroup = 'أجهزة اللابتوب والكمبيوتر';
    } else if (/راوتر|رواتر|سويتش|switch|اكسيس|tp-link/.test(assetName)) {
      bestMatchCategory = SMART_CATEGORIES.NETWORKING;
      bestSubGroup = 'أجهزة الشبكات';
    } else if (/طابعة|طابعه|فلاش|سيرفر|تصوير|مثبت/.test(assetName)) {
      bestMatchCategory = SMART_CATEGORIES.PRINTERS_IT;
      bestSubGroup = 'الطابعات ووسائط التخزين';
    } else if (/تكييف|مكيف|كولدير|مبرد|مروحة|مروحه|مراوح/.test(assetName)) {
      bestMatchCategory = SMART_CATEGORIES.HVAC;
      bestSubGroup = 'أجهزة التكييف والتبريد';
    } else if (/سقالة|شدة|كلبس/.test(assetName)) {
      bestMatchCategory = SMART_CATEGORIES.SCAFFOLDING;
      bestSubGroup = 'السقالات والشدات';
    } else if (/مولد|خلاطة|هيلتي|صاروخ|دكاك/.test(assetName)) {
      bestMatchCategory = SMART_CATEGORIES.HEAVY_EQUIPMENT;
      bestSubGroup = 'المعدات والآلات';
    } else if (/مكتب|كرسي|دولاب/.test(assetName)) {
      bestMatchCategory = SMART_CATEGORIES.FURNITURE;
      bestSubGroup = 'الأثاث والمكاتب';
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
