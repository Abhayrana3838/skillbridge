import { query } from "@/lib/db";

const WINDOW_MINUTES = 60;

/**
 * Postgres-backed per-user rate limiter for AI endpoints.
 * Throws an object { status: 429, message } when the limit is exceeded
 * so callers can return it directly as an HTTP response.
 *
 * @param userId   - The authenticated user's ID
 * @param maxRequests - Max allowed requests per window (default 15)
 */
export async function checkRateLimit(
  userId: string,
  maxRequests = 15
): Promise<void> {
  const windowStart = new Date();
  windowStart.setMinutes(
    windowStart.getMinutes() - (windowStart.getMinutes() % WINDOW_MINUTES),
    0,
    0
  );

  // Upsert: create or increment the counter for this user+window
  const result = await query(
    `INSERT INTO ai_rate_limits (user_id, window_start, request_count)
     VALUES ($1, $2, 1)
     ON CONFLICT (user_id, window_start)
     DO UPDATE SET request_count = ai_rate_limits.request_count + 1
     RETURNING request_count`,
    [userId, windowStart.toISOString()]
  );

  const count = result.rows[0]?.request_count ?? 1;
  if (count > maxRequests) {
    throw { status: 429, message: `AI rate limit exceeded. You can make ${maxRequests} AI requests per hour. Please try again later.` };
  }
}
