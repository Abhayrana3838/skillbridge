# Skillbridge — AI-Powered Freelance Service Marketplace

A production-ready, full-stack freelance marketplace platform that leverages advanced AI technologies to revolutionize how buyers and sellers connect. The platform features semantic search, AI-powered matching, trust scoring, and comprehensive project management tools.

## 🌟 Overview

Skillbridge transforms the traditional freelance marketplace experience by integrating cutting-edge AI technologies with robust full-stack architecture. The platform enables intelligent matching between buyers and sellers, provides AI-driven insights, and offers a complete suite of tools for managing freelance projects from inception to completion.

### Key Differentiators

- **Semantic AI Matching**: Advanced vector search technology for intelligent buyer-seller matching
- **AI-Powered Insights**: Real-time analytics, trust scoring, and business intelligence
- **Complete Project Lifecycle**: From initial matching through payment and review
- **Enterprise-Grade Security**: JWT authentication, role-based access, and secure payments

---

## 🚀 Core Features

### Semantic AI Matching System
- **Vector Database Integration**: Uses PostgreSQL `pgvector` extension for efficient semantic search
- **Intelligent Matching**: Buyers describe needs in natural language, system matches to relevant listings using cosine similarity
- **Scalable Architecture**: Embeddings stored in database, eliminating costly API calls on every search
- **Fallback System**: Gracefully degrades to keyword search with AI ranking when vector search unavailable
- **Real-time Explanations**: AI generates personalized explanations for top matches

### AI-Powered Trust Scoring
- **Dynamic Score Calculation**: Composite trust score (0-100) based on multiple factors
  - Review sentiment analysis (40%)
  - Order completion rates (40%)
  - Profile completeness and activity (20%)
- **Smart Caching**: Scores cached and updated intelligently to minimize API costs
- **Visual Indicators**: Premium trust badges displayed on profiles and listings
- **Sentiment Analysis**: OpenAI analyzes review text for nuanced understanding

### Advanced Analytics & Insights
- **Seller Dashboard**: Comprehensive analytics including views, orders, conversion rates
- **AI Business Intelligence**: OpenAI generates personalized growth suggestions
- **Performance Tracking**: Real-time metrics on listing performance and user engagement
- **Trend Analysis**: Historical data visualization for business decisions

### Secure Payment Processing
- **Stripe Integration**: Full Stripe Checkout implementation with webhook verification
- **Escrow System**: Secure payment holding until project completion
- **Multi-currency Support**: Handles various payment methods and currencies
- **Webhook Security**: Signature verification for all payment events

### Role-Based Access Control
- **Granular Permissions**: Four-tier role system (buyer, seller, both, admin)
- **Admin Dashboard**: Complete platform management interface
  - User management and suspension
  - Platform statistics and GMV tracking
  - Order oversight and dispute resolution
- **Secure Routes**: Middleware-enforced access control on all sensitive endpoints

### Real-time Communication
- **Order Messaging**: Threaded chat system for each order
- **Status Updates**: Real-time order timeline and notifications
- **File Sharing**: Secure file exchange between parties
- **Activity Tracking**: Comprehensive audit trail of all communications

### AI Website Builder
- **Instant Generation**: Generate complete websites from text descriptions
- **Live Preview**: Real-time preview with visual editing capabilities
- **Full-Stack Projects**: Generate complex applications with frontend and mock backend
- **Multiple Frameworks**: Support for various tech stacks and frameworks
- **Export Options**: Download generated code for deployment

### Rate Limiting & Security
- **API Protection**: Database-backed rate limiting on AI endpoints
- **Cost Control**: Prevents API abuse and manages resource usage
- **DDoS Protection**: Standard rate limiting across all endpoints
- **Input Validation**: Comprehensive sanitization using Zod schemas

---

## 🛠 Technology Stack

### Frontend
- **Framework**: Next.js 16 with App Router and TypeScript
- **UI Library**: React 18 with Hooks and Context API
- **Styling**: Tailwind CSS with custom design system
- **Animations**: Framer Motion for smooth transitions
- **Code Editor**: Monaco Editor for AI Website Builder
- **3D Graphics**: Three.js for enhanced visual effects

### Backend
- **Runtime**: Node.js with Next.js API routes
- **Authentication**: JWT-based stateless authentication
- **Password Security**: bcryptjs for secure password hashing
- **Validation**: Zod schemas for input validation and sanitization
- **Rate Limiting**: Custom database-backed rate limiting

### Database
- **Primary Database**: PostgreSQL with direct SQL queries
- **Vector Search**: pgvector extension for semantic similarity
- **Connection Management**: pg library with connection pooling
- **Schema Management**: SQL migration scripts

