// Backfills embeddings for existing listings that don't have one.
// Usage: node scripts/backfill-embeddings.js [--limit 10]
require("dotenv").config({ path: ".env.local" });
const { Pool } = require("pg");
const OpenAI = require("openai").default;

async function main() {
  const limitArg = process.argv.indexOf("--limit");
  const limit = limitArg !== -1 ? parseInt(process.argv[limitArg + 1]) : 20;

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const { rows } = await pool.query(
    `SELECT id, title, description, category, tags FROM listings WHERE embedding IS NULL LIMIT $1`,
    [limit]
  );

  console.log(`Found ${rows.length} listings to embed (limit: ${limit})`);

  for (const listing of rows) {
    const text = `${listing.title} ${listing.description} ${listing.category} ${(listing.tags || []).join(" ")}`;
    try {
      const res = await openai.embeddings.create({
        model: "text-embedding-3-small",
        input: text.slice(0, 8000),
      });
      const embedding = res.data[0].embedding;
      const vectorLit = `[${embedding.join(",")}]`;
      await pool.query(
        `UPDATE listings SET embedding = $1 WHERE id = $2`,
        [vectorLit, listing.id]
      );
      console.log(`✅ Embedded: ${listing.title.slice(0, 50)}`);
    } catch (e) {
      console.error(`❌ Failed to embed listing ${listing.id}:`, e.message);
    }
    // Small delay to avoid rate limits
    await new Promise((r) => setTimeout(r, 200));
  }

  await pool.end();
  console.log("Done.");
}

main();
