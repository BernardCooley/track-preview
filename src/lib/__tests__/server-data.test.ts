import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFindFirst = vi.fn();

vi.mock("@/lib/prisma", () => ({
    default: {
        user: {
            findFirst: (...args: any[]) => mockFindFirst(...args),
        },
    },
}));

import { getServerUserProfile } from "../server-data";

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
