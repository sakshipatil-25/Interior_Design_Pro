import { NextRequest, NextResponse } from "next/server";
import { generate_image } from "@/lib/generate_image";
import { db } from "@/db";
import { designs } from "@/db/schema";

export async function POST(request: NextRequest) {
  try {
    const { prompt, roomType, stylePreference, uploadedImage, timestamp, userId } = await request.json();

    if (!prompt) {
      return NextResponse.json(
        { error: "Prompt is required" },
        { status: 400 }
      );
    }

    // Generate 4 design variations with different color palettes
    const colorPalettes = [
      { name: "Warm Tones", description: "warm amber, terracotta, and cream tones", keywords: "warm golden lighting, cozy atmosphere, sunset ambiance" },
      { name: "Cool Blues", description: "cool navy, sky blue, and white palette", keywords: "cool daylight, fresh morning light, airy spacious feel" },
      { name: "Neutral Elegance", description: "neutral beige, taupe, and soft gray colors", keywords: "soft diffused lighting, elegant sophistication, timeless design" },
      { name: "Vibrant Accents", description: "vibrant emerald, gold, and charcoal accents", keywords: "dramatic lighting, bold statement pieces, luxurious atmosphere" }
    ];

    // Add context about uploaded image if available
    const imageContext = uploadedImage 
      ? "Redesign and transform the uploaded room space into a stunning" 
      : "Create a breathtaking photorealistic";

    // Use timestamp to ensure uniqueness
    const uniqueSeed = timestamp || Date.now();

    const variations = await Promise.all(
      colorPalettes.map(async (palette, index) => {
        // Create unique prompt for each variation with specific details
        const enhancedPrompt = `${imageContext} ${stylePreference} style ${roomType.replace("_", " ")} interior design. Color palette: ${palette.description}. Atmosphere: ${palette.keywords}. Include realistic modern furniture, natural materials, professional interior photography, 8k resolution, photorealistic rendering, detailed textures, perfect composition, architectural digest quality. Unique variation ${uniqueSeed}-${index + 1}`;
        
        const imageUrl = await generate_image(enhancedPrompt, "16:9");

        // Save to database if userId is provided
        // Save to database if userId is provided
if (userId) {
  try {
    await db.insert(designs).values({
  userId: userId, // Ensure this ID exists in your 'user' table
  title: `${roomType.replace("_", " ")} - ${palette.name}`,
  roomType: roomType,
  stylePreference: stylePreference,
  originalImageUrl: uploadedImage || null,
  generatedImageUrl: imageUrl,
  description: enhancedPrompt,
  // Use Date objects, NOT .toISOString()
  createdAt: new Date(), 
  updatedAt: new Date(),
});
  } catch (dbError) {
    console.error("Failed to save design to DB error details:", dbError);
  }
}

        return {
          imageUrl,
          paletteName: palette.name,
          paletteDescription: palette.description
        };
      })
    );

    // Generate wall color recommendations based on style
    const wallColors = getWallColorRecommendations(stylePreference);
    
    // Generate furniture recommendations based on room type
    const furnitureRecommendations = getFurnitureRecommendations(roomType, stylePreference);

    return NextResponse.json({ 
      variations,
      wallColors,
      furnitureRecommendations
    }, { status: 200 });
  } catch (error) {
    console.error("Generate design error:", error);
    const message = error instanceof Error ? error.message : "Failed to generate design";
    const isModelLoading = message.includes("warming up") || message.includes("loading");
    return NextResponse.json(
      { error: message },
      { status: isModelLoading ? 503 : 500 }
    );
  }
}

