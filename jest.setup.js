// Optional: configure or set up a testing framework before each test.
// If you delete this file, remove `setupFilesAfterEnv` from `jest.config.js`
process.env.JWT_SECRET = "test-jwt-secret-key-that-is-long-enough-32-chars";
process.env.DATABASE_URL = "postgresql://localhost:5432/ai_marketplace_test";
process.env.OPENAI_API_KEY = "test-openai-key";
