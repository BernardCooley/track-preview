import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import "../../../test/mocks/firebase";
import "../../../test/mocks/navigation";
import { render } from "../../../test/test-utils";
import ServerAuthProvider from "../ServerAuthProvider";

const mockUpdateUser = vi.fn();
const mockUpdateUserProfile = vi.fn();

const initialUser = { uid: "user-1", email: "test@test.com" };
const initialProfile = {
    id: "cuid-1",
    firebaseId: "user-1",
    autoplay: false,
    genres: ["all"],
    yearFrom: 1960,
    yearTo: 2026,
    curatedMode: false,
    swipeMode: true,
    isAnonymous: false,
    email: "test@test.com",
    genreAlerts: [],
    genreAlertFrequency: "WEEKLY" as const,
    genreEmailsEnabled: false,
    lastActiveAt: new Date(),
    subscriptionTier: "FREE" as const,
    stripeCustomerId: null,
    stripeSubscriptionId: null,
    subscriptionStatus: null,
    subscriptionExpiresAt: null,
    subscriptionStartedAt: null,
    spotifyAccessToken: null,
    spotifyRefreshToken: null,
    spotifyTokenExpiresAt: null,
    upgradePromptDismissedAt: null,
};

describe("ServerAuthProvider", () => {
    it("renders children", () => {
        render(
            <ServerAuthProvider initialUser={initialUser} initialUserProfile={initialProfile as any}>
                <div data-testid="child">Hello</div>
            </ServerAuthProvider>
        );

        expect(screen.getByTestId("child")).toHaveTextContent("Hello");
    });

    it("populates auth context with initial values", () => {
        render(
            <ServerAuthProvider initialUser={initialUser} initialUserProfile={initialProfile as any}>
                <div>Test</div>
            </ServerAuthProvider>,
            {
                authContext: {
                    updateUser: mockUpdateUser,
                    updateUserProfile: mockUpdateUserProfile,
                },
            }
        );

        expect(mockUpdateUser).toHaveBeenCalledWith(initialUser);
        expect(mockUpdateUserProfile).toHaveBeenCalledWith(initialProfile);
    });
});
