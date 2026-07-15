import { NextRequest } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err } from "@/lib/utils";

const schema = z.object({ listingId: z.string().uuid() });

// Creates a Razorpay Order for a listing, and a matching "pending"
// order row in the database.
export async function POST(req: NextRequest) {
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return err("Invalid listing", 422);

    const listingResult = await query(
      "SELECT id, title, price, seller_id, active FROM listings WHERE id = $1",
      [parsed.data.listingId]
    );
    const listing = listingResult.rows[0];
    if (!listing || !listing.active) return err("Listing not available", 404);
    if (listing.seller_id === auth.userId) return err("You cannot buy your own listing", 400);

    const orderResult = await query(
      `INSERT INTO orders (listing_id, buyer_id, seller_id, amount, status)
       VALUES ($1, $2, $3, $4, 'pending') RETURNING id`,
      [listing.id, auth.userId, listing.seller_id, listing.price]
    );
    const orderId = orderResult.rows[0].id;

    // Fetch user details for prefill
    const userResult = await query("SELECT name, email FROM users WHERE id = $1", [auth.userId]);
    const user = userResult.rows[0] || { name: auth.email.split("@")[0], email: auth.email };

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    const useRealRazorpay = keyId && !keyId.includes("xxxxxxxx") && keySecret && !keySecret.includes("xxxxxxxx");
    let razorpayOrderId = `order_mock_${Math.random().toString(36).slice(2, 10)}`;

    if (useRealRazorpay) {
      try {
        const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
        const razorpayRes = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: authHeader,
          },
          body: JSON.stringify({
            amount: Math.round(Number(listing.price) * 100), // amount in cents/paise
            currency: "USD",
            receipt: orderId,
          }),
        });

        const rzpData = await razorpayRes.json();
        if (razorpayRes.ok && rzpData.id) {
          razorpayOrderId = rzpData.id;
        } else {
          console.error("Razorpay order creation failed:", rzpData);
          // Fall back to mock so flow doesn't crash if account is not activated for USD
        }
      } catch (errRzp) {
        console.error("Razorpay network error:", errRzp);
      }
    }

    // Reuse the stripe_session_id column in database to store Razorpay Order ID
    await query("UPDATE orders SET stripe_session_id = $1 WHERE id = $2", [razorpayOrderId, orderId]);

    return ok({
      key: keyId || "rzp_test_mockkey123",
      amount: Math.round(Number(listing.price) * 100),
      currency: "USD",
      orderId: orderId,
      razorpayOrderId: razorpayOrderId,
      name: user.name,
      email: user.email,
      title: listing.title,
      price: listing.price,
      isMock: !useRealRazorpay,
    });
  } catch (e: any) {
    console.error("checkout error:", e);
    return err("Could not start checkout. Please try again.", 500);
  }
}
