import { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err } from "@/lib/utils";

function requireAdmin(req: NextRequest) {
  const auth = getAuthUser(req);
  if (!auth) return { auth: null, error: err("Unauthorized", 401) };
  if (auth.role !== "admin") return { auth: null, error: err("Forbidden: admin only", 403) };
  return { auth, error: null };
}

/**
 * GET /api/admin/users — paginated user list with stats
 */
export async function GET(req: NextRequest) {
  const { error } = requireAdmin(req);
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const limit = 20;
  const offset = (page - 1) * limit;
  const search = searchParams.get("search") || "";

  const params: any[] = [`%${search}%`, limit, offset];

  const result = await query(
    `SELECT u.id, u.name, u.email, u.role, u.suspended, u.trust_score, u.created_at,
            COUNT(DISTINCT l.id) as listing_count,
            COUNT(DISTINCT o.id) as order_count
     FROM users u
     LEFT JOIN listings l ON l.seller_id = u.id
     LEFT JOIN orders o ON o.buyer_id = u.id OR o.seller_id = u.id
     WHERE u.name ILIKE $1 OR u.email ILIKE $1
     GROUP BY u.id
     ORDER BY u.created_at DESC
     LIMIT $2 OFFSET $3`,
    params
  );

  const countResult = await query(
    `SELECT COUNT(*) FROM users WHERE name ILIKE $1 OR email ILIKE $1`,
    [`%${search}%`]
  );

  return ok({
    users: result.rows,
    total: Number(countResult.rows[0].count),
    page,
    pages: Math.ceil(Number(countResult.rows[0].count) / limit),
  });
}
