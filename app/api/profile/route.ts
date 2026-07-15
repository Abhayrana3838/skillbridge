import { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ok, err, sanitizeText } from "@/lib/utils";
import { embed } from "@/lib/embeddings";

/**
 * GET /api/profile
 * Returns authenticated user details and private statistics
 */
export async function GET(req: NextRequest) {
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);

  try {
    const userResult = await query(
      `SELECT id, name, email, role, title, bio, skills, hourly_rate, avatar_url, suspended, trust_score, created_at 
       FROM users WHERE id = $1`,
      [auth.userId]
    );
    const user = userResult.rows[0];
    if (!user) return err("User not found", 404);

    // Private statistics
    const listingsCountResult = await query(
      `SELECT COUNT(*) FROM listings WHERE seller_id = $1`,
      [auth.userId]
    );

    const ordersCountResult = await query(
      `SELECT COUNT(*) FROM orders WHERE buyer_id = $1 OR seller_id = $1`,
      [auth.userId]
    );

    const reviewsCountResult = await query(
      `SELECT COUNT(*) FROM reviews WHERE reviewer_id = $1 OR seller_id = $1`,
      [auth.userId]
    );

    return ok({
      user,
      stats: {
        listings: Number(listingsCountResult.rows[0].count),
        orders: Number(ordersCountResult.rows[0].count),
        reviews: Number(reviewsCountResult.rows[0].count),
      },
    });
  } catch (e: any) {
    console.error("profile stats error:", e);
    return err("Failed to load profile stats", 500);
  }
}

/**
 * PATCH /api/profile
 * Updates authenticated user details, recalculates embedding if needed
 */
export async function PATCH(req: NextRequest) {
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);

  try {
    const body = await req.json();
    const { name, role, title, bio, skills, hourly_rate } = body;

    // Fetch existing user to merge fields
    const userResult = await query(
      `SELECT name, role, title, bio, skills, hourly_rate FROM users WHERE id = $1`,
      [auth.userId]
    );
    const existing = userResult.rows[0];
    if (!existing) return err("User not found", 404);

    // Sanitize inputs
    const updatedName = name !== undefined ? sanitizeText(name, 100) : existing.name;
    const updatedRole = role !== undefined ? role : existing.role;
    const updatedTitle = title !== undefined ? sanitizeText(title, 100) : existing.title;
    const updatedBio = bio !== undefined ? sanitizeText(bio, 1000) : existing.bio;
    const updatedSkills = skills !== undefined ? skills : (existing.skills || []);
    const updatedHourlyRate = hourly_rate !== undefined ? Number(hourly_rate) : Number(existing.hourly_rate || 0);

    // Basic validation
    if (updatedRole && !["buyer", "seller", "both", "admin"].includes(updatedRole)) {
      return err("Invalid role type", 422);
    }
    if (isNaN(updatedHourlyRate) || updatedHourlyRate < 0) {
      return err("Hourly rate must be a non-negative number", 422);
    }

    const fieldsToUpdate: string[] = ["name", "role", "title", "bio", "skills", "hourly_rate"];
    const values: any[] = [updatedName, updatedRole, updatedTitle, updatedBio, updatedSkills, updatedHourlyRate];
    const updateClauses: string[] = fieldsToUpdate.map((field, idx) => `${field} = $${idx + 1}`);

    // Determine if we need to regenerate profile embeddings
    const profileChanged = 
      name !== undefined || 
      title !== undefined || 
      bio !== undefined || 
      skills !== undefined;

    if (profileChanged) {
      const profileText = `${updatedName} ${updatedTitle || ""} ${updatedBio || ""} ${updatedSkills.join(" ")}`;
      const newEmbedding = await embed(profileText);
      if (newEmbedding) {
        values.push(newEmbedding);
        updateClauses.push(`embedding = $${values.length}::real[]`);
      }
    }

    values.push(auth.userId);
    const updateResult = await query(
      `UPDATE users 
       SET ${updateClauses.join(", ")}, trust_score_updated_at = now() 
       WHERE id = $${values.length} 
       RETURNING id, name, email, role, title, bio, skills, hourly_rate, avatar_url, trust_score, created_at`,
      values
    );

    const updatedUser = updateResult.rows[0];

    return ok({ user: updatedUser });
  } catch (e: any) {
    console.error("profile update error:", e);
    return err("Failed to update profile", 500);
  }
}
