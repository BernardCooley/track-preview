import { describe, it, expect } from "vitest";
import { checkRateLimit } from "../rateLimit";

describe("checkRateLimit", () => {
    it("allows requests under the limit", () => {
        const key = "test-allow";
        expect(checkRateLimit(key, 3, 60000)).toBe(true);
        expect(checkRateLimit(key, 3, 60000)).toBe(true);
        expect(checkRateLimit(key, 3, 60000)).toBe(true);
    });

    it("blocks requests over the limit", () => {
        const key = "test-block";
        checkRateLimit(key, 2, 60000);
        checkRateLimit(key, 2, 60000);
        expect(checkRateLimit(key, 2, 60000)).toBe(false);
    });

    it("isolates keys from each other", () => {
        const key1 = "test-iso-1";
        const key2 = "test-iso-2";
        checkRateLimit(key1, 1, 60000);
        expect(checkRateLimit(key1, 1, 60000)).toBe(false);
        expect(checkRateLimit(key2, 1, 60000)).toBe(true);
    });
});
