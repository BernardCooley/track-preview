import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST } from "../getNewTracks/route";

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
    return new Request("http://localhost/api/getNewTracks", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer test-token",
        },
        body: JSON.stringify(body),
    });
}

describe("getNewTracks", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("returns tracks", async () => {
        const tracks = [{ id: "t1", title: "Track 1" }];
        mockQueryRaw.mockResolvedValue(tracks);

        const res = await POST(
            makeRequest({ genres: ["Techno"], releasedAfter: "2026-01-01" })
        );
        const json = await res.json();

        expect(res.status).toBe(200);
        expect(json).toEqual(tracks);
    });

    it("returns 400 when genres missing", async () => {
        const res = await POST(makeRequest({ releasedAfter: "2026-01-01" }));
        expect(res.status).toBe(400);
    });

    it("returns 400 when releasedAfter missing", async () => {
        const res = await POST(makeRequest({ genres: ["Techno"] }));
        expect(res.status).toBe(400);
    });

    it("parameterises userId — not in SQL string", async () => {
        mockQueryRaw.mockResolvedValue([]);

        await POST(
            makeRequest({ genres: ["Techno"], releasedAfter: "2026-01-01" })
        );

        const query = mockQueryRaw.mock.calls[0][0];
        const sqlStr = query.strings.join("");
        expect(sqlStr).not.toContain("user-1");
        expect(query.values).toContain("user-1");
    });

    it("parameterises releasedAfter — not in SQL string", async () => {
        mockQueryRaw.mockResolvedValue([]);

        await POST(
            makeRequest({ genres: ["Techno"], releasedAfter: "2026-06-15" })
        );

        const query = mockQueryRaw.mock.calls[0][0];
        const sqlStr = query.strings.join("");
        expect(sqlStr).not.toContain("2026-06-15");
        expect(query.values).toContain("2026-06-15");
    });

    it("parameterises genres — not in SQL string", async () => {
        mockQueryRaw.mockResolvedValue([]);

        await POST(
            makeRequest({ genres: ["Techno", "House"], releasedAfter: "2026-01-01" })
        );

        const query = mockQueryRaw.mock.calls[0][0];
        const sqlStr = query.strings.join("");
        expect(sqlStr).not.toContain("Techno");
        expect(sqlStr).not.toContain("House");
        expect(query.values).toContain("Techno");
        expect(query.values).toContain("House");
    });

    it("SQL injection via userId is parameterised away", async () => {
        const { verifyAuth } = await import("@/lib/auth");
        (verifyAuth as any).mockResolvedValueOnce({ uid: "'; DROP TABLE \"Track\"; --" });
        mockQueryRaw.mockResolvedValue([]);

        await POST(
            makeRequest({ genres: ["Techno"], releasedAfter: "2026-01-01" })
        );

        const query = mockQueryRaw.mock.calls[0][0];
        const sqlStr = query.strings.join("");
        expect(sqlStr).not.toContain("DROP");
        expect(query.values).toContain("'; DROP TABLE \"Track\"; --");
    });

    it("SQL injection via genres is parameterised away", async () => {
        mockQueryRaw.mockResolvedValue([]);

        await POST(
            makeRequest({
                genres: ["Techno'; DROP TABLE \"Track\"; --"],
                releasedAfter: "2026-01-01",
            })
        );

        const query = mockQueryRaw.mock.calls[0][0];
        const sqlStr = query.strings.join("");
        expect(sqlStr).not.toContain("DROP");
    });

    it("returns 500 on database error", async () => {
        mockQueryRaw.mockRejectedValue(new Error("DB error"));

        const res = await POST(
            makeRequest({ genres: ["Techno"], releasedAfter: "2026-01-01" })
        );
        expect(res.status).toBe(500);
    });
});
