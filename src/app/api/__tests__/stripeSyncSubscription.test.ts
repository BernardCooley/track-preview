import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFindFirst = vi.fn();
const mockUpdateMany = vi.fn();
const mockCustomersRetrieve = vi.fn();
const mockSubscriptionsList = vi.fn();
const mockSubscriptionsRetrieve = vi.fn();

vi.mock("@/lib/prisma", () => ({
    default: {
        user: {
            findFirst: (...args: any[]) => mockFindFirst(...args),
            updateMany: (...args: any[]) => mockUpdateMany(...args),
        },
    },
}));

vi.mock("@/lib/stripe", () => ({
    default: () => ({
        customers: {
            retrieve: (...args: any[]) => mockCustomersRetrieve(...args),
        },
        subscriptions: {
            list: (...args: any[]) => mockSubscriptionsList(...args),
            retrieve: (...args: any[]) => mockSubscriptionsRetrieve(...args),
        },
    }),
}));

vi.mock("@/lib/auth", () => ({
    verifyAuth: vi.fn().mockResolvedValue({ uid: "fb-1" }),
    isAuthError: vi.fn().mockReturnValue(false),
}));

function makeRequest() {
    return new Request("http://localhost/api/stripe/sync-subscription", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer test-token",
        },
        body: JSON.stringify({}),
    });
}

describe("sync-subscription", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("returns no_subscription when user has no stripe IDs", async () => {
        vi.resetModules();
        mockFindFirst.mockResolvedValue({
            id: "user-1",
            firebaseId: "fb-1",
            stripeCustomerId: null,
            stripeSubscriptionId: null,
        });

        const { POST } = await import("../stripe/sync-subscription/route");
        const res = await POST(makeRequest());
        const json = await res.json();

        expect(res.status).toBe(200);
        expect(json.status).toBe("no_subscription");
    });

    it("returns 403 when Stripe customer belongs to another user", async () => {
        vi.resetModules();
        mockFindFirst.mockResolvedValue({
            id: "user-1",
            firebaseId: "fb-1",
            stripeCustomerId: "cus_123",
            stripeSubscriptionId: "sub_123",
        });
        mockCustomersRetrieve.mockResolvedValue({
            id: "cus_123",
            metadata: { firebaseId: "fb-other" },
        });

        const { POST } = await import("../stripe/sync-subscription/route");
        const res = await POST(makeRequest());

        expect(res.status).toBe(403);
    });

    it("downgrades to FREE when no subscription found", async () => {
        vi.resetModules();
        mockFindFirst.mockResolvedValue({
            id: "user-1",
            firebaseId: "fb-1",
            stripeCustomerId: "cus_123",
            stripeSubscriptionId: null,
        });
        mockCustomersRetrieve.mockResolvedValue({
            id: "cus_123",
            metadata: { firebaseId: "fb-1" },
        });
        mockSubscriptionsList.mockResolvedValue({ data: [] });
        mockUpdateMany.mockResolvedValue({});

        const { POST } = await import("../stripe/sync-subscription/route");
        const res = await POST(makeRequest());
        const json = await res.json();

        expect(json.status).toBe("FREE");
        expect(mockUpdateMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { firebaseId: "fb-1" },
                data: expect.objectContaining({ subscriptionTier: "FREE" }),
            })
        );
    });

    it("syncs active subscription status", async () => {
        vi.resetModules();
        const periodEnd = Math.floor(Date.now() / 1000) + 86400;
        mockFindFirst.mockResolvedValue({
            id: "user-1",
            firebaseId: "fb-1",
            stripeCustomerId: "cus_123",
            stripeSubscriptionId: "sub_123",
            subscriptionStartedAt: null,
        });
        mockCustomersRetrieve.mockResolvedValue({
            id: "cus_123",
            metadata: { firebaseId: "fb-1" },
        });
        mockSubscriptionsList.mockResolvedValue({
            data: [
                {
                    id: "sub_123",
                    status: "active",
                    cancel_at_period_end: false,
                    cancel_at: null,
                    created: 1700000000,
                    items: {
                        data: [{ current_period_end: periodEnd }],
                    },
                },
            ],
        });
        mockUpdateMany.mockResolvedValue({});

        const { POST } = await import("../stripe/sync-subscription/route");
        const res = await POST(makeRequest());
        const json = await res.json();

        expect(json.status).toBe("ACTIVE");
        expect(json.tier).toBe("PRO");
        expect(mockUpdateMany).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({
                    subscriptionStatus: "ACTIVE",
                    subscriptionTier: "PRO",
                }),
            })
        );
    });

    it("detects canceling subscription (cancel_at_period_end)", async () => {
        vi.resetModules();
        const periodEnd = Math.floor(Date.now() / 1000) + 86400;
        mockFindFirst.mockResolvedValue({
            id: "user-1",
            firebaseId: "fb-1",
            stripeCustomerId: "cus_123",
            stripeSubscriptionId: "sub_123",
            subscriptionStartedAt: new Date(),
        });
        mockCustomersRetrieve.mockResolvedValue({
            id: "cus_123",
            metadata: { firebaseId: "fb-1" },
        });
        mockSubscriptionsList.mockResolvedValue({
            data: [
                {
                    id: "sub_123",
                    status: "active",
                    cancel_at_period_end: true,
                    cancel_at: null,
                    created: 1700000000,
                    items: {
                        data: [{ current_period_end: periodEnd }],
                    },
                },
            ],
        });
        mockUpdateMany.mockResolvedValue({});

        const { POST } = await import("../stripe/sync-subscription/route");
        const res = await POST(makeRequest());
        const json = await res.json();

        expect(json.status).toBe("CANCELED");
        expect(json.tier).toBe("PRO");
    });

    it("falls back to subscriptions.retrieve when list returns nothing", async () => {
        vi.resetModules();
        const periodEnd = Math.floor(Date.now() / 1000) + 86400;
        mockFindFirst.mockResolvedValue({
            id: "user-1",
            firebaseId: "fb-1",
            stripeCustomerId: "cus_123",
            stripeSubscriptionId: "sub_456",
            subscriptionStartedAt: new Date(),
        });
        mockCustomersRetrieve.mockResolvedValue({
            id: "cus_123",
            metadata: { firebaseId: "fb-1" },
        });
        mockSubscriptionsList.mockResolvedValue({ data: [] });
        mockSubscriptionsRetrieve.mockResolvedValue({
            id: "sub_456",
            status: "active",
            cancel_at_period_end: false,
            cancel_at: null,
            created: 1700000000,
            items: {
                data: [{ current_period_end: periodEnd }],
            },
        });
        mockUpdateMany.mockResolvedValue({});

        const { POST } = await import("../stripe/sync-subscription/route");
        const res = await POST(makeRequest());
        const json = await res.json();

        expect(json.status).toBe("ACTIVE");
        expect(mockSubscriptionsRetrieve).toHaveBeenCalledWith("sub_456");
    });
});
