import { supabase } from "./supabase";

/** Public Supabase Storage bucket that holds the banking app icons. */
const LOGO_BUCKET = "image";

/**
 * Accounts store the institution as free text, so logos are matched by
 * keyword. The first match wins: MAKE comes before KBank because its name
 * ("MAKE by KBank") contains both.
 */
const INSTITUTION_LOGOS: { file: string; pattern: RegExp }[] = [
  { file: "Make.png", pattern: /\bmake\b/i },
  { file: "Kplus.png", pattern: /\bkbank\b|\bk ?plus\b|\bk\+|กสิกร/i },
  { file: "SCB.jpg", pattern: /\bscb\b|ไทยพาณิชย์/i },
  { file: "Bangkok.png", pattern: /\bbbl\b|\bbangkok bank\b|กรุงเทพ/i },
  { file: "KT.png", pattern: /\bktb\b|\bkrung ?thai\b|กรุงไทย/i },
  { file: "Krungsri.png", pattern: /\bbay\b|\bkrungsri\b|กรุงศรี/i },
  { file: "ttb.jpg", pattern: /\bttb\b|ทีทีบี|ทหารไทย/i },
  { file: "images.jpg", pattern: /\bgsb\b|\bmymo\b|ออมสิน/i },
  { file: "images.png", pattern: /\btrue ?money\b|ทรูมันนี่/i },
  { file: "Dime.png", pattern: /\bdime\b/i },
];

/** Only MAKE splits one account into pockets. */
export function supportsPockets(account: {
  institution: string | null;
  name: string;
}): boolean {
  return /\bmake\b/i.test(account.institution || account.name);
}

export function getInstitutionLogoUrl(
  text: string | null | undefined,
): string | null {
  if (!text) return null;
  const match = INSTITUTION_LOGOS.find(({ pattern }) => pattern.test(text));
  if (!match) return null;
  return supabase.storage.from(LOGO_BUCKET).getPublicUrl(match.file).data
    .publicUrl;
}
