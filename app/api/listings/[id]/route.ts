import { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err } from "@/lib/utils";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const result = await query(
    `SELECT l.*, u.name as seller_name, u.bio as seller_bio, u.trust_score
     FROM listings l JOIN users u ON u.id = l.seller_id
     WHERE l.id = $1`,
    [id]
  );
  const listing = result.rows[0];
  if (!listing) return err("Listing not found", 404);

  // Track view: increment counter + log individual view (fire-and-forget)
  const auth = getAuthUser(req);
  Promise.all([
    query(`UPDATE listings SET view_count = view_count + 1 WHERE id = $1`, [id]),
    query(
      `INSERT INTO listing_views (listing_id, viewer_id) VALUES ($1, $2)`,
      [id, auth?.userId || null]
    ),
  ]).catch((e) => console.error("view tracking error:", e));

  return ok({ listing });
}

// Only the owning seller can update/delete — enforced by matching seller_id
// against the authenticated user, not just checking a role.
export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);

  const existing = await query("SELECT seller_id FROM listings WHERE id = $1", [id]);
  if (existing.rows.length === 0) return err("Listing not found", 404);
  if (existing.rows[0].seller_id !== auth.userId) return err("Forbidden", 403);

  const body = await req.json();
  const allowed = ["title", "description", "category", "tags", "price", "active"];
  const updates: string[] = [];
  const values: any[] = [];

  for (const field of allowed) {
    if (body[field] !== undefined) {
      values.push(body[field]);
      updates.push(`${field} = $${values.length}`);
    }
  }
  if (updates.length === 0) return err("No valid fields to update", 422);

  values.push(id);
  const result = await query(
    `UPDATE listings SET ${updates.join(", ")}, updated_at = now() WHERE id = $${values.length} RETURNING *`,
    values
  );

  return ok({ listing: result.rows[0] });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);

  const existing = await query("SELECT seller_id FROM listings WHERE id = $1", [id]);
  if (existing.rows.length === 0) return err("Listing not found", 404);
  if (existing.rows[0].seller_id !== auth.userId) return err("Forbidden", 403);

  await query("DELETE FROM listings WHERE id = $1", [id]);
  return ok({ success: true });
}
