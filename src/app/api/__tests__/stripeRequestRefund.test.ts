import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFindFirst = vi.fn();
const mockUpdateMany = vi.fn();
const mockCustomersRetrieve = vi.fn();
const mockSubscriptionsRetrieve = vi.fn();
const mockSubscriptionsCancel = vi.fn();
const mockInvoicePaymentsList = vi.fn();
const mockRefundsCreate = vi.fn();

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
            retrieve: (...args: any[]) => mockSubscriptionsRetrieve(...args),
            cancel: (...args: any[]) => mockSubscriptionsCancel(...args),
        },
        invoicePayments: {
            list: (...args: any[]) => mockInvoicePaymentsList(...args),
        },
        refunds: {
            create: (...args: any[]) => mockRefundsCreate(...args),
        },
    }),
}));

vi.mock("@/lib/auth", () => ({
    verifyAuth: vi.fn().mockResolvedValue({ uid: "fb-1" }),
    isAuthError: vi.fn().mockReturnValue(false),
}));

vi.mock("@/lib/rateLimit", () => ({
    checkRateLimit: vi.fn().mockReturnValue(true),
}));

function makeRequest() {
    return new Request("http://localhost/api/stripe/request-refund", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer test-token",
        },
        body: JSON.stringify({}),
    });
}

function proUser(overrides: Record<string, any> = {}) {
    return {
        id: "user-1",
        firebaseId: "fb-1",
        subscriptionTier: "PRO",
        stripeSubscriptionId: "sub_123",
        stripeCustomerId: "cus_123",
        subscriptionStartedAt: new Date(),
        ...overrides,
    };
}

describe("request-refund", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("returns 404 when user not found", async () => {
        vi.resetModules();
        mockFindFirst.mockResolvedValue(null);

        const { POST } = await import("../stripe/request-refund/route");
        const res = await POST(makeRequest());

        expect(res.status).toBe(404);
    });

    it("returns 400 when user has no pro subscription", async () => {
        vi.resetModules();
        mockFindFirst.mockResolvedValue(
            proUser({ subscriptionTier: "FREE", stripeSubscriptionId: null })
        );

        const { POST } = await import("../stripe/request-refund/route");
        const res = await POST(makeRequest());

        expect(res.status).toBe(400);
        const json = await res.json();
        expect(json.error).toBe("No active Pro subscription");
    });

    it("returns 403 when Stripe customer belongs to another user", async () => {
        vi.resetModules();
        mockFindFirst.mockResolvedValue(proUser());
        mockCustomersRetrieve.mockResolvedValue({
            id: "cus_123",
            metadata: { firebaseId: "fb-other" },
        });

        const { POST } = await import("../stripe/request-refund/route");
        const res = await POST(makeRequest());

        expect(res.status).toBe(403);
        expect(mockRefundsCreate).not.toHaveBeenCalled();
    });

    it("returns 400 when refund window has expired", async () => {
        vi.resetModules();
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        mockFindFirst.mockResolvedValue(
            proUser({ subscriptionStartedAt: thirtyDaysAgo })
        );
        mockCustomersRetrieve.mockResolvedValue({
            id: "cus_123",
            metadata: { firebaseId: "fb-1" },
        });

        const { POST } = await import("../stripe/request-refund/route");
        const res = await POST(makeRequest());

        expect(res.status).toBe(400);
        const json = await res.json();
        expect(json.error).toBe("Refund window has expired");
    });

    it("returns 400 when no subscription start date", async () => {
        vi.resetModules();
        mockFindFirst.mockResolvedValue(
            proUser({ subscriptionStartedAt: null })
        );
        mockCustomersRetrieve.mockResolvedValue({
            id: "cus_123",
            metadata: { firebaseId: "fb-1" },
        });

        const { POST } = await import("../stripe/request-refund/route");
        const res = await POST(makeRequest());

        expect(res.status).toBe(400);
        const json = await res.json();
        expect(json.error).toBe("Subscription start date not available");
    });

    it("processes refund successfully", async () => {
        vi.resetModules();
        mockFindFirst.mockResolvedValue(proUser());
        mockCustomersRetrieve.mockResolvedValue({
            id: "cus_123",
            metadata: { firebaseId: "fb-1" },
        });
        mockSubscriptionsRetrieve.mockResolvedValue({
            id: "sub_123",
            latest_invoice: "inv_123",
        });
        mockInvoicePaymentsList.mockResolvedValue({
            data: [
                {
                    payment: {
                        type: "payment_intent",
                        payment_intent: "pi_123",
                    },
                },
            ],
        });
        mockRefundsCreate.mockResolvedValue({ id: "re_123" });
        mockSubscriptionsCancel.mockResolvedValue({});
        mockUpdateMany.mockResolvedValue({});

        const { POST } = await import("../stripe/request-refund/route");
        const res = await POST(makeRequest());
        const json = await res.json();

        expect(res.status).toBe(200);
        expect(json.success).toBe(true);
        expect(mockRefundsCreate).toHaveBeenCalledWith({
            payment_intent: "pi_123",
            reason: "requested_by_customer",
        });
        expect(mockSubscriptionsCancel).toHaveBeenCalledWith("sub_123");
        expect(mockUpdateMany).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({
                    subscriptionTier: "FREE",
                    subscriptionStatus: "CANCELED",
                }),
            })
        );
    });

    it("returns 400 when no payment found for invoice", async () => {
        vi.resetModules();
        mockFindFirst.mockResolvedValue(proUser());
        mockCustomersRetrieve.mockResolvedValue({
            id: "cus_123",
            metadata: { firebaseId: "fb-1" },
        });
        mockSubscriptionsRetrieve.mockResolvedValue({
            id: "sub_123",
            latest_invoice: "inv_123",
        });
        mockInvoicePaymentsList.mockResolvedValue({ data: [] });

        const { POST } = await import("../stripe/request-refund/route");
        const res = await POST(makeRequest());

        expect(res.status).toBe(400);
        const json = await res.json();
        expect(json.error).toBe("No payment found for invoice");
    });

    it("returns 429 when rate limited", async () => {
        vi.resetModules();
        const { checkRateLimit } = await import("@/lib/rateLimit");
        (checkRateLimit as ReturnType<typeof vi.fn>).mockReturnValue(false);

        const { POST } = await import("../stripe/request-refund/route");
        const res = await POST(makeRequest());

        expect(res.status).toBe(429);
        const json = await res.json();
        expect(json.error).toContain("Too many refund requests");
    });
});
