export const PAY_METHODS = [
  { key: "gcash", label: "GCash" },
  { key: "maya", label: "Maya" },
  { key: "bank", label: "Bank" },
] as const;

export type PayEntry = { key: string; bank?: string; name: string; number: string; qr?: string };

export function parsePayments(raw?: string | null): PayEntry[] {
  try {
    const list = JSON.parse(raw || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
