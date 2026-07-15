import { GET, POST } from "@/app/api/listings/route";
import { query } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { embed } from "@/lib/embeddings";
import { NextRequest } from "next/server";

// Mock the modules
jest.mock("@/lib/db", () => ({
  query: jest.fn(),
}));

jest.mock("@/lib/auth", () => ({
  getAuthUser: jest.fn(),
}));

jest.mock("@/lib/embeddings", () => ({
  embed: jest.fn().mockResolvedValue([0.1, 0.2, 0.3]),
  toVectorLiteral: jest.fn().mockReturnValue("[0.1,0.2,0.3]"),
}));

describe("Listings API Endpoints", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("GET /api/listings", () => {
    test("should fetch active listings from database successfully", async () => {
      const mockListings = [
        { id: "1", title: "ML Engineering Consulting", price: 150, active: true },
        { id: "2", title: "React Frontend Developer", price: 80, active: true },
      ];

      (query as jest.Mock).mockResolvedValueOnce({ rows: mockListings });

      const request = new NextRequest("http://localhost:3000/api/listings");
      const response = await GET(request);
      const data = await response.json();

      expect(query).toHaveBeenCalledTimes(1);
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining("SELECT l.id, l.title"),
        expect.any(Array)
      );
      expect(response.status).toBe(200);
      expect(data.listings).toEqual(mockListings);
    });

    test("should filter active listings by category or search term", async () => {
      (query as jest.Mock).mockResolvedValueOnce({ rows: [] });

      const request = new NextRequest("http://localhost:3000/api/listings?category=Design&search=UI");
      const response = await GET(request);

      expect(query).toHaveBeenCalledTimes(1);
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining("l.category = $1 AND (l.title ILIKE $2 OR l.description ILIKE $2)"),
        ["Design", "%UI%"]
      );
      expect(response.status).toBe(200);
    });
  });

  describe("POST /api/listings", () => {
    test("should return 401 if user is unauthorized", async () => {
      (getAuthUser as jest.Mock).mockReturnValueOnce(null);

      const request = new NextRequest("http://localhost:3000/api/listings", {
        method: "POST",
        body: JSON.stringify({
          title: "Senior Full Stack Dev",
          description: "Experienced Next.js development service.",
          category: "Development",
          price: 120,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe("Unauthorized");
    });

    test("should return 403 if user role is buyer (not seller or both)", async () => {
      (getAuthUser as jest.Mock).mockReturnValueOnce({
        userId: "user-id-buyer",
        email: "buyer@example.com",
        role: "buyer",
      });

      const request = new NextRequest("http://localhost:3000/api/listings", {
        method: "POST",
        body: JSON.stringify({
          title: "Senior Full Stack Dev",
          description: "Experienced Next.js development service.",
          category: "Development",
          price: 120,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.error).toBe("Only sellers can create listings");
    });

    test("should create listing and initiate embedding generation for sellers", async () => {
      (getAuthUser as jest.Mock).mockReturnValueOnce({
        userId: "user-id-seller",
        email: "seller@example.com",
        role: "seller",
      });

      const mockCreatedListing = {
        id: "new-listing-uuid",
        seller_id: "user-id-seller",
        title: "AI Development Consulting",
        description: "Helping build LLM agents and semantic search apps.",
        category: "AI",
        price: 250,
      };

      (query as jest.Mock).mockResolvedValueOnce({ rows: [mockCreatedListing] });

      const request = new NextRequest("http://localhost:3000/api/listings", {
        method: "POST",
        body: JSON.stringify({
          title: "AI Development Consulting",
          description: "Helping build LLM agents and semantic search apps.",
          category: "AI",
          price: 250,
          tags: ["LLM", "Agent"],
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.listing).toEqual(mockCreatedListing);

      expect(query).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining("INSERT INTO listings"),
        ["user-id-seller", "AI Development Consulting", "Helping build LLM agents and semantic search apps.", "AI", ["LLM", "Agent"], 250]
      );
    });
  });
});
