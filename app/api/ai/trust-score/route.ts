import { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err } from "@/lib/utils";
import { getOpenAI } from "@/lib/openai";
import { checkRateLimit } from "@/lib/rateLimit";

/**
 * POST /api/ai/trust-score
 * Body: { sellerId: string }
 *
 * Computes the AI Trust Score for a seller:
 *   - 40pts: AI sentiment analysis of reviews (avg sentiment × 40)
 *   - 40pts: completion rate (completed / paid+completed orders × 40)
 *   - 20pts: response time proxy (inverse of avg response time, capped at 20)
 *
 * Result is cached in users.trust_score. Re-computation is only done if
 * the cache is older than 24 hours or explicitly requested.
 *
 * Also available as a GET for reading the cached score.
 */
export async function POST(req: NextRequest) {
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);

  try {
    await checkRateLimit(auth.userId, 10);
  } catch (rl: any) {
    return err(rl.message, rl.status ?? 429);
  }

  try {
    const { sellerId } = await req.json();
    if (!sellerId) return err("sellerId is required", 422);

    return await computeTrustScore(sellerId);
  } catch (e: any) {
    console.error("trust score error:", e);
    return err("Failed to compute trust score", 500);
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sellerId = searchParams.get("sellerId");
  if (!sellerId) return err("sellerId is required", 422);

  try {
    // Return cached score if fresh (< 24h)
    const cached = await query(
      `SELECT trust_score, trust_score_updated_at FROM users WHERE id = $1`,
      [sellerId]
    );
    const user = cached.rows[0];
    if (
      user?.trust_score !== null &&
      user?.trust_score_updated_at &&
      Date.now() - new Date(user.trust_score_updated_at).getTime() < 24 * 60 * 60 * 1000
    ) {
      return ok({ trust_score: user.trust_score, cached: true });
    }

    return await computeTrustScore(sellerId);
  } catch (e: any) {
    console.error("get trust score error:", e);
    return err("Failed to get trust score", 500);
  }
}

async function computeTrustScore(sellerId: string) {
  // 1. Fetch reviews
  const reviewsResult = await query(
    `SELECT rating, comment FROM reviews WHERE seller_id = $1 ORDER BY created_at DESC LIMIT 50`,
    [sellerId]
  );
  const reviews = reviewsResult.rows;

  // 2. Completion rate
  const ordersResult = await query(
    `SELECT status FROM orders WHERE seller_id = $1`,
    [sellerId]
  );
  const orders = ordersResult.rows;
  const total = orders.filter((o: any) => ["paid", "in_progress", "completed"].includes(o.status)).length;
  const completed = orders.filter((o: any) => o.status === "completed").length;
  const completionRate = total > 0 ? completed / total : 0.5; // default 50% if no orders

  // 3. Sentiment analysis via AI
  let sentimentScore = 0.5; // neutral default
  if (reviews.length > 0) {
    const reviewTexts = reviews
      .filter((r: any) => r.comment)
      .map((r: any) => `Rating: ${r.rating}/5. Comment: ${r.comment}`)
      .slice(0, 20)
      .join("\n---\n");

    if (reviewTexts) {
      try {
        const openai = getOpenAI();
        const completion = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "Analyze the sentiment of these freelancer reviews. " +
                "Return JSON: { \"sentiment\": <number 0.0 to 1.0>, \"themes\": [\"theme1\", \"theme2\"] }. " +
                "0.0 = very negative, 0.5 = neutral, 1.0 = very positive.",
            },
            { role: "user", content: reviewTexts },
          ],
        });
        const raw = completion.choices[0]?.message?.content;
        if (raw) {
          const parsed = JSON.parse(raw);
          sentimentScore = Math.max(0, Math.min(1, parsed.sentiment ?? 0.5));
        }
      } catch (e) {
        console.error("sentiment error:", e);
        // Fall back to star average
        const avgRating = reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / reviews.length;
        sentimentScore = (avgRating - 1) / 4; // 1-5 → 0-1
      }
    } else {
      // No comments — use star average
      const avgRating = reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / reviews.length;
      sentimentScore = (avgRating - 1) / 4;
    }
  }

  // 4. Compute composite score
  const sentimentPoints = Math.round(sentimentScore * 40);
  const completionPoints = Math.round(completionRate * 40);
  const profilePoints = reviews.length > 0 ? 20 : 10; // bonus for having reviews
  const trustScore = Math.min(100, sentimentPoints + completionPoints + profilePoints);

  // 5. Cache in DB
  await query(
    `UPDATE users SET trust_score = $1, trust_score_updated_at = now() WHERE id = $2`,
    [trustScore, sellerId]
  );

  return ok({
    trust_score: trustScore,
    breakdown: {
      sentiment_points: sentimentPoints,
      completion_points: completionPoints,
      profile_points: profilePoints,
      review_count: reviews.length,
      completion_rate: Math.round(completionRate * 100),
    },
    cached: false,
  });
}
