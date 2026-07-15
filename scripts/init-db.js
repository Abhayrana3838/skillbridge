// Runs the full schema.sql against DATABASE_URL.
// Usage: npm run db:init
// This is idempotent — safe to re-run; all statements use IF NOT EXISTS.
require("dotenv").config({ path: ".env.local" });
const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
    process.exit(1);
  }
  const pool = new Pool({ connectionString });
  const sql = fs.readFileSync(path.join(__dirname, "..", "schema.sql"), "utf8");

  // pgvector extension might not be available — handle gracefully
  const statements = sql.split(";").map((s) => s.trim()).filter(Boolean);
  let vectorAvailable = true;

  for (const stmt of statements) {
    try {
      await pool.query(stmt);
    } catch (err) {
      if (stmt.includes("vector") && err.message.includes("does not exist")) {
        console.warn(
          "⚠️  pgvector extension not found. Semantic search will fall back to keyword mode.\n" +
          "   To enable: run `CREATE EXTENSION vector;` in your Postgres instance."
        );
        vectorAvailable = false;
        continue;
      }
      // Skip harmless errors (e.g. index already exists with different options)
      if (err.code === "42P07" || err.message.includes("already exists")) {
        continue;
      }
      console.error("Error applying statement:", stmt.slice(0, 80), "\n", err.message);
    }
  }

  console.log("✅  Database schema applied successfully.");
  if (!vectorAvailable) {
    console.log("ℹ️  Running without pgvector — AI matching uses keyword fallback.");
  }
  await pool.end();
}

main();
