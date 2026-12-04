// src/lib/home-assets.ts
//
// Every homepage / global-background image path in one place, so dropping
// files into public/img/ is all that is needed. Files that are not there
// yet are hidden (or fall back) by <SafeImage>, never shown as broken icons.

export const HOME_ASSETS = {
  /** Hero pizza (existing file, unchanged). */
  heroPizza: "/img/hot.png",
  /** Full-width background photo for "Craving Something Unforgettable?". */
  ctaBanner: "/img/cta-banner.jpg",
  /** Floating background ingredients, transparent PNGs. */
  basil: "/img/ingredients/basil.png",
  chili: "/img/ingredients/chili.png",
  peppercorns: "/img/ingredients/peppercorns.png",
  /** Trimmed, web-sized cut-outs for the hero cluster (see HomeHero). */
  heroBasil: "/img/ingredients/hero-basil.png",
  heroChili: "/img/ingredients/hero-chili.png",
  heroTomatoes: "/img/ingredients/hero-tomatoes.png",
  heroTomatoHalf: "/img/ingredients/hero-tomato-half.png",
  heroTomatoSlice: "/img/ingredients/hero-tomato-slice.png",
} as const;
