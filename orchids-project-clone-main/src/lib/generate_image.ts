// // Helper function to generate AI interior design images via Hugging Face
// export async function generate_image(prompt: string, aspectRatio: string = "16:9"): Promise<string> {
//   const response = await fetch("/api/generate-image", {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({ prompt, aspectRatio }),
//   });

//   if (response.status === 503) {
//     const data = await response.json();
//     throw new Error(data.message || "AI model is loading. Please try again in a moment.");
//   }

//   if (!response.ok) {
//     throw new Error(`Image generation failed with status ${response.status}`);
//   }

//   const data = await response.json();

//   if (data.imageUrl) {
//     return data.imageUrl;
//   }

//   throw new Error("No imageUrl in response");
// }

import { HfInference } from "@huggingface/inference";

// Ensure this matches your .env key exactly
const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

export async function generate_image(prompt: string, aspect_ratio: string = "1:1") {
  try {
    console.log("Requesting Hugging Face with prompt:", prompt);

    const response: any = await hf.textToImage({
      model: 'stabilityai/stable-diffusion-xl-base-1.0',
      inputs: prompt,
      parameters: {
        negative_prompt: 'blurry, distorted, low quality, messy room, deformed furniture',
      },
    });

    // Check exactly what Hugging Face sent back to prevent the arrayBuffer error
    let buffer: Buffer;

    if (response instanceof Blob) {
      const arrayBuffer = await response.arrayBuffer();
      buffer = Buffer.from(arrayBuffer);
    } else if (response instanceof ArrayBuffer) {
      buffer = Buffer.from(response);
    } else {
      console.error("Unexpected response type from HF:", typeof response);
      throw new Error("Hugging Face did not return a valid image format.");
    }

    const base64 = buffer.toString('base64');
    return `data:image/jpeg;base64,${base64}`;

  } catch (error: any) {
    console.error("DETAILED HF ERROR:", error.message || error);
    
    if (error.message?.includes("Model too busy") || error.message?.includes("loading")) {
      throw new Error("The AI model is still loading or busy. Please wait 30 seconds and try again.");
    }
    
    throw new Error("Failed to generate image via Hugging Face");
  }
}