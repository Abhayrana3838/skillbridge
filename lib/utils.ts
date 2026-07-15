import { NextResponse } from "next/server";

export function ok(data: any, status = 200) {
  return NextResponse.json(data, { status });
}

export function err(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

// Very small sanitizer for free-text fields going into descriptions/titles.
// Strips script tags and trims length to prevent stored-XSS and abuse.
export function sanitizeText(input: string, maxLen = 2000) {
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]*>/g, "")
    .trim()
    .slice(0, maxLen);
}
