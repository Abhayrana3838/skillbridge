import { NextRequest } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { getOpenAI } from "@/lib/openai";
import { ok, err, sanitizeText } from "@/lib/utils";

const schema = z.object({
  roughIdea: z.string().min(5).max(1000),
});

// AI Seller Copilot: turns a rough, informal description into a polished
// listing (title, description, category, tags, suggested price) using
// structured output so the frontend can render it directly into the form.
export async function POST(req: NextRequest) {
  const auth = getAuthUser(req);
  if (!auth) return err("Unauthorized", 401);

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return err("Please describe your service in a bit more detail", 422);

    const roughIdea = sanitizeText(parsed.data.roughIdea, 1000);
    const openai = getOpenAI();

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You help freelancers turn a rough, informal service description into a polished marketplace listing. " +
            "Respond ONLY with a JSON object with keys: title (string, max 80 chars), " +
            "description (string, 2-4 sentences, professional but warm tone), " +
            "category (string, one of: Tutoring, Design, Writing, Development, Career Coaching, Fitness, Other), " +
            "tags (array of 3-6 short strings), " +
            "suggestedPrice (number, in USD, a reasonable market price for this kind of service).",
        },
        { role: "user", content: roughIdea },
      ],
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) return err("AI did not return a result. Please try again.", 502);

    const parsedResult = JSON.parse(raw);
    return ok({ suggestion: parsedResult });
  } catch (e: any) {
    console.error("generate-listing error:", e);
    return err("AI generation failed. Please try again in a moment.", 502);
  }
}
