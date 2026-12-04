// src/lib/format.ts
//
// The ONLY place money is turned into text. Ghana cedis (GHS) only.
// Formatted by hand with a fixed locale so the server render and the
// browser render always produce identical text (no hydration mismatch).

export function formatCedis(amount: number | null | undefined): string {
  const value = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  const text = value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `GHS ${text}`;
}
