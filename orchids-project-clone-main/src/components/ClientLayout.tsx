"use client";

import { usePathname } from "next/navigation";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Toaster } from "@/components/ui/sonner";
import { CartProvider } from "@/lib/cart-context";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  
  // Hide Navigation and Footer on full-screen workspace pages
  const isWorkspace = pathname?.startsWith("/ai-design") || pathname?.startsWith("/ai-workspace");

  return (
    <CartProvider>
      {!isWorkspace && <Navigation />}
      {children}
      {!isWorkspace && <Footer />}
      <Toaster />
    </CartProvider>
  );
}
