const PANTS = /بنطلون|بنطال|بناطيل|بنطلونات|pants|trousers/i;

// Men's suits (jackets and full suits) are shown with a single clean photo; everything else needs
// two angles. Plain trousers that merely mention "بدلة" do not count as suits.
export function minCleanPhotos(category: string, title: string, normal: number): number {
  const suit = category === "men" && title.includes("بدلة") && !PANTS.test(title);
  return suit ? 1 : normal;
}
