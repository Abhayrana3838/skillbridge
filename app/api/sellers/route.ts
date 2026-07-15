import { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { ok, err } from "@/lib/utils";

/**
 * GET /api/sellers
 * Returns a list of active freelancers for search/featured candidate sections
 */
export async function GET(req: NextRequest) {
  try {
    const result = await query(
      `SELECT id, name, email, role, title, bio, skills, hourly_rate, trust_score, response_time_hours, created_at
       FROM users
       WHERE (role = 'seller' OR role = 'both') AND suspended = false
       ORDER BY trust_score DESC NULLS LAST, created_at DESC
       LIMIT 20`
    );

    return ok({ sellers: result.rows });
  } catch (e: any) {
    console.error("fetch sellers error:", e);
    return err("Failed to retrieve freelancers list", 500);
  }
}
