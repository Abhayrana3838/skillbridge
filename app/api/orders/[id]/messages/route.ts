import { NextRequest } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err } from "@/lib/utils";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET  /api/orders/[id]/messages — get messages for an order
 * POST /api/orders/[id]/messages — send a message (buyer or seller)
 */
export async function GET(
  req: NextRequest,
  { params }: RouteParams
) {
  const { id } = await params;
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);

  const order = await query(
    `SELECT buyer_id, seller_id FROM orders WHERE id = $1`,
    [id]
  );
  if (!order.rows[0]) return err("Order not found", 404);

  const { buyer_id, seller_id } = order.rows[0];
  const isParticipant = auth.userId === buyer_id || auth.userId === seller_id || auth.role === "admin";
  if (!isParticipant) return err("Access denied", 403);

  const messages = await query(
    `SELECT m.id, m.content, m.created_at, u.name as sender_name, u.id as sender_id
     FROM order_messages m
     JOIN users u ON u.id = m.sender_id
     WHERE m.order_id = $1
     ORDER BY m.created_at ASC`,
    [id]
  );

  return ok({ messages: messages.rows });
}

const messageSchema = z.object({
  content: z.string().min(1).max(2000),
});

export async function POST(
  req: NextRequest,
  { params }: RouteParams
) {
  const { id } = await params;
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);

  const order = await query(
    `SELECT buyer_id, seller_id, status FROM orders WHERE id = $1`,
    [id]
  );
  if (!order.rows[0]) return err("Order not found", 404);

  const { buyer_id, seller_id, status } = order.rows[0];
  const isParticipant = auth.userId === buyer_id || auth.userId === seller_id;
  if (!isParticipant) return err("Access denied", 403);
  if (["cancelled", "refunded"].includes(status)) return err("Cannot message on a closed order", 422);

  const body = await req.json();
  const parsed = messageSchema.safeParse(body);
  if (!parsed.success) return err(parsed.error.errors[0]?.message || "Invalid input", 422);

  const result = await query(
    `INSERT INTO order_messages (order_id, sender_id, content)
     VALUES ($1, $2, $3) RETURNING *`,
    [id, auth.userId, parsed.data.content.trim()]
  );

  return ok({ message: result.rows[0] }, 201);
}
