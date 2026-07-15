import { NextRequest } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err } from "@/lib/utils";

const STATUS_TRANSITIONS: Record<string, string[]> = {
  paid: ["in_progress", "cancelled"],
  in_progress: ["completed", "cancelled"],
};

const schema = z.object({
  status: z.enum(["in_progress", "completed", "cancelled"]),
  note: z.string().max(500).optional(),
});

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/orders/[id]/status — advance order status
 *
 * Authorization:
 * - Seller can move: paid → in_progress, in_progress → completed
 * - Buyer can move: paid → cancelled, in_progress → cancelled
 * - Admin can do anything
 */
export async function POST(
  req: NextRequest,
  { params }: RouteParams
) {
  const { id } = await params;
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);

  const orderResult = await query(
    `SELECT id, buyer_id, seller_id, status FROM orders WHERE id = $1`,
    [id]
  );
  if (!orderResult.rows[0]) return err("Order not found", 404);
  const order = orderResult.rows[0];

  const isParticipant =
    auth.userId === order.buyer_id ||
    auth.userId === order.seller_id ||
    auth.role === "admin";
  if (!isParticipant) return err("Access denied", 403);

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return err(parsed.error.errors[0]?.message || "Invalid input", 422);

  const { status: newStatus, note } = parsed.data;

  // Validate transition
  const allowed = STATUS_TRANSITIONS[order.status] || [];
  if (!allowed.includes(newStatus) && auth.role !== "admin") {
    return err(`Cannot transition from '${order.status}' to '${newStatus}'`, 422);
  }

  // Role-specific checks
  if (auth.role !== "admin") {
    if (auth.userId === order.seller_id && newStatus === "cancelled") {
      return err("Sellers cannot cancel orders. Contact support.", 403);
    }
    if (auth.userId === order.buyer_id && !["cancelled"].includes(newStatus)) {
      return err("Buyers can only cancel orders", 403);
    }
  }

  // Update order
  await query(
    `UPDATE orders SET status = $1, updated_at = now() WHERE id = $2`,
    [newStatus, id]
  );

  // Add timeline entry
  await query(
    `INSERT INTO order_timeline (order_id, status, note, created_by)
     VALUES ($1, $2, $3, $4)`,
    [id, newStatus, note || null, auth.userId]
  );

  return ok({ status: newStatus });
}

/**
 * GET /api/orders/[id]/status — get order timeline
 */
export async function GET(
  req: NextRequest,
  { params }: RouteParams
) {
  const { id } = await params;
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);

  const orderResult = await query(
    `SELECT buyer_id, seller_id, status FROM orders WHERE id = $1`,
    [id]
  );
  if (!orderResult.rows[0]) return err("Order not found", 404);

  const { buyer_id, seller_id } = orderResult.rows[0];
  if (auth.userId !== buyer_id && auth.userId !== seller_id && auth.role !== "admin") {
    return err("Access denied", 403);
  }

  const timeline = await query(
    `SELECT t.id, t.status, t.note, t.created_at, u.name as actor_name
     FROM order_timeline t
     LEFT JOIN users u ON u.id = t.created_by
     WHERE t.order_id = $1
     ORDER BY t.created_at ASC`,
    [id]
  );

  return ok({ timeline: timeline.rows, current_status: orderResult.rows[0].status });
}
