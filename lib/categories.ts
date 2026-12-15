export const CATEGORIES = [
  "飲食",
  "交通",
  "購物",
  "娛樂",
  "居住",
  "醫療",
  "教育",
  "薪資",
  "投資",
  "其他",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_ICON: Record<string, string> = {
  飲食: "🍜",
  交通: "🚌",
  購物: "🛍️",
  娛樂: "🎳",
  居住: "🏠",
  醫療: "💊",
  教育: "📚",
  薪資: "💰",
  投資: "📈",
  其他: "📦",
};
