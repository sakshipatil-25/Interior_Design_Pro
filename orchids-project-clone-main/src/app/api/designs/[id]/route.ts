import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { designs } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid design ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    const designId = parseInt(id);

    // Check if design exists
    const existingDesign = await db
      .select()
      .from(designs)
      .where(eq(designs.id, designId))
      .limit(1);

    if (existingDesign.length === 0) {
      return NextResponse.json(
        { error: 'Design not found', code: 'DESIGN_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Delete the design
    const deleted = await db
      .delete(designs)
      .where(eq(designs.id, designId))
      .returning();

    return NextResponse.json(
      {
        message: 'Design deleted successfully',
        id: deleted[0].id,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}