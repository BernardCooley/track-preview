import { Suspense } from "react";
import { getServerAuth } from "@/lib/session";
import { getServerUserProfile } from "@/lib/server-data";
import ServerAuthProvider from "@/components/ServerAuthProvider";
import AuthGuard from "@/components/AuthGuard";
import ExploreClient from "./ExploreClient";

export default async function ExplorePage() {
    const auth = await getServerAuth();
    const profile = auth ? await getServerUserProfile(auth.uid) : null;

    if (auth && profile) {
        return (
            <ServerAuthProvider
                initialUser={{ uid: auth.uid, email: profile.email ?? "" }}
                initialUserProfile={profile}
            >
                <Suspense>
                    <ExploreClient />
                </Suspense>
            </ServerAuthProvider>
        );
    }

    return (
        <AuthGuard>
            <Suspense>
                <ExploreClient />
            </Suspense>
        </AuthGuard>
    );
}
