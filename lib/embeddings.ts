import { getOpenAI } from "@/lib/openai";

/**
 * Generates a 1536-dimension embedding for the given text using
 * OpenAI text-embedding-3-small. Returns null if the key is not
 * configured so callers can degrade gracefully.
 */
export async function embed(text: string): Promise<number[] | null> {
  try {
    const openai = getOpenAI();
    const res = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: text.slice(0, 8000), // stay within token limit
    });
    return res.data[0].embedding;
  } catch (e) {
    console.error("embed error:", e);
    return null;
  }
}

/** Converts a float[] to the Postgres vector literal '[0.1,0.2,...]' */
export function toVectorLiteral(embedding: number[]): string {
  return `[${embedding.join(",")}]`;
}
