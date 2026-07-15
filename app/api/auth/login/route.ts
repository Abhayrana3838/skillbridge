import { NextRequest } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { comparePassword, signToken } from "@/lib/auth";
import { ok, err } from "@/lib/utils";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return err("Invalid email or password", 422);

    const { email, password } = parsed.data;
    const result = await query(
      "SELECT id, email, password_hash, name, role FROM users WHERE email = $1",
      [email.toLowerCase()]
    );
    const user = result.rows[0];
    // Same error message whether the email doesn't exist or the password is
    // wrong — avoids leaking which emails are registered.
    if (!user) return err("Invalid email or password", 401);

    const valid = await comparePassword(password, user.password_hash);
    if (!valid) return err("Invalid email or password", 401);

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    delete user.password_hash;

    return ok({ token, user });
  } catch (e: any) {
    console.error("login error:", e);
    return err("Something went wrong. Please try again.", 500);
  }
}
