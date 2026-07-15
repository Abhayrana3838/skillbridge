import { NextRequest } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err } from "@/lib/utils";

const updateSchema = z.object({
  suspended: z.boolean().optional(),
  role: z.enum(["buyer", "seller", "both", "admin"]).optional(),
});

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/admin/users/[id] — suspend/unsuspend or change role
 */
export async function PATCH(
  req: NextRequest,
  { params }: RouteParams
) {
  const { id } = await params;
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);
  if (auth.role !== "admin") return err("Forbidden: admin only", 403);

  // Prevent admins from modifying their own account via this endpoint
  if (id === auth.userId) return err("Cannot modify your own account here", 422);

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return err("Invalid input", 422);

  const updates: string[] = [];
  const values: any[] = [];

  if (parsed.data.suspended !== undefined) {
    values.push(parsed.data.suspended);
    updates.push(`suspended = $${values.length}`);
  }
  if (parsed.data.role !== undefined) {
    values.push(parsed.data.role);
    updates.push(`role = $${values.length}`);
  }

  if (updates.length === 0) return err("No updates provided", 422);

  values.push(id);
  const result = await query(
    `UPDATE users SET ${updates.join(", ")} WHERE id = $${values.length}
     RETURNING id, name, email, role, suspended`,
    values
  );

  if (!result.rows[0]) return err("User not found", 404);
  return ok({ user: result.rows[0] });
}

/**
 * DELETE /api/admin/users/[id] — hard delete (use with caution)
 */
export async function DELETE(
  req: NextRequest,
  { params }: RouteParams
) {
  const { id } = await params;
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);
  if (auth.role !== "admin") return err("Forbidden: admin only", 403);
  if (id === auth.userId) return err("Cannot delete your own account", 422);

  await query(`DELETE FROM users WHERE id = $1`, [id]);
  return ok({ deleted: true });
}
