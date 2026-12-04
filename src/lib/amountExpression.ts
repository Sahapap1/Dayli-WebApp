export interface AmountEvaluation {
  value: number | null;
  isExpression: boolean;
  error: string | null;
}

const VALID_NUMBER_PATTERN = /^\d+(?:\.\d+)?$/;

export function evaluateAmountExpression(raw: string): AmountEvaluation {
  const cleaned = raw.replace(/,/g, "").replace(/\s+/g, "");
  if (!cleaned) {
    return { value: null, isExpression: false, error: null };
  }

  const isExpression = cleaned.includes("+");
  const parts = cleaned.split("+");

  // Leading `+` or consecutive `++`
  if (parts.slice(0, -1).some((part) => part === "")) {
    return {
      value: null,
      isExpression,
      error: "กรอกได้เฉพาะตัวเลขและเครื่องหมาย +",
    };
  }

  // Trailing `+` while the user is still typing the next number
  if (parts[parts.length - 1] === "") {
    const prefixValid = parts
      .slice(0, -1)
      .every((part) => VALID_NUMBER_PATTERN.test(part));
    return {
      value: null,
      isExpression: true,
      error: prefixValid ? "INCOMPLETE" : "กรอกได้เฉพาะตัวเลขและเครื่องหมาย +",
    };
  }

  let sum = 0;
  for (const part of parts) {
    if (!VALID_NUMBER_PATTERN.test(part)) {
      return {
        value: null,
        isExpression,
        error: "กรอกได้เฉพาะตัวเลขและเครื่องหมาย +",
      };
    }

    const num = Number(part);
    if (!Number.isFinite(num)) {
      return {
        value: null,
        isExpression,
        error: "จำนวนเงินไม่ถูกต้อง",
      };
    }
    sum += num;
  }

  const rounded = Math.round(sum * 100) / 100;
  return { value: rounded, isExpression, error: null };
}
