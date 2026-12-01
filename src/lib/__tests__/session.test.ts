import { describe, it, expect, vi, beforeEach } from "vitest";

const mockCreateSessionCookie = vi.fn();
const mockVerifySessionCookie = vi.fn();

vi.mock("../../../firebase/firebaseAdmin", () => ({
    adminAuth: {
        createSessionCookie: (...args: any[]) => mockCreateSessionCookie(...args),
        verifySessionCookie: (...args: any[]) => mockVerifySessionCookie(...args),
    },
}));

const mockGet = vi.fn();
const mockSet = vi.fn();
const mockDelete = vi.fn();

vi.mock("next/headers", () => ({
    cookies: vi.fn().mockResolvedValue({
        get: (...args: any[]) => mockGet(...args),
        set: (...args: any[]) => mockSet(...args),
        delete: (...args: any[]) => mockDelete(...args),
    }),
}));

import { createSession, getServerAuth, destroySession } from "../session";

describe("session", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe("createSession", () => {
        it("creates a session cookie from an ID token", async () => {
            mockCreateSessionCookie.mockResolvedValue("session-cookie-value");

            await createSession("id-token-123");

            expect(mockCreateSessionCookie).toHaveBeenCalledWith("id-token-123", {
                expiresIn: 14 * 24 * 60 * 60 * 1000,
            });
            expect(mockSet).toHaveBeenCalledWith(
                "__session",
                "session-cookie-value",
                expect.objectContaining({
                    httpOnly: true,
                    sameSite: "lax",
                    path: "/",
                    maxAge: 14 * 24 * 60 * 60,
                })
            );
        });
    });

    describe("getServerAuth", () => {
        it("returns uid when session cookie is valid", async () => {
            mockGet.mockReturnValue({ value: "valid-cookie" });
            mockVerifySessionCookie.mockResolvedValue({ uid: "user-123" });

            const result = await getServerAuth();

            expect(result).toEqual({ uid: "user-123" });
            expect(mockVerifySessionCookie).toHaveBeenCalledWith("valid-cookie", true);
        });

        it("returns null when no cookie exists", async () => {
            mockGet.mockReturnValue(undefined);

            const result = await getServerAuth();

            expect(result).toBeNull();
            expect(mockVerifySessionCookie).not.toHaveBeenCalled();
        });

        it("returns null when cookie value is empty", async () => {
            mockGet.mockReturnValue({ value: "" });

            const result = await getServerAuth();

            expect(result).toBeNull();
        });

        it("returns null when verification fails", async () => {
            mockGet.mockReturnValue({ value: "expired-cookie" });
            mockVerifySessionCookie.mockRejectedValue(new Error("Token expired"));

            const result = await getServerAuth();

            expect(result).toBeNull();
        });
    });

    describe("destroySession", () => {
        it("deletes the session cookie", async () => {
            await destroySession();

            expect(mockDelete).toHaveBeenCalledWith("__session");
        });
    });
});
