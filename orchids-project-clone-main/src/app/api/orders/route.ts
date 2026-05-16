import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orders, orderItems } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { 
          error: 'User ID is required',
          code: 'USER_ID_REQUIRED'
        },
        { status: 400 }
      );
    }

    if (isNaN(parseInt(userId))) {
      return NextResponse.json(
        { 
          error: 'Valid User ID is required',
          code: 'INVALID_USER_ID'
        },
        { status: 400 }
      );
    }

    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');

    const userOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, parseInt(userId)))
      .orderBy(desc(orders.createdAt))
      .limit(limit)
      .offset(offset);

    return NextResponse.json(userOrders, { status: 200 });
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
    const { userId, totalAmount, shippingAddress, items, status } = body;

    // Validate required fields
    if (!userId) {
      return NextResponse.json(
        { 
          error: 'User ID is required',
          code: 'MISSING_USER_ID'
        },
        { status: 400 }
      );
    }

    if (typeof userId !== 'number' || isNaN(userId)) {
      return NextResponse.json(
        { 
          error: 'Valid User ID is required',
          code: 'INVALID_USER_ID'
        },
        { status: 400 }
      );
    }

    if (!totalAmount || typeof totalAmount !== 'number') {
      return NextResponse.json(
        { 
          error: 'Total amount is required and must be a number',
          code: 'MISSING_TOTAL_AMOUNT'
        },
        { status: 400 }
      );
    }

    if (!shippingAddress || typeof shippingAddress !== 'string' || shippingAddress.trim() === '') {
      return NextResponse.json(
        { 
          error: 'Shipping address is required',
          code: 'MISSING_SHIPPING_ADDRESS'
        },
        { status: 400 }
      );
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { 
          error: 'Items array is required and must not be empty',
          code: 'MISSING_ITEMS'
        },
        { status: 400 }
      );
    }

    // Validate each item in the items array
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      
      if (!item.productId || typeof item.productId !== 'number') {
        return NextResponse.json(
          { 
            error: `Item ${i + 1}: Product ID is required and must be a number`,
            code: 'INVALID_ITEM_PRODUCT_ID'
          },
          { status: 400 }
        );
      }

      if (!item.quantity || typeof item.quantity !== 'number' || item.quantity <= 0) {
        return NextResponse.json(
          { 
            error: `Item ${i + 1}: Quantity is required and must be a positive number`,
            code: 'INVALID_ITEM_QUANTITY'
          },
          { status: 400 }
        );
      }

      if (!item.price || typeof item.price !== 'number' || item.price < 0) {
        return NextResponse.json(
          { 
            error: `Item ${i + 1}: Price is required and must be a non-negative number`,
            code: 'INVALID_ITEM_PRICE'
          },
          { status: 400 }
        );
      }
    }

    // Validate totalAmount matches sum of item prices * quantities
    const calculatedTotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const roundedCalculatedTotal = Math.round(calculatedTotal * 100) / 100;
    const roundedTotalAmount = Math.round(totalAmount * 100) / 100;

    if (Math.abs(roundedCalculatedTotal - roundedTotalAmount) > 0.01) {
      return NextResponse.json(
        { 
          error: `Total amount (${totalAmount}) does not match sum of item prices (${calculatedTotal})`,
          code: 'TOTAL_AMOUNT_MISMATCH'
        },
        { status: 400 }
      );
    }

    const timestamp = new Date().toISOString();

    // Create order
    const newOrder = await db
      .insert(orders)
      .values({
        userId,
        totalAmount,
        status: status || 'pending',
        shippingAddress: shippingAddress.trim(),
        createdAt: timestamp,
        updatedAt: timestamp,
      })
      .returning();

    if (!newOrder || newOrder.length === 0) {
      return NextResponse.json(
        { 
          error: 'Failed to create order',
          code: 'ORDER_CREATION_FAILED'
        },
        { status: 500 }
      );
    }

    const orderId = newOrder[0].id;

    // Create order items
    const orderItemsToInsert = items.map(item => ({
      orderId,
      productId: item.productId,
      quantity: item.quantity,
      price: item.price,
      createdAt: timestamp,
    }));

    const createdOrderItems = await db
      .insert(orderItems)
      .values(orderItemsToInsert)
      .returning();

    // Return order with items
    const orderWithItems = {
      ...newOrder[0],
      items: createdOrderItems,
    };

    return NextResponse.json(orderWithItems, { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}