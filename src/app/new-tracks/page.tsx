import { getServerAuth } from "@/lib/session";
import { getServerUserProfile } from "@/lib/server-data";
import ServerAuthProvider from "@/components/ServerAuthProvider";
import AuthGuard from "@/components/AuthGuard";
import NewTracksClient from "./NewTracksClient";

export default async function NewTracksPage() {
    const auth = await getServerAuth();
    const profile = auth ? await getServerUserProfile(auth.uid) : null;

    if (auth && profile) {
        return (
            <ServerAuthProvider
                initialUser={{ uid: auth.uid, email: profile.email ?? "" }}
                initialUserProfile={profile}
            >
                <NewTracksClient />
            </ServerAuthProvider>
        );
    }

    return (
        <AuthGuard>
            <NewTracksClient />
        </AuthGuard>
    );
}
