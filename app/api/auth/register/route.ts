import { NextRequest } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { hashPassword, signToken } from "@/lib/auth";
import { ok, err, sanitizeText } from "@/lib/utils";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().min(2).max(80),
  role: z.enum(["buyer", "seller", "both"]).default("buyer"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return err(parsed.error.errors[0]?.message || "Invalid input", 422);
    }
    const { email, password, role } = parsed.data;
    const name = sanitizeText(parsed.data.name, 80);

    const existing = await query("SELECT id FROM users WHERE email = $1", [email.toLowerCase()]);
    if (existing.rows.length > 0) {
      return err("An account with this email already exists", 409);
    }

    const passwordHash = await hashPassword(password);
    const result = await query(
      `INSERT INTO users (email, password_hash, name, role)
       VALUES ($1, $2, $3, $4) RETURNING id, email, name, role, created_at`,
      [email.toLowerCase(), passwordHash, name, role]
    );
    const user = result.rows[0];
    const token = signToken({ userId: user.id, email: user.email, role: user.role });

    return ok({ token, user }, 201);
  } catch (e: any) {
    console.error("register error:", e);
    return err("Something went wrong. Please try again.", 500);
  }
}
