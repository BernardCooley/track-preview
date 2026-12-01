import { getServerAuth } from "@/lib/session";
import { getServerUserProfile } from "@/lib/server-data";
import ServerAuthProvider from "@/components/ServerAuthProvider";
import AuthGuard from "@/components/AuthGuard";
import HistoryClient from "./HistoryClient";

export default async function HistoryPage() {
    const auth = await getServerAuth();
    const profile = auth ? await getServerUserProfile(auth.uid) : null;

    if (auth && profile) {
        return (
            <ServerAuthProvider
                initialUser={{ uid: auth.uid, email: profile.email ?? "" }}
                initialUserProfile={profile}
            >
                <HistoryClient />
            </ServerAuthProvider>
        );
    }

    return (
        <AuthGuard>
            <HistoryClient />
        </AuthGuard>
    );
}
