import { hashPassword, comparePassword, signToken, verifyToken, TokenPayload } from "@/lib/auth";

describe("Authentication Library Functions", () => {
  const password = "mySecurePassword123";
  let hashedPassword = "";

  test("should hash password correctly", async () => {
    hashedPassword = await hashPassword(password);
    expect(hashedPassword).toBeDefined();
    expect(hashedPassword).not.toBe(password);
    expect(hashedPassword.length).toBeGreaterThan(10);
  });

  test("should successfully verify the correct password", async () => {
    const isMatch = await comparePassword(password, hashedPassword);
    expect(isMatch).toBe(true);
  });

  test("should reject an incorrect password", async () => {
    const isMatch = await comparePassword("wrongPassword", hashedPassword);
    expect(isMatch).toBe(false);
  });

  test("should sign and verify JWT tokens successfully", () => {
    const payload: TokenPayload = {
      userId: "test-user-uuid",
      email: "test@example.com",
      role: "seller",
    };

    const token = signToken(payload);
    expect(token).toBeDefined();
    expect(typeof token).toBe("string");

    const verified = verifyToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.userId).toBe(payload.userId);
    expect(verified?.email).toBe(payload.email);
    expect(verified?.role).toBe(payload.role);
  });

  test("should return null for expired or invalid tokens", () => {
    const invalidToken = "invalid.token.here";
    const verified = verifyToken(invalidToken);
    expect(verified).toBeNull();
  });
});
