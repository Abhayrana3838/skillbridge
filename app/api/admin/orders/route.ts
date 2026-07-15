import { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err } from "@/lib/utils";

/**
 * GET /api/admin/orders — all orders with buyer/seller/listing info
 */
export async function GET(req: NextRequest) {
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);
  if (auth.role !== "admin") return err("Forbidden: admin only", 403);

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const status = searchParams.get("status");
  const limit = 25;
  const offset = (page - 1) * limit;

  const conditions = status ? [`o.status = $1`] : [];
  const params: any[] = status ? [status, limit, offset] : [limit, offset];

  const result = await query(
    `SELECT o.id, o.amount, o.status, o.created_at, o.updated_at,
            l.title as listing_title,
            b.name as buyer_name, b.email as buyer_email,
            s.name as seller_name, s.email as seller_email
     FROM orders o
     JOIN listings l ON l.id = o.listing_id
     JOIN users b ON b.id = o.buyer_id
     JOIN users s ON s.id = o.seller_id
     ${conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""}
     ORDER BY o.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  const countResult = await query(
    `SELECT COUNT(*) FROM orders ${status ? "WHERE status = $1" : ""}`,
    status ? [status] : []
  );

  return ok({
    orders: result.rows,
    total: Number(countResult.rows[0].count),
    page,
    pages: Math.ceil(Number(countResult.rows[0].count) / limit),
  });
}
