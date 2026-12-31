import {
  Banknote,
  Landmark,
  PieChart,
  TrendingUp,
  WalletCards,
} from "lucide-react";

export const ACCOUNT_ICONS = {
  cash: Banknote,
  bank: Landmark,
  wallet: WalletCards,
  stock: TrendingUp,
  fund: PieChart,
} as const;
