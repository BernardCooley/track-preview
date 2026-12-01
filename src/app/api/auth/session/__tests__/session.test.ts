import { describe, it, expect, vi, beforeEach } from "vitest";

const mockCreateSession = vi.fn();
const mockDestroySession = vi.fn();

vi.mock("@/lib/session", () => ({
    createSession: (...args: any[]) => mockCreateSession(...args),
    destroySession: (...args: any[]) => mockDestroySession(...args),
}));

import { POST, DELETE } from "../route";

function makeRequest(body: object) {
    return new Request("http://localhost/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
}

describe("POST /api/auth/session", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("creates a session and returns ok", async () => {
        mockCreateSession.mockResolvedValue(undefined);

        const res = await POST(makeRequest({ idToken: "valid-token" }));
        const json = await res.json();

        expect(res.status).toBe(200);
        expect(json.status).toBe("ok");
        expect(mockCreateSession).toHaveBeenCalledWith("valid-token");
    });

    it("returns 400 when idToken is missing", async () => {
        const res = await POST(makeRequest({}));
        const json = await res.json();

        expect(res.status).toBe(400);
        expect(json.error).toBe("Missing idToken");
        expect(mockCreateSession).not.toHaveBeenCalled();
    });

    it("returns 401 when session creation fails", async () => {
        mockCreateSession.mockRejectedValue(new Error("Invalid token"));

        const res = await POST(makeRequest({ idToken: "bad-token" }));
        const json = await res.json();

        expect(res.status).toBe(401);
        expect(json.error).toBe("Invalid token");
    });
});

describe("DELETE /api/auth/session", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("destroys the session and returns ok", async () => {
        mockDestroySession.mockResolvedValue(undefined);

        const res = await DELETE();
        const json = await res.json();

        expect(res.status).toBe(200);
        expect(json.status).toBe("ok");
        expect(mockDestroySession).toHaveBeenCalled();
    });

    it("returns 500 when destruction fails", async () => {
        mockDestroySession.mockRejectedValue(new Error("Cookie error"));

        const res = await DELETE();
        const json = await res.json();

        expect(res.status).toBe(500);
        expect(json.error).toBe("Cookie error");
    });
});
