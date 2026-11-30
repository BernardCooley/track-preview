import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST } from "../getDiscoveryHistory/route";

const mockQueryRaw = vi.fn();

vi.mock("@/lib/prisma", () => ({
    default: {
        $queryRaw: (...args: any[]) => mockQueryRaw(...args),
    },
}));

vi.mock("@/lib/auth", () => ({
    verifyAuth: vi.fn().mockResolvedValue({ uid: "user-1" }),
    isAuthError: vi.fn().mockReturnValue(false),
}));

function makeRequest(body: object) {
    return new Request("http://localhost/api/getDiscoveryHistory", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer test-token",
        },
        body: JSON.stringify(body),
    });
}

describe("getDiscoveryHistory", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("returns tracks from raw query", async () => {
        const tracks = [
            { id: "t1", title: "Track 1", currentReviewStep: 4, reviewedAt: "2026-01-01" },
        ];
        mockQueryRaw.mockResolvedValue(tracks);

        const res = await POST(makeRequest({ userId: "user-1" }));
        const json = await res.json();

        expect(res.status).toBe(200);
        expect(json).toEqual(tracks);
    });

    it("defaults limit to 50 and offset to 0", async () => {
        mockQueryRaw.mockResolvedValue([]);

        await POST(makeRequest({ userId: "user-1" }));

        const query = mockQueryRaw.mock.calls[0][0];
        expect(query.values).toContain(50);
        expect(query.values).toContain(0);
    });

    it("applies custom limit and offset", async () => {
        mockQueryRaw.mockResolvedValue([]);

        await POST(makeRequest({ userId: "user-1", limit: 20, offset: 40 }));

        const query = mockQueryRaw.mock.calls[0][0];
        expect(query.values).toContain(20);
        expect(query.values).toContain(40);
    });

    it("adds search condition for title and artist", async () => {
        mockQueryRaw.mockResolvedValue([]);

        await POST(makeRequest({ userId: "user-1", search: "techno" }));

        const queryStr = mockQueryRaw.mock.calls[0][0].strings.join("");
        expect(queryStr).toContain('LOWER(t."title") LIKE');
        expect(queryStr).toContain('LOWER(t."artist") LIKE');
        const query = mockQueryRaw.mock.calls[0][0];
        expect(query.values).toContain("%techno%");
    });

    it("passes search term as parameter without manual escaping", async () => {
        mockQueryRaw.mockResolvedValue([]);

        await POST(makeRequest({ userId: "user-1", search: "it's" }));

        const query = mockQueryRaw.mock.calls[0][0];
        expect(query.values).toContain("%it's%");
    });

    it("adds status filter condition", async () => {
        mockQueryRaw.mockResolvedValue([]);

        await POST(makeRequest({ userId: "user-1", status: 0 }));

        const queryStr = mockQueryRaw.mock.calls[0][0].strings.join("");
        expect(queryStr).toContain('r."currentReviewStep" =');
        const query = mockQueryRaw.mock.calls[0][0];
        expect(query.values).toContain(0);
    });

    it("does not add status condition when not provided", async () => {
        mockQueryRaw.mockResolvedValue([]);

        await POST(makeRequest({ userId: "user-1" }));

        const queryStr = mockQueryRaw.mock.calls[0][0].strings.join("");
        expect(queryStr).not.toContain('"currentReviewStep" =');
    });

    it("userId is parameterised — not in SQL string", async () => {
        mockQueryRaw.mockResolvedValue([]);

        await POST(makeRequest({ userId: "user-1" }));

        const query = mockQueryRaw.mock.calls[0][0];
        const sqlStr = query.strings.join("");
        expect(sqlStr).not.toContain("user-1");
        expect(query.values).toContain("user-1");
    });

    it("SQL injection via userId is parameterised away", async () => {
        const { verifyAuth } = await import("@/lib/auth");
        (verifyAuth as any).mockResolvedValueOnce({ uid: "'; DROP TABLE \"Review\"; --" });
        mockQueryRaw.mockResolvedValue([]);

        await POST(makeRequest({ userId: "user-1" }));

        const query = mockQueryRaw.mock.calls[0][0];
        const sqlStr = query.strings.join("");
        expect(sqlStr).not.toContain("DROP");
        expect(query.values).toContain("'; DROP TABLE \"Review\"; --");
    });

    it("SQL injection via search term is parameterised away", async () => {
        mockQueryRaw.mockResolvedValue([]);

        await POST(makeRequest({ userId: "user-1", search: "'; DROP TABLE \"Track\"; --" }));

        const query = mockQueryRaw.mock.calls[0][0];
        const sqlStr = query.strings.join("");
        expect(sqlStr).not.toContain("DROP");
    });

    it("SQL injection via status is parameterised away", async () => {
        mockQueryRaw.mockResolvedValue([]);

        await POST(makeRequest({ userId: "user-1", status: "1; DROP TABLE \"Track\"" }));

        const query = mockQueryRaw.mock.calls[0][0];
        const sqlStr = query.strings.join("");
        expect(sqlStr).not.toContain("DROP");
    });

    it("returns 500 on database error", async () => {
        mockQueryRaw.mockRejectedValue(new Error("DB error"));

        const res = await POST(makeRequest({ userId: "user-1" }));
        expect(res.status).toBe(500);
    });
});
