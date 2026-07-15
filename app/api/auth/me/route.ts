import { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);

  const result = await query(
    "SELECT id, email, name, role, bio, created_at FROM users WHERE id = $1",
    [auth.userId]
  );
  const user = result.rows[0];
  if (!user) return err("User not found", 404);

  return ok({ user });
}
