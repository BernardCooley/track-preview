import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFindFirst = vi.fn();
const mockQueryRaw = vi.fn();

vi.mock("@/lib/prisma", () => ({
    default: {
        user: {
            findFirst: (...args: any[]) => mockFindFirst(...args),
        },
        $queryRaw: (...args: any[]) => mockQueryRaw(...args),
    },
}));

import { getServerUserProfile, getServerTracks } from "../server-data";

describe("getServerUserProfile", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("returns user profile when found", async () => {
        const profile = { id: "cuid-1", firebaseId: "fb-uid-1", email: "test@test.com" };
        mockFindFirst.mockResolvedValue(profile);

        const result = await getServerUserProfile("fb-uid-1");

        expect(result).toEqual(profile);
        expect(mockFindFirst).toHaveBeenCalledWith({
            where: { firebaseId: "fb-uid-1" },
        });
    });

    it("returns null when user not found", async () => {
        mockFindFirst.mockResolvedValue(null);

        const result = await getServerUserProfile("nonexistent");

        expect(result).toBeNull();
    });
});

describe("getServerTracks", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    const baseOpts = {
        userId: "user-1",
        genres: ["all"],
        startYear: 1960,
        endYear: 2026,
        limit: 40,
        reviewStep: 1,
    };

    const rawRow = {
        id: "track-1",
        platform: "deezer",
        platformId: "123",
        purchaseUrl: "https://example.com",
        artist: "Artist",
        releaseTitle: "Album",
        genre: "Rock",
        title: "Song",
        thumbnail: "https://img.example.com/thumb.jpg",
        releaseYear: 2020,
        releaseDate: "2020-01-01",
        deezerTrackId: null,
        createdAt: new Date("2024-01-01"),
    };

    it("returns mapped tracks for reviewStep 1", async () => {
        mockQueryRaw.mockResolvedValue([rawRow]);

        const result = await getServerTracks(baseOpts);

        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({
            id: "track-1",
            platform: "deezer",
            platformId: "123",
            purchaseUrl: "https://example.com",
            artist: "Artist",
            releaseTitle: "Album",
            genre: "Rock",
            title: "Song",
            thumbnail: "https://img.example.com/thumb.jpg",
            releaseYear: 2020,
            releaseDate: "2020-01-01",
            deezerTrackId: undefined,
            purchased: undefined,
            notes: undefined,
        });
    });

    it("returns mapped tracks with purchased/notes for reviewStep > 1", async () => {
        const rowWithReview = { ...rawRow, purchased: true, notes: "great track" };
        mockQueryRaw.mockResolvedValue([rowWithReview]);

        const result = await getServerTracks({ ...baseOpts, reviewStep: 2 });

        expect(result[0].purchased).toBe(true);
        expect(result[0].notes).toBe("great track");
    });

    it("returns empty array when no tracks found", async () => {
        mockQueryRaw.mockResolvedValue([]);

        const result = await getServerTracks(baseOpts);

        expect(result).toEqual([]);
    });
});
