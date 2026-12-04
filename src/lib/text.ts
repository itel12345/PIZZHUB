// src/lib/text.ts

/** "CHILLED COCA-COLA" / "vanilla milkshake" -> Title Case. Mixed-case words are left alone. */
export function toTitleCase(value: string): string {
  return value
    .split(" ")
    .map((word) => {
      if (!word) return word;
      const isUniform = word === word.toUpperCase() || word === word.toLowerCase();
      if (!isUniform) return word;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

/** Short muted subtitle: the first ingredient, capped at 4 words. */
export function shortSubtitle(ingredients: string[], fallback: string): string {
  const first = ingredients.find((i) => i.trim().length > 0);
  if (!first) return fallback;
  return first.trim().split(/\s+/).slice(0, 4).join(" ");
}
