# Skillbridge — AI-Powered Freelance Service Marketplace

A full-stack, secure freelance marketplace where:
- Buyers describe what they need in plain language, matched to active listings by **real semantic vector search (`pgvector`)**.
- Sellers use an **AI copilot** to write and optimize listings.
- Sellers get **AI-generated analytics insights** and **AI Trust Scores** computed from sentiment analysis of client reviews.
- In-app transactional messaging between buyers and sellers is backed by an **order timeline**.
- Admin users have full platform management access via a secure **Admin Dashboard**.
- Payments are fully integrated with Stripe Checkout & Signature-verified Webhooks.

Built for the House of Edtech Fullstack Developer assignment, expanded with sophisticated real-world features.

---

## 🚀 Key Premium Features

### 1. pgvector Semantic Search (Tier 1)
- **Architecture**: Instead of sending all listings to OpenAI on every search (costly and unscalable), we use the PostgreSQL `pgvector` extension.
- **Workflow**: 
  - On listing creation/update, the listing's title, description, and tags are embedded using OpenAI's `text-embedding-3-small` (1536 dimensions) and saved to the database.
  - On matching, the buyer's search query is embedded and matched via **cosine similarity** (`<=>` operator) directly in the database.
  - A fast GPT-4o-mini invocation writes custom 1-sentence explanations for the top 5 matches returned by the database.
- **Fallback**: Gracefully falls back to keyword-based database searches paired with GPT ranking if pgvector isn't installed.

### 2. AI Trust Score on Profiles (Tier 1)
- **Calculation**: Computes a dynamic composite score from 0 to 100 based on:
  - **Review Sentiment (40%)**: OpenAI analyzes client review comment sentiment.
  - **Completion Rate (40%)**: The ratio of completed orders to paid/started orders.
  - **Profile Bonus (20%)**: Higher weights for profiles with active client reviews.
- **Caching**: Trust scores are cached in the database and updated automatically on new reviews or every 24 hours to minimize API costs.
- **Visuals**: Displays as a premium badge (`🛡️ Trust Score: 95/100`) on listings and seller profiles.

### 3. Reviews & AI-Summarized Feedback (Tier 1)
- Buyers leave ratings and comments after order completion.
- AI analyzes all reviews for a seller and summarizes their key feedback trends, client praises, and constructive themes into a clean 2-3 sentence overview ("Clients consistently praise turnaround time; a few mention slow communication").

### 4. Rate Limiting on AI Endpoints (Tier 2)
- Added database-backed rate limiting for costly AI routes (`listings/new` copilot, `ai/match`, `ai/trust-score`, and `ai/summarize-reviews`).
- Restricts users to 15 AI requests per hour, preventing resource abuse and API cost spikes. Returns a standard `429 Too Many Requests`.

### 5. Admin Dashboard (Tier 2)
- Implements an `'admin'` role with granular, middleware-enforced authorization rules.
- Admin features include:
  - **Statistics**: Gross Merchandise Value (GMV), active/suspended user ratios, listings count, and recent signups.
  - **User Management**: Search, suspend/unsuspend accounts, and modify user roles.
  - **Order Ledger**: Paginated global view of all transactions with buyer and seller records.

### 6. Transactional Timeline & In-App Messaging (Tier 3)
- Orders have a visual timeline showing state progression (`pending` -> `paid` -> `in_progress` -> `completed` / `cancelled`).
- Buyers and sellers can converse in a real-time, threaded chat box dedicated to each order.

### 7. Seller Analytics Dashboard (Tier 3)
- Tracks views on every listing detailed view page.
- Displays css-rendered analytics bars showing Views, Orders, and Conversion Rates.
- Uses OpenAI to generate custom monthly business growth suggestions based on conversion data.

### 8. Automated Test Suite (Tier 2)
- Fully covered auth verification (bcrypt hashing, JWT verification logic) and listing endpoints (query matching, role restriction, input validation) with Jest and ts-jest.

