import { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err } from "@/lib/utils";
import { getOpenAI } from "@/lib/openai";
import { checkRateLimit } from "@/lib/rateLimit";

/**
 * POST /api/ai/summarize-reviews?sellerId=
 * Summarizes all reviews for a seller into 2-3 sentences of thematic insight.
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

    const reviewsResult = await query(
      `SELECT r.rating, r.comment, u.name as reviewer_name
       FROM reviews r
       JOIN users u ON u.id = r.reviewer_id
       WHERE r.seller_id = $1
       ORDER BY r.created_at DESC
       LIMIT 50`,
      [sellerId]
    );

    const reviews = reviewsResult.rows;
    if (reviews.length === 0) {
      return ok({ summary: null, review_count: 0 });
    }

    const reviewTexts = reviews
      .map((r: any) => `★${r.rating} from ${r.reviewer_name}: ${r.comment || "(no comment)"}`)
      .join("\n");

    const openai = getOpenAI();
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are analyzing freelancer reviews for a marketplace profile. " +
            "Summarize the key themes into 2-3 concise sentences. " +
            "Be specific about what clients praise and any recurring concerns. " +
            "Start directly with the themes (don't say 'clients say' or 'reviews show' as the first words). " +
            "Example: 'Consistently praised for fast delivery and clear communication. " +
            "Several clients highlight strong technical expertise in React. " +
            "A few mentioned initial estimates could be more detailed.'",
        },
        { role: "user", content: reviewTexts },
      ],
    });

    const summary = completion.choices[0]?.message?.content?.trim() || null;

    return ok({
      summary,
      review_count: reviews.length,
      avg_rating: reviews.reduce((s: number, r: any) => s + r.rating, 0) / reviews.length,
    });
  } catch (e: any) {
    console.error("summarize reviews error:", e);
    return err("Failed to summarize reviews", 500);
  }
}
