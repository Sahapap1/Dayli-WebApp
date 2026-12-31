import {
  Car,
  CreditCard,
  GraduationCap,
  HeartPulse,
  House,
  PawPrint,
  PiggyBank,
  Plane,
  ReceiptText,
  ShoppingBag,
  TrendingUp,
  Utensils,
  type LucideIcon,
} from "lucide-react";

/** Pockets only have a name, so the picture is guessed from it. */
const POCKET_ICONS: { icon: LucideIcon; pattern: RegExp }[] = [
  { icon: CreditCard, pattern: /บัตร|เครดิต|credit|card/i },
  { icon: TrendingUp, pattern: /ลงทุน|หุ้น|กองทุน|invest|stock|fund/i },
  { icon: PiggyBank, pattern: /ออม|เก็บ|ฉุกเฉิน|sav(e|ing)/i },
  { icon: Utensils, pattern: /กิน|อาหาร|ข้าว|กาแฟ|food|eat/i },
  { icon: Plane, pattern: /เที่ยว|ทริป|travel|trip/i },
  { icon: GraduationCap, pattern: /เรียน|เทอม|หนังสือ|school|study/i },
  { icon: HeartPulse, pattern: /หมอ|สุขภาพ|ประกัน|health/i },
  { icon: PawPrint, pattern: /แมว|หมา|สัตว์|\b(pets?|cats?|dogs?)\b/i },
  { icon: Car, pattern: /รถ|น้ำมัน|เดินทาง|\b(car|gas)\b/i },
  { icon: House, pattern: /ห้อง|บ้าน|หอ|คอนโด|\b(rent|home|house)\b/i },
  { icon: ReceiptText, pattern: /บิล|ค่าน้ำ|ค่าไฟ|เน็ต|\bbills?\b/i },
  { icon: ShoppingBag, pattern: /ช้อป|ช็อป|ซื้อ|shop/i },
];

export function getPocketIcon(name: string): LucideIcon {
  return (
    POCKET_ICONS.find(({ pattern }) => pattern.test(name))?.icon ?? PiggyBank
  );
}

const POCKET_COLORS = [
  "from-amber-300/50 to-orange-400/50 text-orange-700",
  "from-emerald-300/50 to-teal-400/50 text-emerald-700",
  "from-sky-300/50 to-blue-400/50 text-blue-700",
  "from-fuchsia-300/50 to-purple-400/50 text-purple-700",
] as const;

/** For cards held to be dragged: no text selection, iOS menu or image drag. */
export const DRAGGABLE_CLASS =
  "cursor-grab touch-manipulation select-none [-webkit-touch-callout:none] [&_img]:pointer-events-none";

/** How a draggable card looks while something is being dragged. */
export function getDragStateClass(isDragged: boolean, isOver: boolean): string {
  if (isDragged) return "border-dashed border-slate-300 opacity-40";
  if (isOver) return "scale-[1.03] border-blue-500 ring-2 ring-blue-500";
  return "border-slate-200";
}

/** Neighbouring cards get different colors. */
export function getPocketColor(index: number): string {
  return POCKET_COLORS[index % POCKET_COLORS.length];
}
