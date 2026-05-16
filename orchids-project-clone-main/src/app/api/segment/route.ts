// app/api/segment/route.ts
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { imageUrl } = await req.json();

  try {
    const response = await fetch(
      "https://api-inference.huggingface.co/models/facebook/sam-vit-huge",
      {
        headers: { 
          Authorization: `Bearer ${process.env.HUGGING__FACE_API_KEY}`,
          "Content-Type": "application/json" 
        },
        method: "POST",
        body: JSON.stringify({ inputs: imageUrl }),
      }
    );

    const result = await response.json();
    
    // Transform SAM output to your DetectedSegment format
    // Note: You may need a small helper to convert binary masks to bounding boxes
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: "Failed to segment image" }, { status: 500 });
  }
}