### AI Integration
- **OpenAI**: GPT-4o-mini for text generation and analysis
- **Embeddings**: text-embedding-3-small for vector search
- **Gemini API**: Alternative AI provider for website generation
- **Semantic Analysis**: Advanced NLP for trust scoring and review summarization

### Payment Processing
- **Payment Gateway**: Stripe Checkout integration
- **Webhook Security**: Signature verification for payment events
- **Multi-currency**: Support for various payment methods

### Testing & Quality
- **Unit Testing**: Jest with ts-jest for TypeScript
- **Integration Testing**: API endpoint testing
- **Environment**: jest-environment-node for backend testing

---

## 📁 Project Architecture

### Directory Structure
```
skillbridge/
├── app/                      # Next.js App Router
│   ├── api/                 # API Routes
│   │   ├── auth/           # Authentication endpoints
│   │   ├── listings/       # Service listing management
│   │   ├── orders/         # Order processing and messaging
│   │   ├── ai/             # AI-powered features
│   │   ├── admin/          # Admin dashboard APIs
│   │   └── webhooks/       # Stripe webhook handling
│   ├── dashboard/          # User dashboards
│   ├── admin/              # Admin interface
│   └── (auth)/             # Authentication pages
├── components/             # Reusable React components
├── lib/                    # Utility libraries
│   ├── auth.ts            # Authentication logic
│   ├── db.ts              # Database connection
│   ├── embeddings.ts      # Vector search utilities
│   └── rateLimit.ts       # Rate limiting implementation
├── __tests__/              # Test suites
├── scripts/                # Database initialization scripts
└── schema.sql             # Database schema definition
```

### Key Architectural Decisions

**Database-First Approach**
- Direct SQL queries for maximum control and performance
- No ORM overhead, using pg library for connection management
- Vector search integrated at database level for efficiency

**Stateless Authentication**
- JWT tokens for scalable authentication
- No session storage required
- Easy horizontal scaling

**AI Integration Strategy**
- Embeddings cached in database for cost efficiency
- Rate limiting on AI endpoints to control costs
- Fallback mechanisms for AI service failures

**Security-First Design**
- Input validation on all endpoints
- SQL injection prevention through parameterized queries
- Role-based access control throughout
- Webhook signature verification

---

## ⚙️ Installation & Setup

### Prerequisites
- Node.js 18+ 
- PostgreSQL 14+ (with pgvector extension recommended)
- OpenAI API key
- Stripe account (for payment processing)

### Local Development Setup

1. **Clone and Install Dependencies**
   ```bash
   git clone https://github.com/Abhayrana3838/skillbridge.git
   cd skillbridge
   npm install
   ```

2. **Database Configuration**
   ```bash
   # Copy environment template
   cp .env.example .env.local
   
   # Configure DATABASE_URL in .env.local
   # Example: postgresql://user:password@localhost:5432/skillbridge
   ```

3. **Initialize Database**
   ```bash
   npm run db:init
   ```
   *This creates all tables and sets up the pgvector extension if available.*

4. **Environment Variables**
   Configure these in your `.env.local` file:
   ```env
   DATABASE_URL=your_postgresql_connection_string
   JWT_SECRET=your_long_random_secret_key
   OPENAI_API_KEY=your_openai_api_key
   GEMINI_API_KEY=your_gemini_api_key
   STRIPE_SECRET_KEY=your_stripe_secret_key
   STRIPE_WEBHOOK_SECRET=your_webhook_secret
   NEXT_PUBLIC_BASE_URL=http://localhost:3000
   ```

5. **Start Development Server**
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000`

### Stripe Webhook Setup (Optional)
For local payment testing:
```bash
# Install Stripe CLI
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```
Copy the webhook secret to your `.env.local` file.

### Production Deployment

**Vercel Deployment:**
1. Push code to GitHub
2. Import project in Vercel dashboard
3. Configure environment variables in Vercel settings
4. Deploy automatically on push to main branch

**Database Setup for Production:**
- Use Neon, Supabase, or Vercel Postgres
- Copy connection string to Vercel environment variables
- Run schema.sql in your production database

**Environment Variables for Production:**
```env
DATABASE_URL=production_postgres_connection_string
JWT_SECRET=strong_production_secret
OPENAI_API_KEY=production_openai_key
GEMINI_API_KEY=production_gemini_key
STRIPE_SECRET_KEY=production_stripe_key
STRIPE_WEBHOOK_SECRET=production_webhook_secret
NEXT_PUBLIC_BASE_URL=https://your-domain.vercel.app
```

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
