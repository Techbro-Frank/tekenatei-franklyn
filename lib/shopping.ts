export interface ShoppingItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  bought: number;
  price: number | null;
  currency: string;
  size: string | null;
  url: string | null;
  imagePath: string | null;
  imageUrl: string | null;
  imageSrc: string | null;
  notes: string | null;
  priority: "low" | "medium" | "high";
  boughtAt: string | null;
  createdAt: string;
}

export const categories = ["Clothing", "Underwear & socks", "Shoes", "Watches & accessories", "Grooming", "Electronics", "Home", "Books", "Other"];
export const currencies = ["NGN", "AED", "USD", "CNY", "GBP", "EUR"];

export const money = (n: number, currency: string) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);

const rank = { high: 0, medium: 1, low: 2 };
/** Still to buy first (most important first), then newest. */
export const sortItems = (items: ShoppingItem[]) =>
  [...items].sort(
    (a, b) =>
      Number(a.bought >= a.quantity) - Number(b.bought >= b.quantity) ||
      rank[a.priority] - rank[b.priority] ||
      b.createdAt.localeCompare(a.createdAt)
  );