function getWallColorRecommendations(style: string) {
  const colorSchemes: Record<string, Array<{name: string, hex: string, description: string}>> = {
    modern: [
      { name: "Crisp White", hex: "#FFFFFF", description: "Clean and minimalist backdrop" },
      { name: "Soft Gray", hex: "#E5E5E5", description: "Sophisticated neutral tone" },
      { name: "Charcoal", hex: "#36454F", description: "Bold modern statement wall" },
      { name: "Navy Blue", hex: "#1E3A5F", description: "Deep elegant accent" }
    ],
    minimalist: [
      { name: "Pure White", hex: "#FAFAFA", description: "Ultimate simplicity" },
      { name: "Warm Beige", hex: "#F5F5DC", description: "Subtle warmth" },
      { name: "Light Gray", hex: "#D3D3D3", description: "Calm neutral base" },
      { name: "Soft Taupe", hex: "#B8B0A8", description: "Earthy sophistication" }
    ],
    rustic: [
      { name: "Cream", hex: "#FFFDD0", description: "Warm country feel" },
      { name: "Sage Green", hex: "#9CAF88", description: "Natural organic tone" },
      { name: "Terracotta", hex: "#E2725B", description: "Earthy warmth" },
      { name: "Barn Red", hex: "#8B0000", description: "Classic rustic accent" }
    ],
    industrial: [
      { name: "Concrete Gray", hex: "#95918D", description: "Urban loft aesthetic" },
      { name: "Exposed Brick", hex: "#8B4513", description: "Industrial character" },
      { name: "Matte Black", hex: "#28282B", description: "Bold industrial edge" },
      { name: "Steel Blue", hex: "#4682B4", description: "Modern industrial tone" }
    ],
    scandinavian: [
      { name: "Snow White", hex: "#FFFAFA", description: "Bright Nordic light" },
      { name: "Soft Blue", hex: "#B0C4DE", description: "Calming Scandinavian hue" },
      { name: "Pale Gray", hex: "#E8E8E8", description: "Gentle neutral" },
      { name: "Natural Beige", hex: "#F5E6D3", description: "Warm Nordic tone" }
    ],
    bohemian: [
      { name: "Warm Terracotta", hex: "#CC6644", description: "Earthy boho vibe" },
      { name: "Mustard Yellow", hex: "#FFDB58", description: "Vibrant boho accent" },
      { name: "Burnt Orange", hex: "#CC5500", description: "Rich boho warmth" },
      { name: "Teal", hex: "#008080", description: "Eclectic boho pop" }
    ]
  };

  return colorSchemes[style] || colorSchemes.modern;
}

function getFurnitureRecommendations(roomType: string, style: string) {
  const recommendations: Record<string, Array<{name: string, price: string, category: string, description: string}>> = {
    living_room: [
      { name: `${style.charAt(0).toUpperCase() + style.slice(1)} Sectional Sofa`, price: "$1,299", category: "Seating", description: "Comfortable L-shaped sofa perfect for entertaining" },
      { name: "Coffee Table", price: "$349", category: "Tables", description: "Stylish centerpiece for your living room" },
      { name: "Floor Lamp", price: "$129", category: "Lighting", description: "Ambient lighting with modern design" },
      { name: "Area Rug", price: "$249", category: "Textiles", description: "Ties the room together beautifully" },
      { name: "TV Console", price: "$599", category: "Storage", description: "Media storage with clean lines" },
      { name: "Throw Pillows Set", price: "$79", category: "Decor", description: "Add pops of color and texture" }
    ],
    bedroom: [
      { name: "Platform Bed Frame", price: "$899", category: "Furniture", description: "Sleek modern bed frame" },
      { name: "Nightstand Set (2)", price: "$399", category: "Storage", description: "Matching bedside tables" },
      { name: "Table Lamp Pair", price: "$159", category: "Lighting", description: "Perfect bedside lighting" },
      { name: "Dresser", price: "$699", category: "Storage", description: "Ample clothing storage" },
      { name: "Bedding Set", price: "$149", category: "Textiles", description: "Premium comfort and style" },
      { name: "Wall Mirror", price: "$199", category: "Decor", description: "Adds depth and light" }
    ],
    kitchen: [
      { name: "Bar Stools (Set of 3)", price: "$399", category: "Seating", description: "Comfortable counter seating" },
      { name: "Pendant Lights", price: "$229", category: "Lighting", description: "Island task lighting" },
      { name: "Kitchen Cart", price: "$279", category: "Storage", description: "Extra prep and storage space" },
      { name: "Cookware Set", price: "$299", category: "Kitchenware", description: "Professional-grade essentials" },
      { name: "Wall Organizer", price: "$89", category: "Storage", description: "Keep utensils handy" },
      { name: "Herb Garden Kit", price: "$49", category: "Plants", description: "Fresh herbs at your fingertips" }
    ],
    bathroom: [
      { name: "Vanity Unit", price: "$799", category: "Furniture", description: "Storage and style combined" },
      { name: "Mirror with LED Lighting", price: "$299", category: "Lighting", description: "Perfect grooming light" },
      { name: "Towel Rack Set", price: "$79", category: "Accessories", description: "Organized towel storage" },
      { name: "Bath Mat", price: "$39", category: "Textiles", description: "Soft and absorbent" },
      { name: "Storage Baskets", price: "$59", category: "Storage", description: "Organize toiletries" },
      { name: "Shower Curtain", price: "$49", category: "Textiles", description: "Stylish and waterproof" }
    ],
    dining_room: [
      { name: "Dining Table", price: "$1,099", category: "Furniture", description: "Seats 6-8 comfortably" },
      { name: "Dining Chairs (Set of 6)", price: "$899", category: "Seating", description: "Comfortable and stylish" },
      { name: "Chandelier", price: "$449", category: "Lighting", description: "Elegant overhead lighting" },
      { name: "Buffet Cabinet", price: "$699", category: "Storage", description: "Display and storage" },
      { name: "Table Runner", price: "$39", category: "Textiles", description: "Adds texture to table" },
      { name: "Wall Art Set", price: "$199", category: "Decor", description: "Complete the ambiance" }
    ],
    office: [
      { name: "Executive Desk", price: "$799", category: "Furniture", description: "Spacious work surface" },
      { name: "Ergonomic Chair", price: "$499", category: "Seating", description: "All-day comfort" },
      { name: "Desk Lamp", price: "$89", category: "Lighting", description: "Adjustable task lighting" },
      { name: "Bookshelf", price: "$349", category: "Storage", description: "Organize books and decor" },
      { name: "File Cabinet", price: "$249", category: "Storage", description: "Keep documents organized" },
      { name: "Desk Plant", price: "$29", category: "Plants", description: "Add life to your workspace" }
    ]
  };

  return recommendations[roomType] || recommendations.living_room;
}

