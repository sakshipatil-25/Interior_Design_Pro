import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { designs } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId');

    // Validate userId is provided
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required', code: 'MISSING_USER_ID' },
        { status: 400 }
      );
    }

    // Validate userId is non-empty string
    if (typeof userId !== 'string' || userId.trim() === '') {
      return NextResponse.json(
        { error: 'Valid User ID is required', code: 'INVALID_USER_ID' },
        { status: 400 }
      );
    }

    // Parse pagination parameters
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');

    // Query designs filtered by userId with pagination
    const userDesigns = await db
      .select()
      .from(designs)
      .where(eq(designs.userId, userId))
      .limit(limit)
      .offset(offset);

    return NextResponse.json(userDesigns, { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      userId,
      title,
      roomType,
      stylePreference,
        originalImageUrl,
        generatedImageUrl,
        layoutData,
        description,
        isFavorite,
      } = body;


    // Validate required fields
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required', code: 'MISSING_USER_ID' },
        { status: 400 }
      );
    }

    if (!title) {
      return NextResponse.json(
        { error: 'Title is required', code: 'MISSING_TITLE' },
        { status: 400 }
      );
    }

    if (!roomType) {
      return NextResponse.json(
        { error: 'Room type is required', code: 'MISSING_ROOM_TYPE' },
        { status: 400 }
      );
    }

    if (!stylePreference) {
      return NextResponse.json(
        { error: 'Style preference is required', code: 'MISSING_STYLE_PREFERENCE' },
        { status: 400 }
      );
    }

    // Validate userId is non-empty string
    if (typeof userId !== 'string' || userId.trim() === '') {
      return NextResponse.json(
        { error: 'Valid User ID is required', code: 'INVALID_USER_ID' },
        { status: 400 }
      );
    }

    // Prepare insert data with auto-generated fields
    const now = new Date().toISOString();
    const insertData: any = {
      userId: userId.trim(),
      title: title.trim(),
      roomType: roomType.trim(),
      stylePreference: stylePreference.trim(),
      isFavorite: isFavorite ?? false,
      createdAt: now,
      updatedAt: now,
    };

    // Add optional fields if provided
    if (originalImageUrl) {
      insertData.originalImageUrl = originalImageUrl.trim();
    }

    if (generatedImageUrl) {
      insertData.generatedImageUrl = generatedImageUrl.trim();
    }

    if (description) {
      insertData.description = description.trim();
    }

    if (layoutData) {
      insertData.layoutData = typeof layoutData === 'string' ? layoutData : JSON.stringify(layoutData);
    }

    // Insert new design and return created record
    const newDesign = await db.insert(designs).values(insertData).returning();

    return NextResponse.json(newDesign[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}