import { NextRequest } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err } from "@/lib/utils";

const schema = z.object({
  orderId: z.string().uuid(),
  razorpayPaymentId: z.string(),
  razorpaySignature: z.string().optional(),
});

/**
 * POST /api/checkout/callback
 * Verifies Razorpay payment signatures and marks orders as paid.
 */
export async function POST(req: NextRequest) {
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return err("Invalid payload", 422);

    const { orderId, razorpayPaymentId, razorpaySignature } = parsed.data;

    // Fetch the pending order to confirm details
    const orderResult = await query(
      "SELECT id, amount, status, stripe_session_id FROM orders WHERE id = $1",
      [orderId]
    );
    const order = orderResult.rows[0];
    if (!order) return err("Order not found", 404);

    // If order is already processed, return success
    if (order.status !== "pending") {
      return ok({ success: true, alreadyProcessed: true });
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    const isMock = !keyId || keyId.includes("xxxxxxxx") || !keySecret || keySecret.includes("xxxxxxxx");

    if (!isMock && razorpaySignature) {
      // Real signature verification
      const razorpayOrderId = order.stripe_session_id; // Retrieve Razorpay Order ID stored here
      const text = `${razorpayOrderId}|${razorpayPaymentId}`;
      const generatedSignature = crypto
        .createHmac("sha256", keySecret!)
        .update(text)
        .digest("hex");

      if (generatedSignature !== razorpaySignature) {
        return err("Payment verification signature mismatch", 400);
      }
    }

    // Update order status to paid
    await query(
      "UPDATE orders SET status = 'paid', updated_at = now() WHERE id = $1 AND status = 'pending'",
      [orderId]
    );

    // Add initial status update in order timeline
    await query(
      `INSERT INTO order_timeline (order_id, status, note, created_by)
       VALUES ($1, 'paid', 'Payment received via Razorpay. Order initiated.', $2)`,
      [orderId, auth.userId]
    );

    return ok({ success: true });
  } catch (e: any) {
    console.error("checkout callback verification error:", e);
    return err("Could not verify payment callback. Please contact support.", 500);
  }
}