// -------------------------------------------------------------------------------
// import { NextRequest, NextResponse } from "next/server";
// // import { generate_image } from "@/lib/generate_image"; // Temporarily disabled due to credit limits
// import { db } from "@/db";
// import { designs } from "@/db/schema";

// export async function POST(request: NextRequest) {
//   try {
//     const { prompt, roomType, stylePreference, uploadedImage, timestamp, userId } = await request.json();

//     if (!prompt) {
//       return NextResponse.json(
//         { error: "Prompt is required" },
//         { status: 400 }
//       );
//     }

//     // These are the palettes you defined
//     const colorPalettes = [
//       { name: "Warm Tones", description: "warm amber, terracotta, and cream tones", keywords: "warm golden lighting, cozy atmosphere, sunset ambiance" },
//       { name: "Cool Blues", description: "cool navy, sky blue, and white palette", keywords: "cool daylight, fresh morning light, airy spacious feel" },
//       { name: "Neutral Elegance", description: "neutral beige, taupe, and soft gray colors", keywords: "soft diffused lighting, elegant sophistication, timeless design" },
//       { name: "Vibrant Accents", description: "vibrant emerald, gold, and charcoal accents", keywords: "dramatic lighting, bold statement pieces, luxurious atmosphere" }
//     ];

//     const imageContext = uploadedImage 
//       ? "Redesign and transform the uploaded room space into a stunning" 
//       : "Create a breathtaking photorealistic";

//     const uniqueSeed = timestamp || Date.now();

//     // MOCK DATA: Static high-quality interior design images for testing
//     const mockImageUrls = [
//       "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?q=80&w=2000&auto=format&fit=crop",
//       "https://images.unsplash.com/photo-1583847268964-b28dc2f51ac9?q=80&w=2000&auto=format&fit=crop",
//       "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?q=80&w=2000&auto=format&fit=crop",
//       "https://images.unsplash.com/photo-1505691938895-1758d7feb511?q=80&w=2000&auto=format&fit=crop"
//     ];

//     const variations = await Promise.all(
//       colorPalettes.map(async (palette, index) => {
//         const enhancedPrompt = `${imageContext} ${stylePreference} style ${roomType.replace("_", " ")} interior design. Color palette: ${palette.description}. Atmosphere: ${palette.keywords}. Unique variation ${uniqueSeed}-${index + 1}`;
        
//         // Use the mock URL instead of calling the AI
//         const imageUrl = mockImageUrls[index];

