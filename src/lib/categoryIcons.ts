import {
  ArrowLeftRight,
  Briefcase,
  Car,
  Film,
  Gift,
  HeartPulse,
  Landmark,
  MoreHorizontal,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Utensils,
  type LucideIcon,
} from "lucide-react";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Salary: Briefcase,
  Business: Landmark,
  Investment: TrendingUp,
  Gift: Gift,
  Food: Utensils,
  Transportation: Car,
  Shopping: ShoppingBag,
  Bills: Receipt,
  Entertainment: Film,
  Health: HeartPulse,
  "Internal Transfer": ArrowLeftRight,
  "Investment Top-up": TrendingUp,
  "Cash Withdrawal": ArrowLeftRight,
  Transfer: ArrowLeftRight,
  Other: MoreHorizontal,
};

const CATEGORY_COLORS: Record<string, string> = {
  Food: "bg-blue-500",
  Transportation: "bg-purple-500",
  Shopping: "bg-orange-500",
  Bills: "bg-cyan-500",
  Entertainment: "bg-pink-500",
  Health: "bg-emerald-500",
  Other: "bg-neutral-500",
};

export function getCategoryIcon(category: string): LucideIcon {
  return CATEGORY_ICONS[category] ?? MoreHorizontal;
}

export function getCategoryColor(category: string): string {
  return CATEGORY_COLORS[category] ?? "bg-neutral-500";
}
