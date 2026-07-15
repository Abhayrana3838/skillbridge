import { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err } from "@/lib/utils";

/**
 * GET /api/admin/stats — platform-wide aggregate metrics
 */
export async function GET(req: NextRequest) {
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);
  if (auth.role !== "admin") return err("Forbidden: admin only", 403);

  const [users, listings, orders, gmv, recentUsers, recentOrders] = await Promise.all([
    query(`SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE suspended) as suspended FROM users`),
    query(`SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE active) as active FROM listings`),
    query(`SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE status = 'completed') as completed FROM orders`),
    query(`SELECT COALESCE(SUM(amount), 0) as gmv FROM orders WHERE status = 'completed'`),
    query(`SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC LIMIT 5`),
    query(
      `SELECT o.id, o.amount, o.status, o.created_at,
              b.name as buyer_name, s.name as seller_name, l.title as listing_title
       FROM orders o
       JOIN users b ON b.id = o.buyer_id
       JOIN users s ON s.id = o.seller_id
       JOIN listings l ON l.id = o.listing_id
       ORDER BY o.created_at DESC LIMIT 5`
    ),
  ]);

  return ok({
    stats: {
      users: {
        total: Number(users.rows[0].total),
        suspended: Number(users.rows[0].suspended),
      },
      listings: {
        total: Number(listings.rows[0].total),
        active: Number(listings.rows[0].active),
      },
      orders: {
        total: Number(orders.rows[0].total),
        completed: Number(orders.rows[0].completed),
      },
      gmv: Number(gmv.rows[0].gmv),
    },
    recent_users: recentUsers.rows,
    recent_orders: recentOrders.rows,
  });
}
