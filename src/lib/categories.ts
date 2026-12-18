// The shop's categories, in the order shown in the menu. `searches` are the Arabic
// Amazon Egypt searches the importer runs for each one. `guide` picks the size table
// on the product page (null for things that have no sizes), `ages` turns on the kids age filter.
export type Guide = "women" | "men" | "kids" | null;

export type CategoryDef = {
  slug: string;
  name: string;
  guide: Guide;
  ages: boolean;
  searches: { q: string; max: number }[];
};

export const CATEGORIES: CategoryDef[] = [
  { slug: "women", name: "نساء", guide: "women", ages: false, searches: [{ q: "فستان نسائي", max: 100 }, { q: "عباية نسائية", max: 100 }, { q: "حجاب وشالات نسائية", max: 100 }] },
  { slug: "curve", name: "مقاسات كبيرة", guide: "women", ages: false, searches: [{ q: "ملابس نسائية مقاسات كبيرة", max: 60 }, { q: "فستان مقاس كبير", max: 60 }] },
  { slug: "men", name: "رجال", guide: "men", ages: false, searches: [{ q: "ملابس رجالية", max: 60 }, { q: "تيشيرت رجالي", max: 60 }] },
  { slug: "kids", name: "أطفال", guide: "kids", ages: true, searches: [{ q: "ملابس بناتي أطفال", max: 100 }, { q: "ملابس ولادي أطفال", max: 100 }] },
  { slug: "baby", name: "رضّع وأمومة", guide: "kids", ages: true, searches: [{ q: "ملابس رضع مواليد", max: 60 }, { q: "ملابس حوامل", max: 40 }] },
  { slug: "underwear", name: "ملابس داخلية ونوم", guide: "women", ages: false, searches: [{ q: "بيجامة نسائية", max: 60 }, { q: "ملابس داخلية قطن", max: 60 }] },
  { slug: "shoes", name: "أحذية", guide: null, ages: false, searches: [{ q: "حذاء نسائي", max: 60 }, { q: "حذاء رياضي رجالي", max: 60 }] },
  { slug: "bags", name: "حقائب", guide: null, ages: false, searches: [{ q: "شنطة يد نسائية", max: 60 }, { q: "حقيبة ظهر", max: 60 }] },
  { slug: "jewelry", name: "مجوهرات وإكسسوارات", guide: null, ages: false, searches: [{ q: "اكسسوارات نسائية", max: 60 }, { q: "عقد واسورة", max: 60 }] },
  { slug: "beauty", name: "جمال وصحة", guide: null, ages: false, searches: [{ q: "مستحضرات تجميل", max: 60 }, { q: "عناية بالبشرة", max: 60 }] },
  { slug: "home", name: "المنزل والمطبخ", guide: null, ages: false, searches: [{ q: "مستلزمات المنزل", max: 60 }, { q: "أدوات المطبخ", max: 60 }] },
  { slug: "sports", name: "رياضة", guide: "women", ages: false, searches: [{ q: "ملابس رياضية", max: 60 }, { q: "مستلزمات رياضية", max: 60 }] },
  { slug: "pets", name: "حيوانات أليفة", guide: null, ages: false, searches: [{ q: "مستلزمات القطط", max: 60 }, { q: "مستلزمات الكلاب", max: 60 }] },
];

export function getCategory(slug: string): CategoryDef | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}
