import { NextRequest } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err, sanitizeText } from "@/lib/utils";
import { embed, toVectorLiteral } from "@/lib/embeddings";
import { checkRateLimit } from "@/lib/rateLimit";
import { getOpenAI } from "@/lib/openai";

const schema = z.object({
  need: z.string().min(5).max(500),
});

/**
 * AI Buyer-Intent Matching using pgvector cosine similarity.
 *
 * Flow:
 *   1. Embed the buyer's query with text-embedding-3-small
 *   2. Run a Postgres ORDER BY embedding <=> query_embedding LIMIT 10
 *   3. Ask GPT-4o-mini to write a 1-sentence reason for each match
 *
 * Fallback: if embedding fails (no API key, quota), falls back to the
 * original keyword + GPT ranking approach.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return err("Tell us a bit more about what you need", 422);

    const need = sanitizeText(parsed.data.need, 500);

    // Rate limiting (applied to authenticated users; anonymous users get a relaxed path)
    const auth = getAuthUser(req);
    if (auth) {
      try {
        await checkRateLimit(auth.userId, 15);
      } catch (rl: any) {
        return err(rl.message, rl.status ?? 429);
      }
    }

    // ── Path 1: pgvector semantic search ────────────────────────────────────
    const queryEmbedding = await embed(need);

    if (queryEmbedding) {
      const vectorLit = toVectorLiteral(queryEmbedding);

      try {
        const result = await query(
          `SELECT l.id, l.title, l.description, l.category, l.tags, l.price, l.view_count,
                  u.id as seller_id, u.name as seller_name, u.trust_score,
                  1 - (l.embedding::vector <=> $1::vector) AS similarity
           FROM listings l
           JOIN users u ON u.id = l.seller_id
           WHERE l.active = true AND l.embedding IS NOT NULL
           ORDER BY l.embedding::vector <=> $1::vector
           LIMIT 8`,
          [vectorLit]
        );

        if (result.rows.length > 0) {
          // Ask GPT to add a 1-sentence reason per match (much cheaper: only 8 items, not 40)
          const openai = getOpenAI();
          const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            response_format: { type: "json_object" },
            messages: [
              {
                role: "system",
                content:
                  "You are a marketplace assistant. Given a buyer's need and a list of semantically matched listings, " +
                  "write a 1-sentence reason why each listing fits the need. " +
                  "Respond ONLY with JSON: { \"reasons\": { \"<listingId>\": \"<reason>\" } }. " +
                  "Keep reasons specific, concise, and helpful.",
              },
              {
                role: "user",
                content: JSON.stringify({ need, listings: result.rows.slice(0, 5) }),
              },
            ],
          });

          const raw = completion.choices[0]?.message?.content;
          let reasons: Record<string, string> = {};
          if (raw) {
            try {
              reasons = JSON.parse(raw).reasons || {};
            } catch {}
          }

          const matches = result.rows.slice(0, 5).map((l: any) => ({
            ...l,
            similarity: Math.round(Number(l.similarity) * 100),
            reason: reasons[l.id] || `${Math.round(Number(l.similarity) * 100)}% semantic match to your query`,
          }));

          return ok({ matches, mode: "vector" });
        }
      } catch (dbErr: any) {
        console.warn("Listings pgvector query failed, falling back to keyword/GPT path:", dbErr.message);
      }
    }

    // ── Path 2: Fallback — GPT ranking (no embeddings yet) ─────────────────
    const listingsResult = await query(
      `SELECT l.id, l.title, l.description, l.category, l.tags, l.price, u.name as seller_name, u.trust_score
       FROM listings l JOIN users u ON u.id = l.seller_id
       WHERE l.active = true
       ORDER BY l.created_at DESC
       LIMIT 40`
    );

    if (listingsResult.rows.length === 0) {
      return ok({ matches: [], note: "No active listings yet." });
    }

    const openai = getOpenAI();
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are a marketplace matching assistant. Given a buyer's need and a JSON array of " +
            "available listings, select up to 5 of the best-fitting listings. " +
            "Respond ONLY with JSON: { \"matches\": [ { \"listingId\": string, \"reason\": string } ] }. " +
            "Only include listings that are genuinely relevant.",
        },
        {
          role: "user",
          content: JSON.stringify({ need, listings: listingsResult.rows }),
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) return err("AI did not return a result. Please try again.", 502);

    const { matches } = JSON.parse(raw) as { matches: { listingId: string; reason: string }[] };
    const byId = new Map(listingsResult.rows.map((l: any) => [l.id, l]));
    const enriched = matches
      .filter((m) => byId.has(m.listingId))
      .map((m) => ({ ...(byId.get(m.listingId) as any), reason: m.reason }));

    return ok({ matches: enriched, mode: "keyword" });
  } catch (e: any) {
    console.error("ai match error:", e);
    return err("AI matching failed. Please try again in a moment.", 502);
  }
}
