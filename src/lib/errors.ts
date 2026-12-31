/**
 * Thai fallback for errors that have no specific translation. The original
 * message goes to the console so it can still be debugged.
 */
export function toThaiError(message: string): string {
  const lower = message.toLowerCase();
  if (
    lower.includes("failed to fetch") ||
    lower.includes("load failed") ||
    lower.includes("networkerror") ||
    lower.includes("network request failed")
  ) {
    return "เชื่อมต่ออินเทอร์เน็ตไม่ได้ กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่อีกครั้ง";
  }
  if (lower.includes("jwt expired")) {
    return "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง";
  }
  console.error(message);
  return "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง";
}