//         // Save to database logic remains active so your history still works
//         if (userId) {
//           try {
//             await db.insert(designs).values({
//               userId: userId,
//               title: `${roomType.replace("_", " ")} - ${palette.name}`,
//               roomType: roomType,
//               stylePreference: stylePreference,
//               originalImageUrl: uploadedImage || null,
//               generatedImageUrl: imageUrl,
//               description: enhancedPrompt,
//               createdAt: new Date(), 
//               updatedAt: new Date(),
//             });
//           } catch (dbError) {
//             console.error("Failed to save design to DB:", dbError);
//           }
//         }

//         return {
//           imageUrl,
//           paletteName: palette.name,
//           paletteDescription: palette.description
//         };
//       })
//     );

//     // Generate wall color recommendations based on style
//     const wallColors = getWallColorRecommendations(stylePreference);
    
//     // Generate furniture recommendations based on room type
//     const furnitureRecommendations = getFurnitureRecommendations(roomType, stylePreference);

//     // Simulate a small delay (2 seconds) so your frontend loaders still look natural
//     await new Promise(resolve => setTimeout(resolve, 2000));

//     return NextResponse.json({ 
//       variations,
//       wallColors,
//       furnitureRecommendations
//     }, { status: 200 });

//   } catch (error) {
//     console.error("Generate design error:", error);
//     return NextResponse.json(
//       { error: "Internal server error" },
//       { status: 500 }
//     );
//   }
// }

// // Keep your existing helper functions below
// function getWallColorRecommendations(style: string) {
//   const colorSchemes: Record<string, Array<{name: string, hex: string, description: string}>> = {
//     modern: [
//       { name: "Crisp White", hex: "#FFFFFF", description: "Clean and minimalist backdrop" },
//       { name: "Soft Gray", hex: "#E5E5E5", description: "Sophisticated neutral tone" },
//       { name: "Charcoal", hex: "#36454F", description: "Bold modern statement wall" },
//       { name: "Navy Blue", hex: "#1E3A5F", description: "Deep elegant accent" }
//     ],
//     minimalist: [
//       { name: "Pure White", hex: "#FAFAFA", description: "Ultimate simplicity" },
//       { name: "Warm Beige", hex: "#F5F5DC", description: "Subtle warmth" },
//       { name: "Light Gray", hex: "#D3D3D3", description: "Calm neutral base" },
//       { name: "Soft Taupe", hex: "#B8B0A8", description: "Earthy sophistication" }
//     ],
//     rustic: [
//       { name: "Cream", hex: "#FFFDD0", description: "Warm country feel" },
//       { name: "Sage Green", hex: "#9CAF88", description: "Natural organic tone" },
//       { name: "Terracotta", hex: "#E2725B", description: "Earthy warmth" },
//       { name: "Barn Red", hex: "#8B0000", description: "Classic rustic accent" }
//     ],
//     industrial: [
//       { name: "Concrete Gray", hex: "#95918D", description: "Urban loft aesthetic" },
//       { name: "Exposed Brick", hex: "#8B4513", description: "Industrial character" },
//       { name: "Matte Black", hex: "#28282B", description: "Bold industrial edge" },
//       { name: "Steel Blue", hex: "#4682B4", description: "Modern industrial tone" }
//     ],
//     scandinavian: [
//       { name: "Snow White", hex: "#FFFAFA", description: "Bright Nordic light" },
//       { name: "Soft Blue", hex: "#B0C4DE", description: "Calming Scandinavian hue" },
//       { name: "Pale Gray", hex: "#E8E8E8", description: "Gentle neutral" },
//       { name: "Natural Beige", hex: "#F5E6D3", description: "Warm Nordic tone" }
//     ],
//     bohemian: [
//       { name: "Warm Terracotta", hex: "#CC6644", description: "Earthy boho vibe" },
//       { name: "Mustard Yellow", hex: "#FFDB58", description: "Vibrant boho accent" },
//       { name: "Burnt Orange", hex: "#CC5500", description: "Rich boho warmth" },
//       { name: "Teal", hex: "#008080", description: "Eclectic boho pop" }
//     ]
//   };

//   return colorSchemes[style] || colorSchemes.modern;
// }

