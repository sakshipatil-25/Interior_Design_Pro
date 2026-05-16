import { NextRequest, NextResponse } from "next/server";

const HF_API_URL = "https://api-inference.huggingface.co/models/black-forest-labs/FLUX.1-schnell";

// Fallback Unsplash pool for when HF API key is not set or rate-limited
const FALLBACK_POOL = [
  "photo-1586023492125-27b2c045efd7",
  "photo-1618221195710-dd6b41faaea6",
  "photo-1600210492486-724fe5c67fb0",
  "photo-1616486338812-3dadae4b4ace",
  "photo-1600566753190-17f0baa2a6c3",
  "photo-1600047509358-9dc75507daeb",
  "photo-1600210491892-03d54c0aaf87",
  "photo-1600585154340-be6161a56a0c",
  "photo-1600047509807-ba8f99d2cdde",
  "photo-1600607687939-ce8a6c25118c",
  "photo-1600607687644-aac4c3eac7f4",
  "photo-1600566752355-35792bedcfea",
  "photo-1600573472592-401b489a3cdc",
  "photo-1600585152915-d208bec867a1",
  "photo-1600566752229-250ed79470e9",
  "photo-1600210491369-e753d80a41f3",
  "photo-1600585154526-990dced4db0d",
  "photo-1600607687920-4e2a09cf159d",
  "photo-1600566753086-00f18fb6b3ea",
];

function getFallbackImage(prompt: string): string {
  const keywords = prompt.toLowerCase();
  const ts = Date.now();
  const seed = Math.floor(Math.random() * 100000);
  let idx = (ts + seed) % FALLBACK_POOL.length;

  if (keywords.includes("bedroom")) idx = 2;
  else if (keywords.includes("kitchen")) idx = 3;
  else if (keywords.includes("bathroom")) idx = 18;
  else if (keywords.includes("dining")) idx = 16;
  else if (keywords.includes("office")) idx = 17;
  else if (keywords.includes("minimalist")) idx = 4;
  else if (keywords.includes("scandinavian")) idx = 5;
  else if (keywords.includes("industrial")) idx = 7;
  else if (keywords.includes("bohemian")) idx = 8;
  else if (keywords.includes("warm")) idx = 10;
  else if (keywords.includes("cool") || keywords.includes("blue")) idx = 11;
  else if (keywords.includes("neutral")) idx = 12;

  return `https://images.unsplash.com/${FALLBACK_POOL[idx]}?w=1200&h=675&fit=crop&q=85&auto=format&seed=${ts}-${seed}`;
}

export async function POST(request: NextRequest) {
  try {
    const { prompt, aspectRatio = "16:9" } = await request.json();

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    const hfKey = process.env.HUGGINGFACE_API_KEY;

    // Use Hugging Face if API key is configured
    if (hfKey && hfKey.trim().length > 0) {
      try {
        // Enhance prompt for interior design quality
        const enhancedPrompt = `${prompt}, photorealistic interior design, architectural digest quality, 8k resolution, professional photography, perfect lighting, high detail`;

        const hfResponse = await fetch(HF_API_URL, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${hfKey}`,
            "Content-Type": "application/json",
            "x-wait-for-model": "true",
          },
          body: JSON.stringify({
            inputs: enhancedPrompt,
            parameters: {
              num_inference_steps: 4,
              guidance_scale: 0,
            },
          }),
        });

        if (hfResponse.ok) {
          const imageBlob = await hfResponse.arrayBuffer();
          const base64 = Buffer.from(imageBlob).toString("base64");
          const imageUrl = `data:image/jpeg;base64,${base64}`;
          return NextResponse.json({ imageUrl, source: "huggingface" }, { status: 200 });
        }

        // If model is loading (503), return a helpful message
        if (hfResponse.status === 503) {
          const errorData = await hfResponse.json().catch(() => ({}));
          const waitTime = (errorData as { estimated_time?: number }).estimated_time;
          return NextResponse.json(
            {
              error: "Model is loading",
              message: `The AI model is warming up. Please try again in ${waitTime ? Math.ceil(waitTime) : 20} seconds.`,
              retryAfter: waitTime || 20,
            },
            { status: 503 }
          );
        }

        // Log non-OK response and fall through to fallback
        console.error("HF API error:", hfResponse.status, await hfResponse.text().catch(() => ""));
      } catch (hfError) {
        console.error("Hugging Face API call failed:", hfError);
      }
    }

    // Fallback: curated Unsplash images
    const imageUrl = getFallbackImage(prompt);
    return NextResponse.json({ imageUrl, source: "fallback" }, { status: 200 });
  } catch (error) {
    console.error("Generate image error:", error);
    return NextResponse.json({ error: "Failed to generate image" }, { status: 500 });
  }
}