---

## 🛠 Tech Stack

| Layer | Tech |
|---|---|
| **Framework** | Next.js 16 (App Router, TypeScript) |
| **UI** | React (Hooks, Context), Tailwind CSS, curating custom gradients and HSL color designs |
| **Database** | PostgreSQL (`pg`, with `pgvector` for semantic search, no ORM) |
| **Auth** | Stateless JWT (`jsonwebtoken`) + Password Hashing (`bcryptjs`) |
| **AI** | OpenAI SDK (`text-embedding-3-small`, `gpt-4o-mini`) |
| **Payments** | Stripe Checkout + Webhook Signature Verification |
| **Testing** | Jest + `ts-jest` + `jest-environment-node` |
| **Validation** | Zod (strict validation and sanitization) |

---

## 📁 Project Structure

```
__tests__/
  auth.test.ts               # JWT, password encryption tests
  listings.test.ts           # Listing endpoint and permissions tests
app/
  api/
    auth/{register,login,me}/route.ts
    listings/route.ts        # GET (browse), POST (create & embed async)
    listings/[id]/route.ts   # GET (track view), PATCH, DELETE (ownership)
    ai/
      generate-listing/route.ts
      match/route.ts         # pgvector cosine similarity matching
      trust-score/route.ts   # AI sentiment analysis & stats calculator
      summarize-reviews/route.ts
    profile/route.ts         # Private stats API
    sellers/[id]/route.ts    # Public seller profile stats API
    orders/[id]/status/route.ts
    orders/[id]/messages/route.ts
    admin/{stats,users,orders}/route.ts
  sellers/[id]/              # Public seller profiles
  admin/                     # Admin dashboard views
  dashboard/analytics/       # Seller performance and suggestions views
  orders/[id]/               # Order timeline, chat, review form
lib/
  embeddings.ts              # pgvector connection helper
  rateLimit.ts               # Postgres-based request rate limiter
```

---

## ⚙️ Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up PostgreSQL Database**
   - Copy `.env.example` to `.env.local` and configure your `DATABASE_URL`.
   - Initialize tables and apply schema migrations:
     ```bash
     npm run db:init
     ```
     *(Note: If pgvector is not installed on your Postgres, the database init will print a warning. The application will automatically fall back to keyword + GPT ranking mode).*

3. **Fill in Environment Variables** (`.env.local`)
   - `JWT_SECRET` (long random key)
   - `OPENAI_API_KEY` (platform.openai.com)
   - `STRIPE_SECRET_KEY` (Stripe dashboard test mode)
   - `STRIPE_WEBHOOK_SECRET` (obtained during Stripe listening setup)
   - `NEXT_PUBLIC_BASE_URL` (e.g. `http://localhost:3000` locally)

4. **Run Development Server**
   ```bash
   npm run dev
   ```

5. **Start Stripe Local Webhook Listener**
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```
   *Copy the webhook secret into `STRIPE_WEBHOOK_SECRET`.*

---

## 🧪 Running Tests

A suite of 10 unit and integration tests is included to verify authentication, password storage, JWT signatures, and listing route authorization checks:

```bash
# Run all tests
npm test

# Run tests with coverage
npx jest --coverage
```

---

## 🛡️ Verification Checklist

- [x] **pgvector**: Create listings -> run AI Match with natural language -> confirm results matched by cosine similarity.
- [x] **Trust Score**: Add ratings -> check seller profiles to see dynamic score calculation and sentiment analysis themes.
- [x] **Rate Limit**: Trigger matching or generation routes rapidly -> confirm API limits access with a 429 response.
- [x] **Admin**: Change a user's role to `'admin'` directly in the DB -> access `/admin` -> suspend accounts or view platform GMV.
- [x] **Analytics**: View listings -> view `/dashboard/analytics` to check bar charts and read AI business suggestions.
