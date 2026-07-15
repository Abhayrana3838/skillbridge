import { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err } from "@/lib/utils";

// Returns orders where the authenticated user is either the buyer or the
// seller — each user only ever sees their own transactions.
export async function GET(req: NextRequest) {
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);

  const result = await query(
    `SELECT o.*, l.title as listing_title,
            b.name as buyer_name, s.name as seller_name
     FROM orders o
     JOIN listings l ON l.id = o.listing_id
     JOIN users b ON b.id = o.buyer_id
     JOIN users s ON s.id = o.seller_id
     WHERE o.buyer_id = $1 OR o.seller_id = $1
     ORDER BY o.created_at DESC`,
    [auth.userId]
  );

  return ok({ orders: result.rows });
}
