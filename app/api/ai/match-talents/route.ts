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

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return err("Tell us a bit more about what talent you are looking for", 422);
    }

    const need = sanitizeText(parsed.data.need, 500);

    // Optional rate-limiting
    const auth = getAuthUser(req);
    if (auth) {
      try {
        await checkRateLimit(auth.userId, 15);
      } catch (rl: any) {
        return err(rl.message, rl.status ?? 429);
      }
    }

    // ── Path 1: pgvector semantic search on candidate profiles ──
    const queryEmbedding = await embed(need);

    if (queryEmbedding) {
      const vectorLit = toVectorLiteral(queryEmbedding);

      try {
        const result = await query(
          `SELECT u.id, u.name, u.email, u.title, u.bio, u.skills, u.hourly_rate, u.trust_score,
                  1 - (u.embedding::vector <=> $1::vector) AS similarity
           FROM users u
           WHERE (u.role = 'seller' OR u.role = 'both') 
             AND u.suspended = false 
             AND u.embedding IS NOT NULL
           ORDER BY u.embedding::vector <=> $1::vector
           LIMIT 8`,
          [vectorLit]
        );

        if (result.rows.length > 0) {
          const openai = getOpenAI();
          const candidateDetailsForGpt = result.rows.slice(0, 5).map(r => ({
            id: r.id,
            name: r.name,
            title: r.title,
            bio: r.bio,
            skills: r.skills,
            hourly_rate: r.hourly_rate
          }));

          const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            response_format: { type: "json_object" },
            messages: [
              {
                role: "system",
                content:
                  "You are a recruitment assistant. Given a recruiter's hiring need and a list of semantically matched developer profiles, " +
                  "write a highly specific 1-sentence explanation why each developer fits the job requirement. " +
                  "Respond ONLY with JSON: { \"reasons\": { \"<candidateId>\": \"<reason>\" } }. " +
                  "Keep reasons precise, objective, and short.",
              },
              {
                role: "user",
                content: JSON.stringify({ need, candidates: candidateDetailsForGpt }),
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

          const matches = result.rows.slice(0, 5).map((u: any) => ({
            ...u,
            similarity: Math.round(Number(u.similarity) * 100),
            reason: reasons[u.id] || `${Math.round(Number(u.similarity) * 100)}% skills match to your query`,
          }));

          return ok({ matches, mode: "vector" });
        }
      } catch (dbErr: any) {
        // If casting to ::vector fails because pgvector is not available, we catch and fall through
        console.warn("pgvector query failed, falling back to keyword/GPT path:", dbErr.message);
      }
    }

    // ── Path 2: Fallback — GPT ranking (no embeddings or pgvector) ──
    const usersResult = await query(
      `SELECT id, name, email, title, bio, skills, hourly_rate, trust_score
       FROM users
       WHERE (role = 'seller' OR role = 'both') AND suspended = false
       ORDER BY created_at DESC
       LIMIT 40`
    );

    if (usersResult.rows.length === 0) {
      return ok({ matches: [], note: "No active freelancers registered yet." });
    }

    const openai = getOpenAI();
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are a talent matching engine. Given a recruiter's search query and a JSON list of available developers, " +
            "select up to 5 of the best-fitting developers. " +
            "Respond ONLY with JSON: { \"matches\": [ { \"candidateId\": string, \"reason\": string } ] }. " +
            "Only return developers who genuinely match the search requirements.",
        },
        {
          role: "user",
          content: JSON.stringify({ need, candidates: usersResult.rows }),
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) return err("AI matching service is temporarily unavailable. Please try again.", 502);

    const { matches } = JSON.parse(raw) as { matches: { candidateId: string; reason: string }[] };
    const byId = new Map(usersResult.rows.map((u: any) => [u.id, u]));
    
    const enriched = matches
      .filter((m) => byId.has(m.candidateId))
      .map((m) => {
        const u = byId.get(m.candidateId) as any;
        return {
          ...u,
          similarity: 85, // Default similarity indicator for keyword fallback
          reason: m.reason
        };
      });

    return ok({ matches: enriched, mode: "keyword" });
  } catch (e: any) {
    console.error("ai match-talents error:", e);
    return err("Talent matching failed. Please try again.", 502);
  }
}
