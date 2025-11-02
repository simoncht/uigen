/**
 * @vitest-environment node
 */
import { test, expect, vi, beforeEach, afterEach } from "vitest";
import { SignJWT } from "jose";

// Mock server-only module
vi.mock("server-only", () => ({}));

// Mock Next.js headers
const mockCookies = {
  set: vi.fn(),
  get: vi.fn(),
  delete: vi.fn(),
};

vi.mock("next/headers", () => ({
  cookies: vi.fn(() => Promise.resolve(mockCookies)),
}));

// Import auth functions after mocking
const { createSession, getSession, deleteSession, verifySession } = await import(
  "@/lib/auth"
);

// Helper to create a valid JWT for testing
const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "development-secret-key"
);

async function createTestToken(
  userId: string,
  email: string,
  expiresAt: Date
) {
  return await new SignJWT({
    userId,
    email,
    expiresAt: expiresAt.toISOString(),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .setIssuedAt()
    .sign(JWT_SECRET);
}

beforeEach(() => {
  // Reset all mocks before each test
  vi.clearAllMocks();
});

afterEach(() => {
  // Clear all mocks after each test
  vi.resetAllMocks();
});

test("createSession sets a cookie with valid JWT token", async () => {
  const userId = "user-123";
  const email = "test@example.com";

  await createSession(userId, email);

  // Verify that cookies.set was called
  expect(mockCookies.set).toHaveBeenCalledTimes(1);

  // Get the call arguments
  const [cookieName, token, options] = mockCookies.set.mock.calls[0];

  // Verify cookie name
  expect(cookieName).toBe("auth-token");

  // Verify token is a string
  expect(typeof token).toBe("string");
  expect(token.length).toBeGreaterThan(0);

  // Verify cookie options
  expect(options).toMatchObject({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
  expect(options.expires).toBeInstanceOf(Date);

  // Verify expiration is approximately 7 days from now
  const expiresAt = options.expires as Date;
  const sevenDaysFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const timeDiff = Math.abs(expiresAt.getTime() - sevenDaysFromNow.getTime());
  expect(timeDiff).toBeLessThan(1000); // Allow 1 second tolerance
});

test("getSession returns null when no cookie exists", async () => {
  mockCookies.get.mockReturnValue(undefined);

  const session = await getSession();

  expect(session).toBeNull();
  expect(mockCookies.get).toHaveBeenCalledWith("auth-token");
});

test("getSession returns session data from valid token", async () => {
  const userId = "user-123";
  const email = "test@example.com";
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const token = await createTestToken(userId, email, expiresAt);

  mockCookies.get.mockReturnValue({ value: token });

  const session = await getSession();

  expect(session).toBeDefined();
  expect(session?.userId).toBe(userId);
  expect(session?.email).toBe(email);
  expect(mockCookies.get).toHaveBeenCalledWith("auth-token");
});

test("getSession returns null for invalid token", async () => {
  mockCookies.get.mockReturnValue({ value: "invalid-token" });

  const session = await getSession();

  expect(session).toBeNull();
});

test("getSession returns null for expired token", async () => {
  const userId = "user-123";
  const email = "test@example.com";
  const expiresAt = new Date(Date.now() - 1000); // Expired 1 second ago

  // Create an expired token
  const expiredToken = await new SignJWT({
    userId,
    email,
    expiresAt: expiresAt.toISOString(),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(-1) // Set to expire immediately
    .setIssuedAt()
    .sign(JWT_SECRET);

  mockCookies.get.mockReturnValue({ value: expiredToken });

  const session = await getSession();

  expect(session).toBeNull();
});

test("deleteSession removes the auth cookie", async () => {
  await deleteSession();

  expect(mockCookies.delete).toHaveBeenCalledTimes(1);
  expect(mockCookies.delete).toHaveBeenCalledWith("auth-token");
});

test("verifySession returns null when no cookie exists in request", async () => {
  const mockRequest = {
    cookies: {
      get: vi.fn().mockReturnValue(undefined),
    },
  } as any;

  const session = await verifySession(mockRequest);

  expect(session).toBeNull();
  expect(mockRequest.cookies.get).toHaveBeenCalledWith("auth-token");
});

test("verifySession returns session data from valid token in request", async () => {
  const userId = "user-456";
  const email = "admin@example.com";
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const token = await createTestToken(userId, email, expiresAt);

  const mockRequest = {
    cookies: {
      get: vi.fn().mockReturnValue({ value: token }),
    },
  } as any;

  const session = await verifySession(mockRequest);

  expect(session).toBeDefined();
  expect(session?.userId).toBe(userId);
  expect(session?.email).toBe(email);
  expect(mockRequest.cookies.get).toHaveBeenCalledWith("auth-token");
});

test("verifySession returns null for invalid token in request", async () => {
  const mockRequest = {
    cookies: {
      get: vi.fn().mockReturnValue({ value: "invalid-token" }),
    },
  } as any;

  const session = await verifySession(mockRequest);

  expect(session).toBeNull();
});

test("verifySession returns null for expired token in request", async () => {
  const userId = "user-789";
  const email = "expired@example.com";
  const expiresAt = new Date(Date.now() - 1000);

  const expiredToken = await new SignJWT({
    userId,
    email,
    expiresAt: expiresAt.toISOString(),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(-1)
    .setIssuedAt()
    .sign(JWT_SECRET);

  const mockRequest = {
    cookies: {
      get: vi.fn().mockReturnValue({ value: expiredToken }),
    },
  } as any;

  const session = await verifySession(mockRequest);

  expect(session).toBeNull();
});

test("createSession handles special characters in email", async () => {
  const userId = "user-special";
  const email = "test+tag@example.com";

  await createSession(userId, email);

  expect(mockCookies.set).toHaveBeenCalledTimes(1);
  const [, token] = mockCookies.set.mock.calls[0];

  // Verify the token can be decoded and contains the correct email
  mockCookies.get.mockReturnValue({ value: token });
  const session = await getSession();

  expect(session?.email).toBe(email);
});

test("getSession and verifySession handle tokens with same structure", async () => {
  const userId = "user-consistency";
  const email = "consistent@example.com";
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const token = await createTestToken(userId, email, expiresAt);

  // Test getSession
  mockCookies.get.mockReturnValue({ value: token });
  const session1 = await getSession();

  // Test verifySession
  const mockRequest = {
    cookies: {
      get: vi.fn().mockReturnValue({ value: token }),
    },
  } as any;
  const session2 = await verifySession(mockRequest);

  // Both should return the same session data
  expect(session1?.userId).toBe(session2?.userId);
  expect(session1?.email).toBe(session2?.email);
});

test("createSession token contains required JWT claims", async () => {
  const userId = "user-claims";
  const email = "claims@example.com";

  await createSession(userId, email);

  const [, token] = mockCookies.set.mock.calls[0];

  // Decode the token to verify claims
  mockCookies.get.mockReturnValue({ value: token });
  const session = await getSession();

  expect(session).toBeDefined();
  expect(session?.userId).toBe(userId);
  expect(session?.email).toBe(email);
  expect(session?.expiresAt).toBeDefined();
});
