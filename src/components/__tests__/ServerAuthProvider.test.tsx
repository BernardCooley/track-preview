import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import "../../../test/mocks/firebase";
import "../../../test/mocks/navigation";
import { render } from "../../../test/test-utils";
import ServerAuthProvider from "../ServerAuthProvider";
import { useAuthContext } from "../../../Contexts/AuthContext";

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

function ContextReader() {
    const { user, userProfile } = useAuthContext();
    return (
        <>
            <span data-testid="uid">{user?.uid ?? "none"}</span>
            <span data-testid="email">{userProfile?.email ?? "none"}</span>
        </>
    );
}

describe("ServerAuthProvider", () => {
    it("renders children", () => {
        render(
            <ServerAuthProvider initialUser={initialUser} initialUserProfile={initialProfile as any}>
                <div data-testid="child">Hello</div>
            </ServerAuthProvider>
        );

        expect(screen.getByTestId("child")).toHaveTextContent("Hello");
    });

    it("provides userProfile immediately and defers user until client auth", () => {
        render(
            <ServerAuthProvider initialUser={initialUser} initialUserProfile={initialProfile as any}>
                <ContextReader />
            </ServerAuthProvider>
        );

        expect(screen.getByTestId("email")).toHaveTextContent("test@test.com");
        expect(screen.getByTestId("uid")).toHaveTextContent("none");
    });
});
