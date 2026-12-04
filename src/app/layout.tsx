import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/playfair-display";
import "./globals.css";

import { FavoritesProvider } from "@/components/favorites";
import { CartProvider, CartToastProvider } from "@/components/cart";
import { AuthProvider } from "@/components/auth";
import { BRAND_NAME } from "@/lib/brand";
import BackgroundIngredients from "@/components/effects/BackgroundIngredients";

export const metadata: Metadata = {
  title: BRAND_NAME,
  description: "Wood-fired pizza and handmade pasta, delivered fresh.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F5F0E8",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      {/* suppressHydrationWarning kept on <body> only: some antivirus
          "web protection" extensions inject attributes (e.g.
          bis_skin_checked) before React hydrates. It does not hide
          mismatches anywhere else in the tree. */}
      <body suppressHydrationWarning>
        <BackgroundIngredients />
        <AuthProvider>
          <FavoritesProvider>
            <CartProvider>
              <CartToastProvider>{children}</CartToastProvider>
            </CartProvider>
          </FavoritesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
