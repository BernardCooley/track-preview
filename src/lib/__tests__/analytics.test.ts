import { describe, it, expect, vi, beforeEach } from "vitest";

const mockTrack = vi.fn();
vi.mock("@amplitude/unified", () => ({
    track: (...args: any[]) => mockTrack(...args),
}));

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
});

describe("analytics lazy track wrapper", () => {
    it("calls @amplitude/unified track via dynamic import", async () => {
        const { track } = await import("../analytics");

        track("Test Event", { key: "value" });

        await vi.dynamicImportSettled();

        expect(mockTrack).toHaveBeenCalledWith("Test Event", { key: "value" });
    });

    it("caches the track function after first call", async () => {
        const { track } = await import("../analytics");

        track("First Event");
        await vi.dynamicImportSettled();

        track("Second Event");

        expect(mockTrack).toHaveBeenCalledTimes(2);
        expect(mockTrack).toHaveBeenNthCalledWith(1, "First Event", undefined);
        expect(mockTrack).toHaveBeenNthCalledWith(2, "Second Event", undefined);
    });
});
