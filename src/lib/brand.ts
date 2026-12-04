// src/lib/brand.ts
// One place for the public brand name so a rename never means a hunt.
// The brand is PizzHub. (The design references say "Huff & Puff"; that
// was their placeholder name and is intentionally NOT used.)
export const BRAND_NAME = "PizzHub";
export const BRAND_TAGLINE = "It’s not just food, it’s an experience.";

/**
 * Splits a store name into [plain, accent] for the two-tone wordmark.
 * "PizzHub" -> ["Pizz", "Hub"]; "Pizza Palace" -> ["Pizza ", "Palace"];
 * a single word with no internal capital stays whole as plain text.
 */
export function splitBrandName(name: string): [string, string] {
  const trimmed = name.trim();
  const words = trimmed.split(/\s+/);
  if (words.length > 1) {
    const last = words.pop() ?? "";
    return [`${words.join(" ")} `, last];
  }
  const match = trimmed.match(/^(.*[a-z])([A-Z][A-Za-z]*)$/);
  if (match) return [match[1], match[2]];
  return [trimmed, ""];
}
