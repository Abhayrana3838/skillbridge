import { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { ok, err } from "@/lib/utils";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/sellers/[id] — public seller profile
 * Returns: user info, listings, stats, trust score
 */
export async function GET(
  req: NextRequest,
  { params }: RouteParams
) {
  const { id: sellerId } = await params;

  try {
    // Seller profile (public fields only)
    const userResult = await query(
      `SELECT id, name, bio, role, title, skills, hourly_rate, trust_score, trust_score_updated_at, created_at
       FROM users
       WHERE id = $1 AND suspended = false`,
      [sellerId]
    );
    if (!userResult.rows[0]) return err("Seller not found", 404);
    const seller = userResult.rows[0];

    // Active listings
    const listingsResult = await query(
      `SELECT id, title, description, category, tags, price, view_count, created_at
       FROM listings
       WHERE seller_id = $1 AND active = true
       ORDER BY created_at DESC`,
      [sellerId]
    );

    // Stats
    const statsResult = await query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'completed') AS completed_orders,
         COUNT(*) FILTER (WHERE status IN ('paid','in_progress','completed')) AS total_orders,
         COALESCE(AVG(CASE WHEN status = 'completed' THEN amount END), 0) AS avg_order_value
       FROM orders WHERE seller_id = $1`,
      [sellerId]
    );
    const stats = statsResult.rows[0];

    // Review summary
    const reviewStatsResult = await query(
      `SELECT COUNT(*) as count, ROUND(AVG(rating)::numeric, 1) as avg_rating
       FROM reviews WHERE seller_id = $1`,
      [sellerId]
    );
    const reviewStats = reviewStatsResult.rows[0];

    return ok({
      seller,
      listings: listingsResult.rows,
      stats: {
        completed_orders: Number(stats.completed_orders),
        total_orders: Number(stats.total_orders),
        avg_order_value: Number(stats.avg_order_value),
        completion_rate:
          Number(stats.total_orders) > 0
            ? Math.round((Number(stats.completed_orders) / Number(stats.total_orders)) * 100)
            : null,
        review_count: Number(reviewStats.count),
        avg_rating: reviewStats.avg_rating ? Number(reviewStats.avg_rating) : null,
      },
    });
  } catch (e: any) {
    console.error("seller profile error:", e);
    return err("Failed to load seller profile", 500);
  }
}
