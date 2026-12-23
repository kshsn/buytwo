// The shop's categories, in the order shown in the menu. `searches` are the Arabic
// Amazon Egypt searches the importer runs for each one. `guide` picks the size table
// on the product page (null for things that have no sizes), `ages` turns on the kids age filter.
export type Guide = "women" | "men" | "kids" | null;

// A shortcut inside a category: shows products whose title contains `q`.
// `q` may list alternative spellings separated by "|" (any one of them matches).
export type SubCategory = { name: string; q: string };

export type CategoryDef = {
  slug: string;
  name: string;
  guide: Guide;
  ages: boolean;
  searches: { q: string; max: number }[];
  subs: SubCategory[];
};

export const CATEGORIES: CategoryDef[] = [
  { slug: "women", name: "نساء", guide: "women", ages: false, searches: [{ q: "فستان نسائي", max: 100 }, { q: "عباية نسائية", max: 100 }, { q: "حجاب وشالات نسائية", max: 100 }, { q: "جوارب نسائية", max: 60 }, { q: "كولون نسائي", max: 60 }, { q: "ملابس داخلية نسائية", max: 60 }, { q: "حمالة صدر نسائية", max: 60 }], subs: [{ name: "فساتين", q: "فستان" }, { name: "عبايات", q: "عباية" }, { name: "حجاب", q: "حجاب" }, { name: "شالات", q: "شال" }, { name: "طرح", q: "طرح" }, { name: "بلوزات", q: "بلوز" }, { name: "بناطيل", q: "بنطال" }, { name: "جاكيتات", q: "جاكيت" }, { name: "تنانير", q: "تنورة" }, { name: "أطقم", q: "طقم" }, { name: "جوارب", q: "جورب|جوارب|شراب" }, { name: "كولون وتيتس", q: "كولون|تيتس|ليجن" }, { name: "ملابس داخلية", q: "داخلي|كيلوت|بوكسر" }, { name: "حمالات صدر", q: "حمالة|حمالات|سوتيان|بدي" }] },

  { slug: "curve", name: "مقاسات كبيرة", guide: "women", ages: false, searches: [{ q: "ملابس نسائية مقاسات كبيرة", max: 60 }, { q: "فستان مقاس كبير", max: 60 }], subs: [{ name: "فساتين", q: "فستان" }, { name: "بلوزات", q: "بلوز" }, { name: "بناطيل", q: "بنطال" }, { name: "عبايات", q: "عباية" }] },

  { slug: "men", name: "رجال", guide: "men", ages: false, searches: [{ q: "ملابس رجالية", max: 60 }, { q: "تيشيرت رجالي", max: 60 }, { q: "بدلة رجالي رسمية", max: 60 }, { q: "قميص رجالي رسمي", max: 60 }, { q: "بنطلون رجالي كلاسيك", max: 40 }, { q: "تيشيرت بولو رجالي", max: 40 }, { q: "قميص رجالي كاجوال ستريتش", max: 40 }, { q: "قميص رجالي ضد التجاعيد", max: 40 }], subs: [{ name: "بدل رسمية", q: "بدلة|بدل|بليزر" }, { name: "قمصان رسمية", q: "رسمي|كلاسيك" }, { name: "تيشيرتات", q: "تيشيرت" }, { name: "بولو", q: "بولو" }, { name: "قمصان", q: "قميص" }, { name: "بناطيل", q: "بنطال" }, { name: "جاكيتات", q: "جاكيت" }, { name: "ملابس رياضية", q: "رياضي" }] },

  { slug: "kids", name: "أطفال", guide: "kids", ages: true, searches: [{ q: "ملابس بناتي أطفال", max: 100 }, { q: "ملابس ولادي أطفال", max: 100 }], subs: [{ name: "بنات", q: "بنات" }, { name: "أولاد", q: "أولاد" }, { name: "فساتين", q: "فستان" }, { name: "أطقم", q: "طقم" }, { name: "بيجامات", q: "بيجامة" }, { name: "تيشيرتات", q: "تيشيرت" }, { name: "بناطيل", q: "بنطال" }] },

  { slug: "baby", name: "رضّع وأمومة", guide: "kids", ages: true, searches: [{ q: "ملابس رضع مواليد", max: 60 }, { q: "ملابس حوامل", max: 40 }], subs: [{ name: "مواليد", q: "مواليد" }, { name: "رضّع", q: "رضع" }, { name: "أطقم", q: "طقم" }, { name: "أوفرول", q: "أوفرول" }, { name: "حوامل", q: "حامل" }] },

  { slug: "underwear", name: "ملابس داخلية ونوم", guide: "women", ages: false, searches: [{ q: "بيجامة نسائية", max: 60 }, { q: "ملابس داخلية قطن", max: 60 }], subs: [{ name: "بيجامات", q: "بيجامة" }, { name: "ملابس داخلية", q: "داخلي" }, { name: "ملابس نوم", q: "نوم" }, { name: "حمالات صدر", q: "حمالة" }] },

  { slug: "shoes", name: "أحذية", guide: null, ages: false, searches: [{ q: "حذاء نسائي", max: 60 }, { q: "حذاء رياضي رجالي", max: 60 }], subs: [{ name: "صنادل", q: "صندل" }, { name: "أحذية رياضية", q: "رياضي" }, { name: "كعب عالٍ", q: "كعب" }, { name: "بوت", q: "بوت" }, { name: "شباشب", q: "شبشب" }] },

  { slug: "bags", name: "حقائب", guide: null, ages: false, searches: [{ q: "شنطة يد نسائية", max: 60 }, { q: "حقيبة ظهر", max: 60 }], subs: [{ name: "شنط يد", q: "شنطة" }, { name: "حقائب ظهر", q: "ظهر" }, { name: "محافظ", q: "محفظة" }, { name: "حقائب كتف", q: "كتف" }] },

  { slug: "jewelry", name: "مجوهرات وإكسسوارات", guide: null, ages: false, searches: [{ q: "اكسسوارات نسائية", max: 60 }, { q: "عقد واسورة", max: 60 }], subs: [{ name: "عقود", q: "عقد" }, { name: "أساور", q: "سوار" }, { name: "أقراط", q: "حلق" }, { name: "خواتم", q: "خاتم" }, { name: "ساعات", q: "ساعة" }, { name: "نظارات", q: "نظارة" }] },

  { slug: "beauty", name: "جمال وصحة", guide: null, ages: false, searches: [{ q: "مستحضرات تجميل", max: 60 }, { q: "عناية بالبشرة", max: 60 }], subs: [{ name: "مكياج", q: "مكياج" }, { name: "عناية بالبشرة", q: "بشرة" }, { name: "عطور", q: "عطر" }, { name: "عناية بالشعر", q: "شعر" }, { name: "أظافر", q: "أظافر" }] },

  { slug: "home", name: "المنزل والمطبخ", guide: null, ages: false, searches: [{ q: "مستلزمات المنزل", max: 60 }, { q: "أدوات المطبخ", max: 60 }], subs: [{ name: "المطبخ", q: "مطبخ" }, { name: "منظمات", q: "منظم" }, { name: "ديكور", q: "ديكور" }, { name: "مفارش", q: "مفرش" }] },

  { slug: "sports", name: "رياضة", guide: "women", ages: false, searches: [{ q: "ملابس رياضية", max: 60 }, { q: "مستلزمات رياضية", max: 60 }], subs: [{ name: "ليجنج", q: "ليجن" }, { name: "تيشيرتات", q: "تيشيرت" }, { name: "أحذية", q: "حذاء" }, { name: "يوغا", q: "يوغا" }] },

  { slug: "pets", name: "حيوانات أليفة", guide: null, ages: false, searches: [{ q: "مستلزمات القطط", max: 60 }, { q: "مستلزمات الكلاب", max: 60 }], subs: [{ name: "قطط", q: "قطط" }, { name: "كلاب", q: "كلاب" }, { name: "طعام", q: "طعام" }, { name: "ألعاب", q: "ألعاب" }] },

];

export function getCategory(slug: string): CategoryDef | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}
