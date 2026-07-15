import { NextRequest } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err, sanitizeText } from "@/lib/utils";
import { embed, toVectorLiteral } from "@/lib/embeddings";

// GET /api/listings?category=&search=  -> public browse (no auth required)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const search = searchParams.get("search");

  const conditions: string[] = ["l.active = true"];
  const params: any[] = [];

  if (category) {
    params.push(category);
    conditions.push(`l.category = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(l.title ILIKE $${params.length} OR l.description ILIKE $${params.length})`);
  }

  const result = await query(
    `SELECT l.id, l.title, l.description, l.category, l.tags, l.price, l.created_at,
            u.id as seller_id, u.name as seller_name, u.trust_score
     FROM listings l
     JOIN users u ON u.id = l.seller_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY l.created_at DESC
     LIMIT 100`,
    params
  );

  return ok({ listings: result.rows });
}

const createSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(10).max(2000),
  category: z.string().min(2).max(60),
  tags: z.array(z.string()).max(10).default([]),
  price: z.number().positive().max(1_000_000),
});

// POST /api/listings -> create a listing (seller only)
export async function POST(req: NextRequest) {
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);
  if (auth.role !== "seller" && auth.role !== "both") {
    return err("Only sellers can create listings", 403);
  }

  try {
    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return err(parsed.error.errors[0]?.message || "Invalid input", 422);

    const title = sanitizeText(parsed.data.title, 120);
    const description = sanitizeText(parsed.data.description, 2000);
    const { category, tags, price } = parsed.data;

    // Insert listing first
    const result = await query(
      `INSERT INTO listings (seller_id, title, description, category, tags, price)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [auth.userId, title, description, category, tags, price]
    );

    const listing = result.rows[0];

    // Generate and store embedding asynchronously (non-blocking for response)
    // We do it after the response so the user isn't waiting on the embedding API
    const embeddingText = `${title} ${description} ${category} ${tags.join(" ")}`;
    embed(embeddingText).then(async (embedding) => {
      if (embedding) {
        await query(
          `UPDATE listings SET embedding = $1 WHERE id = $2`,
          [toVectorLiteral(embedding), listing.id]
        ).catch((e) => console.error("Failed to store embedding:", e));
      }
    });

    return ok({ listing }, 201);
  } catch (e: any) {
    console.error("create listing error:", e);
    return err("Something went wrong. Please try again.", 500);
  }
}
