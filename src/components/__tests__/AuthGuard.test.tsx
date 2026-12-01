import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { render } from "../../../test/test-utils";
import AuthGuard from "../AuthGuard";
import { getFirebaseAuth } from "../../../firebase/firebaseInit";
import { onAuthStateChanged } from "firebase/auth";
import { getUserProfile } from "@/bff/bff";
import { mockRouter } from "../../../test/mocks/navigation";
import type { User as FirebaseUser } from "firebase/auth";

vi.mock("../../../firebase/firebaseInit", () => ({
    getFirebaseAuth: vi.fn(),
}));

vi.mock("firebase/auth", () => ({
    onAuthStateChanged: vi.fn(),
}));

vi.mock("@/bff/bff", () => ({
    getUserProfile: vi.fn(),
}));

vi.mock("next/navigation", () => ({
    useRouter: () => mockRouter,
}));

const mockGetFirebaseAuth = vi.mocked(getFirebaseAuth);
const mockOnAuthStateChanged = vi.mocked(onAuthStateChanged);
const mockGetUserProfile = vi.mocked(getUserProfile);

function triggerAuth(user: Partial<FirebaseUser> | null) {
    mockGetFirebaseAuth.mockResolvedValue({} as any);
    mockOnAuthStateChanged.mockImplementation((_auth: any, callback: any) => {
        callback(user);
        return vi.fn();
    });
}

const verifiedUser = {
    uid: "user-1",
    email: "test@test.com",
    emailVerified: true,
} as Partial<FirebaseUser>;

const unverifiedUser = {
    uid: "user-2",
    email: "unverified@test.com",
    emailVerified: false,
} as Partial<FirebaseUser>;

const mockProfile = {
    id: "user-1",
    firebaseId: "fb-1",
    email: "test@test.com",
} as any;

describe("AuthGuard", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("shows skeleton while loading", () => {
        mockGetFirebaseAuth.mockReturnValue(new Promise(() => {}));
        render(
            <AuthGuard><div>Protected</div></AuthGuard>
        );

        expect(screen.queryByText("Protected")).not.toBeInTheDocument();
    });

    it("renders children after authenticated user with profile", async () => {
        triggerAuth(verifiedUser);
        mockGetUserProfile.mockResolvedValue(mockProfile);

        render(
            <AuthGuard><div>Protected</div></AuthGuard>
        );

        await waitFor(() => {
            expect(screen.getByText("Protected")).toBeInTheDocument();
        });
    });

    it("populates auth context with user and profile", async () => {
        triggerAuth(verifiedUser);
        mockGetUserProfile.mockResolvedValue(mockProfile);

        const updateUser = vi.fn();
        const updateUserProfile = vi.fn();

        render(
            <AuthGuard><div>Protected</div></AuthGuard>,
            { authContext: { updateUser, updateUserProfile } }
        );

        await waitFor(() => {
            expect(updateUser).toHaveBeenCalledWith({ email: "test@test.com", uid: "user-1" });
            expect(updateUserProfile).toHaveBeenCalledWith(mockProfile);
        });
    });

    it("sets profileError when getUserProfile fails", async () => {
        triggerAuth(verifiedUser);
        mockGetUserProfile.mockRejectedValue(new Error("Network error"));

        const setProfileError = vi.fn();

        render(
            <AuthGuard><div>Protected</div></AuthGuard>,
            { authContext: { setProfileError } }
        );

        await waitFor(() => {
            expect(setProfileError).toHaveBeenCalledWith(true);
        });
    });

    it("redirects to verify email when user is unverified", async () => {
        triggerAuth(unverifiedUser);

        render(
            <AuthGuard><div>Protected</div></AuthGuard>
        );

        await waitFor(() => {
            expect(mockRouter.replace).toHaveBeenCalledWith(
                "/loginRegister?login=true&verifyEmail=true"
            );
        });
        expect(screen.queryByText("Protected")).not.toBeInTheDocument();
    });

    it("redirects to home when no user", async () => {
        triggerAuth(null);

        render(
            <AuthGuard><div>Protected</div></AuthGuard>
        );

        await waitFor(() => {
            expect(mockRouter.replace).toHaveBeenCalledWith("/");
        });
        expect(screen.queryByText("Protected")).not.toBeInTheDocument();
    });

    it("cleans up auth listener on unmount", async () => {
        const unsubscribe = vi.fn();
        mockGetFirebaseAuth.mockResolvedValue({} as any);
        mockOnAuthStateChanged.mockImplementation(() => unsubscribe);
        mockGetUserProfile.mockResolvedValue(mockProfile);

        const { unmount } = render(
            <AuthGuard><div>Protected</div></AuthGuard>
        );

        await waitFor(() => {
            expect(mockOnAuthStateChanged).toHaveBeenCalled();
        });

        unmount();
        expect(unsubscribe).toHaveBeenCalled();
    });
});
