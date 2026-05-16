// src/app/api/checkout/route.ts
// ─────────────────────────────────────────────────────────────────────────────
// Stripe Checkout Session creator
//
// Setup:
//   1. npm install stripe
//   2. Add to .env.local:
//        STRIPE_SECRET_KEY=sk_test_YOUR_SECRET_KEY
//        NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_YOUR_PUBLISHABLE_KEY
//        NEXT_PUBLIC_BASE_URL=http://localhost:3000
//   3. In next.config.js add images.domains: ['images.unsplash.com']
//      (already needed for the product images)
// ─────────────────────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-04-10",
});

interface LineItem {
  name: string;
  price: number;   // price in INR (whole number, e.g. 12500)
  quantity: number;
  imageUrl: string;
}

export async function POST(req: NextRequest) {
  try {
    const { items }: { items: LineItem[] } = await req.json();

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      currency: "inr",

      line_items: items.map((item) => ({
        price_data: {
          currency: "inr",
          product_data: {
            name: item.name,
            // Stripe requires HTTPS images; Unsplash URLs qualify
            images: item.imageUrl.startsWith("https") ? [item.imageUrl] : [],
          },
          // Stripe expects amount in the smallest currency unit (paise for INR)
          unit_amount: Math.round(item.price * 100),
        },
        quantity: item.quantity,
      })),

      // Redirect URLs — update as needed
      success_url: `${baseUrl}/shop?payment=success`,
      cancel_url:  `${baseUrl}/shop?payment=cancelled`,

      // Optional: collect shipping address
      // shipping_address_collection: { allowed_countries: ["IN"] },
    });

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error("Stripe error:", err?.message);
    return NextResponse.json({ error: err?.message ?? "Unknown error" }, { status: 500 });
  }
}