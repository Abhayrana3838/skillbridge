import { NextRequest } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err, sanitizeText } from "@/lib/utils";

const reviewSchema = z.object({
  orderId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

/**
 * POST /api/reviews — submit a review (buyer only, order must be completed)
 * GET  /api/reviews?seller_id= — fetch all reviews for a seller
 */
export async function POST(req: NextRequest) {
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);

  try {
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) return err(parsed.error.errors[0]?.message || "Invalid input", 422);

    const { orderId, rating, comment } = parsed.data;
    const sanitizedComment = comment ? sanitizeText(comment, 1000) : null;

    // Verify the order exists, is completed, and belongs to this buyer
    const orderResult = await query(
      `SELECT id, buyer_id, seller_id, status FROM orders WHERE id = $1`,
      [orderId]
    );
    const order = orderResult.rows[0];
    if (!order) return err("Order not found", 404);
    if (order.buyer_id !== auth.userId) return err("You can only review your own orders", 403);
    if (order.status !== "completed") return err("You can only review completed orders", 422);

    // One review per order (enforced by UNIQUE constraint on order_id)
    try {
      const result = await query(
        `INSERT INTO reviews (order_id, reviewer_id, seller_id, rating, comment)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [orderId, auth.userId, order.seller_id, rating, sanitizedComment]
      );

      // Trigger trust score recomputation (fire-and-forget)
      fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/ai/trust-score?sellerId=${order.seller_id}`)
        .catch(() => {});

      return ok({ review: result.rows[0] }, 201);
    } catch (e: any) {
      if (e.code === "23505") return err("You have already reviewed this order", 409);
      throw e;
    }
  } catch (e: any) {
    if (e.status) return err(e.message, e.status);
    console.error("create review error:", e);
    return err("Something went wrong", 500);
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sellerId = searchParams.get("seller_id");
  if (!sellerId) return err("seller_id is required", 422);

  const result = await query(
    `SELECT r.id, r.rating, r.comment, r.created_at,
            u.name as reviewer_name, u.id as reviewer_id
     FROM reviews r
     JOIN users u ON u.id = r.reviewer_id
     WHERE r.seller_id = $1
     ORDER BY r.created_at DESC`,
    [sellerId]
  );

  const avgRating =
    result.rows.length > 0
      ? result.rows.reduce((sum: number, r: any) => sum + r.rating, 0) / result.rows.length
      : null;

  return ok({ reviews: result.rows, avg_rating: avgRating, count: result.rows.length });
}
