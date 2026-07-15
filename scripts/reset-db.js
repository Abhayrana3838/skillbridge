require("dotenv").config({ path: ".env.local" });
const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");
const OpenAI = require("openai").default;

// Standard password for all seeded users
const SEED_PASSWORD = "password123";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("DATABASE_URL is not set.");
    process.exit(1);
  }

  const pool = new Pool({ connectionString });
  console.log("🔄 Resetting database...");

  // 1. Drop existing tables in correct dependency order
  const tablesToDrop = [
    "listing_views",
    "order_messages",
    "order_timeline",
    "reviews",
    "orders",
    "listings",
    "ai_rate_limits",
    "users"
  ];
  
  for (const table of tablesToDrop) {
    try {
      await pool.query(`DROP TABLE IF EXISTS ${table} CASCADE`);
      console.log(`  Dropped table: ${table}`);
    } catch (e) {
      console.warn(`  Warning dropping table ${table}:`, e.message);
    }
  }

  // 2. Read and apply schema.sql
  const sqlPath = path.join(__dirname, "..", "schema.sql");
  const sql = fs.readFileSync(sqlPath, "utf8");
  const statements = sql.split(";").map((s) => s.trim()).filter(Boolean);

  console.log("🏗️ Applying schema.sql...");
  for (const stmt of statements) {
    try {
      await pool.query(stmt);
    } catch (err) {
      // Gracefully handle missing vector extension
      if (stmt.includes("vector") && err.message.includes("does not exist")) {
        console.warn("  ⚠️ pgvector not available, continuing...");
        continue;
      }
      if (err.code === "42P07" || err.message.includes("already exists")) {
        continue;
      }
      console.error("  ❌ Error applying statement:", stmt.slice(0, 80), "\n ", err.message);
    }
  }
  console.log("✅ Database schema applied.");

  // 3. Initialize OpenAI for embedding generation
  let openai = null;
  if (process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.includes("xxxxxxxx")) {
    try {
      openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    } catch (e) {
      console.warn("  ⚠️ Could not initialize OpenAI:", e.message);
    }
  }

  async function getEmbedding(text) {
    if (!openai) {
      // Generate a mock 1536-dimension float array
      return Array.from({ length: 1536 }, () => (Math.random() - 0.5) * 0.1);
    }
    try {
      const res = await openai.embeddings.create({
        model: "text-embedding-3-small",
        input: text.slice(0, 8000),
      });
      return res.data[0].embedding;
    } catch (e) {
      console.warn(`  ⚠️ OpenAI embedding failed: ${e.message}. Using fallback vector.`);
      return Array.from({ length: 1536 }, () => (Math.random() - 0.5) * 0.1);
    }
  }

  // 4. Seed Users
  console.log("🌱 Seeding users...");
  const passwordHash = bcrypt.hashSync(SEED_PASSWORD, 10);
  
  const seedUsers = [
    {
      email: "alice@example.com",
      name: "Alice Vance",
      role: "seller",
      title: "Senior Frontend & Next.js Architect",
      bio: "Specialist in building highly interactive, pixel-perfect user interfaces. Expert in Next.js App Router, Tailwind CSS, Framer Motion, and complex global state. Focused on web performance optimization (Core Web Vitals).",
      skills: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Framer Motion", "Zustand"],
      hourly_rate: 75.00,
      trust_score: 98.00,
      response_time_hours: 1.5,
    },
    {
      email: "bob@example.com",
      name: "Bob Chen",
      role: "seller",
      title: "Python Backend & AI System Specialist",
      bio: "Backend developer focused on high-performance server architectures and artificial intelligence. Expert in FastAPI, Django, PostgreSQL, Redis, Celery, and custom LLM tool integrations. Experienced in database design.",
      skills: ["Python", "FastAPI", "Django", "PostgreSQL", "Redis", "Celery", "OpenAI", "LangChain"],
      hourly_rate: 85.00,
      trust_score: 95.00,
      response_time_hours: 2.0,
    },
    {
      email: "clara@example.com",
      name: "Clara Oswald",
      role: "both",
      title: "Full-Stack Node.js & React Developer",
      bio: "Generalist full-stack engineer who loves building clean MVPs. Highly efficient with React/Next.js frontends, Node.js/Express API servers, Postgres, and deploying to AWS/Docker environments.",
      skills: ["JavaScript", "Node.js", "React", "Express", "PostgreSQL", "Docker", "AWS"],
      hourly_rate: 60.00,
      trust_score: 90.00,
      response_time_hours: 3.5,
    },
    {
      email: "david@example.com",
      name: "David Miller",
      role: "seller",
      title: "Cross-Platform Mobile App Developer",
      bio: "Mobile app developer specializing in React Native and Flutter. Builds highly polished, offline-first mobile apps for iOS and Android. Passionate about custom animations and native bridge integrations.",
      skills: ["React Native", "Flutter", "TypeScript", "iOS", "Android", "Mobile UI", "SQLite"],
      hourly_rate: 65.00,
      trust_score: 92.00,
      response_time_hours: 2.5,
    },
    {
      email: "elena@example.com",
      name: "Elena Rostova",
      role: "buyer",
      title: "Technical Sourcing Lead",
      bio: "Recruiter and tech lead at a fast-growing tech startup. Searching for freelance talent to support core product developments.",
      skills: ["Recruitment", "Product Management"],
      hourly_rate: 0.00,
      trust_score: 100.00,
      response_time_hours: 1.0,
    },
    {
      email: "admin@example.com",
      name: "System Admin",
      role: "admin",
      title: "Administrator",
      bio: "Core platform system administrator and support agent.",
      skills: ["Database", "Admin", "Security"],
      hourly_rate: 0.00,
      trust_score: 100.00,
      response_time_hours: 1.0,
    }
  ];

  const userMap = {};

  for (const u of seedUsers) {
    const profileText = `${u.name} ${u.title} ${u.bio} ${u.skills.join(" ")}`;
    const embedding = await getEmbedding(profileText);
    
    const res = await pool.query(
      `INSERT INTO users (email, password_hash, name, role, title, bio, skills, hourly_rate, trust_score, response_time_hours, embedding)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::real[])
       RETURNING id, name`,
      [
        u.email,
        passwordHash,
        u.name,
        u.role,
        u.title,
        u.bio,
        u.skills,
        u.hourly_rate,
        u.trust_score,
        u.response_time_hours,
        embedding
      ]
    );
    const createdUser = res.rows[0];
    userMap[createdUser.name] = createdUser.id;
    console.log(`  Created user: ${createdUser.name} (${createdUser.id})`);
  }

  // 5. Seed Listings
  console.log("🌱 Seeding listings...");
  const seedListings = [
    {
      sellerName: "Alice Vance",
      title: "Premium Next.js Frontend Development",
      description: "I will design and build a pixel-perfect React application using Next.js App Router and Tailwind CSS. Fully responsive, accessible (WCAG), and optimized for speed and SEO out of the box.",
      category: "Frontend",
      tags: ["React", "Next.js", "Tailwind", "Responsive"],
      price: 450.00,
    },
    {
      sellerName: "Bob Chen",
      title: "FastAPI Backend API Design & LLM Integration",
      description: "Get a high-performance Python server backend using FastAPI. Includes PostgreSQL integration, background task queue setup via Celery, and custom API connections to OpenAI GPT and Anthropic Claude models.",
      category: "Backend",
      tags: ["Python", "FastAPI", "PostgreSQL", "AI"],
      price: 600.00,
    },
    {
      sellerName: "Clara Oswald",
      title: "Fullstack Web App Development with Node & React",
      description: "Need an MVP quickly? I will code your full product from scratch: a responsive React front-end dashboard, a secure REST API in Node.js/Express, and database schemas in Postgres.",
      category: "Fullstack",
      tags: ["React", "Node.js", "Express", "Fullstack"],
      price: 900.00,
    },
    {
      sellerName: "David Miller",
      title: "React Native Mobile App Development",
      description: "I will build a high-performance, cross-platform mobile application for iOS and Android using React Native. Features custom animations, state syncing, push notifications, and store deployment assistance.",
      category: "Mobile",
      tags: ["React Native", "Mobile", "iOS", "Android"],
      price: 750.00,
    }
  ];

  const listingMap = {};

  for (const l of seedListings) {
    const sellerId = userMap[l.sellerName];
    if (!sellerId) continue;
    
    const listingText = `${l.title} ${l.description} ${l.category} ${l.tags.join(" ")}`;
    const embedding = await getEmbedding(listingText);

    const res = await pool.query(
      `INSERT INTO listings (seller_id, title, description, category, tags, price, embedding)
       VALUES ($1, $2, $3, $4, $5, $6, $7::real[])
       RETURNING id, title`,
      [sellerId, l.title, l.description, l.category, l.tags, l.price, embedding]
    );
    const createdListing = res.rows[0];
    listingMap[createdListing.title] = createdListing.id;
    console.log(`  Created listing: ${createdListing.title} (${createdListing.id})`);
  }

  // 6. Seed Orders
  console.log("🌱 Seeding orders & reviews...");
  const buyerId = userMap["Elena Rostova"];
  
  // Order 1
  const listingId1 = listingMap["Premium Next.js Frontend Development"];
  const sellerId1 = userMap["Alice Vance"];
  if (buyerId && listingId1 && sellerId1) {
    const orderRes = await pool.query(
      `INSERT INTO orders (listing_id, buyer_id, seller_id, amount, status)
       VALUES ($1, $2, $3, $4, 'completed')
       RETURNING id`,
      [listingId1, buyerId, sellerId1, 450.00]
    );
    const orderId = orderRes.rows[0].id;
    
    await pool.query(
      `INSERT INTO reviews (order_id, reviewer_id, seller_id, rating, comment, sentiment_score)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [orderId, buyerId, sellerId1, 5, "Alice did an exceptional job! The dashboard is fast, responsive, and beautifully styled. Will hire again.", 0.95]
    );
    console.log(`  Seeded completed order and review for Alice.`);
  }

  // Order 2
  const listingId2 = listingMap["FastAPI Backend API Design & LLM Integration"];
  const sellerId2 = userMap["Bob Chen"];
  if (buyerId && listingId2 && sellerId2) {
    const orderRes = await pool.query(
      `INSERT INTO orders (listing_id, buyer_id, seller_id, amount, status)
       VALUES ($1, $2, $3, $4, 'completed')
       RETURNING id`,
      [listingId2, buyerId, sellerId2, 600.00]
    );
    const orderId = orderRes.rows[0].id;
    
    await pool.query(
      `INSERT INTO reviews (order_id, reviewer_id, seller_id, rating, comment, sentiment_score)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [orderId, buyerId, sellerId2, 5, "Bob's backend code is clean and runs very fast. His LLM agent integration works exactly as requested.", 0.92]
    );
    console.log(`  Seeded completed order and review for Bob.`);
  }

  await pool.end();
  console.log("✨ Database successfully reset and seeded!");
}

main();
