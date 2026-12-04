import type { Metadata } from "next";
import { notFound } from "next/navigation";

import Navbar from "@/components/layout/Navbar";
import { Footer } from "@/components/footer/Footer";
import { prisma } from "@/lib/prisma";
import { PUBLIC_PIZZA_WHERE } from "@/lib/catalog";
import { formatPizzaId, parsePizzaId, toPizzaDTO } from "@/lib/pizza";
import { PizzaDetailsPage } from "@/components/pizza-details";

// Product pages are pre-rendered; refresh them every minute so admin edits to
// name, price, image or ingredients show up without a redeploy.
export const revalidate = 60;

interface PizzaPageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  const pizzas = await prisma.pizza.findMany({
    where: PUBLIC_PIZZA_WHERE,
    select: {
      id: true,
    },
  });

  return pizzas.map((pizza) => ({
    id: formatPizzaId(pizza.id),
  }));
}

export async function generateMetadata({
  params,
}: PizzaPageProps): Promise<Metadata> {
  const { id } = await params;
  const dbId = parsePizzaId(id);

  const pizza =
    dbId === null
      ? null
      : await prisma.pizza.findFirst({
          where: {
            id: dbId,
            ...PUBLIC_PIZZA_WHERE,
          },
        });

  return {
    title: pizza
      ? `${pizza.name} — PizzHub`
      : "Pizza Not Found — PizzHub",
  };
}

export default async function PizzaPage({
  params,
}: PizzaPageProps) {
  const { id } = await params;
  const dbId = parsePizzaId(id);

  if (dbId === null) {
    notFound();
  }

  const [pizza, allPizzas] = await Promise.all([
    prisma.pizza.findFirst({
      where: {
        id: dbId,
        ...PUBLIC_PIZZA_WHERE,
      },
    }),
    prisma.pizza.findMany({
      where: PUBLIC_PIZZA_WHERE,
      orderBy: {
        addedAt: "desc",
      },
    }),
  ]);

  if (!pizza) {
    notFound();
  }

  return (
    <>
      <Navbar />

      <main>
        <PizzaDetailsPage
          pizza={toPizzaDTO(pizza)}
          pizzas={allPizzas.map(toPizzaDTO)}
        />
      </main>

      <Footer />
    </>
  );
}