// function getFurnitureRecommendations(roomType: string, style: string) {
//   const recommendations: Record<string, Array<{name: string, price: string, category: string, description: string}>> = {
//     living_room: [
//       { name: `${style.charAt(0).toUpperCase() + style.slice(1)} Sectional Sofa`, price: "$1,299", category: "Seating", description: "Comfortable L-shaped sofa perfect for entertaining" },
//       { name: "Coffee Table", price: "$349", category: "Tables", description: "Stylish centerpiece for your living room" },
//       { name: "Floor Lamp", price: "$129", category: "Lighting", description: "Ambient lighting with modern design" },
//       { name: "Area Rug", price: "$249", category: "Textiles", description: "Ties the room together beautifully" },
//       { name: "TV Console", price: "$599", category: "Storage", description: "Media storage with clean lines" },
//       { name: "Throw Pillows Set", price: "$79", category: "Decor", description: "Add pops of color and texture" }
//     ],
//     bedroom: [
//       { name: "Platform Bed Frame", price: "$899", category: "Furniture", description: "Sleek modern bed frame" },
//       { name: "Nightstand Set (2)", price: "$399", category: "Storage", description: "Matching bedside tables" },
//       { name: "Table Lamp Pair", price: "$159", category: "Lighting", description: "Perfect bedside lighting" },
//       { name: "Dresser", price: "$699", category: "Storage", description: "Ample clothing storage" },
//       { name: "Bedding Set", price: "$149", category: "Textiles", description: "Premium comfort and style" },
//       { name: "Wall Mirror", price: "$199", category: "Decor", description: "Adds depth and light" }
//     ],
//     kitchen: [
//       { name: "Bar Stools (Set of 3)", price: "$399", category: "Seating", description: "Comfortable counter seating" },
//       { name: "Pendant Lights", price: "$229", category: "Lighting", description: "Island task lighting" },
//       { name: "Kitchen Cart", price: "$279", category: "Storage", description: "Extra prep and storage space" },
//       { name: "Cookware Set", price: "$299", category: "Kitchenware", description: "Professional-grade essentials" },
//       { name: "Wall Organizer", price: "$89", category: "Storage", description: "Keep utensils handy" },
//       { name: "Herb Garden Kit", price: "$49", category: "Plants", description: "Fresh herbs at your fingertips" }
//     ],
//     bathroom: [
//       { name: "Vanity Unit", price: "$799", category: "Furniture", description: "Storage and style combined" },
//       { name: "Mirror with LED Lighting", price: "$299", category: "Lighting", description: "Perfect grooming light" },
//       { name: "Towel Rack Set", price: "$79", category: "Accessories", description: "Organized towel storage" },
//       { name: "Bath Mat", price: "$39", category: "Textiles", description: "Soft and absorbent" },
//       { name: "Storage Baskets", price: "$59", category: "Storage", description: "Organize toiletries" },
//       { name: "Shower Curtain", price: "$49", category: "Textiles", description: "Stylish and waterproof" }
//     ],
//     dining_room: [
//       { name: "Dining Table", price: "$1,099", category: "Furniture", description: "Seats 6-8 comfortably" },
//       { name: "Dining Chairs (Set of 6)", price: "$899", category: "Seating", description: "Comfortable and stylish" },
//       { name: "Chandelier", price: "$449", category: "Lighting", description: "Elegant overhead lighting" },
//       { name: "Buffet Cabinet", price: "$699", category: "Storage", description: "Display and storage" },
//       { name: "Table Runner", price: "$39", category: "Textiles", description: "Adds texture to table" },
//       { name: "Wall Art Set", price: "$199", category: "Decor", description: "Complete the ambiance" }
//     ],
//     office: [
//       { name: "Executive Desk", price: "$799", category: "Furniture", description: "Spacious work surface" },
//       { name: "Ergonomic Chair", price: "$499", category: "Seating", description: "All-day comfort" },
//       { name: "Desk Lamp", price: "$89", category: "Lighting", description: "Adjustable task lighting" },
//       { name: "Bookshelf", price: "$349", category: "Storage", description: "Organize books and decor" },
//       { name: "File Cabinet", price: "$249", category: "Storage", description: "Keep documents organized" },
//       { name: "Desk Plant", price: "$29", category: "Plants", description: "Add life to your workspace" }
//     ]
//   };

//   return recommendations[roomType] || recommendations.living_room;
// }