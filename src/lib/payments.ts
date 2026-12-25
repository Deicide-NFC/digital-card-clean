export const PAY_METHODS = [
  { key: "gcash", label: "GCash" },
  { key: "maya", label: "Maya" },
  { key: "bank", label: "Bank 1" },
  { key: "bank2", label: "Bank 2" },
  { key: "bank3", label: "Bank 3" },
  { key: "bank4", label: "Bank 4" },
  { key: "bank5", label: "Bank 5" },
] as const;

export const BANKS = ["MariBank", "Metrobank", "BDO", "BPI", "Landbank", "UnionBank", "Security Bank", "RCBC", "PNB", "China Bank", "GoTyme"];

/** Tab and field label: the bank's own name when one is given. */
export const payLabel = (e: { key: string; bank?: string }) => e.bank || PAY_METHODS.find((m) => m.key === e.key)?.label || e.key;

export type PayEntry = { key: string; bank?: string; name: string; number: string; qr?: string };

export function parsePayments(raw?: string | null): PayEntry[] {
  try {
    const list = JSON.parse(raw || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
