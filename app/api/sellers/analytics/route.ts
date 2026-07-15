import { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err } from "@/lib/utils";
import { getOpenAI } from "@/lib/openai";

/**
 * GET /api/sellers/analytics — seller analytics with AI suggestions
 * Returns per-listing: views, orders, conversion rate + AI insight
 */
export async function GET(req: NextRequest) {
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);
  if (auth.role !== "seller" && auth.role !== "both" && auth.role !== "admin") {
    return err("Sellers only", 403);
  }

  const sellerId = auth.role === "admin"
    ? new URL(req.url).searchParams.get("seller_id") || auth.userId
    : auth.userId;

  try {
    // Per-listing analytics
    const listingResult = await query(
      `SELECT
         l.id, l.title, l.category, l.price, l.created_at,
         l.view_count,
         COUNT(o.id) FILTER (WHERE o.status IN ('paid','in_progress','completed')) as order_count,
         COALESCE(SUM(o.amount) FILTER (WHERE o.status = 'completed'), 0) as revenue,
         COALESCE(AVG(r.rating), 0) as avg_rating,
         COUNT(r.id) as review_count
       FROM listings l
       LEFT JOIN orders o ON o.listing_id = l.id
       LEFT JOIN reviews r ON r.order_id = o.id
       WHERE l.seller_id = $1
       GROUP BY l.id
       ORDER BY l.created_at DESC`,
      [sellerId]
    );

    const listings = listingResult.rows.map((l: any) => ({
      ...l,
      order_count: Number(l.order_count),
      revenue: Number(l.revenue),
      avg_rating: Number(l.avg_rating),
      review_count: Number(l.review_count),
      conversion_rate:
        l.view_count > 0
          ? Math.round((Number(l.order_count) / l.view_count) * 100)
          : 0,
    }));

    // Overall stats
    const totalRevenue = listings.reduce((s: number, l: any) => s + l.revenue, 0);
    const totalOrders = listings.reduce((s: number, l: any) => s + l.order_count, 0);
    const totalViews = listings.reduce((s: number, l: any) => s + l.view_count, 0);

    // AI suggestions (only if there's meaningful data)
    let aiSuggestions: string[] = [];
    if (listings.length > 0) {
      try {
        const openai = getOpenAI();
        const completion = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "You are a freelance marketplace advisor. Analyze this seller's listing performance " +
                "and provide 3 specific, actionable improvement suggestions. " +
                "Return JSON: { \"suggestions\": [\"suggestion1\", \"suggestion2\", \"suggestion3\"] }. " +
                "Be specific (mention actual listing titles, prices, conversion rates). " +
                "Suggestions should help improve views, conversions, or pricing.",
            },
            {
              role: "user",
              content: JSON.stringify({
                listings: listings.map((l: any) => ({
                  title: l.title,
                  category: l.category,
                  price: l.price,
                  views: l.view_count,
                  orders: l.order_count,
                  conversion_rate: l.conversion_rate + "%",
                  avg_rating: l.avg_rating,
                })),
                summary: { totalRevenue, totalOrders, totalViews },
              }),
            },
          ],
        });

        const raw = completion.choices[0]?.message?.content;
        if (raw) {
          const parsed = JSON.parse(raw);
          aiSuggestions = parsed.suggestions || [];
        }
      } catch (e) {
        console.error("ai suggestions error:", e);
      }
    }

    return ok({
      listings,
      summary: { totalRevenue, totalOrders, totalViews },
      ai_suggestions: aiSuggestions,
    });
  } catch (e: any) {
    console.error("seller analytics error:", e);
    return err("Failed to load analytics", 500);
  }
}
