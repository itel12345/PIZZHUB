import Navbar from "@/components/layout/Navbar";
import HomeHero from "@/components/home/HomeHero";
import HomeTopBar from "@/components/home/HomeTopBar";
import ChefPicks from "@/components/home/ChefPicks";
import QuickCategories from "@/components/home/QuickCategories";
import TopRated from "@/components/home/TopRated";
import { Footer } from "@/components/footer/Footer";
import { prisma } from "@/lib/prisma";
import { PUBLIC_PIZZA_WHERE, schemaDriftHint } from "@/lib/catalog";
import { toPizzaDTO, type Pizza } from "@/lib/pizza";

// The menu is live data (prices, new dishes): read it per request, on the
// server, so the sections render with content instead of popping in after a
// client-side fetch.
export const dynamic = "force-dynamic";

async function loadMenu(): Promise<{ pizzas: Pizza[]; failed: boolean }> {
  try {
    const rows = await prisma.pizza.findMany({
      where: PUBLIC_PIZZA_WHERE,
      orderBy: { addedAt: "desc" },
    });
    return { pizzas: rows.map(toPizzaDTO), failed: false };
  } catch (error) {
    const hint = schemaDriftHint(error);
    if (hint) console.error(hint);
    else console.error("Home page: failed to load the menu", error);
    return { pizzas: [], failed: true };
  }
}

export default async function HomePage() {
  const { pizzas, failed } = await loadMenu();

  return (
    <>
      <Navbar />
      <main>
        <HomeHero />
        <HomeTopBar pizzas={pizzas} />
        <ChefPicks pizzas={pizzas} />
        <QuickCategories pizzas={pizzas} />
        <TopRated pizzas={pizzas} failed={failed} />
      </main>
      <Footer showCta />
    </>
  );
}
